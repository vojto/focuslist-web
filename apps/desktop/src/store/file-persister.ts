import {
  BaseDirectory,
  exists,
  mkdir,
  readTextFile,
  watch,
  writeTextFile,
} from "@tauri-apps/plugin-fs"
import { createCustomPersister } from "tinybase/persisters/with-schemas"
import type { Content, Store } from "tinybase/with-schemas"
import type { Schemas } from "@focuslist/core/schema"

/*
 * Keeps the document in a JSON file on disk, so tools outside the app (a CLI)
 * can read and change it. Used by store-provider.tsx inside the Tauri app.
 * The file is data.json in the app's data folder
 * (~/Library/Application Support/net.rinik.focuslist). It holds what
 * TinyBase's own Node file persister writes, so both can share it. The file
 * is watched: a change made elsewhere is loaded into the running app.
 */

const DATA_FILE = "data.json"
const IN_DATA_DIR = { baseDir: BaseDirectory.AppData }

// How long the file must stay quiet before a change is loaded.
const WATCH_DELAY_MS = 200

export function createDataFilePersister(store: Store<Schemas>) {
  return createCustomPersister(
    store,
    async () =>
      JSON.parse(await readTextFile(DATA_FILE, IN_DATA_DIR)) as Content<
        Schemas,
        true
      >,
    async (getContent) => {
      await writeTextFile(DATA_FILE, JSON.stringify(getContent()), IN_DATA_DIR)
    },
    async (listener) => {
      await createDataFileIfMissing()
      return watch(
        DATA_FILE,
        () => {
          listener()
        },
        { ...IN_DATA_DIR, delayMs: WATCH_DELAY_MS },
      )
    },
    (unwatch) => {
      unwatch()
    },
  )
}

// A file can only be watched once it exists.
async function createDataFileIfMissing() {
  if (await exists(DATA_FILE, IN_DATA_DIR)) {
    return
  }
  await mkdir("", { ...IN_DATA_DIR, recursive: true })
  await writeTextFile(DATA_FILE, "", IN_DATA_DIR)
}
