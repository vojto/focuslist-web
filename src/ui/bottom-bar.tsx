import type { ReactNode } from "react"

/*
 * The bar along the bottom of the sidebar and of every pane. One component
 * so all of them share a height and a top line that runs unbroken across the
 * window. Whatever goes inside is centered top to bottom; an empty bar still
 * draws its line.
 */
export default function BottomBar({ children }: { children?: ReactNode }) {
  return (
    <footer className="flex h-12 shrink-0 items-center border-t border-neutral-200 px-2">
      {children}
    </footer>
  )
}
