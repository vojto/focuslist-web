import type { Db } from "../hooks"
import {
  LEFT_PANE_ID,
  listView,
  RIGHT_PANE_ID,
  TODAY_LIST_ID,
  type PaneId,
  type PaneView,
} from "../schema"
import { closeView, openView, setRightPaneOpen } from "../ui-store"
import { commitEditor } from "./editor"

/*
 * Opening and closing what the two panes show, for the sidebar, the pane
 * menus and the right pane's toggle button. ui-store.ts holds the two views; this module owns the one rule that
 * involves the document: the task editor sits over the right pane, so
 * changing what that pane shows first ends the editor, keeping what was
 * typed, rather than changing a pane you cannot see.
 */
export function openInPane(db: Db, paneId: PaneId, view: PaneView) {
  if (paneId === RIGHT_PANE_ID) {
    commitEditor(db)
  }
  openView(paneId, view)
}

// The lists by number, as the keyboard opens them: 0 is Today, and 1 to 9
// are the projects in sidebar order. A number with no project does nothing.
export function openListByNumber(db: Db, number: number) {
  const listId =
    number === 0
      ? TODAY_LIST_ID
      : db.indexes.getSliceRowIds("listsByKind", "project")[number - 1]
  if (listId !== undefined) {
    openInPane(db, LEFT_PANE_ID, listView(listId))
  }
}

export function closePane(db: Db, paneId: PaneId) {
  if (paneId === RIGHT_PANE_ID) {
    commitEditor(db)
  }
  closeView(paneId)
}

// The toggle button's two halves. Showing the right pane needs nothing from
// the document. Hiding it hides whatever the right column holds, so an open
// task editor ends first, keeping what was typed.
export function showRightPane() {
  setRightPaneOpen(true)
}

export function hideRightPane(db: Db) {
  commitEditor(db)
  setRightPaneOpen(false)
}
