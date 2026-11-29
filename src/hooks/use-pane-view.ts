import { useHasRow } from "../store/hooks"
import {
  LEFT_PANE_ID,
  type ListId,
  type PaneId,
  type PaneView,
} from "../store/schema"
import { useUiStore } from "../store/ui-store"

/*
 * What a pane is showing, for the screen and the sidebar to read. The view is
 * resolved against the document the way every stored id is: a view of a list
 * that has been deleted is no view, so the pane simply reads as unused and
 * there is nothing to clean up.
 */
export function usePaneView(paneId: PaneId): PaneView | undefined {
  const view = useUiStore((ui) =>
    paneId === LEFT_PANE_ID ? ui.leftView : ui.rightView,
  )
  // "" stands in for "no list": no row has that id, so the lookup misses.
  const hasList = useHasRow("lists", view?.listId ?? "")
  return hasList ? view : undefined
}

// The list a pane is showing as a plain list, which is what a sidebar row
// compares itself against to know whether it is the one on screen.
export function usePaneListId(paneId: PaneId): ListId | undefined {
  const view = usePaneView(paneId)
  return view?.kind === "list" ? view.listId : undefined
}
