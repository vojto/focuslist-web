/*
 * Days of the calendar, as This Week and task planning use them. A day is
 * stored as its local date, "2026-11-30": plain text that sorts by date and
 * names the same day wherever the document is read.
 */
export type DayKey = string

// Where a day's slot is on screen: today's focus at the top of Today
// (dropping there makes a task the focus), or a day of Weekly (dropping
// there schedules it). Today has a slot in both, side by side.
export type DaySlotPlace = "focus" | "week"
export const DAY_SLOT_PLACES: readonly DaySlotPlace[] = ["focus", "week"]

export function dayKey(date: Date): DayKey {
  const month = String(date.getMonth() + 1).padStart(2, "0")
  const day = String(date.getDate()).padStart(2, "0")
  return `${String(date.getFullYear())}-${month}-${day}`
}

// The seven days of the week `date` is in, starting on Monday.
export function weekDays(date: Date): Date[] {
  // getDay() counts from Sunday (0); this counts from Monday.
  const daysSinceMonday = (date.getDay() + 6) % 7
  return Array.from(
    { length: 7 },
    (_, index) =>
      new Date(
        date.getFullYear(),
        date.getMonth(),
        date.getDate() - daysSinceMonday + index,
      ),
  )
}
