import type { Db } from "../hooks"
import {
  BACKLOG_VIEW,
  ICEBOX_VIEW,
  LEFT_PANE_ID,
  listView,
  LOGBOOK_VIEW,
  TODAY_VIEW,
  type ListId,
} from "../schema"
import { openViews, stepView } from "../ui-store"
import { commitEditor } from "./editor"

/*
 * What the two panes show, for the sidebar and the keyboard. ui-store.ts
 * holds the two views; this module owns the rules:
 * - The panes move together. Every opening fills both: Today beside the
 *   Backlog, the Backlog beside the Icebox, a project beside its own
 *   Logbook. Neither pane can be closed or opened on its own (for now).
 * - The task editor sits over the right pane, so changing what the panes
 *   show first ends the editor, keeping what was typed, rather than
 *   changing a pane you cannot see.
 * - The app keeps one history of both panes, like a browser: each opening
 *   is a step, and goBack / goForward walk them.
 *
 * Every opening leaves the left pane active.
 */

// What to plan today from: Today on the left, the Backlog on the right.
export function openToday(db: Db) {
  commitEditor(db)
  openViews({ left: TODAY_VIEW, right: BACKLOG_VIEW }, LEFT_PANE_ID)
}

// The queue, with what is set aside beside it: the Backlog on the left,
// the Icebox on the right.
export function openBacklog(db: Db) {
  commitEditor(db)
  openViews({ left: BACKLOG_VIEW, right: ICEBOX_VIEW }, LEFT_PANE_ID)
}

// This Week is hidden for now (panes/week-pane.tsx is kept). It was opened
// as the Dashboard, beside what was then Next:
//
// export function openDashboard(db: Db) {
//   commitEditor(db)
//   openViews({ left: NEXT_VIEW, right: WEEK_VIEW }, LEFT_PANE_ID)
// }

// A project on the left and, on the right, the Logbook, which shows the
// list in the other pane: this project's own.
export function openProject(db: Db, listId: ListId) {
  commitEditor(db)
  openViews({ left: listView(listId), right: LOGBOOK_VIEW }, LEFT_PANE_ID)
}

// The projects by number, as the keyboard opens them: 1 to 9 in order, the
// same as clicking the row. A number with no project does nothing.
export function openProjectByNumber(db: Db, number: number) {
  const listId = db.indexes.getSliceRowIds("listsByKind", "project")[number - 1]
  if (listId !== undefined) {
    openProject(db, listId)
  }
}

// The sidebar's back and forward buttons, and Cmd-[ / Cmd-].
export function goBack(db: Db) {
  commitEditor(db)
  stepView("back")
}

export function goForward(db: Db) {
  commitEditor(db)
  stepView("forward")
}
