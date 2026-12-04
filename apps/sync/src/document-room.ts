import { createMergeableStore } from "tinybase"
import { createDurableObjectSqlStoragePersister } from "tinybase/persisters/persister-durable-object-sql-storage"
import { WsServerDurableObject } from "tinybase/synchronizers/synchronizer-ws-server-durable-object"

/*
 * One account's document on the server: a Durable Object per account,
 * named by the account's email (see index.ts). TinyBase does the work: the
 * devices connect over WebSocket, it merges what each sends and passes it
 * on to the others, and it keeps the merged document in the object's own
 * SQLite storage, so it is there when no device is connected.
 */

export class DocumentRoom extends WsServerDurableObject {
  override createPersister() {
    // Fragmented: a row per table row rather than one JSON blob, which
    // stays under Cloudflare's 2 MB limit for a single stored value.
    return createDurableObjectSqlStoragePersister(
      createMergeableStore(),
      this.ctx.storage.sql,
      { mode: "fragmented" },
    )
  }
}
