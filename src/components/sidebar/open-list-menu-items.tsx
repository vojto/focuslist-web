import { useDb } from "../../store/hooks"
import { openInPane } from "../../store/operations/panes"
import {
  LEFT_PANE_ID,
  listView,
  RIGHT_PANE_ID,
  type ListId,
} from "../../store/schema"
import { ContextMenuItem } from "../../ui/context-menu"

/*
 * The two ways to put a list on screen, as the top of a sidebar row's
 * right-click menu. Shared by the Today row and the project rows so both
 * offer the same words in the same order.
 */
export default function OpenListMenuItems({ listId }: { listId: ListId }) {
  const db = useDb()

  return (
    <>
      <ContextMenuItem
        onClick={() => {
          openInPane(db, LEFT_PANE_ID, listView(listId))
        }}
      >
        Open
      </ContextMenuItem>
      <ContextMenuItem
        onClick={() => {
          openInPane(db, RIGHT_PANE_ID, listView(listId))
        }}
      >
        Open in Secondary Pane
      </ContextMenuItem>
    </>
  )
}
