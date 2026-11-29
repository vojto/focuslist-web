import { usePaneViews } from "../../hooks/use-pane-view"
import { useCell, useSliceRowIds } from "../../store/hooks"
import type { PaneId } from "../../store/schema"
import BottomBar from "../../ui/bottom-bar"
import { ContextMenu, ContextMenuItem } from "../../ui/context-menu"
import { displayName, PROJECT_PLACEHOLDER_NAME } from "../../ui/display-name"
import TaskRowCard from "../task-list/task-row-card"
import PaneTopBar, { PaneTitle } from "./pane-top-bar"

/*
 * The Logbook: the logged tasks of the list in the left pane, newest first.
 * It names no list of its own; picking another list closes the right pane
 * (see operations/panes.ts), so it is always opened for the list on screen.
 * A task gets here through "Log Completed" in a list's
 * bottom bar. The rows are the same cards a list draws, without selection or
 * dragging; unchecking one puts the task back where it was in its list (see
 * toggleTodoCompletion).
 */
export default function LogbookPane({
  onClose,
  paneId,
}: {
  // Given only to a pane that can be closed, which adds the menu item.
  onClose?: () => void
  paneId: PaneId
}) {
  const listId = usePaneViews().left.listId
  const listName = displayName(
    useCell("lists", listId, "name"),
    PROJECT_PLACEHOLDER_NAME,
  ).text
  const todoIds = useSliceRowIds("loggedByList", listId)

  const content = (
    <div className="flex min-h-0 flex-1 flex-col overflow-y-auto px-5 pb-8 pt-4">
      {todoIds.length === 0 ? (
        <p className="m-auto text-sm text-neutral-400">No Logged Tasks</p>
      ) : (
        <ul aria-label={`${listName} Logbook`}>
          {todoIds.map((todoId) => (
            <li key={todoId}>
              <TaskRowCard todoId={todoId} />
            </li>
          ))}
        </ul>
      )}
    </div>
  )

  return (
    <section className="flex h-full min-h-0 min-w-0 flex-col bg-white">
      <PaneTopBar paneId={paneId}>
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
