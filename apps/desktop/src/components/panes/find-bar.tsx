import { useEffect, useRef, type KeyboardEvent, type RefObject } from "react"
import { closeFind, useUiStore } from "@focuslist/core/ui-store"
import SfIcon from "../../ui/sf-icon"
import ToolbarIconButton from "../../ui/toolbar-icon-button"
import { useFindInPane } from "./use-find-in-pane"

/*
 * The find bar ⌘F opens over the active pane, under its toolbar, like
 * Safari's: a field, "2 of 5", previous and next, and a close button.
 * Return goes to the next match, Shift-Return to the previous one (⌘G and
 * ⇧⌘G too), Escape closes it. `paneRoot` is the pane's content, the part
 * that is searched (./use-find-in-pane.ts does the finding).
 */
export default function FindBar({
  paneRoot,
}: {
  paneRoot: RefObject<HTMLElement | null>
}) {
  const inputRef = useRef<HTMLInputElement>(null)
  const findRequest = useUiStore((state) => state.findRequest)
  const { boxes, changeQuery, currentIndex, matchCount, query, step } =
    useFindInPane(paneRoot)

  // Opening the bar, or ⌘F again while it is open, puts the keyboard in the
  // field with what was typed selected, ready to be replaced.
  useEffect(() => {
    inputRef.current?.focus()
    inputRef.current?.select()
  }, [findRequest])

  // Its keys stop here, so the app's own shortcuts (Escape, ⌘F) don't fire
  // as well.
  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    const isFindNext = event.metaKey && event.key.toLowerCase() === "g"
    if (event.key === "Enter" || isFindNext) {
      step(event.shiftKey ? -1 : 1)
    } else if (event.key === "Escape") {
      closeFind()
    } else if (event.metaKey && event.key.toLowerCase() === "f") {
      inputRef.current?.select()
    } else {
      return
    }
    event.preventDefault()
    event.stopPropagation()
  }

  const hasQuery = query.trim() !== ""

  return (
    <>
      {/* The highlights: multiplied over the text, so it shows through. */}
      {boxes.map((box, index) => (
        <div
          className={`pointer-events-none absolute rounded-sm mix-blend-multiply ${
            box.isCurrent ? "bg-orange-300" : "bg-yellow-200"
          }`}
          // eslint-disable-next-line @eslint-react/no-array-index-key -- a box is a position; the list is redrawn whole
          key={index}
          style={{
            top: box.top,
            left: box.left,
            width: box.width,
            height: box.height,
          }}
        />
      ))}
      <div className="absolute right-3 top-14 z-10 flex items-center gap-2 rounded-lg border border-neutral-200 bg-white py-1.5 pl-2.5 pr-2 shadow-md">
        <SfIcon className="size-3.5 text-neutral-400" name="magnifyingglass" />
        <input
          aria-label="Find in pane"
          className="w-40 bg-transparent text-sm text-neutral-800 outline-none placeholder:text-neutral-400"
          onChange={(event) => {
            changeQuery(event.target.value)
          }}
          onKeyDown={handleKeyDown}
          placeholder="Find"
          ref={inputRef}
          spellCheck={false}
          value={query}
        />
        {hasQuery && (
          <span className="whitespace-nowrap text-xs tabular-nums text-neutral-400">
            {matchCount === 0
              ? "No matches"
              : `${String(currentIndex + 1)} of ${String(matchCount)}`}
          </span>
        )}
        <ToolbarIconButton
          aria-label="Previous Match"
          disabled={matchCount === 0}
          onClick={() => {
            step(-1)
          }}
        >
          <SfIcon className="size-3.5" name="chevron.up" />
        </ToolbarIconButton>
        <ToolbarIconButton
          aria-label="Next Match"
          disabled={matchCount === 0}
          onClick={() => {
            step(1)
          }}
        >
          <SfIcon className="size-3.5" name="chevron.down" />
        </ToolbarIconButton>
        <ToolbarIconButton aria-label="Close Find" onClick={closeFind}>
          <SfIcon className="size-3.5" name="xmark" />
        </ToolbarIconButton>
      </div>
    </>
  )
}
