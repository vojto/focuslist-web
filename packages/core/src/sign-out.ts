import { createContext, use } from "react"

/*
 * Signing out, offered by each app's store provider, which owns the
 * device's copy of the document and so is the one that can let go of it.
 * Read with useSignOut (the desktop's account menu, the phone's header).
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
