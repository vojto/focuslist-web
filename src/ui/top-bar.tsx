import type { ReactNode } from "react"

/*
 * The toolbar along the top of every pane, the twin of ./bottom-bar.tsx: the
 * same height, with a line under it. It sits where the window's title bar
 * would be (the Tauri shell hides the real one), so it also drags the
 * window — a pane uses it instead of ./window-drag-strip.tsx. Empty for now.
 */
export default function TopBar({ children }: { children?: ReactNode }) {
  return (
    <header
      data-tauri-drag-region
      className="flex h-12 shrink-0 items-center border-b border-neutral-200 px-2"
    >
      {children}
    </header>
  )
}
