import type { ReactNode } from "react"
import type { PaneId, PaneView } from "@focuslist/core/schema"
import LogbookPane from "./logbook-pane"
import TaskListPane from "./task-list-pane"
import WeekPane from "./week-pane"

/*
 * Draws whatever a pane is showing. This is the one place that turns a kind
 * of view into a component, so a new kind (snoozed tasks) is a new case here
 * and the screen never has to know about it. `onClose` is passed only for a
 * pane that can be closed.
 */
export default function ViewPane({
  onClose,
  paneId,
  title,
  view,
}: {
  onClose?: () => void
  paneId: PaneId
  // Stands in for the pane's own title in its toolbar (the switch beside
  // Today). Only the list and week panes take one.
  title?: ReactNode
  view: PaneView
}) {
  switch (view.kind) {
    case "list":
      return (
        <TaskListPane
          listId={view.listId}
          onClose={onClose}
          paneId={paneId}
          title={title}
        />
      )
    case "logbook":
      return <LogbookPane onClose={onClose} paneId={paneId} />
    case "week":
      return <WeekPane onClose={onClose} title={title} />
  }
}
