import { createIndexes } from "tinybase/indexes/with-schemas"
import { createStore, type Content, type Store } from "tinybase/with-schemas"

// Doubles as the localStorage key.
export const STORE_ID = "focuslist"

export const TODAY_LIST_ID = "today"

// The two panes of the split view. The left one is the primary pane, where
// a list picked in the sidebar opens; the right one is the secondary pane.
export const LEFT_PANE_ID = "left"
export const RIGHT_PANE_ID = "right"

export type TodoId = string
export type ListId = string
// Identifies a task pane on screen ("left", "right"), not the list it
// shows — two panes may show the same list someday.
export type PaneId = string

// What a pane is looking at. A pane does not hold "a list id" — it holds a
// view, and a list is just one kind of view. Today is a list like any other,
// so it needs no kind of its own. The Logbook is the second kind: the logged
// tasks of the list in the left pane. It names no list of its own: it is
// always the one for the list on screen. The kinds still to come (snoozed tasks) are
// new members of this union; adding one makes the compiler point at every
// place that has to decide what it means.
export interface ListView {
  kind: "list"
  listId: ListId
}

export interface LogbookView {
  kind: "logbook"
}

export type PaneView = ListView | LogbookView

export function listView(listId: ListId): ListView {
  return { kind: "list", listId }
}

export const TODAY_VIEW = listView(TODAY_LIST_ID)

export const LOGBOOK_VIEW: LogbookView = { kind: "logbook" }

// The list a view shows, for the views that show one.
export function viewListId(view: PaneView | undefined): ListId | undefined {
  return view?.kind === "list" ? view.listId : undefined
}

export function isSameView(a: PaneView | undefined, b: PaneView): boolean {
  return a?.kind === b.kind && viewListId(a) === viewListId(b)
}

// A pane on screen showing a list — the panes the keyboard moves between and
// a drag can land on. Callers pass them in left-to-right order, which is the
// only thing that makes "the pane to the right" mean anything. It is the one
// part of the layout the store cannot answer for itself. A pane showing the
// Logbook is not one of these: it has no rows to select or reorder.
export interface Pane {
  paneId: PaneId
  view: ListView
}

// Two tables, SQL-style. A todo *shows* in exactly one list (`listId`,
// ordered by fractional `position` within it) but *belongs* to a project
// (`projectId`), which scheduling onto Today never touches.
//
// The `todos` table holds both kinds of row a list can show: tasks and the
// section headings between them. A section owns no tasks — the tasks under
// it are simply the rows that follow it in the order, up to the next
// heading. That is what keeps the table flat and reordering free: dragging a
// row across a heading changes which section it is in without writing
// anything but its own position.
export const TABLES_SCHEMA = {
  lists: {
    kind: { type: "string" }, // "today" | "project"
    name: { type: "string" },
    position: { type: "number" },
    // Icon key from ui/project-icons.ts. Undefaulted, so the schema needs no
    // knowledge of the catalog and projectIcon() resolves the absence.
    icon: { type: "string" },
  },
  todos: {
    // What the row is: "task" or "section". Defaulted rather than optional so
    // every todo written before sections existed reads as a task, and
    // itemType() resolves whatever else the cell may hold (see ./item-type).
    type: { type: "string", default: "task" },
    title: { type: "string" },
    // Long-form body text, edited in the task editor. Defaulted rather than
    // optional so the schema fills it in for todos written before it existed.
    notes: { type: "string", default: "" },
    isCompleted: { type: "boolean", default: false },
    // Estimate key from ui/task-estimates.ts. Undefaulted like a project's
    // icon: a task nobody has estimated has no cell at all, and
    // taskEstimate() resolves the absence.
    estimate: { type: "string" },
    // When the task was logged, in milliseconds. A completed task stays in
    // its list until it is logged; from then on it shows only in the
    // Logbook. No cell at all means "not logged". The row keeps its listId
    // and position, so unchecking it puts it back where it was.
    loggedAt: { type: "number" },
    listId: { type: "string" },
    position: { type: "number" },
    projectId: { type: "string" },
  },
} as const

// The document has no values, only tables — selection, edit mode, layout and
// the open project all live in ui-store.ts. Declaring the schema empty is
// what enforces that: TinyBase drops values the schema does not name, so a
// stray write cannot land here, and neither can the values older versions of
// the app persisted. A checkpoint is therefore a document state and nothing
// else, which is what keeps undo from rewinding the way the app looks.
export const VALUES_SCHEMA = {} as const

export type Schemas = [typeof TABLES_SCHEMA, typeof VALUES_SCHEMA]

export const createAppStore = () =>
  createStore().setTablesSchema(TABLES_SCHEMA).setValuesSchema(VALUES_SCHEMA)

// The orders everything reads rows in.
// - todosByList: the rows of a list, by fractional position. A logged task
//   is in no slice, which is what takes it off every list at once: the
//   screen, the keyboard, the drag and the CLI all read this index.
// - completedByList: the tasks of a list that are checked off but not yet
//   logged, which is what "Log Completed" would log.
// - loggedByList: the logged tasks of a list, newest first, for its Logbook.
//   A task is in the Logbook of the list it was logged from and of the
//   project it belongs to, so a book finished from Today still shows under
//   Books.
// - listsByKind: the lists of a kind, by fractional position.
export const createAppIndexes = (store: Store<Schemas>) =>
  createIndexes(store)
    .setIndexDefinition(
      "todosByList",
      "todos",
      (getCell) =>
        getCell("loggedAt") === undefined ? (getCell("listId") ?? []) : [],
      "position",
    )
    .setIndexDefinition(
      "completedByList",
      "todos",
      (getCell) =>
        getCell("isCompleted") && getCell("loggedAt") === undefined
          ? (getCell("listId") ?? [])
          : [],
      "position",
    )
    .setIndexDefinition(
      "loggedByList",
      "todos",
      (getCell) =>
        getCell("loggedAt") === undefined
          ? []
          : [
              ...new Set(
                [getCell("listId"), getCell("projectId")].filter(
                  (listId) => listId !== undefined,
                ),
              ),
            ],
      "loggedAt",
      undefined,
      (loggedAt1, loggedAt2) => Number(loggedAt2) - Number(loggedAt1),
    )
    .setIndexDefinition("listsByKind", "lists", "kind", "position")

// The Today list is a structural invariant: seeded on first run via
// INITIAL_CONTENT and restored on load if missing (restoreTodayList).
const TODAY_LIST_ROW = {
  kind: "today",
  name: "Today",
  position: 0,
} as const

// Run after every load, by the app and the CLI alike: Today is not just
// first-run seed data, so it comes back even if the persisted document was
// damaged or predates it.
export function restoreTodayList(store: Store<Schemas>) {
  if (!store.hasRow("lists", TODAY_LIST_ID)) {
    store.setRow("lists", TODAY_LIST_ID, TODAY_LIST_ROW)
  }
}

// Used only when nothing has been persisted yet.
export const INITIAL_CONTENT: Content<Schemas, true> = [
  { lists: { [TODAY_LIST_ID]: TODAY_LIST_ROW } },
  {},
]
