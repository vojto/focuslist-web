import { usePaneViews } from "../../hooks/use-pane-view"
import { shortcutLabel } from "../../keyboard/keymap"
import { useDb } from "@focuslist/core/hooks"
import { createProject } from "@focuslist/core/operations/lists"
import {
  openBacklog,
  openProject,
  openWeek,
} from "@focuslist/core/operations/panes"
import {
  BACKLOG_VIEW,
  isSameView,
  viewListId,
  WEEK_VIEW,
  type PaneView,
} from "@focuslist/core/schema"
import { FIXED_LIST_ICONS, WEEKLY_ICON } from "../../ui/fixed-lists"
import BottomBar from "../../ui/bottom-bar"
import { ContextMenu, ContextMenuItem } from "../../ui/context-menu"
import SfIcon from "../../ui/sf-icon"
import ToolbarButton from "../../ui/toolbar-button"
import TopBar from "../../ui/top-bar"
import AccountMenu from "./account-menu"
import HistoryButtons from "./history-buttons"
import ProjectList from "./project-list"
import SidebarRowCard from "./sidebar-row-card"

// The rows above the projects, in order.
const FIXED_ROWS: readonly {
  key: string
  label: string
  icon: { symbol: string; className: string } | undefined
  view: PaneView
  command: string
  open: typeof openWeek
}[] = [
  {
    key: "week",
    label: "Weekly",
    icon: WEEKLY_ICON,
    view: WEEK_VIEW,
    command: "week.open",
    open: openWeek,
  },
  {
    key: "backlog",
    label: "Backlog",
    icon: FIXED_LIST_ICONS.backlog,
    view: BACKLOG_VIEW,
    command: "backlog.open",
    open: openBacklog,
  },
]

/*
 * The column on the left: Weekly and the Backlog, then the projects. Each
 * row fills both panes (operations/panes.ts): Weekly beside the Backlog,
 * the Backlog beside the Icebox, a project beside its Logbook. The Icebox
 * has no row of its own. The row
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
            <ul className="mb-4 space-y-0.5">
              {FIXED_ROWS.map((row) => (
                <li key={row.key}>
                  <button
                    className="block w-full outline-none"
                    onClick={() => {
                      row.open(db)
                    }}
                    type="button"
                  >
                    <SidebarRowCard
                      iconClassName={row.icon?.className}
                      isSelected={isSameView(leftView, row.view)}
                      label={row.label}
                      shortcut={shortcutLabel(row.command)}
                      symbol={row.icon?.symbol ?? "star"}
                    />
                  </button>
                </li>
              ))}
            </ul>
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
        <AccountMenu />
      </BottomBar>
    </aside>
  )
}
