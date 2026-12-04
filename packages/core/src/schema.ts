import { createIndexes } from "tinybase/indexes/with-schemas"
import {
  createMergeableStore,
  type Content,
  type GetCell,
  type Store,
} from "tinybase/with-schemas"
import { dayKey, weekDays } from "./days"
import { ALL_LISTS, logbookMonthOf, logbookSliceId } from "./logbook"

// Doubles as the localStorage key.
export const STORE_ID = "focuslist"

// The fixed lists, which every document has and nothing can delete:
// - Backlog: the queue of what to do next.
// - Icebox: what is set aside for now.
// Their tasks need not belong to any project. What is planned for a day is
// not a list: it is a date on the task (plannedOn / scheduledOn), shown on
// Weekly. See restoreFixedLists for how older documents are upgraded.
export const BACKLOG_LIST_ID = "backlog"
export const ICEBOX_LIST_ID = "icebox"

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
// view, and a list is just one kind of view. The Backlog and the Icebox
// are lists like any other,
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

export const BACKLOG_VIEW = listView(BACKLOG_LIST_ID)
export const ICEBOX_VIEW = listView(ICEBOX_LIST_ID)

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
// (`projectId`), which moving into a fixed list never touches.
//
// The `todos` table holds both kinds of row a list can show: tasks and the
// section headings between them. A section owns no tasks — the tasks under
// it are simply the rows that follow it in the order, up to the next
// heading. That is what keeps the table flat and reordering free: dragging a
// row across a heading changes which section it is in without writing
// anything but its own position.
export const TABLES_SCHEMA = {
  lists: {
    kind: { type: "string" }, // "backlog" | "icebox" | "project"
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
    // The estimate Jev picked (store/auto-estimate.ts), and the title it was
    // picked for. The one above is the one set by hand, and wins: while it is
    // set this pair is left alone. A title differing from autoEstimateFor is
    // what says the automatic estimate is due again.
    autoEstimate: { type: "string" },
    autoEstimateFor: { type: "string" },
    // When the task was logged, in milliseconds. A completed task stays in
    // its list until it is logged; from then on it shows only in the
    // Logbook. No cell at all means "not logged". The row keeps its listId
    // and position, so unchecking it puts it back where it was.
    loggedAt: { type: "number" },
    // The day the task is the focus of, as a DayKey ("2026-11-30", see
    // ./days.ts). No cell means it is no day's focus. A day has one focus
    // at most (operations/planning.ts).
    plannedOn: { type: "string" },
    // The day the task is scheduled for, without being its focus. Any
    // number of tasks can be scheduled for a day. A task has at most one
    // of the two cells.
    scheduledOn: { type: "string" },
    // Where a scheduled task sits among its day's tasks: fractional, like
    // `position` in a list, which it leaves alone so taking the task off
    // its day puts it back where it was. Gone with `scheduledOn`.
    dayPosition: { type: "number" },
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

// Mergeable, so copies of the document on different devices can be synced
// and merged: every cell carries the time it was written, and the newer
// write wins (see packages/core/src/sync.ts).
export const createAppStore = () =>
  createMergeableStore()
    .setTablesSchema(TABLES_SCHEMA)
    .setValuesSchema(VALUES_SCHEMA)

export type AppStore = ReturnType<typeof createAppStore>

// The orders everything reads rows in.
// - todosByList: the rows of a list, by fractional position. A logged task
//   is in no slice, and neither is one planned for a day of this week (see
//   below), which is what takes it off every list at once: the
//   screen, the keyboard, the drag and the CLI all read this index.
// - completedByList: the same rows that are checked off, which is what
//   "Log Completed" would log.
// - loggedByListAndMonth: the logged tasks of a list completed in one
//   month, newest first, for its Logbook (slice names in ./logbook.ts). A
//   task is in the Logbook of the list it was logged from and of the project
//   it belongs to, so a book finished from the Backlog still shows under Books,
//   and of everything (ALL_LISTS).
// - listsByKind: the lists of a kind, by fractional position.
// - todosByDay: the focus of each day, one slice per DayKey.
// - scheduledByDay: the other tasks scheduled for each day, by
//   dayPosition.
//
// A task that is the focus of, or scheduled for, any day of this week is
// off its list: it shows on Weekly instead. "This week" is read once when the indexes are made (at
// launch, or per CLI run), so a task planned for an earlier week is back
// in its list.
export const createAppIndexes = (
  store: Store<Schemas>,
  today: Date = new Date(),
) => {
  const hiddenDays = new Set(weekDays(today).map(dayKey))
  // Whether a row shows in its list: not logged, not on a day this week.
  const isInList = (getCell: GetCell<typeof TABLES_SCHEMA, "todos">) => {
    const day = getCell("plannedOn") ?? getCell("scheduledOn")
    return (
      getCell("loggedAt") === undefined &&
      (day === undefined || !hiddenDays.has(day))
    )
  }

  return createIndexes(store)
    .setIndexDefinition(
      "todosByList",
      "todos",
      (getCell) => (isInList(getCell) ? (getCell("listId") ?? []) : []),
      "position",
    )
    .setIndexDefinition(
      "completedByList",
      "todos",
      (getCell) =>
        getCell("isCompleted") && isInList(getCell)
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
    .setIndexDefinition(
      "scheduledByDay",
      "todos",
      (getCell) => getCell("scheduledOn") ?? [],
      (getCell) => getCell("dayPosition") ?? 0,
    )
}

// The fixed lists are a structural invariant: seeded on first run via
// INITIAL_CONTENT and written back on every load (restoreFixedLists).
// Nothing can rename them, so each row is written whole every time.
const FIXED_LIST_ROWS = {
  [BACKLOG_LIST_ID]: { kind: "backlog", name: "Backlog", position: 1 },
  [ICEBOX_LIST_ID]: { kind: "icebox", name: "Icebox", position: 2 },
} as const

// Where a list called Today used to be stored. There is no such list any
// more; restoreFixedLists empties it out of older documents.
const OLD_TODAY_LIST_ID = "today"

// Run after every load, by the app and the CLI alike, so the fixed lists
// come back even if the persisted document was damaged or predates them.
//
// It also upgrades older documents, which had a list under the id "today":
// - Before the Backlog existed, it was the one fixed list, Next: the queue
//   that is now the Backlog, so its tasks simply move there.
// - After that, it was Today, what was planned for today. Planning is a
//   date on the task now, so its tasks move to the Backlog and those still
//   open are scheduled for today, which keeps them on today on Weekly.
// Either way the "today" row is then deleted, so this runs once.
export function restoreFixedLists(
  store: Store<Schemas>,
  today: Date = new Date(),
) {
  const hadToday = store.hasRow("lists", OLD_TODAY_LIST_ID)
  const wasNext = hadToday && !store.hasRow("lists", BACKLOG_LIST_ID)
  store.transaction(() => {
    if (hadToday) {
      for (const todoId of store.getRowIds("todos")) {
        if (store.getCell("todos", todoId, "listId") !== OLD_TODAY_LIST_ID) {
          continue
        }
        store.setCell("todos", todoId, "listId", BACKLOG_LIST_ID)
        const isOnADay =
          store.getCell("todos", todoId, "plannedOn") !== undefined ||
          store.getCell("todos", todoId, "scheduledOn") !== undefined
        if (
          !wasNext &&
          !isOnADay &&
          store.getCell("todos", todoId, "loggedAt") === undefined &&
          store.getCell("todos", todoId, "type") === "task"
        ) {
          store.setCell("todos", todoId, "scheduledOn", dayKey(today))
        }
      }
      store.delRow("lists", OLD_TODAY_LIST_ID)
    }
    for (const [listId, row] of Object.entries(FIXED_LIST_ROWS)) {
      store.setRow("lists", listId, row)
    }
  })
}

// Used only when nothing has been persisted yet.
export const INITIAL_CONTENT: Content<Schemas, true> = [
  { lists: FIXED_LIST_ROWS },
  {},
]
