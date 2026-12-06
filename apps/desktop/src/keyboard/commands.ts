import type { Db } from "@focuslist/core/hooks"
import { discardEditor } from "@focuslist/core/operations/editor"
import {
  goBack,
  goForward,
  openBacklog,
  openProjectByNumber,
  openWeek,
} from "@focuslist/core/operations/panes"
import {
  activePane,
  moveSelection,
  moveSelectionToPane,
  selectedTodo,
} from "@focuslist/core/operations/selection"
import {
  createSectionInPane,
  createTodoInPane,
  deleteTodo,
} from "@focuslist/core/operations/todos"
import { editTodo, openFind, uiState } from "@focuslist/core/ui-store"
import { redo, undo } from "@focuslist/core/operations/undo"
import { LEFT_PANE_ID, type Pane } from "@focuslist/core/schema"

export interface CommandContext {
  db: Db
  panes: readonly Pane[]
}

// A command is the unit a keybinding runs: a named action with a title,
// addressed by id. Naming them (rather than putting the behavior in the
// keymap) is what lets the same action be reached later from a menu, a
// command palette, or a remapped key.
//
// Every command here is a sentence or two of glue. The rules they lean on —
// what is selected, where the selection goes next, what one undo step
// contains — belong to src/store/operations, so this table stays readable as
// what it is: the list of things the app can be asked to do.
export interface Command {
  title: string
  run: (context: CommandContext) => void
}

// Opening a project by its number, 1 to 9 in order, as its sidebar row
// does. Nine commands rather than one with an argument, so each can be bound
// to a key like any other.
function openListCommand(number: number): Command {
  return {
    title: `Open project ${String(number)}`,
    run: ({ db }) => {
      openProjectByNumber(db, number)
    },
  }
}

export const COMMANDS = {
  "list.open1": openListCommand(1),
  "list.open2": openListCommand(2),
  "list.open3": openListCommand(3),
  "list.open4": openListCommand(4),
  "list.open5": openListCommand(5),
  "list.open6": openListCommand(6),
  "list.open7": openListCommand(7),
  "list.open8": openListCommand(8),
  "list.open9": openListCommand(9),
  "pane.back": {
    title: "Back",
    run: ({ db }) => {
      goBack(db)
    },
  },
  "pane.forward": {
    title: "Forward",
    run: ({ db }) => {
      goForward(db)
    },
  },
  "week.open": {
    title: "Open Weekly",
    run: ({ db }) => {
      openWeek(db)
    },
  },
  "backlog.open": {
    title: "Open Backlog",
    run: ({ db }) => {
      openBacklog(db)
    },
  },
  "find.open": {
    title: "Find",
    run: () => {
      openFind(uiState().activePaneId ?? LEFT_PANE_ID)
    },
  },
  "task.create": {
    title: "New task",
    run: ({ db, panes }) => {
      const pane = activePane(panes)
      if (pane !== undefined) {
        createTodoInPane(db, pane.view.listId, pane.paneId)
      }
    },
  },
  "section.create": {
    title: "New section",
    run: ({ db, panes }) => {
      const pane = activePane(panes)
      if (pane !== undefined) {
        createSectionInPane(db, pane.view.listId, pane.paneId)
      }
    },
  },
  // The three commands below work on whichever row is selected, task or
  // section alike — which is why they are titled for an item rather than a
  // task. What each one *means* per kind (an editor that refuses a heading,
  // an undo step named for what went away) belongs to the operations layer.
  "task.edit": {
    title: "Rename item",
    run: ({ db }) => {
      const selected = selectedTodo(db)
      if (selected !== undefined) {
        editTodo(selected.todoId, selected.paneId)
      }
    },
  },
  "task.delete": {
    title: "Delete item",
    run: ({ db }) => {
      const selected = selectedTodo(db)
      if (selected !== undefined) {
        deleteTodo(db, selected.todoId)
      }
    },
  },
  "editor.discard": {
    title: "Discard edits",
    run: ({ db }) => {
      discardEditor(db)
    },
  },
  "edit.undo": {
    title: "Undo",
    run: ({ db }) => {
      undo(db)
    },
  },
  "edit.redo": {
    title: "Redo",
    run: ({ db }) => {
      redo(db)
    },
  },
  "selection.next": {
    title: "Next task",
    run: ({ db, panes }) => {
      moveSelection(db, panes, 1)
    },
  },
  "selection.previous": {
    title: "Previous task",
    run: ({ db, panes }) => {
      moveSelection(db, panes, -1)
    },
  },
  "selection.paneRight": {
    title: "Task in the pane to the right",
    run: ({ db, panes }) => {
      moveSelectionToPane(db, panes, 1)
    },
  },
  "selection.paneLeft": {
    title: "Task in the pane to the left",
    run: ({ db, panes }) => {
      moveSelectionToPane(db, panes, -1)
    },
  },
} satisfies Record<string, Command>

export type CommandId = keyof typeof COMMANDS
