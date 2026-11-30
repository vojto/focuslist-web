import { ContextMenu } from "../../ui/context-menu"
import OpenListMenuItems from "./open-list-menu-items"
import ProjectRowCard from "./project-row-card"
import { NEXT_LIST_ID } from "../../store/schema"

/*
 * The sidebar's row for Next, sitting above the projects. Next is a list
 * like any other, so it opens in either pane. Unlike a project it cannot be
 * renamed, reordered or deleted, which is why it is not a ProjectRow.
 */
export default function NextRow({
  isSelected,
  onSelect,
}: {
  isSelected: boolean
  onSelect: (listId: string) => void
}) {
  return (
    <ContextMenu
      trigger={
        <button
          aria-current={isSelected ? "true" : undefined}
          className="block w-full outline-none"
          onClick={() => {
            onSelect(NEXT_LIST_ID)
          }}
          // Keeps the right-click from also reaching the sidebar behind,
          // whose own menu offers New project.
          onContextMenu={(event) => {
            event.stopPropagation()
          }}
          type="button"
        >
          <ProjectRowCard
            isSelected={isSelected}
            label="Next"
            symbol="star.fill"
          />
        </button>
      }
    >
      <OpenListMenuItems listId={NEXT_LIST_ID} />
    </ContextMenu>
  )
}
