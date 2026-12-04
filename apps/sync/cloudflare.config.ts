import { bindings, defineConfig, exports } from "cf/config"

/*
 * The sync server's Cloudflare setup: one Worker at sync.focuslist.app with
 * two kinds of Durable Object, a document per account (DocumentRoom) and the
 * one that keeps accounts and sign-in codes (Accounts), plus email sending
 * for the codes. Deploy with `npm run deploy -w @focuslist/sync`.
 */

const WORKER_NAME = "focuslist-sync"

export default defineConfig({
  worker: {
    name: WORKER_NAME,
    entrypoint: "./src/index.ts",
    compatibilityDate: "2026-11-01",
    domains: ["sync.focuslist.app"],
    exports: {
      DocumentRoom: exports.durableObject({ storage: "sqlite" }),
      Accounts: exports.durableObject({ storage: "sqlite" }),
    },
    env: {
      DOCUMENTS: bindings.durableObject({
        worker: WORKER_NAME,
        exportName: "DocumentRoom",
      }),
      ACCOUNTS: bindings.durableObject({
        worker: WORKER_NAME,
        exportName: "Accounts",
      }),
      EMAIL: bindings.sendEmail({
        allowedSenderAddresses: ["signin@focuslist.app"],
      }),
    },
  },
})
