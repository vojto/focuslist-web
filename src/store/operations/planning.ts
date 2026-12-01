import { dayKey, type DayKey } from "../days"
import type { Db } from "../hooks"
import { itemTypeOf } from "../item-type"
import { BACKLOG_LIST_ID, type TodoId } from "../schema"
import { moveTodo } from "./todos"
import { asUndoStep } from "./undo"

/*
 * Putting a task on a day. A task is on one day at most, in one of two
 * ways: as the day's focus (`plannedOn`; today's sits at the top of Today,
 * and a day has one at most), or scheduled for it (`scheduledOn`; a day can
 * have any number). Weekly shows both. Sections are not work, so one
 * dropped on a day is ignored.
 */

// Makes the task its day's focus. The focus there was stays on that day,
// at the top of its tasks. A building block for the drag, which seals the step itself.
export function focusTodo(db: Db, todoId: TodoId, day: DayKey) {
  if (itemTypeOf(db, todoId) !== "task") {
    return
  }
  db.store.transaction(() => {
    for (const focusId of db.indexes.getSliceRowIds("todosByDay", day)) {
      if (focusId !== todoId) {
        db.store.delCell("todos", focusId, "plannedOn")
        scheduleOn(db, focusId, day, "top")
      }
    }
    clearScheduled(db, todoId)
    db.store.setCell("todos", todoId, "plannedOn", day)
  })
}

// Schedules the task for a day, last among its tasks. One already on that
// day, as its focus or scheduled, stays where it is. A building block for
// the drag, which seals the step itself.
export function scheduleTodo(db: Db, todoId: TodoId, day: DayKey) {
  if (itemTypeOf(db, todoId) !== "task" || dayOf(db, todoId) === day) {
    return
  }
  db.store.transaction(() => {
    clearFocus(db, todoId)
    scheduleOn(db, todoId, day, "bottom")
  })
}

// Puts the task among a day's scheduled tasks, first or last. The cells
// only: callers clear the focus and wrap the transaction.
function scheduleOn(
  db: Db,
  todoId: TodoId,
  day: DayKey,
  end: "top" | "bottom",
) {
  const positions = db.indexes
    .getSliceRowIds("scheduledByDay", day)
    .filter((id) => id !== todoId)
    .map((id) => db.store.getCell("todos", id, "dayPosition") ?? 0)
  const dayPosition =
    positions.length === 0
      ? 0
      : end === "top"
        ? Math.min(...positions) - 1
        : Math.max(...positions) + 1
  db.store.setCell("todos", todoId, "scheduledOn", day)
  db.store.setCell("todos", todoId, "dayPosition", dayPosition)
}

// The day the task is on, as focus or scheduled.
export function dayOf(db: Db, todoId: TodoId): DayKey | undefined {
  return (
    db.store.getCell("todos", todoId, "plannedOn") ??
    db.store.getCell("todos", todoId, "scheduledOn")
  )
}

// Takes the task off its day, which puts it back in its list. A building
// block for the drag, which does this the moment a block is dragged over
// a list.
export function clearPlan(db: Db, todoId: TodoId) {
  db.store.transaction(() => {
    clearFocus(db, todoId)
    clearScheduled(db, todoId)
  })
}

function clearFocus(db: Db, todoId: TodoId) {
  if (db.store.getCell("todos", todoId, "plannedOn") !== undefined) {
    db.store.delCell("todos", todoId, "plannedOn")
  }
}

function clearScheduled(db: Db, todoId: TodoId) {
  if (db.store.getCell("todos", todoId, "scheduledOn") !== undefined) {
    db.store.delCell("todos", todoId, "scheduledOn")
  }
  if (db.store.getCell("todos", todoId, "dayPosition") !== undefined) {
    db.store.delCell("todos", todoId, "dayPosition")
  }
}

export function unplanTodo(db: Db, todoId: TodoId) {
  asUndoStep(db, "Remove from day", () => {
    clearPlan(db, todoId)
  })
}

// "Remove Focus" (or its star) on a day's focus in Weekly: it stays on
// that day, at the top of its tasks.
export function unfocusTodo(db: Db, todoId: TodoId) {
  const day = db.store.getCell("todos", todoId, "plannedOn")
  if (day === undefined) {
    return
  }
  asUndoStep(db, "Remove Focus", () => {
    db.store.transaction(() => {
      clearFocus(db, todoId)
      scheduleOn(db, todoId, day, "top")
    })
  })
}

// "Set as Focus" on a scheduled task of Weekly: the focus of its own day.
export function setFocusOnItsDay(db: Db, todoId: TodoId) {
  const day = dayOf(db, todoId)
  if (day === undefined) {
    return
  }
  asUndoStep(db, "Set Focus", () => {
    focusTodo(db, todoId, day)
  })
}

// Run at launch, by the app and the CLI: an open task whose day has gone
// by goes back to the top of the Backlog, off its day, so nothing planned
// is quietly left behind. The oldest ends up on top. Checked-off tasks stay
// on their days. Not an undo step: it is how the document is opened.
export function moveOverdueToBacklog(db: Db, today: Date = new Date()) {
  const todayKey = dayKey(today)
  const overdue = db.store
    .getRowIds("todos")
    .map((todoId) => ({ todoId, day: dayOf(db, todoId) }))
    .filter(
      ({ day, todoId }) =>
        day !== undefined &&
        day < todayKey &&
        !db.store.getCell("todos", todoId, "isCompleted"),
    )
    // Newest first, each put on top, leaves the oldest on top.
    .sort((a, b) => ((b.day ?? "") < (a.day ?? "") ? -1 : 1))
  if (overdue.length === 0) {
    return
  }
  db.store.transaction(() => {
    for (const { todoId } of overdue) {
      clearPlan(db, todoId)
      moveTodo(db, todoId, BACKLOG_LIST_ID, 0)
    }
  })
}

// "Set as Focus" (or the star) on a row of any list: today's focus.
export function setFocus(db: Db, todoId: TodoId) {
  asUndoStep(db, "Set Focus", () => {
    focusTodo(db, todoId, dayKey(new Date()))
  })
}
