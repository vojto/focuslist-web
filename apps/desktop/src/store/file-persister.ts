import {
  BaseDirectory,
  exists,
  mkdir,
  readTextFile,
  remove,
  watch,
  writeTextFile,
} from "@tauri-apps/plugin-fs"
import type { AppStore, Schemas } from "@focuslist/core/schema"
import {
  createCustomPersister,
  type PersistedContent,
  type Persists,
} from "tinybase/persisters/with-schemas"

/*
 * Keeps the document in a JSON file on disk, so tools outside the app (a CLI)
 * can read and change it. Used by store-provider.tsx inside the Tauri app.
 * The file is data.json in the app's data folder
 * (~/Library/Application Support/net.rinik.focuslist). It holds what
 * TinyBase's own Node file persister writes, so both can share it. The file
 * is watched: a change made elsewhere is loaded into the running app.
 *
 * The store is mergeable, so the file holds mergeable content (every cell
 * with the time it was written). A file from before sync holds plain
 * content; it still loads, and is written back mergeable.
 */

// Plain or mergeable content: TinyBase's enum, which only exists as a type.
const STORE_OR_MERGEABLE_STORE = 3 as Persists.StoreOrMergeableStore
type FileContent = PersistedContent<
  Schemas,
  typeof STORE_OR_MERGEABLE_STORE,
  true
>

const DATA_FILE = "data.json"
const IN_DATA_DIR = { baseDir: BaseDirectory.AppData }

// How long the file must stay quiet before a change is loaded.
const WATCH_DELAY_MS = 200

export function createDataFilePersister(store: AppStore) {
  return createCustomPersister(
    store,
    async () =>
      JSON.parse(await readTextFile(DATA_FILE, IN_DATA_DIR)) as FileContent,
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
    undefined,
    STORE_OR_MERGEABLE_STORE,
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

export async function deleteDataFile() {
  if (await exists(DATA_FILE, IN_DATA_DIR)) {
    await remove(DATA_FILE, IN_DATA_DIR)
  }
}
