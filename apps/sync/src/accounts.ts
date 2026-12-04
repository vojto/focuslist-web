import { DurableObject } from "cloudflare:workers"

/*
 * Keeps who can sign in: the six-digit codes sent by email and the sessions
 * they turn into. There is one Accounts object for the whole service (see
 * index.ts), holding two SQLite tables. An account is just an email address;
 * it exists from the first time a code for it is redeemed.
 *
 * Codes and tokens are stored hashed, so the tables alone let nobody in. A
 * code lasts 10 minutes and allows 5 tries; a new one can be asked for after
 * 30 seconds. A session lasts until the device signs out.
 */

const CODE_LIFETIME_MS = 10 * 60 * 1000
const MAX_CODE_ATTEMPTS = 5
const RESEND_AFTER_MS = 30 * 1000

export type IssuedCode = { code: string } | { waitSeconds: number }

export class Accounts extends DurableObject {
  constructor(ctx: DurableObjectState, env: Cloudflare.Env) {
    super(ctx, env)
    this.ctx.storage.sql.exec(`
      CREATE TABLE IF NOT EXISTS codes (
        email TEXT PRIMARY KEY,
        code_hash TEXT NOT NULL,
        sent_at INTEGER NOT NULL,
        attempts INTEGER NOT NULL
      );
      CREATE TABLE IF NOT EXISTS sessions (
        token_hash TEXT PRIMARY KEY,
        email TEXT NOT NULL,
        created_at INTEGER NOT NULL
      );
    `)
  }

  async issueCode(email: string): Promise<IssuedCode> {
    const now = Date.now()
    const previous = this.ctx.storage.sql
      .exec<{ sent_at: number }>(
        "SELECT sent_at FROM codes WHERE email = ?",
        email,
      )
      .toArray()[0]
    if (previous !== undefined && now - previous.sent_at < RESEND_AFTER_MS) {
      return {
        waitSeconds: Math.ceil(
          (RESEND_AFTER_MS - (now - previous.sent_at)) / 1000,
        ),
      }
    }
    const random = crypto.getRandomValues(new Uint32Array(1))[0] ?? 0
    const code = String(random % 1_000_000).padStart(6, "0")
    this.ctx.storage.sql.exec(
      "INSERT OR REPLACE INTO codes (email, code_hash, sent_at, attempts) VALUES (?, ?, ?, 0)",
      email,
      await sha256(`${email}:${code}`),
      now,
    )
    return { code }
  }

  // The session token, or undefined when the code is wrong or used up.
  async redeemCode(email: string, code: string): Promise<string | undefined> {
    const row = this.ctx.storage.sql
      .exec<{ code_hash: string; sent_at: number; attempts: number }>(
        "SELECT code_hash, sent_at, attempts FROM codes WHERE email = ?",
        email,
      )
      .toArray()[0]
    if (
      row === undefined ||
      Date.now() - row.sent_at > CODE_LIFETIME_MS ||
      row.attempts >= MAX_CODE_ATTEMPTS
    ) {
      return undefined
    }
    if (row.code_hash !== (await sha256(`${email}:${code}`))) {
      this.ctx.storage.sql.exec(
        "UPDATE codes SET attempts = attempts + 1 WHERE email = ?",
        email,
      )
      return undefined
    }
    this.ctx.storage.sql.exec("DELETE FROM codes WHERE email = ?", email)
    const token = randomToken()
    this.ctx.storage.sql.exec(
      "INSERT INTO sessions (token_hash, email, created_at) VALUES (?, ?, ?)",
      await sha256(token),
      email,
      Date.now(),
    )
    return token
  }

  async emailForToken(token: string): Promise<string | undefined> {
    return this.ctx.storage.sql
      .exec<{ email: string }>(
        "SELECT email FROM sessions WHERE token_hash = ?",
        await sha256(token),
      )
      .toArray()[0]?.email
  }

  async endSession(token: string) {
    this.ctx.storage.sql.exec(
      "DELETE FROM sessions WHERE token_hash = ?",
      await sha256(token),
    )
  }
}

async function sha256(text: string) {
  const digest = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(text),
  )
  return [...new Uint8Array(digest)]
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("")
}

function randomToken() {
  return [...crypto.getRandomValues(new Uint8Array(32))]
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("")
}
