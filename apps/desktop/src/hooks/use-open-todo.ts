import { useHasRow } from "@focuslist/core/hooks"
import type { TodoId } from "@focuslist/core/schema"
import { useUiStore } from "@focuslist/core/ui-store"

// The open task, resolved against the document, the way the selection and
// edit pairs are: an id naming a deleted row is no open task, so deleting the
// task the editor is showing empties the right column on its own and leaves
// nothing to clean up.
export function useOpenTodoId(): TodoId | undefined {
  const openTodoId = useUiStore((ui) => ui.openTodoId)
  const isOpen = useHasRow("todos", openTodoId ?? "")
  return isOpen ? openTodoId : undefined
}
