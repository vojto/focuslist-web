import { useLogbookListId } from "../../hooks/use-pane-view"
import { useCell, useSliceIds, useSliceRowIds } from "@focuslist/core/hooks"
import {
  ALL_LISTS,
  logbookMonthLabel,
  logbookMonths,
  logbookSliceId,
  type LogbookMonth,
} from "@focuslist/core/logbook"
import type { ListId, PaneId } from "@focuslist/core/schema"
import BottomBar from "../../ui/bottom-bar"
import { ContextMenu, ContextMenuItem } from "../../ui/context-menu"
import {
  displayName,
  PROJECT_PLACEHOLDER_NAME,
} from "@focuslist/core/display-name"
import TaskRowCard from "../task-list/task-row-card"
import PaneTopBar, { PaneTitle } from "./pane-top-bar"

/*
 * The Logbook: the logged tasks of the list in the other pane, or of every
 * list when the other pane shows none, grouped by the month they were
 * completed in, newest first. It names no list of its own, so it follows
 * whatever the other pane shows. A task gets here through "Log
 * Completed" in a list's bottom bar. The rows are the same cards a list
 * draws, without selection or dragging; unchecking one puts the task back
 * where it was in its list (see toggleTodoCompletion).
 */
export default function LogbookPane({
  onClose,
  paneId,
}: {
  // Given only to a pane that can be closed, which adds the menu item.
  onClose?: () => void
  paneId: PaneId
}) {
  const listId = useLogbookListId(paneId)
  const scope = listId ?? ALL_LISTS
  const name = useCell("lists", listId ?? "", "name")
  const listName =
    listId === undefined
      ? "All Lists"
      : displayName(name, PROJECT_PLACEHOLDER_NAME).text
  // Only months with a logged task have a slice, so there is never an empty
  // group to leave out.
  const months = logbookMonths(useSliceIds("loggedByListAndMonth"), scope)

  const content = (
    <div className="flex min-h-0 flex-1 flex-col overflow-y-auto px-5 pb-8 pt-4">
      {months.length === 0 ? (
        <p className="m-auto text-sm text-neutral-400">No Logged Tasks</p>
      ) : (
        months.map((month) => (
          <LogbookMonthGroup key={month} month={month} scope={scope} />
        ))
      )}
    </div>
  )

  return (
    <section className="flex h-full min-h-0 min-w-0 flex-col bg-white">
      <PaneTopBar onClose={onClose}>
        <PaneTitle>
          Logbook
          <span className="font-normal text-neutral-400">{listName}</span>
        </PaneTitle>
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

// One month of the Logbook: its name, then the tasks completed in it.
// `scope` is a list id, or ALL_LISTS.
function LogbookMonthGroup({
  month,
  scope,
}: {
  month: LogbookMonth
  scope: ListId
}) {
  const todoIds = useSliceRowIds(
    "loggedByListAndMonth",
    logbookSliceId(scope, month),
  )
  const label = logbookMonthLabel(month)

  return (
    <section className="mb-6">
      {/* px-3 matches the task card's own padding, so the month lines up
          with the checkboxes below it. */}
      <h2 className="mb-1 px-3 text-xs font-semibold text-neutral-500">
        {label}
      </h2>
      <ul aria-label={label}>
        {todoIds.map((todoId) => (
          <li key={todoId}>
            <TaskRowCard todoId={todoId} />
          </li>
        ))}
      </ul>
    </section>
  )
}
