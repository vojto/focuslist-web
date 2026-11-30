import type { Db } from "../hooks"
import {
  LEFT_PANE_ID,
  listView,
  RIGHT_PANE_ID,
  type PaneId,
  type PaneView,
} from "../schema"
import { closeView, openView, stepView, uiState } from "../ui-store"
import { commitEditor } from "./editor"

/*
 * Opening and closing what the two panes show, for the empty panes' menus,
 * the panes' close buttons and the keyboard. ui-store.ts holds the two
 * views; this module owns the rules:
 * - The two panes are equals: either can show any view, and a closed pane
 *   offers what it could show.
 * - The task editor sits over the right pane, so changing what that pane
 *   shows first ends the editor, keeping what was typed, rather than
 *   changing a pane you cannot see.
 * - Each pane keeps its own history, like a browser tab: opening and
 *   closing are steps, and goBack / goForward walk them.
 * - The Logbook is the Logbook of the list beside it, so it opens only next
 *   to a list (canOpenBeside).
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
// opened into, or the left one before there is such a pane. Nothing happens
// when the view cannot open there.
export function openInActivePane(db: Db, view: PaneView) {
  const { leftView, rightView } = uiState()
  const paneId = activePaneId()
  const beside = paneId === LEFT_PANE_ID ? rightView : leftView
  if (canOpenBeside(view, beside)) {
    openInPane(db, paneId, view)
  }
}

// The lists by number, as the keyboard opens them: 1 to 9 are the projects
// in order. A number with no project does nothing.
export function openListByNumber(db: Db, number: number) {
  const listId = db.indexes.getSliceRowIds("listsByKind", "project")[number - 1]
  if (listId !== undefined) {
    openInActivePane(db, listView(listId))
  }
}

// Empties a pane, which then offers what it could show.
export function closePane(db: Db, paneId: PaneId) {
  leavePane(db, paneId)
  closeView(paneId)
}

// Whether a view can open in a pane beside the one another pane shows. The
// Logbook is the Logbook of the list beside it, so it needs a list there.
// An empty pane's menu and the keyboard both ask this.
export function canOpenBeside(
  view: PaneView,
  beside: PaneView | undefined,
): boolean {
  return view.kind !== "logbook" || beside?.kind === "list"
}
