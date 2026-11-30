import {
  LOGBOOK_VIEW,
  NEXT_VIEW,
  WEEK_VIEW,
  type PaneView,
} from "../store/schema"

/*
 * The things the right pane offers to show: the one table behind the menu an
 * empty right pane draws (panes/empty-pane.tsx) and the keyboard commands
 * that show or hide each one (keyboard/commands.ts, "rightPane.<id>"). A new
 * view for the right pane (snoozed tasks) is a new row here, a command for
 * it there, and a key in keyboard/keymap.ts. Any other list opens from the
 * sidebar ("Open in Secondary Pane").
 */
export const RIGHT_PANE_OPTIONS = [
  {
    id: "next",
    label: "Next",
    symbol: "star",
    view: NEXT_VIEW,
  },
  {
    id: "week",
    label: "This Week",
    symbol: "calendar",
    view: WEEK_VIEW,
  },
  // The Logbook of the list in the left pane, offered only beside a list.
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

export type RightPaneOption = (typeof RIGHT_PANE_OPTIONS)[number]
