import { usePaneViews } from "../../hooks/use-pane-view"
import { useDb } from "../../store/hooks"
import { openInPane } from "../../store/operations/panes"
import { isSameView, LEFT_PANE_ID, type PaneView } from "../../store/schema"
import { ContextMenu } from "../../ui/context-menu"
import OpenViewMenuItems from "./open-view-menu-items"
import ProjectRowCard from "./project-row-card"

/*
 * A sidebar row for one of the fixed views above the projects: Next and This
 * Week. A click opens the view in the left pane, like a project row, and the
 * right-click menu can open it in either pane. Unlike a project it cannot be
 * renamed, reordered or deleted, which is why it is not a ProjectRow.
 */
export default function ViewRow({
  label,
  symbol,
  view,
}: {
  label: string
  symbol: string
  view: PaneView
}) {
  const db = useDb()
  const isSelected = isSameView(usePaneViews().left, view)

  return (
    <ContextMenu
      trigger={
        <button
          aria-current={isSelected ? "true" : undefined}
          className="block w-full outline-none"
          onClick={() => {
            openInPane(db, LEFT_PANE_ID, view)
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
            label={label}
            symbol={symbol}
          />
        </button>
      }
    >
      <OpenViewMenuItems view={view} />
    </ContextMenu>
  )
}
