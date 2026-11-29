import type { Db } from "../hooks"
import {
  isSameView,
  LEFT_PANE_ID,
  listView,
  RIGHT_PANE_ID,
  TODAY_LIST_ID,
  TODAY_VIEW,
  type PaneId,
  type PaneView,
} from "../schema"
import { closeView, openView, showRightPaneEmpty, uiState } from "../ui-store"
import { commitEditor } from "./editor"

/*
 * Opening and closing what the two panes show, for the sidebar, the pane
 * menus and the right pane's toggle button. ui-store.ts holds the two views;
 * this module owns the rules:
 * - The task editor sits over the right pane, so changing what that pane
 *   shows first ends the editor, keeping what was typed, rather than
 *   changing a pane you cannot see.
 * - Switching the left pane to another list closes the right pane. What was
 *   beside the old list (its Logbook, a task being edited) does not carry
 *   over to the new one.
 */
export function openInPane(db: Db, paneId: PaneId, view: PaneView) {
  if (paneId === RIGHT_PANE_ID) {
    commitEditor(db)
  } else if (!isSameView(uiState().leftView, view)) {
    closePane(db, RIGHT_PANE_ID)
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

// Closing the right pane hides it and forgets its view, so showing it again
// starts from the list of things to open rather than jumping back to what
// was there. This is what the toggle button, "Close Pane" and a view's
// shortcut all do to make the right pane go away.
export function closePane(db: Db, paneId: PaneId) {
  if (paneId === RIGHT_PANE_ID) {
    commitEditor(db)
  }
  closeView(paneId)
}

// The toggle button and Cmd-Period: hide the right column when there is one
// (the pane, or the task editor borrowing its place), show the pane empty
// when there is not.
export function toggleRightPane(db: Db) {
  const { isRightPaneOpen, openTodoId } = uiState()
  if (isRightPaneOpen || openTodoId !== undefined) {
    closePane(db, RIGHT_PANE_ID)
  } else {
    showRightPaneEmpty()
  }
}

// What a right pane option does, from its shortcut or its row in the empty
// pane: show the view in the right pane, or close the pane when that view is
// already what is on screen there. A view hidden under the task editor is
// not on screen, so this shows it. A view the left pane is showing is on
// screen already and stays where it is.
export function toggleInRightPane(db: Db, view: PaneView) {
  const { isRightPaneOpen, leftView, openTodoId, rightView } = uiState()
  if (isSameView(leftView ?? TODAY_VIEW, view)) {
    return
  }
  const isShowing =
    isRightPaneOpen && openTodoId === undefined && isSameView(rightView, view)
  if (isShowing) {
    closePane(db, RIGHT_PANE_ID)
  } else {
    openInPane(db, RIGHT_PANE_ID, view)
  }
}
