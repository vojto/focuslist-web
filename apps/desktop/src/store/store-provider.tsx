import type { Account } from "@focuslist/core/account"
import {
  Provider,
  useCreateCheckpoints,
  useCreateIndexes,
  useCreatePersister,
} from "@focuslist/core/hooks"
import { moveOverdueToBacklog } from "@focuslist/core/operations/planning"
import { forgetUndoHistory } from "@focuslist/core/operations/undo"
import {
  createAppIndexes,
  createAppStore,
  INITIAL_CONTENT,
  restoreFixedLists,
} from "@focuslist/core/schema"
import { startSync } from "@focuslist/core/sync"
import { setSyncStatus } from "@focuslist/core/ui-store"
import { useEffect, useState, type ReactNode } from "react"
import { createCheckpoints } from "tinybase/checkpoints/with-schemas"
import { accountApi, useAccountStore } from "./account"
import {
  createLocalDocumentPersister,
  deleteLocalDocument,
} from "./local-document"
import { SignOutContext } from "./sign-out"

/*
 * Creates the signed-in account's document — the store, its indexes and
 * undo — and provides it to the app. The document lives in two places: a
 * copy on this device (./local-document.ts), which the app reads and writes
 * and which works offline, and the account's copy on the sync server, which
 * the local one is synced with while the app runs (@focuslist/core/sync).
 *
 * Children render only once the local copy has loaded — loading must finish
 * before auto-save starts, so in-memory defaults never overwrite it.
 */
export default function StoreProvider({
  account,
  children,
}: {
  account: Account
  children: ReactNode
}) {
  const [isReady, setIsReady] = useState(false)
  const [store] = useState(createAppStore)
  const indexes = useCreateIndexes(store, createAppIndexes)
  const checkpoints = useCreateCheckpoints(store, createCheckpoints)

  const persister = useCreatePersister(
    store,
    // The store from this component rather than the one passed in, whose
    // type has forgotten that it is mergeable.
    () => createLocalDocumentPersister(store),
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

  useEffect(() => {
    if (!isReady || indexes === undefined || checkpoints === undefined) {
      return
    }
    return startSync(store, {
      url: accountApi.syncUrl(account.token),
      onStatus: setSyncStatus,
      onRemoteChange: () => {
        forgetUndoHistory({ store, indexes, checkpoints })
      },
    })
  }, [account.token, checkpoints, indexes, isReady, store])

  // A session the server no longer knows (it was ended elsewhere) leads
  // back to signing in. The local copy stays: signing in again merges it.
  useEffect(() => {
    void accountApi.checkSession(account.token).then((check) => {
      if (check === "signedOut") {
        useAccountStore.getState().setAccount(undefined)
      }
    })
  }, [account.token])

  const signOut = async () => {
    await persister.destroy()
    await deleteLocalDocument()
    void accountApi.signOut(account.token)
    useAccountStore.getState().setAccount(undefined)
  }

  return (
    <Provider checkpoints={checkpoints} indexes={indexes} store={store}>
      <SignOutContext value={signOut}>
        {isReady ? children : null}
      </SignOutContext>
    </Provider>
  )
}
