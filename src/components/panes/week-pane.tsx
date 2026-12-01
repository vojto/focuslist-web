import { useState, type ReactNode } from "react"
import { dayKey, weekDays } from "../../store/days"
import { useDb } from "../../store/hooks"
import { unplanTodo } from "../../store/operations/planning"
import type { TodoId } from "../../store/schema"
import BottomBar from "../../ui/bottom-bar"
import { ContextMenu, ContextMenuItem } from "../../ui/context-menu"
import TaskRowCard from "../task-list/task-row-card"
import PaneTopBar, { PaneTitle } from "./pane-top-bar"
import { useDaySlot, usePlannedBlock } from "./use-day-slot"

/*
 * Shown beside Today when its switch says so (./today-side-switch.tsx).
 *
 * Weekly: the seven days of the current week, Monday to Sunday, laid out
 * like a list with a section per day — the day's heading, then the task
 * planned for it, drawn as Today's focus is (highlighted, with a star) but
 * with no room around it, since a week has to fit. Days take only the room
 * they need, and the pane scrolls. Drag a task from a list onto a day to
 * plan it there, or drag a planned one to another day or back onto a list
 * (use-task-dnd.ts); while it hovers over a day, the day already shows it
 * as it will look.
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

  const content = (
    <ul className="min-h-0 flex-1 divide-y divide-neutral-100 overflow-y-auto px-5 pb-8 pt-2">
      {weekDays(today).map((day) => (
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
      <PaneTopBar onClose={onClose}>
        {title ?? <PaneTitle>Weekly</PaneTitle>}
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
// own language, over the day's task. Today's date reads "Today" instead,
// which is what makes it easy to find. The whole day, heading and all, is
// the drop target (./use-day-slot.ts); an empty one keeps a row's height
// under its heading, so there is room to drop onto.
function WeekDay({ date, isToday }: { date: Date; isToday: boolean }) {
  const { isPreview, ref, shownId } = useDaySlot("week", dayKey(date))

  return (
    <li ref={ref} className="py-2">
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
      <div className="min-h-9">
        {shownId !== undefined && (
          <PlannedTask isPreview={isPreview} key={shownId} todoId={shownId} />
        )}
      </div>
    </li>
  )
}

// A task planned for a day: its own row, checkbox and all, highlighted as
// Today's focus is. The preview during a drag looks the same, a little
// fainter. It drags (as a clone) to another day or back onto a list.
function PlannedTask({
  isPreview,
  todoId,
}: {
  isPreview: boolean
  todoId: TodoId
}) {
  const db = useDb()
  const ref = usePlannedBlock("week", todoId, isPreview)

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
      <TaskRowCard isFocus todoId={todoId} />
    </div>
  )

  if (isPreview) {
    return row
  }
  return (
    <ContextMenu trigger={row}>
      <ContextMenuItem
        onClick={() => {
          unplanTodo(db, todoId)
        }}
      >
        Remove Focus
      </ContextMenuItem>
    </ContextMenu>
  )
}
