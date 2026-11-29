import { useHasRow } from "../store/hooks"
import {
  isSameView,
  listView,
  TODAY_LIST_ID,
  viewListId,
  type ListView,
  type PaneView,
} from "../store/schema"
import { useUiStore } from "../store/ui-store"
import { useOpenTodoId } from "./use-open-todo"

const TODAY_VIEW = listView(TODAY_LIST_ID)

/*
 * What the two panes are showing, for the screen and the sidebar to read.
 * The stored views are resolved here, the way every stored id is, so nothing
 * ever has to clean them up:
 * - The left pane always shows a list. With nothing stored, or a list that
 *   has been deleted, it shows Today.
 * - The right pane shows its view unless that is a list that no longer
 *   exists, or the one the left pane is already showing.
 */
export function usePaneViews(): {
  left: ListView
  right: PaneView | undefined
} {
  const leftView = useUiStore((ui) => ui.leftView)
  const rightView = useUiStore((ui) => ui.rightView)
  // "" stands in for "no list": no row has that id, so the lookup misses.
  const hasLeftList = useHasRow("lists", viewListId(leftView) ?? "")
  const hasRightList = useHasRow("lists", viewListId(rightView) ?? "")

  const left = leftView?.kind === "list" && hasLeftList ? leftView : TODAY_VIEW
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
