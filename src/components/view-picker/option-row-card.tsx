import type { ReactNode } from "react"
import SfIcon from "../../ui/sf-icon"

/*
 * One row of an empty pane's menu: an icon, a name and the keyboard shortcut
 * that opens the same thing. Next, This Week and every project are drawn
 * with it. Children replace the label (a project's rename input slots in
 * there) so the row keeps identical dimensions in both modes.
 */
export default function OptionRowCard({
  children,
  isPlaceholder = false,
  label,
  shortcut,
  symbol,
}: {
  children?: ReactNode
  isPlaceholder?: boolean
  label: string
  shortcut?: string | undefined
  // The SF Symbol drawn before the label.
  symbol: string
}) {
  return (
    <span className="flex w-full touch-none items-center gap-2.5 rounded-lg px-3 py-2 text-left text-neutral-700 transition-colors duration-100 hover:bg-neutral-100 active:bg-neutral-200">
      <SfIcon className="size-5 shrink-0 text-neutral-500" name={symbol} />

      {children ?? (
        <span
          className={`min-w-0 flex-1 truncate ${isPlaceholder ? "text-neutral-400" : ""}`}
        >
          {label}
        </span>
      )}
      {shortcut !== undefined && (
        <span className="ml-auto text-sm text-neutral-400">{shortcut}</span>
      )}
    </span>
  )
}
