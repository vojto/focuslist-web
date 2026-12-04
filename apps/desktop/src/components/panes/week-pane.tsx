import { useState, type ReactNode } from "react"
import { dayKey, weekDays, type DayKey } from "@focuslist/core/days"
import { useDb } from "@focuslist/core/hooks"
import {
  setFocusOnItsDay,
  unfocusTodo,
  unplanTodo,
} from "@focuslist/core/operations/planning"
import type { TodoId } from "@focuslist/core/schema"
import BottomBar from "../../ui/bottom-bar"
import { ContextMenu, ContextMenuItem } from "../../ui/context-menu"
import { WEEKLY_ICON } from "../../ui/fixed-lists"
import SfIcon from "../../ui/sf-icon"
import TaskRowCard from "../task-list/task-row-card"
import PaneTopBar, { PaneTitle } from "./pane-top-bar"
import { usePlannedBlock, useWeekDaySlot } from "./use-day-slot"

/*
 * Weekly, the sidebar's first row, with the Backlog beside it: the seven
 * days of the current week, Monday to Sunday, laid out like a list with a
 * section per day — the day's heading, then its focus (highlighted, with
 * a star), then the tasks scheduled for it. Days take only the room they
 * need, and the pane scrolls. Drag a task from a list onto a day to
 * schedule it there, and press its star to make it the day's focus; drag
 * one to another day or back onto a list (use-task-dnd.ts). While it
 * hovers over a day, the day already shows it as it will look. Open tasks
 * left on a day that has gone by go back to the Backlog at launch
 * (moveOverdueToBacklog).
 */
export default function WeekPane({
  // Given only to a pane that can be closed, which adds the menu item.
  onClose,
  // Replaces "Weekly" in the toolbar (see view-pane.tsx).
  title,
}: {
  onClose?: () => void
  title?: ReactNode
}) {
  // Read once when the pane opens; reopening it after midnight moves it on.
  const [today] = useState(() => new Date())
  const todayKey = dayKey(today)

  // No side padding here: each day pads itself, so a past day's grey runs
  // from edge to edge.
  const content = (
    <ul className="min-h-0 flex-1 divide-y divide-neutral-100 overflow-y-auto pb-8">
      {weekDays(today).map((day) => (
        <WeekDay date={day} key={dayKey(day)} todayKey={todayKey} />
      ))}
    </ul>
  )

  return (
    <section className="flex h-full min-h-0 min-w-0 flex-col bg-white">
      <PaneTopBar onClose={onClose}>
        {title ?? (
          <PaneTitle>
            <SfIcon
              className={`size-3.5 ${WEEKLY_ICON.className}`}
              name={WEEKLY_ICON.symbol}
            />
            Weekly
          </PaneTitle>
        )}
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

// One day: a heading like a list's section, "Monday Nov 30" in the user's
// own language, over the day's tasks. Today's date reads "Today" instead,
// which is what makes it easy to find, and days already gone sit on a
// faint grey. The whole day, heading and all, is the drop target
// (./use-day-slot.ts); it keeps some room under its tasks, a row's height
// when it has none, so there is always room to drop onto.
function WeekDay({ date, todayKey }: { date: Date; todayKey: DayKey }) {
  const key = dayKey(date)
  const { entries, ref } = useWeekDaySlot(key)
  const isToday = key === todayKey
  // Day keys sort by date, so comparing the text compares the days.
  const isPast = key < todayKey

  return (
    <li ref={ref} className={`px-5 py-2 ${isPast ? "bg-neutral-50" : ""}`}>
      <div className="flex cursor-default select-none items-baseline gap-2 px-3 pb-1 text-xs font-medium text-neutral-400">
        {date.toLocaleDateString(undefined, { weekday: "long" })}
        <span className="font-normal text-neutral-300">
          {isToday
            ? "Today"
            : date.toLocaleDateString(undefined, {
                day: "numeric",
                month: "short",
              })}
        </span>
      </div>
      <div className={entries.length > 0 ? "pb-6" : "min-h-9"}>
        {entries.map((entry) => (
          <PlannedTask
            isFocus={entry.isFocus}
            isPreview={entry.isPreview}
            key={entry.todoId}
            todoId={entry.todoId}
          />
        ))}
      </div>
    </li>
  )
}

// A task on a day: its own row, checkbox and all, highlighted if it is
// the day's focus. The preview during a drag looks the same, a little
// fainter. It drags (as a clone) to another day or back onto a list.
function PlannedTask({
  isFocus,
  isPreview,
  todoId,
}: {
  isFocus: boolean
  isPreview: boolean
  todoId: TodoId
}) {
  const db = useDb()
  const ref = usePlannedBlock("week", todoId, isPreview)

  function toggleFocus() {
    if (isFocus) {
      unfocusTodo(db, todoId)
    } else {
      setFocusOnItsDay(db, todoId)
    }
  }

  const row = (
    <div
      ref={ref}
      className={`touch-none data-[dnd-placeholder]:invisible ${
        isPreview ? "opacity-70" : ""
      }`}
      // Keeps the right-click from also reaching the pane behind.
      onContextMenu={(event) => {
        event.stopPropagation()
      }}
    >
      <TaskRowCard
        isFocus={isFocus}
        onToggleFocus={isPreview ? undefined : toggleFocus}
        todoId={todoId}
      />
    </div>
  )

  if (isPreview) {
    return row
  }
  return (
    <ContextMenu trigger={row}>
      <ContextMenuItem onClick={toggleFocus}>
        {isFocus ? "Remove Focus" : "Set as Focus"}
      </ContextMenuItem>
      <ContextMenuItem
        onClick={() => {
          unplanTodo(db, todoId)
        }}
      >
        Remove from Day
      </ContextMenuItem>
    </ContextMenu>
  )
}
