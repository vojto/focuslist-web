import SfIcon from "../../ui/sf-icon"
import BottomBar from "../../ui/bottom-bar"
import TopBar from "../../ui/top-bar"
import RightPaneToggle from "./right-pane-toggle"

/*
 * Fills the right column while the right pane is switched on with nothing
 * opened in it. It wears the sidebar's grey, so an unused column reads as background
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
      <TopBar>
        <RightPaneToggle isOpen />
      </TopBar>
      <div className="flex min-h-0 flex-1 flex-col items-center justify-center gap-3 text-neutral-400">
        <SfIcon className="size-8 opacity-60" name={symbol} />
        <p className="text-sm">{message}</p>
      </div>
      {/* An empty bottom bar, so the line the other columns draw there runs
          the full width of the window. */}
      <BottomBar />
    </section>
  )
}
