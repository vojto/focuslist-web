import { createIndexes } from "tinybase/indexes/with-schemas"
import { createStore, type Content, type Store } from "tinybase/with-schemas"
import { dayKey, weekDays } from "./days"
import { ALL_LISTS, logbookMonthOf, logbookSliceId } from "./logbook"

// Doubles as the localStorage key.
export const STORE_ID = "focuslist"

// Next was called Today until it was renamed. Its id stays "today" because
// every task scheduled onto it is stored with that listId.
export const NEXT_LIST_ID = "today"

// The two panes of the split view. They are equals: either shows any view,
// and the task editor borrows the right one.
export const LEFT_PANE_ID = "left"
export const RIGHT_PANE_ID = "right"

export type TodoId = string
export type ListId = string
// Identifies a task pane on screen ("left", "right"), not the list it
// shows — two panes may show the same list someday.
export type PaneId = string

// What a pane is looking at. A pane does not hold "a list id" — it holds a
// view, and a list is just one kind of view. Next is a list like any other,
// so it needs no kind of its own. The Logbook is the second kind: the logged
// tasks of the list in the other pane, or of everything when no list is
// there. It names no list of its own. This Week is the third: the days of
// the current week. Either pane can show any of them. The kinds still to come (snoozed tasks) are
// new members of this union; adding one makes the compiler point at every
// place that has to decide what it means.
export interface ListView {
  kind: "list"
  listId: ListId
}

export interface LogbookView {
  kind: "logbook"
}

export interface WeekView {
  kind: "week"
}

export type PaneView = ListView | LogbookView | WeekView

export function listView(listId: ListId): ListView {
  return { kind: "list", listId }
}

export const NEXT_VIEW = listView(NEXT_LIST_ID)

export const LOGBOOK_VIEW: LogbookView = { kind: "logbook" }

export const WEEK_VIEW: WeekView = { kind: "week" }

// The list a view shows, for the views that show one.
export function viewListId(view: PaneView | undefined): ListId | undefined {
  return view?.kind === "list" ? view.listId : undefined
}

// Nothing (an empty pane) is the same as nothing.
export function isSameView(
  a: PaneView | undefined,
  b: PaneView | undefined,
): boolean {
  return a?.kind === b?.kind && viewListId(a) === viewListId(b)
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
// (`projectId`), which scheduling onto Next never touches.
//
// The `todos` table holds both kinds of row a list can show: tasks and the
// section headings between them. A section owns no tasks — the tasks under
// it are simply the rows that follow it in the order, up to the next
// heading. That is what keeps the table flat and reordering free: dragging a
// row across a heading changes which section it is in without writing
// anything but its own position.
export const TABLES_SCHEMA = {
  lists: {
    kind: { type: "string" }, // "next" | "project"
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
    // When the task was checked off, in milliseconds; gone again when it is
    // unchecked. It is what the Logbook groups and orders by. A task
    // completed before this cell existed has none, and the Logbook falls
    // back to when it was logged.
    completedAt: { type: "number" },
    // Estimate key from ui/task-estimates.ts. Undefaulted like a project's
    // icon: a task nobody has estimated has no cell at all, and
    // taskEstimate() resolves the absence.
    estimate: { type: "string" },
    // When the task was logged, in milliseconds. A completed task stays in
    // its list until it is logged; from then on it shows only in the
    // Logbook. No cell at all means "not logged". The row keeps its listId
    // and position, so unchecking it puts it back where it was.
    loggedAt: { type: "number" },
    // The day of This Week the task is planned for, as a DayKey
    // ("2026-11-30", see ./days.ts). No cell means unplanned. A day holds
    // one task at most (operations/planning.ts).
    plannedOn: { type: "string" },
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
//   is in no slice, and neither is one planned for a day of this week (it
//   shows on This Week instead), which is what takes it off every list at
//   once: the screen, the keyboard, the drag and the CLI all read this
//   index.
// - completedByList: the same rows that are checked off, which is what
//   "Log Completed" would log.
// - loggedByListAndMonth: the logged tasks of a list completed in one
//   month, newest first, for its Logbook (slice names in ./logbook.ts). A
//   task is in the Logbook of the list it was logged from and of the project
//   it belongs to, so a book finished from Next still shows under Books,
//   and of everything (ALL_LISTS).
// - listsByKind: the lists of a kind, by fractional position.
// - todosByDay: the task planned for each day, one slice per DayKey.
//
// "This week" is the week of `today`, read once when the indexes are made
// (at launch, or per CLI run). A task planned for an earlier week is back
// in its list.
export const createAppIndexes = (
  store: Store<Schemas>,
  today: Date = new Date(),
) => {
  const thisWeek = new Set(weekDays(today).map(dayKey))
  // Whether a row shows in its list: not logged, not on This Week.
  const isInList = (loggedAt: unknown, plannedOn: string | undefined) =>
    loggedAt === undefined &&
    (plannedOn === undefined || !thisWeek.has(plannedOn))

  return createIndexes(store)
    .setIndexDefinition(
      "todosByList",
      "todos",
      (getCell) =>
        isInList(getCell("loggedAt"), getCell("plannedOn"))
          ? (getCell("listId") ?? [])
          : [],
      "position",
    )
    .setIndexDefinition(
      "completedByList",
      "todos",
      (getCell) =>
        getCell("isCompleted") &&
        isInList(getCell("loggedAt"), getCell("plannedOn"))
          ? (getCell("listId") ?? [])
          : [],
      "position",
    )
    .setIndexDefinition(
      "loggedByListAndMonth",
      "todos",
      (getCell) => {
        const loggedAt = getCell("loggedAt")
        if (loggedAt === undefined) {
          return []
        }
        const month = logbookMonthOf(getCell("completedAt") ?? loggedAt)
        const listIds = new Set(
          [getCell("listId"), getCell("projectId"), ALL_LISTS].filter(
            (listId) => listId !== undefined,
          ),
        )
        return [...listIds].map((listId) => logbookSliceId(listId, month))
      },
      (getCell) => getCell("completedAt") ?? getCell("loggedAt") ?? 0,
      undefined,
      (completedAt1, completedAt2) =>
        Number(completedAt2) - Number(completedAt1),
    )
    .setIndexDefinition("listsByKind", "lists", "kind", "position")
    .setIndexDefinition(
      "todosByDay",
      "todos",
      (getCell) => getCell("plannedOn") ?? [],
    )
}

// The Next list is a structural invariant: seeded on first run via
// INITIAL_CONTENT and written back on every load (restoreNextList).
const NEXT_LIST_ROW = {
  kind: "next",
  name: "Next",
  position: 0,
} as const

// Run after every load, by the app and the CLI alike: Next is not just
// first-run seed data, so it comes back even if the persisted document was
// damaged or predates it. Nothing can rename it, so the row is written
// whole every time, which also turns a document from before the rename
// (kind and name "Today") into one that says Next.
export function restoreNextList(store: Store<Schemas>) {
  store.setRow("lists", NEXT_LIST_ID, NEXT_LIST_ROW)
}

// Used only when nothing has been persisted yet.
export const INITIAL_CONTENT: Content<Schemas, true> = [
  { lists: { [NEXT_LIST_ID]: NEXT_LIST_ROW } },
  {},
]
