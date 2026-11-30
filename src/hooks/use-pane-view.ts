import { useHasRow } from "../store/hooks"
import {
  isSameView,
  LEFT_PANE_ID,
  NEXT_LIST_ID,
  NEXT_VIEW,
  viewListId,
  type ListId,
  type PaneId,
  type PaneView,
} from "../store/schema"
import { useUiStore } from "../store/ui-store"
import { useOpenTodoId } from "./use-open-todo"

/*
 * What the two panes are showing, for the screen and the sidebar to read.
 * The stored views are resolved here, the way every stored id is, so nothing
 * ever has to clean them up:
 * - The left pane always shows something. With nothing stored, or a list
 *   that has been deleted, it shows Next.
 * - The right pane shows its view unless that is a list that no longer
 *   exists, or the one the left pane is already showing.
 */
export function usePaneViews(): {
  left: PaneView
  right: PaneView | undefined
} {
  const leftView = useUiStore((ui) => ui.leftView)
  const rightView = useUiStore((ui) => ui.rightView)
  // "" stands in for "no list": no row has that id, so the lookup misses.
  const hasLeftList = useHasRow("lists", viewListId(leftView) ?? "")
  const hasRightList = useHasRow("lists", viewListId(rightView) ?? "")

  const isLeftGone =
    leftView === undefined || (leftView.kind === "list" && !hasLeftList)
  const left = isLeftGone ? NEXT_VIEW : leftView
  const isRightGone = rightView?.kind === "list" && !hasRightList
  const right =
    isRightGone || isSameView(rightView, left) ? undefined : rightView
  return { left, right }
}

// Whether the right column is on screen: the right pane is switched on, or
// the task editor is up, which borrows the column either way.
export function useIsRightColumnOpen(): boolean {
  const isRightPaneOpen = useUiStore((ui) => ui.isRightPaneOpen)
  const openTodoId = useOpenTodoId()
  return isRightPaneOpen || openTodoId !== undefined
}

// The list a Logbook in `paneId` shows: the one in the other pane. The
// Logbook is only offered beside a list, so the fallback to Next is there
// only for the moment the pane beside it switches to something else.
export function useLogbookListId(paneId: PaneId): ListId {
  const { left, right } = usePaneViews()
  const beside = paneId === LEFT_PANE_ID ? right : left
  return viewListId(beside) ?? NEXT_LIST_ID
}
