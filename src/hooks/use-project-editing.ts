import type { ListId } from "../store/schema"
import { useUiStore } from "../store/ui-store"

// The project list's counterpart to use-todo-editing: which project row is
// in inline rename. No pane to pair it with: a project is renamed in
// whichever empty pane's menu shows it.
export function useIsProjectEditing(projectId: ListId): boolean {
  return useUiStore((ui) => ui.editingProjectId === projectId)
}
