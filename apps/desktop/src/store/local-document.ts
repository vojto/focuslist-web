import { isTauri } from "@tauri-apps/api/core"
import type { AppStore } from "@focuslist/core/schema"
import { STORE_ID } from "@focuslist/core/schema"
import { createLocalPersister } from "tinybase/persisters/persister-browser/with-schemas"
import { createDataFilePersister, deleteDataFile } from "./file-persister"

/*
 * This device's copy of the document, which the app works from and syncs
 * with the server. The Mac app keeps it in a file (./file-persister.ts); in a
 * plain browser (npm run dev) it stays in localStorage.
 */

export function createLocalDocumentPersister(store: AppStore) {
  return isTauri()
    ? createDataFilePersister(store)
    : createLocalPersister(store, STORE_ID)
}

// On signing out: the copy belongs to the account, which keeps it on the
// server, and the next account to sign in here must not merge it into its own.
export async function deleteLocalDocument() {
  if (isTauri()) {
    await deleteDataFile()
  } else {
    localStorage.removeItem(STORE_ID)
  }
}
