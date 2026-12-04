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
import { deleteDatabaseAsync, openDatabaseSync } from "expo-sqlite"
import { useState, type ReactNode } from "react"
import { createCheckpoints } from "tinybase/checkpoints/with-schemas"
import { createExpoSqlitePersister } from "tinybase/persisters/persister-expo-sqlite/with-schemas"
import { accountApi, useAccountStore } from "./account"
import { SignOutContext } from "@focuslist/core/sign-out"

/*
 * The phone's twin of the desktop's store provider: creates the signed-in
 * account's document and provides it to the app. The phone's copy lives in
 * a SQLite database and is synced with the server while the app runs
 * (@focuslist/core/use-account-sync). Children render once it has loaded.
 */

const DATABASE_NAME = "focuslist.db"

export default function StoreProvider({
  account,
  children,
}: {
  account: Account
  children: ReactNode
}) {
  const [isReady, setIsReady] = useState(false)
  const [store] = useState(createAppStore)
  const [database] = useState(() => openDatabaseSync(DATABASE_NAME))
  const indexes = useCreateIndexes(store, createAppIndexes)
  const checkpoints = useCreateCheckpoints(store, createCheckpoints)

  const persister = useCreatePersister(
    store,
    () => createExpoSqlitePersister(store, database),
    [],
    async (persister) => {
      await persister.load(INITIAL_CONTENT)
      if (indexes !== undefined && checkpoints !== undefined) {
        tidyLoadedDocument({ store, indexes, checkpoints })
      }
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

  // The copy belongs to the account, which keeps it on the server, and the
  // next account to sign in here must not merge it into its own.
  const signOut = async () => {
    await persister.destroy()
    await database.closeAsync()
    await deleteDatabaseAsync(DATABASE_NAME)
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
