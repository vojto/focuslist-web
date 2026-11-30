import { useDb } from "../../store/hooks"
import { createProject } from "../../store/operations/lists"
import { ContextMenu, ContextMenuItem } from "../../ui/context-menu"
import ToolbarButton from "../../ui/toolbar-button"
import WindowDragStrip from "../../ui/window-drag-strip"
import { usePaneViews } from "../../hooks/use-pane-view"
import { openInPane } from "../../store/operations/panes"
import {
  LEFT_PANE_ID,
  listView,
  NEXT_VIEW,
  viewListId,
  WEEK_VIEW,
  type ListId,
} from "../../store/schema"
import ProjectList from "./project-list"
import ViewRow from "./view-row"
import SfIcon from "../../ui/sf-icon"
import BottomBar from "../../ui/bottom-bar"

export default function Sidebar() {
  const db = useDb()
  // The row that reads as selected is the view in the primary pane.
  const selectedListId = viewListId(usePaneViews().left)

  const handleSelect = (listId: ListId) => {
    openInPane(db, LEFT_PANE_ID, listView(listId))
  }

  const handleNewProject = () => {
    createProject(db)
  }

  return (
    <aside className="flex h-full min-h-0 min-w-0 flex-col bg-neutral-100">
      <WindowDragStrip />
      {/* The pane's counterpart: right-clicking the empty space around the
          list offers what the footer button does. A project row right-clicked
          opens its own menu instead and stops the event there. */}
      <ContextMenu
        trigger={
          <div className="flex-1 overflow-y-auto px-3 pb-3 pt-3">
            <div className="mb-4">
              <ViewRow label="Next" symbol="star.fill" view={NEXT_VIEW} />
              <ViewRow label="This Week" symbol="calendar" view={WEEK_VIEW} />
            </div>
            <ProjectList
              onSelect={handleSelect}
              selectedListId={selectedListId}
            />
          </div>
        }
      >
        <ContextMenuItem onClick={handleNewProject}>
          New project
        </ContextMenuItem>
      </ContextMenu>

      <BottomBar>
        <ToolbarButton onClick={handleNewProject}>
          <SfIcon className="size-3" name="plus" />
          New project
        </ToolbarButton>
      </BottomBar>
    </aside>
  )
}
