import type { ListId } from "@focuslist/core/schema"
import { useUiStore } from "@focuslist/core/ui-store"

// The project list's counterpart to use-todo-editing: which project row is
// in inline rename. No pane to pair it with: there is one project list, in
// the sidebar.
export function useIsProjectEditing(projectId: ListId): boolean {
  return useUiStore((ui) => ui.editingProjectId === projectId)
}
