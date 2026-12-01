import { useHasRow } from "../store/hooks"
import {
  isSameView,
  LEFT_PANE_ID,
  LOGBOOK_VIEW,
  BACKLOG_VIEW,
  ICEBOX_VIEW,
  TODAY_VIEW,
  viewListId,
  type ListId,
  type PaneId,
  type PaneView,
} from "../store/schema"
import { useUiStore } from "../store/ui-store"

/*
 * What the two panes are showing, for the screen to read. The stored views
 * are resolved here, the way every stored id is, so nothing ever has to
 * clean them up. Both panes always show something: with nothing stored on
 * the left (a fresh app, a deleted project) it is the Dashboard, and with
 * nothing on the right it is what the sidebar would put beside the left.
 */
export function usePaneViews(): { left: PaneView; right: PaneView } {
  const leftView = useUiStore((ui) => ui.leftView)
  const rightView = useUiStore((ui) => ui.rightView)
  // "" stands in for "no list": no row has that id, so the lookup misses.
  const hasLeftList = useHasRow("lists", viewListId(leftView) ?? "")
  const hasRightList = useHasRow("lists", viewListId(rightView) ?? "")

  const left = leftView?.kind === "list" && !hasLeftList ? undefined : leftView
  const right =
    rightView?.kind === "list" && !hasRightList ? undefined : rightView

  // Nothing on the left (a fresh app, a deleted project): Today.
  if (left === undefined) {
    return { left: TODAY_VIEW, right: BACKLOG_VIEW }
  }
  return { left, right: right ?? companionView(left) }
}

// What goes beside a view on the left, as the sidebar opens them: the
// Backlog beside Today, the Icebox beside the Backlog, the Logbook beside
// anything else.
function companionView(left: PaneView): PaneView {
  if (isSameView(left, TODAY_VIEW)) {
    return BACKLOG_VIEW
  }
  return isSameView(left, BACKLOG_VIEW) ? ICEBOX_VIEW : LOGBOOK_VIEW
}

// The list a Logbook in `paneId` shows: the one in the other pane, or none
// (the Logbook of everything) when that pane shows no list.
export function useLogbookListId(paneId: PaneId): ListId | undefined {
  const { left, right } = usePaneViews()
  return viewListId(paneId === LEFT_PANE_ID ? right : left)
}

// Whether there is anywhere to go back or forward to, for the buttons.
export function useHistory() {
  const canGoBack = useUiStore((ui) => ui.history.back.length > 0)
  const canGoForward = useUiStore((ui) => ui.history.forward.length > 0)
  return { canGoBack, canGoForward }
}
