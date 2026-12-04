import { useSignIn } from "@focuslist/core/use-sign-in"
import type { SyntheticEvent } from "react"
import { accountApi, useAccountStore } from "../store/account"

/*
 * What the app shows until someone signs in: an email address, then the
 * six-digit code the server emails to it (@focuslist/core/use-sign-in).
 * Signing in stores the account, and the app opens on its document.
 */
export default function SignInScreen() {
  const signIn = useSignIn(accountApi, useAccountStore.getState().setAccount)

  const handleSubmit = (event: SyntheticEvent) => {
    event.preventDefault()
    void signIn.submit()
  }

  return (
    <div className="flex h-screen flex-col bg-neutral-50">
      {/* The window has no title bar; this strip is what drags it. */}
      <div className="h-12 shrink-0" data-tauri-drag-region />
      <div className="flex flex-1 items-center justify-center pb-24">
        <form className="w-72" onSubmit={handleSubmit}>
          <h1 className="text-xl font-semibold text-neutral-900">
            Sign in to FocusList
          </h1>
          <p className="mt-1 text-sm text-neutral-500">
            {signIn.isAwaitingCode
              ? `Enter the code we sent to ${signIn.email}.`
              : "Your tasks stay in sync on all your devices."}
          </p>
          {signIn.isAwaitingCode ? (
            <input
              aria-label="Code"
              autoComplete="one-time-code"
              className={INPUT_CLASS}
              inputMode="numeric"
              key="code"
              onChange={(event) => {
                signIn.setCode(event.target.value)
              }}
              placeholder="123456"
              ref={focusOnMount}
              value={signIn.code}
            />
          ) : (
            <input
              aria-label="Email"
              autoComplete="email"
              className={INPUT_CLASS}
              key="email"
              onChange={(event) => {
                signIn.setEmail(event.target.value)
              }}
              placeholder="you@example.com"
              ref={focusOnMount}
              type="email"
              value={signIn.emailDraft}
            />
          )}
          {signIn.error === undefined ? null : (
            <p className="mt-2 text-sm text-red-600">{signIn.error}</p>
          )}
          <button
            className="mt-4 w-full rounded-md bg-neutral-900 py-2 text-sm font-medium text-white outline-none transition enabled:hover:bg-neutral-800 disabled:opacity-50"
            disabled={signIn.isWorking}
            type="submit"
          >
            {signIn.isAwaitingCode ? "Sign In" : "Continue"}
          </button>
          {signIn.isAwaitingCode ? (
            <button
              className="mt-3 w-full text-sm text-neutral-500 outline-none hover:text-neutral-700"
              onClick={signIn.startOver}
              type="button"
            >
              Use a different email
            </button>
          ) : null}
        </form>
      </div>
    </div>
  )
}

const INPUT_CLASS =
  "mt-5 w-full rounded-md border border-neutral-300 bg-white px-3 py-2 text-sm text-neutral-900 outline-none placeholder:text-neutral-400 focus:border-neutral-400"

// Puts the cursor in a field as soon as it shows, for each of the two steps.
function focusOnMount(element: HTMLInputElement | null) {
  element?.focus()
}
