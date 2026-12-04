import { useState } from "react"
import type { Account, AccountApi } from "./account"

/*
 * The two steps of signing in, for the desktop's and the phone's sign-in
 * screens, which only draw them: an email address, then the six-digit code
 * the server sends to it. submit() does whichever step is showing; a
 * failure leaves its message in `error`. Signing in hands the account to
 * setAccount, the app's account store's writer.
 */
export function useSignIn(
  api: AccountApi,
  setAccount: (account: Account) => void,
) {
  const [email, setEmail] = useState("")
  const [code, setCode] = useState("")
  const [isAwaitingCode, setIsAwaitingCode] = useState(false)
  const [isWorking, setIsWorking] = useState(false)
  const [error, setError] = useState<string | undefined>(undefined)

  const submit = async () => {
    setIsWorking(true)
    setError(undefined)
    try {
      if (isAwaitingCode) {
        setAccount(await api.verifyCode(email.trim(), code.trim()))
      } else {
        await api.requestCode(email.trim())
        setIsAwaitingCode(true)
      }
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : String(caught))
    } finally {
      setIsWorking(false)
    }
  }

  // Back to the email step, to send a code somewhere else.
  const startOver = () => {
    setIsAwaitingCode(false)
    setCode("")
    setError(undefined)
  }

  return {
    code,
    email: email.trim(),
    emailDraft: email,
    error,
    isAwaitingCode,
    isWorking,
    setCode,
    setEmail,
    startOver,
    submit,
  }
}
