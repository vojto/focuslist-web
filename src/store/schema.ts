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
// view, and a list is just the first kind of view. Today is a list like any
// other, so it needs no kind of its own. The kinds still to come (a list's
// finished tasks, snoozed tasks) are new members of this union; adding one
// makes the compiler point at every place that has to decide what it means.
export interface PaneView {
  kind: "list"
  listId: ListId
}

export function listView(listId: ListId): PaneView {
  return { kind: "list", listId }
}

export function isSameView(a: PaneView | undefined, b: PaneView): boolean {
  return a?.kind === b.kind && a.listId === b.listId
}

// A pane on screen and the view it shows. Callers pass them in left-to-right
// order, which is the only thing that makes "the pane to the right" mean
// anything. It is the one part of the layout the store cannot answer for
// itself.
export interface Pane {
  paneId: PaneId
  view: PaneView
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

// The two orders everything reads rows in: the rows of a list, and the lists
// of a kind, each by fractional position.
export const createAppIndexes = (store: Store<Schemas>) =>
  createIndexes(store)
    .setIndexDefinition("todosByList", "todos", "listId", "position")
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
