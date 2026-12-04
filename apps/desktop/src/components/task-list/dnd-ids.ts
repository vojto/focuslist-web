import type { DayKey, DaySlotPlace } from "@focuslist/core/days"
import type { PaneId, TodoId } from "@focuslist/core/schema"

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

// A slot's ids name its place (store/days.ts) as well as its day, since
// today has a slot in both. The colons keep these apart from pane ids and
// row ids.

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

export function parsePlannedDndId(
  id: string,
): { place: DaySlotPlace; todoId: TodoId } | undefined {
  if (!id.startsWith(PLANNED_PREFIX)) {
    return undefined
  }
  const rest = id.slice(PLANNED_PREFIX.length)
  const place = rest.slice(0, rest.indexOf(":"))
  if (place !== "focus" && place !== "week") {
    return undefined
  }
  return { place, todoId: rest.slice(place.length + 1) }
}
