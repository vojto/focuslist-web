import { useDb } from "../../store/hooks"
import { createProject } from "../../store/operations/lists"
import { ContextMenu, ContextMenuItem } from "../../ui/context-menu"
import ToolbarButton from "../../ui/toolbar-button"
import WindowDragStrip from "../../ui/window-drag-strip"
import { usePaneListId } from "../../hooks/use-pane-view"
import { closePane, openInPane } from "../../store/operations/panes"
import {
  LEFT_PANE_ID,
  listView,
  TODAY_LIST_ID,
  type ListId,
} from "../../store/schema"
import ProjectList from "./project-list"
import TodayRow from "./today-row"
import SfIcon from "../../ui/sf-icon"
import BottomBar from "../../ui/bottom-bar"

export default function Sidebar() {
  const db = useDb()
  // The row that reads as selected is the list in the primary pane.
  const selectedListId = usePaneListId(LEFT_PANE_ID)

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
          <div
            className="flex-1 overflow-y-auto px-3 pb-3 pt-3"
            // A plain click on the empty space deselects, as it does in a
            // task list: no row is selected and the primary pane empties.
            onPointerDown={(event) => {
              const isOnRow =
                (event.target as Element).closest("button, input") !== null
              if (event.button === 0 && !isOnRow) {
                closePane(db, LEFT_PANE_ID)
              }
            }}
          >
            <TodayRow
              isSelected={selectedListId === TODAY_LIST_ID}
              onSelect={handleSelect}
            />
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
