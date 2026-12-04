import type { Db } from "@focuslist/core/hooks"
import { judgeEstimate } from "./jev"
import {
  autoEstimateTitle,
  isAutoEstimateDue,
  recordAutoEstimate,
} from "@focuslist/core/operations/estimates"
import type { TodoId } from "@focuslist/core/schema"
import { setTodoEstimating } from "@focuslist/core/ui-store"

// Keeps every task's automatic estimate current, the way a model callback
// would: a row listener on the todos table looks at each task that changed
// and asks Jev about the ones whose estimate is due
// (operations/estimates.ts). Started once the document has loaded, and on
// start it goes through every task, which is what estimates the tasks
// written before this existed and the ones the CLI added while the app was
// closed.
//
// Gotchas: a title is asked about once it has settled for DEBOUNCE_MS, so
// typing in the editor is one request, not one per keystroke. A request
// that fails is not retried for the same title this session — otherwise a
// missing key or a dead network would ask again on every change. At most
// MAX_REQUESTS are out at once, since the first launch finds every open
// task due.

const DEBOUNCE_MS = 500
const MAX_REQUESTS = 4

export function startAutoEstimates(db: Db): () => void {
  const timers = new Map<TodoId, ReturnType<typeof setTimeout>>()
  const requested = new Set<string>()
  const waiting: (() => void)[] = []
  let running = 0

  async function inTurn<T>(run: () => Promise<T>): Promise<T> {
    while (running >= MAX_REQUESTS) {
      await new Promise<void>((resolve) => waiting.push(resolve))
    }
    running += 1
    try {
      return await run()
    } finally {
      running -= 1
      waiting.shift()?.()
    }
  }

  function check(todoId: TodoId) {
    const pending = timers.get(todoId)
    if (pending !== undefined) clearTimeout(pending)
    timers.delete(todoId)

    const title = autoEstimateTitle(db, todoId)
    if (!isAutoEstimateDue(db, todoId) || requested.has(key(todoId, title))) {
      setTodoEstimating(todoId, false)
      return
    }

    setTodoEstimating(todoId, true)
    timers.set(
      todoId,
      setTimeout(() => {
        timers.delete(todoId)
        void estimate(todoId, title)
      }, DEBOUNCE_MS),
    )
  }

  async function estimate(todoId: TodoId, title: string) {
    requested.add(key(todoId, title))
    const picked = await inTurn(() => judgeEstimate(title))
    // The task may have changed while Jev was answering; then a newer check
    // owns it, and this answer is for a title it no longer has.
    if (timers.has(todoId) || autoEstimateTitle(db, todoId) !== title) return
    if (picked !== undefined && isAutoEstimateDue(db, todoId)) {
      recordAutoEstimate(db, todoId, title, picked)
    }
    setTodoEstimating(todoId, false)
  }

  const listenerId = db.store.addRowListener(
    "todos",
    null,
    (_store, _t, id) => {
      check(id)
    },
  )
  for (const todoId of db.store.getRowIds("todos")) check(todoId)

  return () => {
    db.store.delListener(listenerId)
    for (const [todoId, timer] of timers) {
      clearTimeout(timer)
      setTodoEstimating(todoId, false)
    }
    timers.clear()
  }
}

function key(todoId: TodoId, title: string): string {
  return `${todoId}\n${title}`
}
