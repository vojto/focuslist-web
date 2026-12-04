import { mkdirSync } from "node:fs"
import { homedir } from "node:os"
import { dirname, join } from "node:path"
import { createCheckpoints } from "tinybase/checkpoints/with-schemas"
import { createFilePersister } from "tinybase/persisters/persister-file/with-schemas"
import type { Db } from "@focuslist/core/hooks"
import { moveOverdueToBacklog } from "@focuslist/core/operations/planning"
import {
  createAppIndexes,
  createAppStore,
  INITIAL_CONTENT,
  restoreFixedLists,
} from "@focuslist/core/schema"

/*
 * Opens the app's document for the CLI: loads the JSON file the Mac app
 * saves to, hands the caller the same Db the app's operations take, and
 * writes the file back if anything changed. The running app watches the
 * file, so a change saved here shows up in it. See ../store/file-persister.ts
 * for the app's side.
 */

// The app's data folder; net.rinik.focuslist is its Tauri identifier.
const DATA_FILE = join(
  homedir(),
  "Library/Application Support/net.rinik.focuslist/data.json",
)

export async function withDocument(run: (db: Db) => void) {
  mkdirSync(dirname(DATA_FILE), { recursive: true })
  const store = createAppStore()
  const persister = createFilePersister(store, DATA_FILE)
  await persister.load(INITIAL_CONTENT)
  const loaded = store.getJson()

  // The same tidying the app does at launch, then the command.
  restoreFixedLists(store)
  const db: Db = {
    store,
    indexes: createAppIndexes(store),
    checkpoints: createCheckpoints(store),
  }
  moveOverdueToBacklog(db)
  run(db)
  // A command that only reads, on a document with nothing to tidy, leaves
  // the file alone, so the app is not made to reload for nothing.
  if (store.getJson() !== loaded) {
    await persister.save()
  }
}
