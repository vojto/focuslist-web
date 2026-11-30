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

// A day of This Week, where a task can be dropped to plan it. The colon
// keeps it apart from pane ids and row ids.
export function dayDndId(day: DayKey): string {
  return `day:${day}`
}

// A task's block on a day of This Week, dragged to another day or back
// onto a list.
const PLANNED_PREFIX = "planned:"

export function plannedDndId(todoId: TodoId): string {
  return `${PLANNED_PREFIX}${todoId}`
}

export function parsePlannedDndId(id: string): TodoId | undefined {
  return id.startsWith(PLANNED_PREFIX)
    ? id.slice(PLANNED_PREFIX.length)
    : undefined
}
