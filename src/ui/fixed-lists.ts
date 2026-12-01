/*
 * How the fixed lists look wherever they are named: the sidebar rows and
 * the pane titles. By the list's kind, which is what the document stores
 * (store/schema.ts). Projects draw their own chosen icon instead.
 */
export const FIXED_LIST_ICONS: Record<
  string,
  { symbol: string; className: string } | undefined
> = {
  today: { symbol: "star.fill", className: "text-amber-500" },
  backlog: { symbol: "tray.full", className: "text-blue-500" },
  icebox: { symbol: "snowflake", className: "text-cyan-500" },
}

// A project's tasks all belong to it; a fixed list mixes tasks from any
// project, and from none.
export function isFixedListKind(kind: string | undefined): boolean {
  return kind !== undefined && kind !== "project"
}
