import type { Db } from "../hooks"
import {
  LEFT_PANE_ID,
  listView,
  LOGBOOK_VIEW,
  NEXT_VIEW,
  RIGHT_PANE_ID,
  WEEK_VIEW,
  type ListId,
  type PaneId,
  type PaneView,
} from "../schema"
import { closeView, openView, stepView, uiState } from "../ui-store"
import { commitEditor } from "./editor"

/*
 * Opening and closing what the two panes show, for the sidebar,
 * the panes' close buttons and the keyboard. ui-store.ts holds the two
 * views; this module owns the rules:
 * - Either pane can show any view. A sidebar click opens in the left one;
 *   a closed pane is an empty grey area.
 * - The task editor sits over the right pane, so changing what that pane
 *   shows first ends the editor, keeping what was typed, rather than
 *   changing a pane you cannot see.
 * - Each pane keeps its own history, like a browser tab: opening and
 *   closing are steps, and goBack / goForward walk them.
 */
export function openInPane(db: Db, paneId: PaneId, view: PaneView) {
  leavePane(db, paneId)
  openView(paneId, view)
}

// The editor sits over the right pane: whatever changes what that pane
// shows ends it first, keeping what was typed.
function leavePane(db: Db, paneId: PaneId) {
  if (paneId === RIGHT_PANE_ID) {
    commitEditor(db)
  }
}

// A pane's back and forward buttons, and Cmd-[ / Cmd-] for the active pane.
export function goBack(db: Db, paneId: PaneId) {
  leavePane(db, paneId)
  stepView(paneId, "back")
}

export function goForward(db: Db, paneId: PaneId) {
  leavePane(db, paneId)
  stepView(paneId, "forward")
}

export function activePaneId(): PaneId {
  return uiState().activePaneId ?? LEFT_PANE_ID
}

// Where a shortcut opens a view: the pane last clicked in, selected in or
// opened into, or the left one before there is such a pane.
export function openInActivePane(db: Db, view: PaneView) {
  openInPane(db, activePaneId(), view)
}

// The sidebar's two kinds of row fill both panes at once. The right pane
// goes first so the left one, opened last, ends up the active pane.

// The Dashboard: Next on the left, This Week on the right.
export function openDashboard(db: Db) {
  openInPane(db, RIGHT_PANE_ID, WEEK_VIEW)
  openInPane(db, LEFT_PANE_ID, NEXT_VIEW)
}

// A project on the left and, on the right, the Logbook, which shows the
// list in the other pane: this project's own.
export function openProject(db: Db, listId: ListId) {
  openInPane(db, RIGHT_PANE_ID, LOGBOOK_VIEW)
  openInPane(db, LEFT_PANE_ID, listView(listId))
}

// The projects by number, as the keyboard opens them: 1 to 9 in order, the
// same as clicking the row. A number with no project does nothing.
export function openProjectByNumber(db: Db, number: number) {
  const listId = db.indexes.getSliceRowIds("listsByKind", "project")[number - 1]
  if (listId !== undefined) {
    openProject(db, listId)
  }
}

// Empties a pane, leaving a grey area.
export function closePane(db: Db, paneId: PaneId) {
  leavePane(db, paneId)
  closeView(paneId)
}
