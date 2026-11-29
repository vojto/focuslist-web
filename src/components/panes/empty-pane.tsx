import type { CommandId } from "../../keyboard/commands"
import { shortcutLabel } from "../../keyboard/keymap"
import { useDb } from "../../store/hooks"
import { openInPane } from "../../store/operations/panes"
import { LOGBOOK_VIEW, RIGHT_PANE_ID, type PaneView } from "../../store/schema"
import BottomBar from "../../ui/bottom-bar"
import SfIcon from "../../ui/sf-icon"
import PaneTopBar from "./pane-top-bar"

/*
 * Fills the right column while the right pane is switched on with nothing
 * opened in it. Rather than saying so, it offers what can go there: a short
 * list of views, each opening in this pane when picked. A list is not one
 * of them — those open from the sidebar ("Open in Secondary Pane").
 */

// Everything the right pane can show besides a list. The Logbook is the one
// for the list in the left pane. A new kind of view
// (snoozed tasks) is a new row here.
// The command is the keyboard's way to the same view, named here so the row
// can show its shortcut.
const PANE_OPTIONS: {
  commandId: CommandId
  label: string
  symbol: string
  view: PaneView
}[] = [
  {
    commandId: "logbook.toggle",
    label: "Logbook",
    symbol: "archivebox",
    view: LOGBOOK_VIEW,
  },
]

export default function EmptyPane() {
  const db = useDb()

  return (
    <section className="flex h-full min-h-0 min-w-0 flex-col bg-white">
      <PaneTopBar paneId={RIGHT_PANE_ID} />
      <ul className="m-auto flex w-64 flex-col gap-1">
        {PANE_OPTIONS.map((option) => (
          <li key={option.label}>
            <button
              className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-neutral-700 outline-none transition-colors duration-100 hover:bg-neutral-100 active:bg-neutral-200"
              onClick={() => {
                openInPane(db, RIGHT_PANE_ID, option.view)
              }}
              type="button"
            >
              <SfIcon
                className="size-5 text-neutral-500"
                name={option.symbol}
              />
              {option.label}
              <span className="ml-auto text-sm text-neutral-400">
                {shortcutLabel(option.commandId)}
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
