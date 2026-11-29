import { useDb } from "../../store/hooks"
import { createProject } from "../../store/operations/lists"
import { ContextMenu, ContextMenuItem } from "../../ui/context-menu"
import ToolbarButton from "../../ui/toolbar-button"
import WindowDragStrip from "../../ui/window-drag-strip"
import { useSelectedListId } from "../../hooks/use-selected-list"
import { TODAY_LIST_ID } from "../../store/schema"
import ProjectList from "./project-list"
import TodayRow from "./today-row"
import SfIcon from "../../ui/sf-icon"

export default function Sidebar() {
  const db = useDb()
  const selectedListId = useSelectedListId()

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
            <TodayRow isSelected={selectedListId === TODAY_LIST_ID} />
            <ProjectList />
          </div>
        }
      >
        <ContextMenuItem onClick={handleNewProject}>
          New project
        </ContextMenuItem>
      </ContextMenu>

      <footer className="h-12 shrink-0 border-t border-neutral-200 bg-neutral-100 p-2">
        <ToolbarButton onClick={handleNewProject}>
          <SfIcon className="size-3" name="plus" />
          New project
        </ToolbarButton>
      </footer>
    </aside>
  )
}
