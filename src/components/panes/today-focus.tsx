import { useState } from "react"
import { dayKey } from "../../store/days"
import { useDb } from "../../store/hooks"
import { unplanTodo } from "../../store/operations/planning"
import type { TodoId } from "../../store/schema"
import { ContextMenu, ContextMenuItem } from "../../ui/context-menu"
import TaskRowCard from "../task-list/task-row-card"
import { useDaySlot, usePlannedBlock } from "./use-day-slot"

/*
 * Today's focus: the one task that matters most today, at the top of Today
 * as a blue block. It is the task planned for today (operations/planning.ts),
 * so it is off the list below while it is the focus. Set it with "Set as
 * Focus" on a row, or by dragging a task onto the slot; drag the block back
 * onto a list to put it back there.
 */
export default function TodayFocus() {
  // Read once when the pane opens, like the indexes read today at launch.
  const [today] = useState(() => dayKey(new Date()))
  const { isPreview, ref, shownId } = useDaySlot(today)

  return (
    <div className="px-5 pt-4">
      <h2 className="mb-1.5 px-3 text-xs font-semibold text-neutral-500">
        Focus
      </h2>
      <div ref={ref} className="flex min-h-11">
        {shownId === undefined ? (
          <p className="flex flex-1 items-center justify-center rounded-xl border border-dashed border-neutral-200 px-3 text-sm text-neutral-400">
            Drag a task here to make it today’s focus
          </p>
        ) : (
          <FocusTask isPreview={isPreview} key={shownId} todoId={shownId} />
        )}
      </div>
    </div>
  )
}

// The focus itself: the task's own row, checkbox and all, on a blue block.
// While a task is dragged over the slot it shows here a little fainter.
function FocusTask({
  isPreview,
  todoId,
}: {
  isPreview: boolean
  todoId: TodoId
}) {
  const db = useDb()
  const ref = usePlannedBlock(todoId, isPreview)

  const block = (
    <div
      ref={ref}
      className={`flex-1 touch-none rounded-xl border border-blue-200 bg-blue-100 py-1 data-[dnd-placeholder]:invisible ${
        isPreview ? "opacity-70" : ""
      }`}
      // Keeps the right-click from also reaching the pane behind, whose own
      // menu offers New task.
      onContextMenu={(event) => {
        event.stopPropagation()
      }}
    >
      <TaskRowCard todoId={todoId} />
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
        Remove Focus
      </ContextMenuItem>
    </ContextMenu>
  )
}
