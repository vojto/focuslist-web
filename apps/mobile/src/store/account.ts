import { createAccountApi, createAccountStore } from "@focuslist/core/account"
import { deleteItemAsync, getItem, setItem } from "expo-secure-store"

/*
 * The phone app's account: who is signed in, kept in the keychain, and the
 * sync server it talks to. A dev build talks to the server running on this
 * Mac (`npm run dev -w @focuslist/sync`), which the simulator reaches at
 * localhost; a release build to sync.focuslist.app.
 */

const SYNC_SERVER_URL = __DEV__
  ? "http://localhost:8787"
  : "https://sync.focuslist.app"

export const accountApi = createAccountApi(SYNC_SERVER_URL)

export const useAccountStore = createAccountStore(() => ({
  getItem: (name) => getItem(name),
  setItem: (name, value) => {
    setItem(name, value)
  },
  removeItem: (name) => deleteItemAsync(name),
}))
