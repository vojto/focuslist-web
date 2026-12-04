import type { ReactNode } from "react"
import SfIcon from "../../ui/sf-icon"

/*
 * One sidebar row: an icon, a name and, while the pointer is over the row,
 * the keyboard shortcut that opens the same thing. The fixed lists and
 * every project are drawn with it. Children replace the label (a project's rename input slots in there)
 * so the row keeps identical dimensions in both modes.
 */
export default function SidebarRowCard({
  children,
  iconClassName = "opacity-60",
  isPlaceholder = false,
  isSelected,
  label,
  shortcut,
  symbol,
}: {
  children?: ReactNode
  // The icon's color; a plain row's icon is a faded grey.
  iconClassName?: string | undefined
  isPlaceholder?: boolean
  // The row for what the left pane shows.
  isSelected: boolean
  label: string
  shortcut?: string | undefined
  // The SF Symbol drawn before the label.
  symbol: string
}) {
  const stateClass = isSelected
    ? "bg-neutral-200 text-neutral-900"
    : "text-neutral-600"

  return (
    <span
      className={`group flex w-full touch-none items-center gap-2 rounded-lg px-3 py-1 text-left text-sm font-medium transition-colors duration-[50ms] ${stateClass}`}
    >
      <SfIcon className={`size-4 shrink-0 ${iconClassName}`} name={symbol} />

      {children ?? (
        <span
          className={`min-w-0 flex-1 truncate ${isPlaceholder ? "text-neutral-400" : ""}`}
        >
          {label}
        </span>
      )}
      {shortcut !== undefined && (
        <span className="ml-auto text-xs font-normal text-neutral-400 opacity-0 group-hover:opacity-100">
          {shortcut}
        </span>
      )}
    </span>
  )
}
