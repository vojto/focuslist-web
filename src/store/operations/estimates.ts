import type { Db } from "../hooks"
import { itemTypeOf } from "../item-type"
import type { TodoId } from "../schema"

// The rules of the automatic estimate. A task gets one when it has a title,
// is still open, and nobody has set an estimate by hand; it is due again
// whenever the title is no longer the one it was estimated for. Read as a
// state rather than an event, so launching, editing, a change the CLI made to
// the file, and undo all reach the same answer without bookkeeping.

export function isAutoEstimateDue(db: Db, todoId: TodoId): boolean {
  const { store } = db
  if (!store.hasRow("todos", todoId)) return false
  if (itemTypeOf(db, todoId) !== "task") return false
  if (store.getCell("todos", todoId, "isCompleted")) return false
  if (store.hasCell("todos", todoId, "loggedAt")) return false
  if (store.hasCell("todos", todoId, "estimate")) return false

  const title = autoEstimateTitle(db, todoId)
  return (
    title !== "" && title !== store.getCell("todos", todoId, "autoEstimateFor")
  )
}

// What Jev is asked about, which is also what autoEstimateFor remembers.
export function autoEstimateTitle(db: Db, todoId: TodoId): string {
  return (db.store.getCell("todos", todoId, "title") ?? "").trim()
}

// Records what Jev picked for `title`. Not an undo step: nobody did this, so
// undo must not stop at it. It rides along with whatever the next step is,
// and should undo ever rewind it, the task is simply due again.
export function recordAutoEstimate(
  db: Db,
  todoId: TodoId,
  title: string,
  estimate: string,
) {
  if (!db.store.hasRow("todos", todoId)) return
  db.store.transaction(() => {
    db.store.setCell("todos", todoId, "autoEstimate", estimate)
    db.store.setCell("todos", todoId, "autoEstimateFor", title)
  })
}

// The estimate the task wears: the one set by hand, else Jev's.
export function shownEstimate(
  estimate: string | undefined,
  autoEstimate: string | undefined,
): string | undefined {
  return estimate ?? autoEstimate
}
