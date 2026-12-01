import { useHasRow } from "../store/hooks"
import {
  isSameView,
  LEFT_PANE_ID,
  LOGBOOK_VIEW,
  BACKLOG_VIEW,
  ICEBOX_VIEW,
  TODAY_VIEW,
  viewListId,
  WEEK_VIEW,
  type ListId,
  type PaneId,
  type PaneView,
} from "../store/schema"
import { useUiStore, type TodaySide } from "../store/ui-store"

/*
 * What the two panes are showing, for the screen to read. The stored views
 * are resolved here, the way every stored id is, so nothing ever has to
 * clean them up.
 *
 * While the panes move together (operations/panes.ts), only the left view
 * counts: the right pane always shows what the sidebar puts beside it. So a
 * layout saved by an older version (This Week on the right, say) can't
 * linger. The stored right view is still written, for when the panes come
 * apart again. With nothing stored on the left (a fresh app, a deleted
 * project) it is Today.
 */
export function usePaneViews(): { left: PaneView; right: PaneView } {
  const leftView = useUiStore((ui) => ui.leftView)
  const todaySide = useUiStore((ui) => ui.todaySide)
  // "" stands in for "no list": no row has that id, so the lookup misses.
  const hasLeftList = useHasRow("lists", viewListId(leftView) ?? "")

  const left =
    leftView === undefined ||
    leftView.kind === "week" ||
    (leftView.kind === "list" && !hasLeftList)
      ? TODAY_VIEW
      : leftView
  return { left, right: companionView(left, todaySide) }
}

// What goes beside a view on the left, as the sidebar opens them: the
// Backlog or This Week beside Today (whichever its switch says), the Icebox
// beside the Backlog, the Logbook beside anything else.
function companionView(left: PaneView, todaySide: TodaySide): PaneView {
  if (isSameView(left, TODAY_VIEW)) {
    return todaySide === "week" ? WEEK_VIEW : BACKLOG_VIEW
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
