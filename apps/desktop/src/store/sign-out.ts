import { createContext, use } from "react"

/*
 * Signing out, offered by ./store-provider.tsx, which owns this device's
 * copy of the document and so is the one that can let go of it. Read with
 * useSignOut (the sidebar's account menu).
 */

export const SignOutContext = createContext<(() => Promise<void>) | undefined>(
  undefined,
)

export function useSignOut() {
  const signOut = use(SignOutContext)
  if (signOut === undefined) {
    throw new Error("useSignOut must be used inside StoreProvider")
  }
  return signOut
}
