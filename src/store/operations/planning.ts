import type { DayKey } from "../days"
import type { Db } from "../hooks"
import { itemTypeOf } from "../item-type"
import type { TodoId } from "../schema"
import { asUndoStep } from "./undo"

/*
 * Planning a task onto a day of This Week. A day holds one task at most:
 * planning another onto it takes the first one off. A task is on one day at
 * most, since the day is a cell of the task. Planning changes nothing about
 * where the task shows in its list.
 */

// A building block for the drag, which seals the step itself. Sections are
// not work to be planned, so one dropped on a day is ignored.
export function planTodo(db: Db, todoId: TodoId, day: DayKey) {
  if (itemTypeOf(db, todoId) !== "task") {
    return
  }
  db.store.transaction(() => {
    for (const plannedId of db.indexes.getSliceRowIds("todosByDay", day)) {
      if (plannedId !== todoId) {
        db.store.delCell("todos", plannedId, "plannedOn")
      }
    }
    db.store.setCell("todos", todoId, "plannedOn", day)
  })
}

// A building block for the drag, which takes a block off its day the
// moment it is dragged over a list.
export function clearPlan(db: Db, todoId: TodoId) {
  if (db.store.getCell("todos", todoId, "plannedOn") !== undefined) {
    db.store.delCell("todos", todoId, "plannedOn")
  }
}

export function unplanTodo(db: Db, todoId: TodoId) {
  asUndoStep(db, "Remove from day", () => {
    clearPlan(db, todoId)
  })
}
