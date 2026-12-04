import { useState, type SyntheticEvent } from "react"
import { accountApi, useAccountStore } from "../store/account"

/*
 * What the app shows until someone signs in: an email address, then the
 * six-digit code the server emails to it (@focuslist/core/account). Signing
 * in stores the account, and the app opens on its document.
 */
export default function SignInScreen() {
  const [email, setEmail] = useState("")
  const [code, setCode] = useState("")
  const [isAwaitingCode, setIsAwaitingCode] = useState(false)
  const [isWorking, setIsWorking] = useState(false)
  const [error, setError] = useState<string | undefined>(undefined)

  const run = async (work: () => Promise<void>) => {
    setIsWorking(true)
    setError(undefined)
    try {
      await work()
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : String(caught))
    } finally {
      setIsWorking(false)
    }
  }

  const handleSubmit = (event: SyntheticEvent) => {
    event.preventDefault()
    void run(async () => {
      if (isAwaitingCode) {
        const account = await accountApi.verifyCode(email.trim(), code.trim())
        useAccountStore.getState().setAccount(account)
      } else {
        await accountApi.requestCode(email.trim())
        setIsAwaitingCode(true)
      }
    })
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
            {isAwaitingCode
              ? `Enter the code we sent to ${email.trim()}.`
              : "Your tasks stay in sync on all your devices."}
          </p>
          {isAwaitingCode ? (
            <input
              aria-label="Code"
              autoComplete="one-time-code"
              ref={focusOnMount}
              className={INPUT_CLASS}
              inputMode="numeric"
              key="code"
              onChange={(event) => {
                setCode(event.target.value)
              }}
              placeholder="123456"
              value={code}
            />
          ) : (
            <input
              aria-label="Email"
              autoComplete="email"
              ref={focusOnMount}
              className={INPUT_CLASS}
              key="email"
              onChange={(event) => {
                setEmail(event.target.value)
              }}
              placeholder="you@example.com"
              type="email"
              value={email}
            />
          )}
          {error === undefined ? null : (
            <p className="mt-2 text-sm text-red-600">{error}</p>
          )}
          <button
            className="mt-4 w-full rounded-md bg-neutral-900 py-2 text-sm font-medium text-white outline-none transition enabled:hover:bg-neutral-800 disabled:opacity-50"
            disabled={isWorking}
            type="submit"
          >
            {isAwaitingCode ? "Sign In" : "Continue"}
          </button>
          {isAwaitingCode ? (
            <button
              className="mt-3 w-full text-sm text-neutral-500 outline-none hover:text-neutral-700"
              onClick={() => {
                setIsAwaitingCode(false)
                setCode("")
                setError(undefined)
              }}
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
