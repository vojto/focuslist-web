import { isTauri } from "@tauri-apps/api/core"
import { useState, type ReactNode } from "react"
import { createCheckpoints } from "tinybase/checkpoints/with-schemas"
import { createLocalPersister } from "tinybase/persisters/persister-browser/with-schemas"
import { createDataFilePersister } from "./file-persister"
import { moveOverdueToBacklog } from "@focuslist/core/operations/planning"
import {
  Provider,
  useCreateCheckpoints,
  useCreateIndexes,
  useCreatePersister,
  useCreateStore,
} from "@focuslist/core/hooks"
import {
  createAppIndexes,
  createAppStore,
  INITIAL_CONTENT,
  restoreFixedLists,
  STORE_ID,
} from "@focuslist/core/schema"

// Creates the store, its indexes, and persistence, and provides them to the
// app. Children render only once persisted data has loaded — loading must
// finish before auto-save starts so in-memory defaults never overwrite
// persisted data. The Mac app keeps the document in a file on disk; in a
// plain browser (npm run dev) it stays in localStorage.
export default function StoreProvider({ children }: { children: ReactNode }) {
  const [isReady, setIsReady] = useState(false)
  const store = useCreateStore(createAppStore)
  const indexes = useCreateIndexes(store, createAppIndexes)
  const checkpoints = useCreateCheckpoints(store, createCheckpoints)

  useCreatePersister(
    store,
    (persistedStore) =>
      isTauri()
        ? createDataFilePersister(persistedStore)
        : createLocalPersister(persistedStore, STORE_ID),
    [],
    async (persister) => {
      // Auto-load keeps listening after the first load, so a change another
      // program makes to the file shows up here.
      await persister.startAutoLoad(INITIAL_CONTENT)
      restoreFixedLists(store)
      if (indexes !== undefined && checkpoints !== undefined) {
        moveOverdueToBacklog({ store, indexes, checkpoints })
      }
      // The checkpoints object was created against an empty store, so loading
      // the document reads as a change one could undo — undo far enough and
      // the app would empty itself. Clearing makes the loaded document the
      // baseline, which is what "nothing to undo yet" means on a fresh start.
      checkpoints?.clear()
      await persister.startAutoSave()
      setIsReady(true)
    },
    [checkpoints, indexes],
  )

  return (
    <Provider checkpoints={checkpoints} indexes={indexes} store={store}>
      {isReady ? children : null}
    </Provider>
  )
}
