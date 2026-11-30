import { usePaneViews } from "../../hooks/use-pane-view"
import { shortcutLabel } from "../../keyboard/keymap"
import { useDb } from "../../store/hooks"
import { createProject } from "../../store/operations/lists"
import { canOpenBeside, openInPane } from "../../store/operations/panes"
import {
  LEFT_PANE_ID,
  listView,
  type PaneId,
  type PaneView,
} from "../../store/schema"
import { setActivePane } from "../../store/ui-store"
import BottomBar from "../../ui/bottom-bar"
import { ContextMenu, ContextMenuItem } from "../../ui/context-menu"
import SfIcon from "../../ui/sf-icon"
import ToolbarButton from "../../ui/toolbar-button"
import { VIEW_OPTIONS } from "../../ui/view-options"
import OptionRowCard from "../view-picker/option-row-card"
import ProjectList from "../view-picker/project-list"
import PaneTopBar from "./pane-top-bar"

/*
 * A pane with nothing in it. Rather than saying so, it offers what it can
 * show: the fixed views of ui/view-options.ts, then the projects, each with
 * the shortcut that opens it. Picking one opens it in this pane. It is also
 * where projects are made, renamed, reordered and deleted.
 */
export default function EmptyPane({ paneId }: { paneId: PaneId }) {
  const db = useDb()
  const { left, right } = usePaneViews()
  const beside = paneId === LEFT_PANE_ID ? right : left
  const options = VIEW_OPTIONS.filter((option) =>
    canOpenBeside(option.view, beside),
  )

  const open = (view: PaneView) => {
    openInPane(db, paneId, view)
  }

  const handleNewProject = () => {
    createProject(db)
  }

  return (
    <section
      className="flex h-full min-h-0 min-w-0 flex-col bg-white"
      // A press anywhere in the pane makes it the one shortcuts open into.
      onPointerDownCapture={() => {
        setActivePane(paneId)
      }}
    >
      <PaneTopBar paneId={paneId} />
      <ContextMenu
        trigger={
          // A flex column so the menu centers both ways while it fits, and
          // scrolls from its top once it doesn't.
          <div className="flex min-h-0 flex-1 flex-col overflow-y-auto">
            <div className="m-auto flex w-72 flex-col gap-6 py-10">
              <ul className="flex flex-col gap-0.5">
                {options.map((option) => (
                  <li key={option.id}>
                    <button
                      className="block w-full outline-none"
                      onClick={() => {
                        open(option.view)
                      }}
                      type="button"
                    >
                      <OptionRowCard
                        label={option.label}
                        shortcut={shortcutLabel(`view.${option.id}`)}
                        symbol={option.symbol}
                      />
                    </button>
                  </li>
                ))}
              </ul>
              <ProjectList
                onOpen={(listId) => {
                  open(listView(listId))
                }}
              />
            </div>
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
    </section>
  )
}
