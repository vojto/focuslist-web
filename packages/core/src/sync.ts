import type { Status } from "tinybase/persisters/with-schemas"
import type { Synchronizer } from "tinybase/synchronizers/with-schemas"
import { createWsSynchronizer } from "tinybase/synchronizers/synchronizer-ws-client/with-schemas"
import type { AppStore, Schemas } from "./schema"

/*
 * Keeps this device's copy of the document in step with the sync server
 * (apps/sync), for the desktop and the mobile app alike. It opens a
 * WebSocket to the server and hands it to TinyBase's synchronizer, which
 * merges both ways: what changed here goes up, what changed elsewhere comes
 * down, and for each cell the newer write wins. A dropped connection is
 * retried, waiting a little longer each time, for as long as sync runs.
 */

export type SyncStatus = "connecting" | "synced" | "offline"

interface SyncOptions {
  // The server's WebSocket address, with the session token in it.
  url: string
  onStatus: (status: SyncStatus) => void
  // Called after a change from another device has landed in the store.
  onRemoteChange: () => void
}

// How long to wait before each reconnect, in seconds; the last repeats.
const RETRY_DELAYS = [1, 2, 5, 10, 30]

// How long the synchronizer waits for the server to answer a request.
const REQUEST_TIMEOUT_SECONDS = 10

// TinyBase's Status.Loading, an enum that only exists as a type.
const LOADING = 1 as Status.Loading

// Starts syncing and returns a function that stops it.
export function startSync(store: AppStore, options: SyncOptions): () => void {
  let isStopped = false
  let failedAttempts = 0
  let retryTimer: ReturnType<typeof setTimeout> | undefined
  let stopConnection: (() => void) | undefined

  const retry = () => {
    options.onStatus("offline")
    const delay =
      RETRY_DELAYS[Math.min(failedAttempts, RETRY_DELAYS.length - 1)]
    failedAttempts++
    retryTimer = setTimeout(() => void connect(), (delay ?? 30) * 1000)
  }

  const connect = async () => {
    if (failedAttempts === 0) {
      options.onStatus("connecting")
    }
    const webSocket = new WebSocket(options.url)
    const synchronizer = await createWsSynchronizer(
      store,
      webSocket,
      REQUEST_TIMEOUT_SECONDS,
    )
    // createWsSynchronizer settles on open and on error alike.
    if (isStopped || webSocket.readyState !== WebSocket.OPEN) {
      void synchronizer.destroy()
      if (!isStopped) {
        retry()
      }
      return
    }
    const stopReporting = reportRemoteChanges(
      store,
      synchronizer,
      options.onRemoteChange,
    )
    stopConnection = () => {
      stopReporting()
      void synchronizer.destroy()
    }
    webSocket.addEventListener("close", () => {
      stopConnection?.()
      stopConnection = undefined
      if (!isStopped) {
        retry()
      }
    })
    await synchronizer.startSync()
    failedAttempts = 0
    options.onStatus("synced")
  }

  void connect()

  return () => {
    isStopped = true
    clearTimeout(retryTimer)
    stopConnection?.()
  }
}

// The synchronizer is a persister whose status reads "loading" exactly
// while it writes what it received into the store; nothing made here is
// written then. Returns the function that stops reporting.
function reportRemoteChanges(
  store: AppStore,
  synchronizer: Synchronizer<Schemas>,
  onRemoteChange: () => void,
) {
  const listenerId = store.addDidFinishTransactionListener(() => {
    if (synchronizer.getStatus() === LOADING) {
      onRemoteChange()
    }
  })
  return () => {
    store.delListener(listenerId)
  }
}
