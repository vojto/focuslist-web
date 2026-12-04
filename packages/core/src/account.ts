import { create } from "zustand"
import {
  createJSONStorage,
  persist,
  type StateStorage,
} from "zustand/middleware"

/*
 * Signing in to the sync server (apps/sync), for the desktop and the mobile
 * app. The server emails a six-digit code; trading it in gives a session
 * token, which every later request carries and which opens the account's
 * document for syncing (see ./sync.ts).
 *
 * The account (email and token) is kept by a small store each app creates
 * with createAccountStore, handing it somewhere to keep the account between
 * launches: localStorage on the desktop, the keychain on a phone.
 */

export interface Account {
  email: string
  token: string
}

// What the server said about a saved session. "unreachable" is not a
// verdict: offline, the app keeps working and syncs once it is back.
export type SessionCheck = "valid" | "signedOut" | "unreachable"

export function createAccountApi(serverUrl: string) {
  const request = async (
    path: string,
    init: { method: "GET" | "POST"; body?: unknown; token?: string },
  ) => {
    const response = await fetch(`${serverUrl}${path}`, {
      method: init.method,
      headers: {
        "Content-Type": "application/json",
        ...(init.token === undefined
          ? {}
          : { Authorization: `Bearer ${init.token}` }),
      },
      body: init.body === undefined ? undefined : JSON.stringify(init.body),
    }).catch(() => {
      throw new Error("Can't reach the server. Check your connection.")
    })
    const body = (await response.json().catch(() => ({}))) as {
      error?: string
      token?: string
      email?: string
    }
    return { status: response.status, body }
  }

  return {
    // Emails a code. Throws with a message fit to show when it can't.
    async requestCode(email: string) {
      const { status, body } = await request("/auth/code", {
        method: "POST",
        body: { email },
      })
      if (status !== 200) {
        throw new Error(body.error ?? "Couldn't send the code. Try again.")
      }
    },

    // Trades a code for the account. Throws with a message fit to show.
    async verifyCode(email: string, code: string): Promise<Account> {
      const { status, body } = await request("/auth/verify", {
        method: "POST",
        body: { email, code },
      })
      if (status !== 200 || body.token === undefined) {
        throw new Error(body.error ?? "Couldn't sign in. Try again.")
      }
      return { email: body.email ?? email, token: body.token }
    },

    async checkSession(token: string): Promise<SessionCheck> {
      try {
        const { status } = await request("/auth/session", {
          method: "GET",
          token,
        })
        return status === 401 ? "signedOut" : "valid"
      } catch {
        return "unreachable"
      }
    },

    // Ends the session on the server. Best effort: signing out on this
    // device does not wait for it.
    async signOut(token: string) {
      await request("/auth/sign-out", { method: "POST", token }).catch(
        () => undefined,
      )
    },

    // Where ./sync.ts connects for this account's document.
    syncUrl(token: string) {
      return `${serverUrl.replace(/^http/, "ws")}/sync?token=${encodeURIComponent(token)}`
    },
  }
}

export type AccountApi = ReturnType<typeof createAccountApi>

interface AccountState {
  account: Account | undefined
  setAccount: (account: Account | undefined) => void
}

export function createAccountStore(getStorage: () => StateStorage) {
  return create<AccountState>()(
    persist(
      (set) => ({
        account: undefined,
        setAccount: (account) => {
          set({ account })
        },
      }),
      {
        name: "focuslist-account",
        storage: createJSONStorage(getStorage),
        partialize: (state) => ({ account: state.account }),
      },
    ),
  )
}
