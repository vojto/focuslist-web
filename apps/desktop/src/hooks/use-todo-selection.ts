import type { PaneId, TodoId } from "@focuslist/core/schema"
import { useUiStore } from "@focuslist/core/ui-store"

export function useIsTodoSelected(paneId: PaneId, todoId: TodoId): boolean {
  return useUiStore(
    (ui) => ui.selectedTodoId === todoId && ui.selectedTodoPaneId === paneId,
  )
}
