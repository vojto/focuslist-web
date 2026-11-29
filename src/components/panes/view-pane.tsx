import type { PaneId, PaneView } from "../../store/schema"
import TaskListPane from "./task-list-pane"

/*
 * Draws whatever a pane is showing. This is the one place that turns a kind
 * of view into a component, so a new kind (a list's finished tasks, snoozed
 * tasks) is a new case here and the screen never has to know about it.
 * `onClose` is passed only for a pane that can be closed.
 */
export default function ViewPane({
  onClose,
  paneId,
  view,
}: {
  onClose?: () => void
  paneId: PaneId
  view: PaneView
}) {
  // One kind so far, so there is nothing to choose between yet. The second
  // kind turns this into a switch on view.kind.
  return <TaskListPane listId={view.listId} onClose={onClose} paneId={paneId} />
}
