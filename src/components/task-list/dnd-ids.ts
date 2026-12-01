import type { DayKey } from "../../store/days"
import type { PaneId, TodoId } from "../../store/schema"

/*
 * The ids rows register under with the drag library. Both panes can show
 * the same list, so a task can be on screen twice; a row's id therefore
 * names its pane as well as its task, or the two copies would collide in
 * the library's registry. A pane's task area registers under the bare pane
 * id, and a day of This Week under "day:" and its date. Used by
 * use-sortable-row and the week pane (writing) and use-task-dnd (reading
 * back).
 */

// Pane ids and task ids never hold a space, so the separator cannot be
// mistaken for part of one, and a row id never equals a pane id.
const SEPARATOR = " "

export function rowDndId(paneId: PaneId, todoId: TodoId): string {
  return `${paneId}${SEPARATOR}${todoId}`
}

export function parseRowDndId(
  id: string,
): { paneId: PaneId; todoId: TodoId } | undefined {
  const [paneId, todoId] = id.split(SEPARATOR)
  return paneId === undefined || todoId === undefined
    ? undefined
    : { paneId, todoId }
}

// Where a day's slot is on screen: today's focus at the top of Today, or a
// day of This Week. Today has a slot in both, side by side, so a slot's ids
// name the place as well as the day. The colons keep these apart from pane
// ids and row ids.
export type DaySlotPlace = "focus" | "week"
export const DAY_SLOT_PLACES: readonly DaySlotPlace[] = ["focus", "week"]

// A day's slot, where a task can be dropped to plan it.
export function dayDndId(place: DaySlotPlace, day: DayKey): string {
  return `day:${place}:${day}`
}

// A planned task's block in a slot, dragged to another day or back onto a
// list.
const PLANNED_PREFIX = "planned:"

export function plannedDndId(place: DaySlotPlace, todoId: TodoId): string {
  return `${PLANNED_PREFIX}${place}:${todoId}`
}

export function parsePlannedDndId(id: string): TodoId | undefined {
  if (!id.startsWith(PLANNED_PREFIX)) {
    return undefined
  }
  const rest = id.slice(PLANNED_PREFIX.length)
  return rest.slice(rest.indexOf(":") + 1)
}
