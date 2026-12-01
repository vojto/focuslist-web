import type { ReactNode } from "react"
import { useOpenTodoId } from "../../hooks/use-open-todo"
import { useIsPaneEditing } from "../../hooks/use-todo-editing"
import { useCell, useDb, useSliceRowIds } from "../../store/hooks"
import {
  createSectionInPane,
  createTodoInPane,
  logCompletedTodos,
} from "../../store/operations/todos"
import type { ListId, PaneId } from "../../store/schema"
import { setActivePane } from "../../store/ui-store"
import {
  ContextMenu,
  ContextMenuItem,
  ContextMenuSeparator,
} from "../../ui/context-menu"
import { displayName, PROJECT_PLACEHOLDER_NAME } from "../../ui/display-name"
import ToolbarButton from "../../ui/toolbar-button"
import PaneTopBar, { PaneTitle } from "./pane-top-bar"
import TaskList from "../task-list/task-list"
import TodayFocus from "./today-focus"
import SfIcon from "../../ui/sf-icon"
import { FIXED_LIST_ICONS } from "../../ui/fixed-lists"
import BottomBar from "../../ui/bottom-bar"

export default function TaskListPane({
  listId,
  onClose,
  paneId,
  title: titleOverride,
}: {
  // Replaces the list's name in the toolbar (see view-pane.tsx).
  title?: ReactNode
  listId: ListId
  // Given only to a pane that can be closed, which adds the menu item.
  onClose?: () => void
  paneId: PaneId
}) {
  const db = useDb()
  const kind = useCell("lists", listId, "kind")
  const name = useCell("lists", listId, "name")
  const isPaneEditing = useIsPaneEditing(paneId, listId)
  const openTodoId = useOpenTodoId()
  // A list pane recedes while a task is being written in — the row's own
  // inline rename, or the editor that has taken the pane beside it. One tint
  // for both, so the two ways of editing a task read as one state.
  const isEditingTask = isPaneEditing || openTodoId !== undefined
  const fixedIcon = FIXED_LIST_ICONS[kind ?? ""]
  const hasCompletedTasks = useSliceRowIds("completedByList", listId).length > 0
  // An unnamed project shows the placeholder title in gray, matching its
  // row in the sidebar. The fixed lists always have their names.
  const { isPlaceholder, text: title } = displayName(
    name,
    PROJECT_PLACEHOLDER_NAME,
  )

  const handleNewTask = () => {
    createTodoInPane(db, listId, paneId)
  }

  const handleNewSection = () => {
    createSectionInPane(db, listId, paneId)
  }

  const handleLogCompleted = () => {
    logCompletedTodos(db, listId)
  }

  return (
    <section
      className={`flex h-full min-h-0 min-w-0 flex-col transition-colors duration-100 ${
        isEditingTask ? "bg-neutral-50" : "bg-white"
      }`}
      // Any press inside the pane, on a row or not, makes it the active one.
      onPointerDownCapture={() => {
        setActivePane(paneId)
      }}
    >
      <PaneTopBar onClose={onClose}>
        {titleOverride ?? (
          <PaneTitle isPlaceholder={isPlaceholder}>
            {fixedIcon !== undefined && (
              <SfIcon
                className={`size-3.5 ${fixedIcon.className}`}
                name={fixedIcon.symbol}
              />
            )}
            {title}
          </PaneTitle>
        )}
      </PaneTopBar>
      <ContextMenu
        trigger={
          <div className="flex min-h-0 flex-1 flex-col">
            {kind === "today" && <TodayFocus />}
            <TaskList listId={listId} paneId={paneId} />
          </div>
        }
      >
        <ContextMenuItem onClick={handleNewTask}>New task</ContextMenuItem>
        <ContextMenuItem onClick={handleNewSection}>
          New section
        </ContextMenuItem>
        {onClose !== undefined && (
          <>
            <ContextMenuSeparator />
            <ContextMenuItem onClick={onClose}>Close Pane</ContextMenuItem>
          </>
        )}
      </ContextMenu>

      {/* No own background so the pane's edit-mode tint covers it too. */}
      <BottomBar>
        <ToolbarButton onClick={handleNewTask}>
          <SfIcon className="size-3" name="plus" />
          New task
        </ToolbarButton>
        {/* Completed tasks stay in the list until this sends them to the
            Logbook. Nothing to log, nothing to press. */}
        <ToolbarButton
          className="ml-auto"
          disabled={!hasCompletedTasks}
          onClick={handleLogCompleted}
        >
          <SfIcon className="size-3.5" name="archivebox" />
          Log Completed
        </ToolbarButton>
      </BottomBar>
    </section>
  )
}
