import { useDb } from "../../store/hooks"
import { openInPane } from "../../store/operations/panes"
import { RIGHT_PANE_ID, type PaneView } from "../../store/schema"
import { ContextMenuItem } from "../../ui/context-menu"

/*
 * The top of every sidebar row's right-click menu. A click opens the row in
 * the left pane; this is the way to put it in the right one instead.
 */
export default function OpenInRightPaneItem({ view }: { view: PaneView }) {
  const db = useDb()

  return (
    <ContextMenuItem
      onClick={() => {
        openInPane(db, RIGHT_PANE_ID, view)
      }}
    >
      Open in Right Pane
    </ContextMenuItem>
  )
}
