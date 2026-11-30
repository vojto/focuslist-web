import type { CommandId } from "./commands"

// Every binding in the app, as data — one table you can read top to bottom,
// and the only place a key is tied to behavior.
export const KEYMAP: Record<string, CommandId> = {
  ArrowDown: "selection.next",
  ArrowUp: "selection.previous",
  ArrowRight: "selection.paneRight",
  ArrowLeft: "selection.paneLeft",
  c: "task.create",
  "Meta+n": "task.create",
  "Shift+c": "section.create",
  "Meta+Shift+n": "section.create",
  Enter: "task.edit",
  Backspace: "task.delete",
  Delete: "task.delete",
  Escape: "editor.discard",
  "Meta+0": "view.next",
  "Meta+1": "list.open1",
  "Meta+2": "list.open2",
  "Meta+3": "list.open3",
  "Meta+4": "list.open4",
  "Meta+5": "list.open5",
  "Meta+6": "list.open6",
  "Meta+7": "list.open7",
  "Meta+8": "list.open8",
  "Meta+9": "list.open9",
  "Meta+[": "pane.back",
  "Meta+]": "pane.forward",
  "Meta+Shift+w": "view.week",
  "Meta+Shift+l": "view.logbook",
  "Meta+z": "edit.undo",
  "Meta+Shift+z": "edit.redo",
}

// Serializes an event into the keymap's key format: modifiers in a fixed
// order, then `KeyboardEvent.key` — "ArrowDown", "Meta+ArrowDown". Spelling
// out the modifiers is what keeps a plain binding from also firing for the
// modified chord, which would swallow the system shortcut.
//
// A printable key is lowercased first, because `key` carries the shifted
// character: Shift+Z arrives as "Z" and caps lock alone turns "c" into "C".
// The modifier list already says whether Shift was down, so the case of the
// character would only be a second, less reliable way to ask.
export function keyStringOf(event: KeyboardEvent): string {
  const key = event.key.length === 1 ? event.key.toLowerCase() : event.key
  const modifiers: string[] = []
  if (event.metaKey) {
    modifiers.push("Meta")
  }
  if (event.ctrlKey) {
    modifiers.push("Ctrl")
  }
  if (event.altKey) {
    modifiers.push("Alt")
  }
  if (event.shiftKey) {
    modifiers.push("Shift")
  }
  return [...modifiers, key].join("+")
}

// The glyph macOS draws for each modifier, in the order macOS lists them.
const MODIFIER_GLYPHS = [
  ["Ctrl", "⌃"],
  ["Alt", "⌥"],
  ["Shift", "⇧"],
  ["Meta", "⌘"],
] as const

// A command's shortcut the way a Mac menu shows it — "⇧⌘L" — so a button or
// a menu row can show the key without repeating it. Reads the first binding
// with a Command key, which is the one a menu would list; a command with
// none has nothing to show.
// Takes any string so a caller can build the id ("list.open3"); one that
// names no command simply has no shortcut.
export function shortcutLabel(commandId: string): string | undefined {
  const keyString = Object.keys(KEYMAP).find(
    (candidate) =>
      KEYMAP[candidate] === commandId && candidate.startsWith("Meta"),
  )
  if (keyString === undefined) {
    return undefined
  }
  const parts = keyString.split("+")
  const glyphs = MODIFIER_GLYPHS.filter(([modifier]) =>
    parts.includes(modifier),
  ).map(([, glyph]) => glyph)
  return [...glyphs, (parts.at(-1) ?? "").toUpperCase()].join("")
}
