import { useEffect, useState, type RefObject } from "react"

/*
 * Find in a pane, the way a browser finds in a page: it reads the text the
 * pane draws, so it works the same for a list, Weekly or the Logbook. Used by
 * ./find-bar.tsx. Matches are DOM ranges; the bar draws a box over each
 * one (`boxes`, measured here). Not the CSS Custom Highlight API: WebKit
 * paints nothing on text that can't be selected, and the rows can't be. A
 * MutationObserver finds again whenever the pane redraws, so the matches
 * follow edits and syncs. Moving to a match scrolls it into view.
 */

export interface MatchBox {
  top: number
  left: number
  width: number
  height: number
  isCurrent: boolean
}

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

function measureBoxes(
  root: HTMLElement,
  ranges: Range[],
  currentIndex: number,
): MatchBox[] {
  const origin = root.getBoundingClientRect()
  const top = root.querySelector("header")?.getBoundingClientRect().bottom
  const bottom = root.querySelector("footer")?.getBoundingClientRect().top
  return ranges.flatMap((range, index) =>
    [...range.getClientRects()]
      .filter(
        (rect) =>
          rect.top >= (top ?? origin.top) &&
          rect.bottom <= (bottom ?? origin.bottom),
      )
      .map((rect) => ({
        top: rect.top - origin.top,
        left: rect.left - origin.left,
        width: rect.width,
        height: rect.height,
        isCurrent: index === currentIndex,
      })),
  )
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

  // Measures the boxes once a frame at most, after any change, scroll or
  // resize. Relative to the pane, which the boxes are drawn in. A match
  // scrolled under a toolbar is left out rather than drawn over it.
  const [boxes, setBoxes] = useState<MatchBox[]>([])
  useEffect(() => {
    const element = root.current
    if (element === null) {
      return
    }
    let frame = 0
    const measure = () => {
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(() => {
        setBoxes(measureBoxes(element, ranges, currentIndex))
      })
    }
    measure()
    element.addEventListener("scroll", measure, { capture: true })
    const resizeObserver = new ResizeObserver(measure)
    resizeObserver.observe(element)
    return () => {
      cancelAnimationFrame(frame)
      element.removeEventListener("scroll", measure, { capture: true })
      resizeObserver.disconnect()
    }
  }, [root, ranges, currentIndex])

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
    boxes,
    changeQuery,
    currentIndex,
    matchCount: ranges.length,
    query,
    step,
  }
}
