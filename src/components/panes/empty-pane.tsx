import { usePaneViews } from "../../hooks/use-pane-view"
import { shortcutLabel } from "../../keyboard/keymap"
import { useDb } from "../../store/hooks"
import { toggleInRightPane } from "../../store/operations/panes"
import { isSameView, RIGHT_PANE_ID } from "../../store/schema"
import BottomBar from "../../ui/bottom-bar"
import { RIGHT_PANE_OPTIONS } from "../../ui/right-pane-options"
import SfIcon from "../../ui/sf-icon"
import PaneTopBar from "./pane-top-bar"

/*
 * Fills the right column while the right pane is switched on with nothing
 * opened in it. Rather than saying so, it offers what can go there: the rows
 * of ui/right-pane-options.ts, each with its keyboard shortcut. Picking one
 * does what its shortcut does.
 */
export default function EmptyPane() {
  const db = useDb()
  const leftView = usePaneViews().left
  // A view is on screen once, so the one the left pane is showing is not
  // on offer.
  const options = RIGHT_PANE_OPTIONS.filter(
    (option) => !isSameView(leftView, option.view),
  )

  return (
    <section className="flex h-full min-h-0 min-w-0 flex-col bg-white">
      <PaneTopBar paneId={RIGHT_PANE_ID} />
      <ul className="m-auto flex w-64 flex-col gap-1">
        {options.map((option) => (
          <li key={option.id}>
            <button
              className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-neutral-700 outline-none transition-colors duration-100 hover:bg-neutral-100 active:bg-neutral-200"
              onClick={() => {
                toggleInRightPane(db, option.view)
              }}
              type="button"
            >
              <SfIcon
                className="size-5 text-neutral-500"
                name={option.symbol}
              />
              {option.label}
              <span className="ml-auto text-sm text-neutral-400">
                {shortcutLabel(`rightPane.${option.id}`)}
              </span>
            </button>
          </li>
        ))}
      </ul>
      {/* An empty bottom bar, so the line the other columns draw there runs
          the full width of the window. */}
      <BottomBar />
    </section>
  )
}
