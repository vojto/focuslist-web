import { usePaneViews } from "../../hooks/use-pane-view"
import { shortcutLabel } from "../../keyboard/keymap"
import { useDb } from "../../store/hooks"
import { createProject } from "../../store/operations/lists"
import { openInPane } from "../../store/operations/panes"
import {
  isSameView,
  LEFT_PANE_ID,
  listView,
  viewListId,
} from "../../store/schema"
import BottomBar from "../../ui/bottom-bar"
import { ContextMenu, ContextMenuItem } from "../../ui/context-menu"
import SfIcon from "../../ui/sf-icon"
import ToolbarButton from "../../ui/toolbar-button"
import { VIEW_OPTIONS } from "../../ui/view-options"
import OpenInRightPaneItem from "./open-in-right-pane-item"
import ProjectList from "./project-list"
import SidebarRowCard from "./sidebar-row-card"

/*
 * The column on the left: the fixed views of ui/view-options.ts, then the
 * projects, each with the shortcut that opens it. A click opens the row in
 * the left pane, and the row for what that pane shows reads as selected.
 * The right pane is filled from a row's right-click menu or the keyboard.
 * Projects are made, renamed, reordered and deleted here.
 */
export default function Sidebar() {
  const db = useDb()
  const leftView = usePaneViews().left

  const handleNewProject = () => {
    createProject(db)
  }

  return (
    <aside className="flex h-full min-h-0 min-w-0 flex-col bg-neutral-100">
      {/* Stands in for the hidden title bar: clear of the traffic lights,
          and the window drags from it. */}
      <div className="h-7 shrink-0" data-tauri-drag-region />
      {/* Right-clicking the empty space offers what the footer button does.
          A row right-clicked opens its own menu and stops the event there. */}
      <ContextMenu
        trigger={
          <div className="flex-1 overflow-y-auto px-3 pb-3 pt-3">
            <ul className="mb-4 space-y-0.5">
              {VIEW_OPTIONS.map((option) => (
                <li key={option.id}>
                  <ContextMenu
                    trigger={
                      <button
                        className="block w-full outline-none"
                        onClick={() => {
                          openInPane(db, LEFT_PANE_ID, option.view)
                        }}
                        onContextMenu={(event) => {
                          event.stopPropagation()
                        }}
                        type="button"
                      >
                        <SidebarRowCard
                          isSelected={isSameView(leftView, option.view)}
                          label={option.label}
                          shortcut={shortcutLabel(`view.${option.id}`)}
                          symbol={option.symbol}
                        />
                      </button>
                    }
                  >
                    <OpenInRightPaneItem view={option.view} />
                  </ContextMenu>
                </li>
              ))}
            </ul>
            <ProjectList
              onOpen={(listId) => {
                openInPane(db, LEFT_PANE_ID, listView(listId))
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
