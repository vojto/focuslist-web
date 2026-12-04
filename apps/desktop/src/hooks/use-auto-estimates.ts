import { useEffect } from "react"
import { startAutoEstimates } from "../store/auto-estimate"
import { useDb } from "@focuslist/core/hooks"

// Keeps the tasks' automatic estimates current for as long as the app is on
// screen (see store/auto-estimate.ts).
export function useAutoEstimates() {
  const db = useDb()
  useEffect(() => startAutoEstimates(db), [db])
}
