import { CollisionPriority } from "@dnd-kit/abstract"
import { Feedback } from "@dnd-kit/dom"
import { useDraggable, useDroppable } from "@dnd-kit/react"
import type { DayKey } from "../../store/days"
import { useSliceRowIds } from "../../store/hooks"
import type { TodoId } from "../../store/schema"
import { useUiStore } from "../../store/ui-store"
import { dayDndId, plannedDndId, type DaySlotPlace } from "../task-list/dnd-ids"

/*
 * A day's slot for its one planned task, shared by today's focus at the top
 * of Today (./today-focus.tsx) and the days of This Week (./week-pane.tsx).
 * The slot is a drop target, so the drag can find it (use-task-dnd.ts).
 *
 * It shows the task being dragged over it, else the one planned for it. A
 * block dragged away from this day stays mounted, since it is the drag's
 * source; the library marks it as the placeholder, which the block hides.
 * Render the block keyed by `shownId`, so one previewed back onto its own
 * day stays the same element.
 */
export function useDaySlot(place: DaySlotPlace, day: DayKey) {
  const { ref } = useDroppable({
    id: dayDndId(place, day),
    accept: "item",
    collisionPriority: CollisionPriority.Low,
  })
  const plannedId = useSliceRowIds("todosByDay", day)[0]
  const previewTodoId = useUiStore((ui) => ui.planPreviewTodoId)
  const previewDay = useUiStore((ui) => ui.planPreviewDay)
  const dragTodoId = useUiStore((ui) => ui.planDragTodoId)
  const dragDay = useUiStore((ui) => ui.planDragDay)

  const isPreview = previewDay === day && previewTodoId !== undefined
  // The block being dragged out of this day, wherever the task is now.
  const sourceId = dragDay === day ? dragTodoId : undefined
  const shownId = isPreview
    ? previewTodoId
    : (sourceId ?? (plannedId === previewTodoId ? undefined : plannedId))

  return { isPreview, ref, shownId }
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
