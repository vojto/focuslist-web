import type { ListId } from "./schema"

/*
 * How the Logbook is grouped: by list, then by the month a task was
 * completed in. The loggedByListAndMonth index (see createAppIndexes in
 * ./schema.ts) puts each logged task in one slice per list and month, and
 * this module is the only place that knows how those slices are named —
 * the index writes the names with logbookSliceId, the Logbook pane reads
 * them back with logbookMonths. A month with no tasks has no slice, so it
 * never shows up as an empty group.
 */

// The Logbook of everything, for a Logbook with no list beside it. Every
// logged task is in its slices too. No list id is "*".
export const ALL_LISTS = "*"

// A month as "2026-11", in local time. Sorts as text, oldest first.
export type LogbookMonth = string

const SEPARATOR = " "

export function logbookMonthOf(timestamp: number): LogbookMonth {
  const date = new Date(timestamp)
  const month = String(date.getMonth() + 1).padStart(2, "0")
  return `${date.getFullYear()}-${month}`
}

// `listId` may also be ALL_LISTS. List ids never hold a space, so the separator cannot be mistaken for part
// of one.
export function logbookSliceId(listId: ListId, month: LogbookMonth): string {
  return `${listId}${SEPARATOR}${month}`
}

// The months a list has logged tasks in, newest first.
export function logbookMonths(
  sliceIds: readonly string[],
  listId: ListId,
): LogbookMonth[] {
  const prefix = logbookSliceId(listId, "")
  return sliceIds
    .filter((sliceId) => sliceId.startsWith(prefix))
    .map((sliceId) => sliceId.slice(prefix.length))
    .sort()
    .reverse()
}

// "November 2026", in the user's own language.
export function logbookMonthLabel(month: LogbookMonth): string {
  const [year, monthNumber] = month.split("-").map(Number)
  return new Date(year ?? 0, (monthNumber ?? 1) - 1).toLocaleDateString(
    undefined,
    { month: "long", year: "numeric" },
  )
}
