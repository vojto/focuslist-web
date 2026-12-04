/*
 * The email that carries a sign-in code, used by index.ts. Sent from
 * focuslist.app through Cloudflare Email Sending. When the server runs
 * locally (`npm run dev -w @focuslist/sync`) the code is also printed, so
 * signing in during development needs no inbox.
 */

const SENDER = { email: "signin@focuslist.app", name: "FocusList" }

export async function sendCodeEmail(
  email: SendEmail,
  to: string,
  code: string,
  hostname: string,
) {
  if (hostname === "localhost" || hostname === "127.0.0.1") {
    console.log(`Sign-in code for ${to}: ${code}`)
  }
  await email.send({
    to,
    from: SENDER,
    subject: `${code} is your FocusList code`,
    text: `Your FocusList sign-in code is ${code}.\n\nIt works for 10 minutes. If you didn't ask for it, you can ignore this email.`,
    html: `<p>Your FocusList sign-in code is</p><p style="font-size:28px;font-weight:600;letter-spacing:4px">${code}</p><p>It works for 10 minutes. If you didn't ask for it, you can ignore this email.</p>`,
  })
}
