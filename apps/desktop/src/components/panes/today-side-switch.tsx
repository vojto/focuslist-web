import {
  useUiStore,
  setTodaySide,
  type TodaySide,
} from "@focuslist/core/ui-store"
import SfIcon from "../../ui/sf-icon"

/*
 * The title of the pane beside Today, which can show either of two things:
 * the Backlog, to pick today's tasks from, or Weekly, to plan the days.
 * Both names sit in the toolbar like a pair of tabs. The one showing reads
 * as a title (its color, semibold); the other is grey, and a click on it
 * switches the pane over.
 */
const SIDES: readonly {
  side: TodaySide
  label: string
  symbol: string
  color: string
}[] = [
  {
    side: "backlog",
    label: "Backlog",
    symbol: "tray.full",
    color: "text-blue-500",
  },
  {
    side: "week",
    label: "Weekly",
    symbol: "calendar",
    color: "text-red-500",
  },
]

export default function TodaySideSwitch() {
  const current = useUiStore((ui) => ui.todaySide)

  return (
    <div className="flex items-center gap-4 pl-2">
      {SIDES.map(({ color, label, side, symbol }) => {
        const isCurrent = side === current
        return (
          <button
            aria-pressed={isCurrent}
            className={`flex items-center gap-1.5 text-sm outline-none ${
              isCurrent
                ? "font-semibold text-neutral-800"
                : "font-normal text-neutral-400 hover:text-neutral-600"
            }`}
            key={side}
            onClick={() => {
              setTodaySide(side)
            }}
            type="button"
          >
            <SfIcon
              className={`size-3.5 ${isCurrent ? color : "text-neutral-400"}`}
              name={symbol}
            />
            {label}
          </button>
        )
      })}
    </div>
  )
}
