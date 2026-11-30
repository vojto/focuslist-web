import { LOGBOOK_VIEW, WEEK_VIEW, type PaneView } from "../store/schema"

/*
 * The fixed views the keyboard opens in the active pane
 * (keyboard/commands.ts, "view.<id>"). A new view (snoozed tasks) is a new
 * row here, a command for it there, and a key in keyboard/keymap.ts. The
 * sidebar does not list these: its Dashboard opens Next and This Week
 * together, and a project opens with its Logbook.
 */
export const VIEW_OPTIONS = [
  {
    id: "week",
    label: "This Week",
    symbol: "calendar",
    view: WEEK_VIEW,
  },
  // The Logbook of the list in the other pane, or of everything.
  {
    id: "logbook",
    label: "Logbook",
    symbol: "archivebox",
    view: LOGBOOK_VIEW,
  },
] as const satisfies readonly {
  id: string
  label: string
  symbol: string
  view: PaneView
}[]

export type ViewOption = (typeof VIEW_OPTIONS)[number]
