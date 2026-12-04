import { useHasRow } from "@focuslist/core/hooks"
import type { ListId } from "@focuslist/core/schema"
import { useUiStore } from "@focuslist/core/ui-store"

// The project the icon picker is open for, resolved against the document the
// way the open task is: an id naming a deleted project is no open picker, so
// deleting a project closes it with nothing left to clean up.
export function useIconPickerProjectId(): ListId | undefined {
  const projectId = useUiStore((ui) => ui.iconPickerProjectId)
  const isOpen = useHasRow("lists", projectId ?? "")
  return isOpen ? projectId : undefined
}
