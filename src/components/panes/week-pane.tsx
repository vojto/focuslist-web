import { useState, type ReactNode } from "react"
import { dayKey, weekDays, type DayKey } from "../../store/days"
import { useCell, useDb } from "../../store/hooks"
import { unplanTodo } from "../../store/operations/planning"
import type { TodoId } from "../../store/schema"
import BottomBar from "../../ui/bottom-bar"
import { ContextMenu, ContextMenuItem } from "../../ui/context-menu"
import { displayName, TODO_PLACEHOLDER_TITLE } from "../../ui/display-name"
import PaneTopBar, { PaneTitle } from "./pane-top-bar"
import { useDaySlot, usePlannedBlock } from "./use-day-slot"

/*
 * Shown beside Today when its switch says so (./today-side-switch.tsx).
 *
 * This Week: the seven days of the current week, Monday to Sunday. Each day
 * is a label and, below it, a slot for the one task planned that day, drawn
 * as a blue block filling the slot. Drag a task from a list onto a day to
 * plan it there, or drag a block to another day or back onto a list
 * (use-task-dnd.ts); while it hovers over a day, the day already shows it
 * as it will look. The days share the pane's height evenly, split by subtle
 * lines. Today's label is drawn darker so it is easy to find.
 */
export default function WeekPane({
  // Given only to a pane that can be closed, which adds the menu item.
  onClose,
  // Replaces "This Week" in the toolbar (see view-pane.tsx).
  title,
}: {
  onClose?: () => void
  title?: ReactNode
}) {
  // Read once when the pane opens; reopening it after midnight moves it on.
  const [today] = useState(() => new Date())

  const content = (
    <ul className="flex min-h-0 flex-1 flex-col divide-y divide-neutral-100 overflow-y-auto px-5">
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
        {title ?? <PaneTitle>This Week</PaneTitle>}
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

// One day: "Monday Nov 30", in the user's own language, over its slot.
function WeekDay({ date, isToday }: { date: Date; isToday: boolean }) {
  return (
    <li className="flex min-h-20 flex-1 flex-col py-2">
      <div
        className={`flex items-baseline gap-2 px-3 text-xs font-semibold ${
          isToday ? "text-neutral-900" : "text-neutral-500"
        }`}
      >
        {date.toLocaleDateString(undefined, { weekday: "long" })}
        <span className="font-normal text-neutral-400">
          {date.toLocaleDateString(undefined, {
            day: "numeric",
            month: "short",
          })}
        </span>
      </div>
      <DaySlot day={dayKey(date)} />
    </li>
  )
}

// The space under a day's label, where its task goes (./use-day-slot.ts).
function DaySlot({ day }: { day: DayKey }) {
  const { isPreview, ref, shownId } = useDaySlot("week", day)

  return (
    <div ref={ref} className="mt-2 flex min-h-0 flex-1">
      {shownId !== undefined && (
        <PlannedTask isPreview={isPreview} key={shownId} todoId={shownId} />
      )}
    </div>
  )
}

// A task planned for a day: a blue block filling the slot, its title in the
// middle. The preview during a drag looks the same, a little fainter. It
// drags (as a clone) to another day or back onto a list.
function PlannedTask({
  isPreview,
  todoId,
}: {
  isPreview: boolean
  todoId: TodoId
}) {
  const db = useDb()
  const ref = usePlannedBlock("week", todoId, isPreview)
  const { isPlaceholder, text } = displayName(
    useCell("todos", todoId, "title"),
    TODO_PLACEHOLDER_TITLE,
  )

  const block = (
    <div
      ref={ref}
      className={`flex flex-1 cursor-default touch-none select-none items-center justify-center rounded-xl border border-blue-200 bg-blue-100 px-3 text-center text-sm font-medium ${
        isPlaceholder ? "text-blue-400" : "text-blue-900"
      } ${isPreview ? "opacity-70" : ""} data-[dnd-placeholder]:invisible`}
    >
      {text}
    </div>
  )

  if (isPreview) {
    return block
  }
  return (
    <ContextMenu trigger={block}>
      <ContextMenuItem
        onClick={() => {
          unplanTodo(db, todoId)
        }}
      >
        Remove from This Week
      </ContextMenuItem>
    </ContextMenu>
  )
}
