import { useDb } from "../../store/hooks"
import { openInPane } from "../../store/operations/panes"
import { LEFT_PANE_ID, RIGHT_PANE_ID, type PaneView } from "../../store/schema"
import { ContextMenuItem } from "../../ui/context-menu"

/*
 * The two ways to put a view on screen, as the top of a sidebar row's
 * right-click menu. Shared by every sidebar row so all of them offer the
 * same words in the same order.
 */
export default function OpenViewMenuItems({ view }: { view: PaneView }) {
  const db = useDb()

  return (
    <>
      <ContextMenuItem
        onClick={() => {
          openInPane(db, LEFT_PANE_ID, view)
        }}
      >
        Open
      </ContextMenuItem>
      <ContextMenuItem
        onClick={() => {
          openInPane(db, RIGHT_PANE_ID, view)
        }}
      >
        Open in Secondary Pane
      </ContextMenuItem>
    </>
  )
}
