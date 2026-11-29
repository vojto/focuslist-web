import { useHasRow } from "../store/hooks"
import {
  isSameView,
  listView,
  TODAY_LIST_ID,
  type PaneView,
} from "../store/schema"
import { useUiStore } from "../store/ui-store"
import { useOpenTodoId } from "./use-open-todo"

const TODAY_VIEW = listView(TODAY_LIST_ID)

/*
 * What the two panes are showing, for the screen and the sidebar to read.
 * The stored views are resolved here, the way every stored id is, so nothing
 * ever has to clean them up:
 * - The left pane always shows something. With nothing stored, or a list
 *   that has been deleted, it shows Today.
 * - The right pane shows its view only if that list still exists and the
 *   left pane is not already showing it.
 */
export function usePaneViews(): {
  left: PaneView
  right: PaneView | undefined
} {
  const leftView = useUiStore((ui) => ui.leftView)
  const rightView = useUiStore((ui) => ui.rightView)
  // "" stands in for "no list": no row has that id, so the lookup misses.
  const hasLeftList = useHasRow("lists", leftView?.listId ?? "")
  const hasRightList = useHasRow("lists", rightView?.listId ?? "")

  const left = leftView !== undefined && hasLeftList ? leftView : TODAY_VIEW
  const right =
    hasRightList && !isSameView(rightView, left) ? rightView : undefined
  return { left, right }
}

// Whether the right column is on screen: the right pane is switched on, or
// the task editor is up, which borrows the column either way.
export function useIsRightColumnOpen(): boolean {
  const isRightPaneOpen = useUiStore((ui) => ui.isRightPaneOpen)
  const openTodoId = useOpenTodoId()
  return isRightPaneOpen || openTodoId !== undefined
}
