import type { Account } from "@focuslist/core/account"
import {
  Provider,
  useCreateCheckpoints,
  useCreateIndexes,
  useCreatePersister,
} from "@focuslist/core/hooks"
import { tidyLoadedDocument } from "@focuslist/core/operations/load"
import {
  createAppIndexes,
  createAppStore,
  INITIAL_CONTENT,
} from "@focuslist/core/schema"
import { useAccountSync } from "@focuslist/core/use-account-sync"
import { useState, type ReactNode } from "react"
import { createCheckpoints } from "tinybase/checkpoints/with-schemas"
import { accountApi, useAccountStore } from "./account"
import {
  createLocalDocumentPersister,
  deleteLocalDocument,
} from "./local-document"
import { SignOutContext } from "@focuslist/core/sign-out"

/*
 * Creates the signed-in account's document — the store, its indexes and
 * undo — and provides it to the app. The document lives in two places: a
 * copy on this device (./local-document.ts), which the app reads and writes
 * and which works offline, and the account's copy on the sync server, which
 * the local one is synced with while the app runs
 * (@focuslist/core/use-account-sync).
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
      if (indexes !== undefined && checkpoints !== undefined) {
        tidyLoadedDocument({ store, indexes, checkpoints })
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

  useAccountSync({
    account,
    api: accountApi,
    checkpoints,
    indexes,
    isReady,
    setAccount: useAccountStore.getState().setAccount,
    store,
  })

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
