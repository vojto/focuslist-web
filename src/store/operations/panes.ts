import type { Db } from "../hooks"
import { RIGHT_PANE_ID, type PaneId, type PaneView } from "../schema"
import { closeView, openView } from "../ui-store"
import { commitEditor } from "./editor"

/*
 * Opening and closing what the two panes show, for the sidebar and the pane
 * menus. ui-store.ts holds the two views; this module owns the one rule that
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

export function closePane(db: Db, paneId: PaneId) {
  if (paneId === RIGHT_PANE_ID) {
    commitEditor(db)
  }
  closeView(paneId)
}
