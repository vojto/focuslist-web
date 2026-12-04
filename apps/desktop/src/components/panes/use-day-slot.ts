import { CollisionPriority } from "@dnd-kit/abstract"
import { Feedback } from "@dnd-kit/dom"
import { useDraggable, useDroppable } from "@dnd-kit/react"
import type { DayKey, DaySlotPlace } from "@focuslist/core/days"
import { useSliceRowIds } from "@focuslist/core/hooks"
import type { TodoId } from "@focuslist/core/schema"
import { useUiStore } from "@focuslist/core/ui-store"
import { dayDndId, plannedDndId } from "../task-list/dnd-ids"

/*
 * A day's slots: today's focus at the top of Today (./today-focus.tsx),
 * which holds one task, and the days of Weekly (./week-pane.tsx), which
 * list the day's focus and the tasks scheduled for it. A slot is a drop
 * target, so the drag can find it (use-task-dnd.ts).
 *
 * A slot shows the task being dragged over it as it will look once
 * dropped. A block dragged away from a slot stays mounted there, since it
 * is the drag's source; the library marks it as the placeholder, which the
 * block hides. Render blocks keyed by task id, so one previewed back onto
 * its own slot stays the same element.
 */
function useSlotDrop(place: DaySlotPlace, day: DayKey) {
  const { ref } = useDroppable({
    id: dayDndId(place, day),
    accept: "item",
    collisionPriority: CollisionPriority.Low,
  })
  const previewTodoId = useUiStore((ui) => ui.planPreviewTodoId)
  const isPreviewHere = useUiStore(
    (ui) => ui.planPreviewPlace === place && ui.planPreviewDay === day,
  )
  // The block being dragged out of this slot, wherever the task is now.
  const sourceId = useUiStore((ui) =>
    ui.planDragPlace === place && ui.planDragDay === day
      ? ui.planDragTodoId
      : undefined,
  )
  return {
    previewId: isPreviewHere ? previewTodoId : undefined,
    previewTodoId,
    ref,
    sourceId,
  }
}

// Today's focus: the one task it shows.
export function useFocusSlot(day: DayKey) {
  const { previewId, previewTodoId, ref, sourceId } = useSlotDrop("focus", day)
  const focusId = useSliceRowIds("todosByDay", day)[0]
  const shownId =
    previewId ?? sourceId ?? (focusId === previewTodoId ? undefined : focusId)
  return { isPreview: previewId !== undefined, ref, shownId }
}

export interface DayEntry {
  isFocus: boolean
  isPreview: boolean
  todoId: TodoId
}

// A day of Weekly: its focus first, then the tasks scheduled for it. A
// task previewed elsewhere leaves this day's list unless it is the source.
// A preview here shows where it would be dropped among the tasks.
export function useWeekDaySlot(day: DayKey) {
  const { previewId, previewTodoId, ref, sourceId } = useSlotDrop("week", day)
  const previewIndex = useUiStore((ui) => ui.planPreviewIndex)
  const focusId = useSliceRowIds("todosByDay", day)[0]
  const scheduledIds = useSliceRowIds("scheduledByDay", day)

  const shown = [...(focusId === undefined ? [] : [focusId]), ...scheduledIds]
  if (sourceId !== undefined && !shown.includes(sourceId)) {
    shown.push(sourceId)
  }
  const entries: DayEntry[] = shown
    .filter(
      (todoId) =>
        todoId !== previewTodoId ||
        (todoId === sourceId && previewId === undefined),
    )
    .map((todoId) => ({
      isFocus: todoId === focusId,
      isPreview: false,
      todoId,
    }))
  // Scheduling the day's own focus leaves it the focus (scheduleTodo), so
  // its preview stays on top.
  if (previewId !== undefined) {
    const isFocus = previewId === focusId
    const entry = { isFocus, isPreview: true, todoId: previewId }
    if (isFocus) {
      entries.unshift(entry)
    } else {
      // The index counts scheduled tasks only, so it starts after the focus.
      const offset = entries[0]?.isFocus === true ? 1 : 0
      entries.splice(offset + (previewIndex ?? entries.length), 0, entry)
    }
  }
  return { entries, ref }
}

// Makes a planned task's block draggable, to another day or back onto a
// list. Per-entity config of the manager's Feedback plugin: the block stays
// put while a clone follows the pointer. The block is the placeholder then;
// hide it with `data-[dnd-placeholder]:invisible` (a class change would be
// mirrored onto the clone too).
export function usePlannedBlock(
  place: DaySlotPlace,
  todoId: TodoId,
  isPreview: boolean,
) {
  const { ref } = useDraggable({
    id: plannedDndId(place, todoId),
    type: "item",
    // A preview stands for a drag already under way.
    disabled: isPreview,
    plugins: [Feedback.configure({ feedback: "clone" })],
  })
  return ref
}
