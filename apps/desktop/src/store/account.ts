import { createAccountApi, createAccountStore } from "@focuslist/core/account"

/*
 * The desktop app's account: who is signed in, kept in localStorage, and the
 * sync server it talks to. A dev build (`npm run dev`) talks to the server
 * running locally (`npm run dev -w @focuslist/sync`), which prints sign-in
 * codes instead of needing an inbox; the Mac app to sync.focuslist.app.
 */

const SYNC_SERVER_URL = import.meta.env.DEV
  ? "http://localhost:8787"
  : "https://sync.focuslist.app"

export const accountApi = createAccountApi(SYNC_SERVER_URL)

export const useAccountStore = createAccountStore(() => localStorage)
