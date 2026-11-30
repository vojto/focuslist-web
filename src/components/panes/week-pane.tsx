import { useState } from "react"
import type { PaneId } from "../../store/schema"
import BottomBar from "../../ui/bottom-bar"
import { ContextMenu, ContextMenuItem } from "../../ui/context-menu"
import PaneTopBar, { PaneTitle } from "./pane-top-bar"

/*
 * This Week: the seven days of the current week, Monday to Sunday, each with
 * its date. For now it only lists the days; nothing is planned onto them yet.
 * The days share the pane's height evenly, split by subtle lines. Today's
 * day is drawn darker so it is easy to find.
 */
export default function WeekPane({
  onClose,
  paneId,
}: {
  // Given only to a pane that can be closed, which adds the menu item.
  onClose?: () => void
  paneId: PaneId
}) {
  // Read once when the pane opens; reopening it after midnight moves it on.
  const [today] = useState(() => new Date())

  const content = (
    // Each day takes an equal share of the height, a subtle line between them.
    <ul className="flex min-h-0 flex-1 flex-col divide-y divide-neutral-100 overflow-y-auto px-5">
      {currentWeekDays(today).map((day) => (
        <WeekDay
          date={day}
          isToday={day.toDateString() === today.toDateString()}
          key={day.toDateString()}
        />
      ))}
    </ul>
  )

  return (
    <section className="flex h-full min-h-0 min-w-0 flex-col bg-white">
      <PaneTopBar onClose={onClose} paneId={paneId}>
        <PaneTitle>This Week</PaneTitle>
      </PaneTopBar>
      {onClose === undefined ? (
        content
      ) : (
        <ContextMenu trigger={content}>
          <ContextMenuItem onClick={onClose}>Close Pane</ContextMenuItem>
        </ContextMenu>
      )}
      <BottomBar />
    </section>
  )
}

// One day of the week: "Monday" and "Nov 30", in the user's own language.
function WeekDay({ date, isToday }: { date: Date; isToday: boolean }) {
  return (
    <li
      className={`flex min-h-16 flex-1 items-baseline gap-2 px-3 pt-3 text-xs font-semibold ${
        isToday ? "text-neutral-900" : "text-neutral-500"
      }`}
    >
      {date.toLocaleDateString(undefined, { weekday: "long" })}
      <span className="font-normal text-neutral-400">
        {date.toLocaleDateString(undefined, { day: "numeric", month: "short" })}
      </span>
    </li>
  )
}

// The seven days of the week `date` is in, starting on Monday.
function currentWeekDays(date: Date): Date[] {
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
