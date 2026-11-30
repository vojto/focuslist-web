import { useHasRow } from "../store/hooks"
import {
  LEFT_PANE_ID,
  NEXT_LIST_ID,
  viewListId,
  type ListId,
  type PaneId,
  type PaneView,
} from "../store/schema"
import { useUiStore } from "../store/ui-store"

/*
 * What the two panes are showing, for the screen to read. The stored views
 * are resolved here, the way every stored id is, so nothing ever has to
 * clean them up. A pane shows nothing — and offers what it could show — when
 * its view is:
 * - a list that no longer exists,
 * - the Logbook with no list beside it (it is the Logbook of that list).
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

  const leftList =
    leftView?.kind === "list" && !hasLeftList ? undefined : leftView
  const rightList =
    rightView?.kind === "list" && !hasRightList ? undefined : rightView
  return {
    left: withoutStrandedLogbook(leftList, rightList),
    right: withoutStrandedLogbook(rightList, leftList),
  }
}

function withoutStrandedLogbook(
  view: PaneView | undefined,
  beside: PaneView | undefined,
): PaneView | undefined {
  return view?.kind === "logbook" && beside?.kind !== "list" ? undefined : view
}

// The list a Logbook in `paneId` shows: the one in the other pane.
// usePaneViews never draws a Logbook without a list beside it, so the
// fallback to Next is only there to keep the type whole.
export function useLogbookListId(paneId: PaneId): ListId {
  const { left, right } = usePaneViews()
  const beside = paneId === LEFT_PANE_ID ? right : left
  return viewListId(beside) ?? NEXT_LIST_ID
}

// Whether a pane has anywhere to go back or forward to, for its buttons.
export function usePaneHistory(paneId: PaneId) {
  const key = paneId === LEFT_PANE_ID ? "leftHistory" : "rightHistory"
  const canGoBack = useUiStore((ui) => ui[key].back.length > 0)
  const canGoForward = useUiStore((ui) => ui[key].forward.length > 0)
  return { canGoBack, canGoForward }
}
