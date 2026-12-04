import type { Accounts } from "./accounts"
import type { DocumentRoom } from "./document-room"
import { sendCodeEmail } from "./code-email"

/*
 * The sync server for FocusList (apps/desktop, apps/mobile). Two jobs:
 *
 * - Sign-in by email code. POST /auth/code emails a six-digit code,
 *   POST /auth/verify trades it for a session token, GET /auth/session says
 *   whose token it is, POST /auth/sign-out ends it. The app sends the token
 *   as `Authorization: Bearer <token>`.
 * - Sync. GET /sync?token=<token> opens the WebSocket TinyBase syncs over
 *   (a browser cannot put headers on a WebSocket, hence the query). The
 *   token decides which document it reaches: one Durable Object per
 *   account, so nobody can ask for someone else's.
 */

export { Accounts } from "./accounts"
export { DocumentRoom } from "./document-room"

interface Env {
  ACCOUNTS: DurableObjectNamespace<Accounts>
  DOCUMENTS: DurableObjectNamespace<DocumentRoom>
  EMAIL: SendEmail
}

// The apps run from their own origins (tauri://localhost, the dev server),
// and authenticate with a header rather than cookies, so any origin may call.
const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "Authorization, Content-Type",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    if (request.method === "OPTIONS") {
      return new Response(null, { headers: CORS_HEADERS })
    }
    const url = new URL(request.url)
    const accounts = env.ACCOUNTS.get(env.ACCOUNTS.idFromName("accounts"))
    const route = `${request.method} ${url.pathname}`

    if (route === "POST /auth/code") {
      const { email } = await readJson(request)
      if (email === undefined || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        return json({ error: "Enter a valid email address." }, 400)
      }
      const issued = await accounts.issueCode(email)
      if ("waitSeconds" in issued) {
        return json(
          { error: `Wait ${issued.waitSeconds} seconds for a new code.` },
          429,
        )
      }
      await sendCodeEmail(env.EMAIL, email, issued.code, url.hostname)
      return json({ isSent: true })
    }

    if (route === "POST /auth/verify") {
      const { email, code } = await readJson(request)
      const token =
        email === undefined || code === undefined
          ? undefined
          : await accounts.redeemCode(email, code.trim())
      if (token === undefined) {
        return json({ error: "That code didn't work. Try again." }, 400)
      }
      return json({ token, email })
    }

    if (route === "GET /auth/session") {
      const email = await emailOf(bearerToken(request), accounts)
      return email === undefined
        ? json({ error: "Signed out." }, 401)
        : json({ email })
    }

    if (route === "POST /auth/sign-out") {
      const token = bearerToken(request)
      if (token !== undefined) {
        await accounts.endSession(token)
      }
      return json({ isSignedOut: true })
    }

    if (route === "GET /sync") {
      const email = await emailOf(
        url.searchParams.get("token") ?? undefined,
        accounts,
      )
      if (email === undefined) {
        return new Response("Signed out.", { status: 401 })
      }
      return env.DOCUMENTS.get(env.DOCUMENTS.idFromName(email)).fetch(request)
    }

    return json({ error: "Not found." }, 404)
  },
}

async function emailOf(
  token: string | undefined,
  accounts: DurableObjectStub<Accounts>,
) {
  return token === undefined ? undefined : await accounts.emailForToken(token)
}

function bearerToken(request: Request) {
  return /^Bearer (.+)$/.exec(request.headers.get("Authorization") ?? "")?.[1]
}

// The fields the auth routes take, with emails compared case-blind.
async function readJson(request: Request) {
  const body: { email?: unknown; code?: unknown } = await request
    .json<{ email?: unknown; code?: unknown }>()
    .catch(() => ({}))
  return {
    email:
      typeof body.email === "string"
        ? body.email.trim().toLowerCase()
        : undefined,
    code: typeof body.code === "string" ? body.code : undefined,
  }
}

function json(body: unknown, status = 200) {
  return Response.json(body, { status, headers: CORS_HEADERS })
}
