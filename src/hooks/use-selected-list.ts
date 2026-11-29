import type { ListId } from "../store/schema"
import { useUiStore } from "../store/ui-store"

export function useSelectedListId(): ListId | undefined {
  return useUiStore((ui) => ui.selectedListId)
}
