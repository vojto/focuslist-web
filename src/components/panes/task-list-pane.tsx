import { useOpenTodoId } from "../../hooks/use-open-todo"
import { useIsRightColumnOpen } from "../../hooks/use-pane-view"
import { useIsPaneEditing } from "../../hooks/use-todo-editing"
import { useCell, useDb } from "../../store/hooks"
import {
  createSectionInPane,
  createTodoInPane,
} from "../../store/operations/todos"
import { RIGHT_PANE_ID, type ListId, type PaneId } from "../../store/schema"
import { setActivePane } from "../../store/ui-store"
import {
  ContextMenu,
  ContextMenuItem,
  ContextMenuSeparator,
} from "../../ui/context-menu"
import { displayName, PROJECT_PLACEHOLDER_NAME } from "../../ui/display-name"
import ToolbarButton from "../../ui/toolbar-button"
import TopBar from "../../ui/top-bar"
import RightPaneToggle from "./right-pane-toggle"
import TaskList from "../task-list/task-list"
import SfIcon from "../../ui/sf-icon"
import BottomBar from "../../ui/bottom-bar"

export default function TaskListPane({
  listId,
  onClose,
  paneId,
}: {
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
  const isToday = kind === "today"
  // The toggle sits in the window's upper right corner, which is this pane's
  // toolbar when it is the right pane, or when there is no right column.
  const isRightPane = paneId === RIGHT_PANE_ID
  const isRightColumnOpen = useIsRightColumnOpen()
  // An unnamed project shows the placeholder title in gray, matching its
  // sidebar row. Today always has its name.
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
      <TopBar>
        {(isRightPane || !isRightColumnOpen) && (
          <RightPaneToggle isOpen={isRightPane} />
        )}
      </TopBar>
      <ContextMenu
        trigger={
          <div className="flex min-h-0 flex-1 flex-col">
            <TaskList
              header={
                // px-3 matches the task card's own padding, so the title
                // text lines up with the checkboxes below it.
                <header className="mb-8 flex items-center gap-2 px-3">
                  {isToday && (
                    <SfIcon
                      className="size-5 text-amber-500"
                      name="star.fill"
                    />
                  )}
                  <h1
                    className={`text-2xl font-semibold tracking-tight ${
                      isPlaceholder ? "text-neutral-400" : ""
                    }`}
                  >
                    {title}
                  </h1>
                </header>
              }
              listId={listId}
              paneId={paneId}
            />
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
      </BottomBar>
    </section>
  )
}
