import { useEffect, useState, type RefObject } from "react"

/*
 * Find in a pane, the way a browser finds in a page: it reads the text the
 * pane draws, so it works the same for a list, Weekly or the Logbook. Used by
 * ./find-bar.tsx. Matches are DOM ranges, painted with the CSS Custom
 * Highlight API (the colors are in index.css). A MutationObserver finds
 * again whenever the pane redraws, so the matches follow edits and syncs.
 * Moving to a match scrolls it into view.
 */

const MATCH_HIGHLIGHT = "find-match"
const CURRENT_HIGHLIGHT = "find-current"

// Every place the query occurs in the pane's text, top to bottom, ignoring
// case. The toolbars are skipped: the pane's own title is not a result.
function findRanges(root: HTMLElement, query: string): Range[] {
  const needle = query.trim().toLocaleLowerCase()
  if (needle === "") {
    return []
  }
  const ranges: Range[] = []
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT)
  for (let node = walker.nextNode(); node !== null; node = walker.nextNode()) {
    const parent = node.parentElement
    if (
      parent?.closest("header, footer") !== null ||
      parent.getClientRects().length === 0
    ) {
      continue
    }
    const text = (node.textContent ?? "").toLocaleLowerCase()
    for (
      let at = text.indexOf(needle);
      at !== -1;
      at = text.indexOf(needle, at + needle.length)
    ) {
      const range = document.createRange()
      range.setStart(node, at)
      range.setEnd(node, at + needle.length)
      ranges.push(range)
    }
  }
  return ranges
}

function reveal(range: Range | undefined) {
  range?.startContainer.parentElement?.scrollIntoView({ block: "nearest" })
}

export function useFindInPane(root: RefObject<HTMLElement | null>) {
  const [query, setQuery] = useState("")
  const [ranges, setRanges] = useState<Range[]>([])
  const [index, setIndex] = useState(0)
  // A redraw can leave fewer matches than the one the bar was on.
  const currentIndex = Math.min(index, ranges.length - 1)

  // The pane redrew: find again, staying on the same match number and
  // without scrolling, so typing a task's title doesn't jump the list.
  useEffect(() => {
    const element = root.current
    if (element === null) {
      return
    }
    const observer = new MutationObserver(() => {
      setRanges(findRanges(element, query))
    })
    observer.observe(element, {
      characterData: true,
      childList: true,
      subtree: true,
    })
    return () => {
      observer.disconnect()
    }
  }, [root, query])

  useEffect(() => {
    const current = ranges[currentIndex]
    const others = ranges.filter((range) => range !== current)
    CSS.highlights.set(MATCH_HIGHLIGHT, new Highlight(...others))
    CSS.highlights.set(
      CURRENT_HIGHLIGHT,
      current === undefined ? new Highlight() : new Highlight(current),
    )
    return () => {
      CSS.highlights.delete(MATCH_HIGHLIGHT)
      CSS.highlights.delete(CURRENT_HIGHLIGHT)
    }
  }, [ranges, currentIndex])

  const changeQuery = (nextQuery: string) => {
    const nextRanges =
      root.current === null ? [] : findRanges(root.current, nextQuery)
    setQuery(nextQuery)
    setRanges(nextRanges)
    setIndex(0)
    reveal(nextRanges[0])
  }

  // Steps to the next match (1) or the previous one (-1), wrapping around.
  const step = (direction: 1 | -1) => {
    if (ranges.length === 0) {
      return
    }
    const nextIndex = (currentIndex + direction + ranges.length) % ranges.length
    setIndex(nextIndex)
    reveal(ranges[nextIndex])
  }

  return {
    changeQuery,
    currentIndex,
    matchCount: ranges.length,
    query,
    step,
  }
}
