import { isTauri } from "@tauri-apps/api/core"
import { fetch as tauriFetch } from "@tauri-apps/plugin-http"
import { TASK_ESTIMATES, type TaskEstimateKey } from "../ui/task-estimates"

// Asks TypeSafe's Jev, a judgment model, which estimate fits a task. Jev
// answers typed questions rather than chatting: one choice question with
// the catalog's options, each described the way a person would size work,
// and it answers with the option it picked. The same API FoodMark's judges
// use (RubyLLM's SystemOne protocol), called directly — no backend.
//
// Gotchas: TypeSafe turns away any request carrying a browser origin. The
// Mac app sends through the Tauri HTTP plugin with the Origin header
// removed; a plain browser goes through the dev server's proxy
// (vite.config.ts), which removes it there.

const MODEL = "jev-latest"
const ENDPOINT = isTauri()
  ? "https://api.typesafe.ai/v1/systemone"
  : "/typesafe/v1/systemone"

// What each option means to Jev. Every estimate in the catalog needs one,
// which the type enforces, so a new kind of work cannot be added without
// saying when to pick it.
const CRITERIA: Record<
  TaskEstimateKey,
  { rules: string[]; examples: string[] }
> = {
  "10m": {
    rules: [
      "A small, clear task that can be done in one short sitting",
      "Nothing to figure out first: the next step is obvious",
    ],
    examples: [
      "reply to Anna's email",
      "pay the electricity bill",
      "book a table",
    ],
  },
  "30m": {
    rules: [
      "A task that takes some focus but fits in one sitting",
      "A little thinking or a few steps, but the way through is known",
    ],
    examples: [
      "write the meeting notes",
      "fix the typo bug and ship it",
      "plan the weekend trip",
    ],
  },
  "60m": {
    rules: [
      "A substantial piece of focused work, about an hour or more, still done in one go",
      "Needs real thinking, writing, or building",
    ],
    examples: [
      "draft the blog post",
      "review the pull request carefully",
      "prepare the slides",
    ],
  },
  project: {
    rules: [
      "Too big for one sitting: an outcome that takes many steps over days",
      "Would need to be broken into smaller tasks to get started",
    ],
    examples: [
      "redesign the website",
      "move to a new apartment",
      "learn Spanish",
    ],
  },
  errand: {
    rules: [
      "Means leaving the house or going somewhere in person",
      "Its cost is the trip, not the time at a desk",
    ],
    examples: [
      "buy milk",
      "pick up the package at the post office",
      "get a haircut",
    ],
  },
  call: {
    rules: ["Done by calling someone on the phone"],
    examples: ["call the dentist", "phone the bank about the card", "call mom"],
  },
}

const QUESTION = {
  type: "choice",
  instructions:
    "This is one task from someone's todo list. How much does it cost to do? Pick the kind of work it is when it is an errand, a phone call, or a whole project; otherwise how long it takes.",
  criteria: CRITERIA,
}

interface JevResponse {
  answers?: { estimate?: { choice?: unknown } }
}

// The estimate Jev picked, or undefined when there is no key, the request
// failed, or the answer names nothing in the catalog. Never throws: an
// estimate is a nicety, and a task without one still draws.
export async function judgeEstimate(task: string): Promise<string | undefined> {
  if (__TYPESAFE_API_KEY__ === "") return undefined

  const send = isTauri() ? tauriFetch : fetch
  try {
    const response = await send(ENDPOINT, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${__TYPESAFE_API_KEY__}`,
        "Content-Type": "application/json",
        // Empty asks the HTTP plugin to send no Origin (see the gotchas).
        ...(isTauri() ? { Origin: "" } : {}),
      },
      body: JSON.stringify({
        model: MODEL,
        state: task,
        questions: { estimate: QUESTION },
      }),
    })
    if (!response.ok) {
      console.warn(
        "Jev estimate failed",
        response.status,
        await response.text(),
      )
      return undefined
    }
    const choice = ((await response.json()) as JevResponse).answers?.estimate
      ?.choice
    return typeof choice === "string" && choice in TASK_ESTIMATES
      ? choice
      : undefined
  } catch (error) {
    console.warn("Jev estimate failed", error)
    return undefined
  }
}
