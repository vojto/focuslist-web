import type { ButtonHTMLAttributes } from "react"

/*
 * A button that is only an icon, for the top toolbars (back, forward,
 * close). No padding, border or hover box: just the glyph, greyed out while
 * there is nothing to do. ./toolbar-button.tsx is for buttons with a label.
 */
export default function ToolbarIconButton({
  className = "",
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      className={`${className} flex items-center text-neutral-500 outline-none disabled:text-neutral-300`}
      type="button"
      {...props}
    />
  )
}
