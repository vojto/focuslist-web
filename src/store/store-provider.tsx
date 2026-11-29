import { isTauri } from "@tauri-apps/api/core"
import { useState, type ReactNode } from "react"
import { createCheckpoints } from "tinybase/checkpoints/with-schemas"
import { createIndexes } from "tinybase/indexes/with-schemas"
import { createLocalPersister } from "tinybase/persisters/persister-browser/with-schemas"
import { createDataFilePersister } from "./file-persister"
import {
  Provider,
  useCreateCheckpoints,
  useCreateIndexes,
  useCreatePersister,
  useCreateStore,
} from "./hooks"
import {
  createAppStore,
  INITIAL_CONTENT,
  STORE_ID,
  TODAY_LIST_ID,
  TODAY_LIST_ROW,
} from "./schema"

// Creates the store, its indexes, and persistence, and provides them to the
// app. Children render only once persisted data has loaded — loading must
// finish before auto-save starts so in-memory defaults never overwrite
// persisted data. The Mac app keeps the document in a file on disk; in a
// plain browser (npm run dev) it stays in localStorage.
export default function StoreProvider({ children }: { children: ReactNode }) {
  const [isReady, setIsReady] = useState(false)
  const store = useCreateStore(createAppStore)
  const indexes = useCreateIndexes(store, (indexedStore) =>
    createIndexes(indexedStore)
      .setIndexDefinition("todosByList", "todos", "listId", "position")
      .setIndexDefinition("listsByKind", "lists", "kind", "position"),
  )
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
      // The Today list is a structural invariant, not just first-run seed
      // data — restore it even if persisted data was damaged or predates it.
      if (!persister.getStore().hasRow("lists", TODAY_LIST_ID)) {
        persister.getStore().setRow("lists", TODAY_LIST_ID, TODAY_LIST_ROW)
      }
      // The checkpoints object was created against an empty store, so loading
      // the document reads as a change one could undo — undo far enough and
      // the app would empty itself. Clearing makes the loaded document the
      // baseline, which is what "nothing to undo yet" means on a fresh start.
      checkpoints?.clear()
      await persister.startAutoSave()
      setIsReady(true)
    },
    [checkpoints],
  )

  return (
    <Provider checkpoints={checkpoints} indexes={indexes} store={store}>
      {isReady ? children : null}
    </Provider>
  )
}
