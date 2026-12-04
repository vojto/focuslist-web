import type { Db } from "../hooks"
import { restoreFixedLists } from "../schema"
import { moveOverdueToBacklog } from "./planning"

/*
 * What every program does to the document right after loading it — the
 * desktop app, the phone app and the CLI alike: put back the fixed lists
 * (and upgrade an older document), then send overdue tasks back to the
 * Backlog. Not an undo step: it is how the document opens.
 */
export function tidyLoadedDocument(db: Db) {
  restoreFixedLists(db.store)
  moveOverdueToBacklog(db)
}
