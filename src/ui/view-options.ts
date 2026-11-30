import {
  LOGBOOK_VIEW,
  NEXT_VIEW,
  WEEK_VIEW,
  type PaneView,
} from "../store/schema"

/*
 * The fixed things a pane can show, above the projects: the one table behind
 * the menu an empty pane draws (panes/empty-pane.tsx) and the keyboard
 * commands that open each one in the active pane (keyboard/commands.ts,
 * "view.<id>"). A new view (snoozed tasks) is a new row here, a command for
 * it there, and a key in keyboard/keymap.ts. The projects follow these in
 * the menu, each on its own Cmd-number.
 */
export const VIEW_OPTIONS = [
  {
    id: "next",
    label: "Next",
    symbol: "star.fill",
    view: NEXT_VIEW,
  },
  {
    id: "week",
    label: "This Week",
    symbol: "calendar",
    view: WEEK_VIEW,
  },
  // The Logbook of the list in the other pane, offered only beside a list.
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
