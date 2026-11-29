import SfIcon from "../../ui/sf-icon"
import WindowDragStrip from "../../ui/window-drag-strip"

/*
 * Fills a column of the split view that has nothing to show: the left one
 * while no list is selected, the right one until something is opened in it.
 * It wears the sidebar's grey, so an unused column reads as background
 * rather than as an empty list, and says why in a quiet line with an icon.
 */
export default function UnusedPane({
  message,
  symbol,
}: {
  message: string
  symbol: string
}) {
  return (
    <section className="flex h-full min-h-0 min-w-0 flex-col bg-neutral-100">
      <WindowDragStrip />
      <div className="flex min-h-0 flex-1 flex-col items-center justify-center gap-3 text-neutral-400">
        <SfIcon className="size-8 opacity-60" name={symbol} />
        <p className="text-sm">{message}</p>
      </div>
      {/* An empty bottom bar, so the line the other columns draw there runs
          the full width of the window. */}
      <footer className="h-12 shrink-0 border-t border-neutral-200" />
    </section>
  )
}
