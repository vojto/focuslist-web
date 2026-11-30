import { useHasRow } from "../store/hooks"
import {
  LEFT_PANE_ID,
  viewListId,
  type ListId,
  type PaneId,
  type PaneView,
} from "../store/schema"
import { useUiStore } from "../store/ui-store"

/*
 * What the two panes are showing, for the screen to read. The stored views
 * are resolved here, the way every stored id is, so nothing ever has to
 * clean them up: a pane whose view is a list that no longer exists shows
 * nothing, and offers what it could show.
 */
export function usePaneViews(): {
  left: PaneView | undefined
  right: PaneView | undefined
} {
  const leftView = useUiStore((ui) => ui.leftView)
  const rightView = useUiStore((ui) => ui.rightView)
  // "" stands in for "no list": no row has that id, so the lookup misses.
  const hasLeftList = useHasRow("lists", viewListId(leftView) ?? "")
  const hasRightList = useHasRow("lists", viewListId(rightView) ?? "")

  return {
    left: leftView?.kind === "list" && !hasLeftList ? undefined : leftView,
    right: rightView?.kind === "list" && !hasRightList ? undefined : rightView,
  }
}

// The list a Logbook in `paneId` shows: the one in the other pane, or none
// (the Logbook of everything) when that pane shows no list.
export function useLogbookListId(paneId: PaneId): ListId | undefined {
  const { left, right } = usePaneViews()
  return viewListId(paneId === LEFT_PANE_ID ? right : left)
}

// Whether a pane has anywhere to go back or forward to, for its buttons.
export function usePaneHistory(paneId: PaneId) {
  const key = paneId === LEFT_PANE_ID ? "leftHistory" : "rightHistory"
  const canGoBack = useUiStore((ui) => ui[key].back.length > 0)
  const canGoForward = useUiStore((ui) => ui[key].forward.length > 0)
  return { canGoBack, canGoForward }
}
