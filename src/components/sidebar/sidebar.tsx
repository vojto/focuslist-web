import { usePaneViews } from "../../hooks/use-pane-view"
import { shortcutLabel } from "../../keyboard/keymap"
import { useDb } from "../../store/hooks"
import { createProject } from "../../store/operations/lists"
import { openDashboard, openProject } from "../../store/operations/panes"
import { isSameView, NEXT_VIEW, viewListId } from "../../store/schema"
import BottomBar from "../../ui/bottom-bar"
import { ContextMenu, ContextMenuItem } from "../../ui/context-menu"
import SfIcon from "../../ui/sf-icon"
import ToolbarButton from "../../ui/toolbar-button"
import TopBar from "../../ui/top-bar"
import HistoryButtons from "./history-buttons"
import ProjectList from "./project-list"
import SidebarRowCard from "./sidebar-row-card"

/*
 * The column on the left: the Dashboard, then the projects. Each row fills
 * both panes: the Dashboard puts Next on the left and This Week on the
 * right, a project goes on the left with its Logbook on the right. The row
 * for what the left pane shows reads as selected, and hovering a row shows
 * its shortcut. Projects are made, renamed, reordered and deleted here.
 */
export default function Sidebar() {
  const db = useDb()
  const leftView = usePaneViews().left

  const handleNewProject = () => {
    createProject(db)
  }

  return (
    <aside className="flex h-full min-h-0 min-w-0 flex-col bg-neutral-100">
      {/* Where the window's title bar would be: the traffic lights sit on
          its left (centered in it by tauri.conf.json), back and forward on
          its right. */}
      <TopBar>
        <HistoryButtons />
      </TopBar>
      {/* Right-clicking the empty space offers what the footer button does.
          A row right-clicked opens its own menu and stops the event there. */}
      <ContextMenu
        trigger={
          <div className="flex-1 overflow-y-auto px-3 pb-3 pt-3">
            <button
              className="mb-4 block w-full outline-none"
              onClick={() => {
                openDashboard(db)
              }}
              type="button"
            >
              <SidebarRowCard
                isSelected={isSameView(leftView, NEXT_VIEW)}
                label="Dashboard"
                shortcut={shortcutLabel("dashboard.open")}
                symbol="star.fill"
              />
            </button>
            <ProjectList
              onOpen={(listId) => {
                openProject(db, listId)
              }}
              selectedListId={viewListId(leftView)}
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
