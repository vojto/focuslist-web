import type { Checkpoints } from "tinybase/checkpoints/with-schemas"
import type { Indexes } from "tinybase/indexes/with-schemas"
import { useEffect } from "react"
import type { Account, AccountApi } from "./account"
import { forgetUndoHistory } from "./operations/undo"
import type { AppStore, Schemas } from "./schema"
import { startSync } from "./sync"
import { setSyncStatus } from "./ui-store"

/*
 * Syncs the signed-in account's document while the app runs, for the
 * desktop and the phone's store providers. Once the local copy has loaded
 * it starts ./sync.ts, reports its status to the UI store, and keeps
 * changes from other devices out of undo. It also asks the server once
 * whether the session still holds; one the server no longer knows signs
 * out here too (setAccount is the app's account store's writer). The local
 * copy stays, so signing in again merges it back.
 */
export function useAccountSync({
  account,
  api,
  checkpoints,
  indexes,
  isReady,
  setAccount,
  store,
}: {
  account: Account
  api: AccountApi
  checkpoints: Checkpoints<Schemas> | undefined
  indexes: Indexes<Schemas> | undefined
  isReady: boolean
  setAccount: (account: Account | undefined) => void
  store: AppStore
}) {
  useEffect(() => {
    if (!isReady || indexes === undefined || checkpoints === undefined) {
      return
    }
    return startSync(store, {
      url: api.syncUrl(account.token),
      onStatus: setSyncStatus,
      onRemoteChange: () => {
        forgetUndoHistory({ store, indexes, checkpoints })
      },
    })
  }, [account.token, api, checkpoints, indexes, isReady, store])

  useEffect(() => {
    void api.checkSession(account.token).then((check) => {
      if (check === "signedOut") {
        setAccount(undefined)
      }
    })
  }, [account.token, api, setAccount])
}
