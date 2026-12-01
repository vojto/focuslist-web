import { parseArgs } from "node:util"
import type { Db } from "../store/hooks"
import { itemTypeOf } from "../store/item-type"
import { addProject, deleteProject } from "../store/operations/lists"
import {
  addTodo,
  deleteTodo,
  logCompletedTodos,
  moveTodo,
  setTodoTitle,
  toggleTodoCompletion,
} from "../store/operations/todos"
import {
  BACKLOG_LIST_ID,
  ICEBOX_LIST_ID,
  TODAY_LIST_ID,
  type ListId,
  type TodoId,
} from "../store/schema"
import {
  displayName,
  PROJECT_PLACEHOLDER_NAME,
  SECTION_PLACEHOLDER_NAME,
  TODO_PLACEHOLDER_TITLE,
} from "../ui/display-name"
import { withDocument } from "./open-document"

/*
 * The `fl` command: manage FocusList's lists and tasks from the terminal.
 * Each run loads the app's data file, runs one command through the same
 * operations the app uses, and saves (see ./open-document.ts). Lists are
 * named by their name ("today", "backlog", "books"); tasks by the number `fl show`
 * prints for them. Built into dist-cli/fl.mjs by `npm run build:cli`.
 */

const USAGE = `Usage:
  fl                           Show the Backlog
  fl lists                     Show all lists
  fl show [list]               Show the tasks in a list
  fl add <title> [-l list]     Add a task (to the Backlog unless -l is given)
  fl done <number> [-l list]   Check a task off, or uncheck it
  fl rm <number> [-l list]     Delete a task
  fl log [-l list]             Move a list's completed tasks to the Logbook
  fl move <number> <to> [-l list]
                               Move a task to another list ("today" too)
  fl mklist <name>             Create a list
  fl rmlist <name>             Delete a list and the tasks in it

A task's number is the one "fl show" prints. -l says which list the number
is from, and is the Backlog when left out.`

function listIds(db: Db): ListId[] {
  return [
    TODAY_LIST_ID,
    BACKLOG_LIST_ID,
    ICEBOX_LIST_ID,
    ...db.indexes.getSliceRowIds("listsByKind", "project"),
  ]
}

function listName(db: Db, listId: ListId): string {
  const name = db.store.getCell("lists", listId, "name")
  return displayName(name, PROJECT_PLACEHOLDER_NAME).text
}

function findList(db: Db, name: string): ListId {
  const wanted = name.trim().toLowerCase()
  const listId = listIds(db).find(
    (id) => listName(db, id).toLowerCase() === wanted,
  )
  if (listId === undefined) {
    throw new Error(`No list named "${name}". See them with: fl lists`)
  }
  return listId
}

function rowIds(db: Db, listId: ListId): readonly TodoId[] {
  return db.indexes.getSliceRowIds("todosByList", listId)
}

// The rows that get a number: tasks, not the section headings between them.
function taskIds(db: Db, listId: ListId): TodoId[] {
  return rowIds(db, listId).filter((id) => itemTypeOf(db, id) === "task")
}

function findTask(db: Db, listId: ListId, number: string | undefined): TodoId {
  const todoId = taskIds(db, listId)[Number(number) - 1]
  if (todoId === undefined) {
    throw new Error(
      `No task ${number ?? ""} in ${listName(db, listId)}. See them with: fl show`,
    )
  }
  return todoId
}

function taskTitle(db: Db, todoId: TodoId): string {
  const title = db.store.getCell("todos", todoId, "title")
  return displayName(title, TODO_PLACEHOLDER_TITLE).text
}

function isCompleted(db: Db, todoId: TodoId): boolean {
  return db.store.getCell("todos", todoId, "isCompleted")
}

function showLists(db: Db) {
  listIds(db).forEach((listId) => {
    const openCount = taskIds(db, listId).filter(
      (id) => !isCompleted(db, id),
    ).length
    console.log(`${listName(db, listId)} (${openCount})`)
  })
}

function showList(db: Db, listId: ListId) {
  console.log(listName(db, listId))
  let number = 0
  rowIds(db, listId).forEach((todoId) => {
    if (itemTypeOf(db, todoId) === "section") {
      const name = db.store.getCell("todos", todoId, "title")
      console.log(`\n  ${displayName(name, SECTION_PLACEHOLDER_NAME).text}`)
      return
    }
    number += 1
    const box = isCompleted(db, todoId) ? "[x]" : "[ ]"
    console.log(
      `${String(number).padStart(3)}  ${box} ${taskTitle(db, todoId)}`,
    )
  })
  if (number === 0) {
    console.log("  No tasks.")
  }
}

function required(value: string | undefined, what: string): string {
  if (value === undefined || value.trim() === "") {
    throw new Error(`Missing ${what}.\n\n${USAGE}`)
  }
  return value
}

function run(db: Db, command: string, args: string[], sourceList: string) {
  const sourceListId = findList(db, sourceList)
  const [first, second] = args

  switch (command) {
    case "lists":
      showLists(db)
      return
    case "show":
      showList(db, first === undefined ? sourceListId : findList(db, first))
      return
    case "add": {
      const title = required(args.join(" "), "a title")
      db.store.transaction(() => {
        setTodoTitle(db, addTodo(db, sourceListId), title)
      })
      console.log(`Added "${title}" to ${listName(db, sourceListId)}.`)
      return
    }
    case "done": {
      const todoId = findTask(db, sourceListId, first)
      toggleTodoCompletion(db, todoId)
      const verb = isCompleted(db, todoId) ? "Checked off" : "Unchecked"
      console.log(`${verb} "${taskTitle(db, todoId)}".`)
      return
    }
    case "rm": {
      const todoId = findTask(db, sourceListId, first)
      const title = taskTitle(db, todoId)
      deleteTodo(db, todoId)
      console.log(`Deleted "${title}".`)
      return
    }
    case "log":
      logCompletedTodos(db, sourceListId)
      console.log(
        `Logged the completed tasks in ${listName(db, sourceListId)}.`,
      )
      return
    case "move": {
      const todoId = findTask(db, sourceListId, first)
      const targetListId = findList(db, required(second, "a list to move to"))
      moveTodo(db, todoId, targetListId)
      console.log(
        `Moved "${taskTitle(db, todoId)}" to ${listName(db, targetListId)}.`,
      )
      return
    }
    case "mklist": {
      const name = required(args.join(" "), "a name")
      addProject(db, name)
      console.log(`Created ${name}.`)
      return
    }
    case "rmlist": {
      const listId = findList(db, required(args.join(" "), "a name"))
      if (db.store.getCell("lists", listId, "kind") !== "project") {
        throw new Error(`${listName(db, listId)} cannot be deleted.`)
      }
      const name = listName(db, listId)
      deleteProject(db, listId)
      console.log(`Deleted ${name}.`)
      return
    }
    default:
      throw new Error(`Unknown command "${command}".\n\n${USAGE}`)
  }
}

async function main() {
  const { positionals, values } = parseArgs({
    allowPositionals: true,
    options: {
      help: { short: "h", type: "boolean" },
      list: { default: "backlog", short: "l", type: "string" },
    },
  })
  if (values.help === true) {
    console.log(USAGE)
    return
  }
  const [command = "show", ...args] = positionals
  await withDocument((db) => {
    run(db, command, args, values.list)
  })
}

main().catch((error: unknown) => {
  console.error(`fl: ${error instanceof Error ? error.message : String(error)}`)
  process.exitCode = 1
})
