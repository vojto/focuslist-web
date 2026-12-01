import type {
  DragDropManager,
  DragEndEvent,
  DragMoveEvent,
  DragOverEvent,
  DragStartEvent,
} from "@dnd-kit/react"
import { useRef, useState } from "react"
import { dayKey, weekDays, type DayKey } from "../../store/days"
import { useDb, type Db } from "../../store/hooks"
import { clearPlan, planTodo } from "../../store/operations/planning"
import { moveTodo } from "../../store/operations/todos"
import {
  currentCheckpoint,
  revertTo,
  sealUndoStep,
} from "../../store/operations/undo"
import type { ListId, Pane, PaneId, TodoId } from "../../store/schema"
import { setPlanDrag, setPlanPreview, uiState } from "../../store/ui-store"
import {
  DAY_SLOT_PLACES,
  dayDndId,
  parsePlannedDndId,
  parseRowDndId,
  rowDndId,
} from "./dnd-ids"

// TinyBase stays the source of truth mid-drag: every placement change is
// committed with moveTodo, so the row order on screen is always the real
// order and the drop has nothing left to do but seal the checkpoint.
//
// Placement ignores the library's collision targets entirely. On every
// dragmove/dragover the same rule runs: the pane is chosen by how much of
// the dragged card's rectangle overlaps each pane, and the slot within the
// pane by row midlines. Both depend only on the card's current rectangle —
// never on which list currently holds the todo — so re-running the rule
// after a commit gives the same answer (no oscillation).

// The dragged card moves to another pane once this share of it sits over
// that pane; below it, the card stays with the list the drag started from.
const TARGET_OVERLAP_RATIO = 0.3

// Structural stand-in for @dnd-kit/geometry's BoundingRectangle (a
// transitive dependency, so not importable directly).
interface CardRectangle {
  left: number
  right: number
  top: number
  bottom: number
  width: number
  height: number
}

// Panes and rows both register as droppables, which is where the placement
// math reads its rectangles from — the library's own collision results are
// never consulted.
function rectOf(manager: DragDropManager, id: string): DOMRect | undefined {
  return manager.registry.droppables.get(id)?.element?.getBoundingClientRect()
}

function commitMove(db: Db, todoId: TodoId, listId: ListId, index: number) {
  // moveTodo's index is relative to the target list without the dragged
  // todo, which equals the todo's own index in the target order.
  const slice = db.indexes.getSliceRowIds("todosByList", listId)
  const alreadyThere =
    db.store.getCell("todos", todoId, "listId") === listId &&
    slice.indexOf(todoId) === index
  if (!alreadyThere) {
    moveTodo(db, todoId, listId, index)
  }
}

// The dragged card's viewport rectangle. Keyboard drags may have no tracked
// shape; the pointer position stands in as a point-sized card.
function cardRectangle(event: DragMoveEvent | DragOverEvent): CardRectangle {
  const shape = event.operation.shape
  if (shape !== null) {
    return shape.current.boundingRectangle
  }
  const { x, y } = event.operation.position.current
  return { left: x, right: x + 1, top: y, bottom: y + 1, width: 1, height: 1 }
}

// How much of the card sits over the pane, as a share of the card's width.
// The min() keeps the threshold reachable when a card picked up in a wide
// pane is dragged into a much narrower one (the share is then measured
// against the pane instead). Panes span the full column side by side, so
// vertical overlap only gates.
function paneOverlapRatio(card: CardRectangle, pane: DOMRect): number {
  const overlapY =
    Math.min(card.bottom, pane.bottom) - Math.max(card.top, pane.top)
  const overlapX =
    Math.min(card.right, pane.right) - Math.max(card.left, pane.left)
  if (overlapY <= 0 || overlapX <= 0) {
    return 0
  }
  return overlapX / Math.min(card.width, pane.width)
}

// Which pane the card should live in right now, or null to leave the last
// committed placement alone (card over neither list pane, e.g. an empty one).
// Panes rather than lists, since both panes may show the same list.
function placementPane(
  manager: DragDropManager,
  event: DragMoveEvent | DragOverEvent,
  panes: readonly Pane[],
  sourcePaneId: PaneId,
): Pane | null {
  const card = cardRectangle(event)
  let source: Pane | null = null
  let target: Pane | null = null
  for (const pane of panes) {
    const paneRect = rectOf(manager, pane.paneId)
    if (paneRect === undefined) {
      continue
    }
    const ratio = paneOverlapRatio(card, paneRect)
    if (pane.paneId === sourcePaneId) {
      source = ratio > 0 ? pane : null
    } else if (ratio >= TARGET_OVERLAP_RATIO) {
      target = pane
    }
  }
  return target ?? source
}

// The slot within the pane follows row midlines: the card goes before the
// first row whose midline its center is above — so below the last row
// appends.
function commitPlacement(
  db: Db,
  manager: DragDropManager,
  event: DragMoveEvent | DragOverEvent,
  pane: Pane,
  todoId: TodoId,
) {
  const { listId } = pane.view
  const y =
    event.operation.shape?.current.center.y ??
    event.operation.position.current.y
  // The slot is simply how many rows the card's center has passed.
  const index = db.indexes
    .getSliceRowIds("todosByList", listId)
    .filter((rowId) => {
      const rowRect =
        rowId === todoId
          ? undefined
          : rectOf(manager, rowDndId(pane.paneId, rowId))
      return rowRect !== undefined && y > rowRect.top + rowRect.height / 2
    }).length
  commitMove(db, todoId, listId, index)
}

// The day of This Week under the card's center, if This Week is on screen
// and the card is over one of its days. Like the pane, it depends only on
// the card's rectangle.
function plannedDay(
  manager: DragDropManager,
  event: DragMoveEvent | DragOverEvent,
  days: readonly DayKey[],
): DayKey | undefined {
  const center =
    event.operation.shape?.current.center ?? event.operation.position.current
  // A day may have a slot in more than one place (today: the focus and
  // This Week); the card over any of them is over that day.
  return days.find((day) =>
    DAY_SLOT_PLACES.some((place) => {
      const rect = rectOf(manager, dayDndId(place, day))
      return (
        rect !== undefined &&
        center.x >= rect.left &&
        center.x <= rect.right &&
        center.y >= rect.top &&
        center.y <= rect.bottom
      )
    }),
  )
}

// What is being dragged: a row of a list pane, or a task's block on a day
// of This Week (no pane: it starts outside every list).
function dragSource(
  event: DragStartEvent | DragMoveEvent | DragOverEvent,
): { paneId: PaneId | undefined; todoId: TodoId } | undefined {
  const source = event.operation.source
  if (source === null) {
    return undefined
  }
  const id = String(source.id)
  const plannedId = parsePlannedDndId(id)
  if (plannedId !== undefined) {
    return { paneId: undefined, todoId: plannedId }
  }
  return parseRowDndId(id)
}

export function useTaskDnd(panes: readonly Pane[]) {
  const db = useDb()
  // The days This Week shows, read when the screen mounts like the pane
  // reads its own.
  const [days] = useState(() => weekDays(new Date()).map(dayKey))
  const preDragCheckpointRef = useRef<string | null>(null)

  const handleDragStart = (event: DragStartEvent) => {
    // Reading the current checkpoint rather than adding one: the drag has
    // changed nothing yet, and sealing here would bank the pointerdown's
    // selection change as an undo step that undoes nothing.
    preDragCheckpointRef.current = currentCheckpoint(db) ?? null
    const source = dragSource(event)
    if (source !== undefined && source.paneId === undefined) {
      setPlanDrag(
        source.todoId,
        db.store.getCell("todos", source.todoId, "plannedOn"),
      )
    }
  }

  // Wired to both dragmove and dragover: dragmove covers pointer movement,
  // dragover covers target changes without it (rows scrolling under a
  // stationary pointer). Never preventDefault() here — it freezes the drag.
  const handleDrag = (
    event: DragMoveEvent | DragOverEvent,
    manager: DragDropManager,
  ) => {
    const source = dragSource(event)
    if (source === undefined || !db.store.hasRow("todos", source.todoId)) {
      return
    }
    const { todoId } = source
    // Over a day of This Week, the card is being planned rather than
    // placed: the list is left as it is and the day shows the preview.
    const day = plannedDay(manager, event, days)
    if (day !== undefined) {
      setPlanPreview(todoId, day)
      return
    }
    setPlanPreview(undefined, undefined)
    // A block has no pane of its own to stay in, so it needs a target.
    const pane = placementPane(manager, event, panes, source.paneId ?? "")
    if (pane !== null) {
      // Over a list, a block dragged off its day becomes a row again.
      clearPlan(db, todoId)
      commitPlacement(db, manager, event, pane, todoId)
    }
  }

  const handleDragEnd = (event: DragEndEvent) => {
    const { planPreviewDay, planPreviewTodoId } = uiState()
    setPlanPreview(undefined, undefined)
    setPlanDrag(undefined, undefined)
    if (event.canceled) {
      if (preDragCheckpointRef.current !== null) {
        revertTo(db, preDragCheckpointRef.current)
      }
      return
    }
    // Dropped on a day: planned there. Whatever the drag did to the list
    // on its way is part of the same step.
    if (planPreviewDay !== undefined && planPreviewTodoId !== undefined) {
      planTodo(db, planPreviewTodoId, planPreviewDay)
      sealUndoStep(db, "Plan task")
      return
    }
    // Seals the whole drag as one undo step (no-op when nothing changed).
    sealUndoStep(db, "Move task")
  }

  return { handleDrag, handleDragEnd, handleDragStart }
}
