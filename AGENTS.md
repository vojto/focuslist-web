# Agent Instructions

## About this project

A local-first todo app ("focuslist"): a Next list plus per-project lists, and a This Week view.
React 19 + Vite + TypeScript (strict, `noUncheckedIndexedAccess`) + Tailwind
v4, TinyBase v9 for the document, Zustand for UI state, `@dnd-kit/react` for
drag and drop, `@base-ui/react` for menus and dialogs. No router.

## Programming preferences

Apply the "uberskill" in `~/.agents/skills/uberskill` for every coding task
(implementing, changing, reviewing, or refactoring). Read its `SKILL.md`,
then the relevant references — always `references/general-programming.md`,
plus `references/typescript-react.md` for the work in this repo. It governs
code structure, helper extraction, naming, change scope, and verification.

## Workflow

- The user tests changes in the running app themselves. Leave the dev server
  running (`npm run dev`, usually port 5174) and hand off; don't drive the
  app with Playwright unprompted.
- Acceptance scripts for drag and drop live in `scripts/smoke-*.cjs`
  (Playwright required by absolute path from the sibling `focustask`
  checkout). If a DOM change breaks their selectors, adapt the selectors —
  never weaken what they assert. The user runs them.
- Work directly on `main`. Never create a branch, a worktree branch, or a
  pull request — every commit goes straight to `main` and is pushed there.
  If you find yourself on another branch, switch back to `main` first.
- Commit and push automatically as work progresses. Once a change is
  complete and verifying clean, `git add -A && git commit` it with a
  descriptive message and `git push origin main` — don't wait to be asked.
  Group each logically-cohesive change into its own commit; don't let
  unrelated edits pile up uncommitted. Do not wait for the user to look at
  the change first — a finished, clean-verifying task gets committed and
  pushed, and anything they want different afterwards is a follow-up commit.
- Deploy after every change. Once a change is committed and pushed, run
  `npm run deploy` so `/Applications/FocusList.app` always has the latest
  work — don't wait to be asked. The user tests in that app, not only in
  the dev server.
- The user edits the tree while you work. When `git status` shows files you
  did not touch, stage your own paths explicitly instead of `git add -A`.
- The app ships as a Tauri v2 Mac app (`src-tauri/`). `npm run deploy`
  builds it, replaces `/Applications/FocusList.app` and opens it. The Rust
  side is a shell that only registers the file plugin.
- In the Mac app the document is a JSON file:
  `~/Library/Application Support/net.rinik.focuslist/data.json`, written by
  `store/file-persister.ts` (a TinyBase custom persister over
  `@tauri-apps/plugin-fs`). It is the same format TinyBase's Node
  `persister-file` writes, so outside tools can share the file. The app
  watches it and loads changes made elsewhere. In a plain browser
  (`npm run dev`) the document stays in localStorage. UI state (pane
  widths, open views) is still localStorage in both.
- `fl` is the CLI (`src/cli/`): `fl lists`, `fl show books`,
  `fl add Buy milk -l books`, `fl done 2`, `fl log`, `fl --help` for the
  rest. Each run
  loads that data file, runs one command through the same
  `store/operations/` the app uses, and saves. `npm run install:cli` bundles
  it with esbuild into `dist-cli/fl.mjs` and links it at `~/.local/bin/fl`;
  `npm run deploy` does that too.
  - The CLI calls only operations that leave UI state alone (`addTodo`,
    `addProject`, `moveTodo`, `deleteTodo`...). The ones that open an inline
    editor or a pane (`createTodoInPane`, `createProject`) are for the app.
  - To try it without touching real data, point it at another home:
    `HOME=/some/scratch/dir fl lists`.
  - What the app and the CLI both need to set up a store lives in
    `store/schema.ts` (`createAppStore`, `createAppIndexes`,
    `restoreNextList`).
- The Mac window has no title bar (`titleBarStyle: Overlay`), so every
  panel starts with something that drags the window: the sidebar with
  `ui/window-drag-strip.tsx`, which also clears the traffic lights, and each
  pane with its top toolbar, `ui/top-bar.tsx` (the twin of
  `ui/bottom-bar.tsx`). A new top-level panel needs one too.
- Verify with `npm run build && npm run lint && npx prettier --check .` —
  all must pass clean before committing. Don't pipe those through `tail`;
  it swallows the exit code.

## React Compiler is enabled

`babel-plugin-react-compiler` memoizes components and values at build time,
which changes how to write React here:

- **Do not** use `useCallback`, `useMemo`, or `React.memo`. Write plain
  functions and plain values; manual memoization in a diff is almost
  certainly wrong for this codebase. (Narrow exception: a `useCallback` whose
  identity gates a ref callback, as in `use-inline-rename.ts`.)
- Follow the Rules of React in return. No mutating props/state, no side
  effects during render, hooks only at the top level.
  `eslint-plugin-react-hooks` includes the compiler's lint rules — fix what
  it flags rather than working around it. A flagged component is silently
  skipped by the compiler.
- A function that calls no hooks is not a hook: don't give it a `use` prefix.

## Data layer (TinyBase for the document, Zustand for the UI)

- All mutations live in `src/store/operations/`; components never write
  cells directly. The layer holds rules, not just writes — what a piece of
  state _means_ belongs there too, so a menu and the keyboard get the same
  answer.
- Every user action seals exactly one undo step via `asUndoStep`. Building
  blocks a gesture calls repeatedly leave sealing to the gesture. Never seal
  on the way _into_ an action: a checkpoint taken before changing anything
  undoes nothing, which reads as a dead keypress. `operations/undo.ts` is
  the only module that touches checkpoints.
- Ordering uses fractional positions (midpoint inserts, no renumbering).
- Hooks come from `src/store/hooks.ts`, the single schema-typed cast of
  `tinybase/ui-react/with-schemas`. TinyBase's row/cell _writing_ hooks are
  deliberately not re-exported there — a component has nothing to reach for
  but the operations.
- Keep the document to tables. The values schema is empty on purpose, so a
  checkpoint is document state and nothing else and undo cannot rewind the
  way the app looks.
- UI state that only one component needs (an in-flight drag width, an edit
  draft) is plain React state. Everything else about how the app looks lives
  in `src/store/ui-store.ts` — including anything a second component could
  need to open, close, or address. Components read it with
  `useUiStore(selector)` or a named reader in `src/hooks/`; the operations
  layer reads it outside React through `uiState()`. Selectors must return
  primitives, never fresh objects.
- Session state (selection, edit mode, open editor, open picker) is simply
  not persisted; only chrome goes in `partialize`. Every id resolves against
  the document, so a stale one is inert and needs no cleanup.
- Verify TinyBase APIs against `node_modules/tinybase/agents.md` and
  `node_modules/tinybase/@types/` — do not trust training data.

## Drag and drop (@dnd-kit/react)

`@dnd-kit/react` + `@dnd-kit/helpers`, exact-pinned at 0.5.0 — a fast-moving
0.x rewrite. The installed type declarations are the source of truth, not
docs or memory.

- Placement rules must depend only on the dragged card's rectangle, never on
  which list currently holds the row, so repeated commits can't oscillate.
- Never `preventDefault()` a dragmove — it freezes the drag.
- Style the dragging and placeholder states with Tailwind data variants
  (`data-[dnd-dragging]`, `data-[dnd-placeholder]`) on the row element.
  React-conditional classes won't work: attribute changes are mirrored onto
  the clone.

## Other conventions

- **Prettier, no semicolons** — `.prettierrc` sets `semi: false`. Run
  `npm run format` after edits.
- **Strict, type-aware linting** — typescript-eslint `strictTypeChecked` +
  `stylisticTypeChecked`, plus `@eslint-react` and `jsx-a11y`:
  - No non-null assertions (`!`); narrow with a check or throw.
  - Interactive elements need accessible names and keyboard handling
    (jsx-a11y is strict about roles: e.g. an `li` may be `role="option"`,
    not `role="button"`).
  - Don't hoist a looked-up component into a local (`const Icon = f(x)`) —
    `static-components` flags it. Render it off the entry: `<icon.Icon />`.
- **No focus rings anywhere** (see `src/index.css`). Selection is what the
  app draws; where the keyboard is takes the same grey a hover does.
- **Next was called Today.** Its list id is still `"today"` in stored
  data, so existing tasks keep pointing at it. Everything else says Next.
- **The split view is a sidebar plus two panes** (`screens/main-screen.tsx`),
  and a pane shows a _view_, never a bare list id. `PaneView` in
  `store/schema.ts` is a union tagged by `kind`: `"list"` (Next is just a
  list), `"logbook"` and `"week"` (This Week, the days of the current
  week). **Either pane can show any view.** A new kind (snoozed tasks) is a new union member, a
  case in `panes/view-pane.tsx` — the one place that turns a view into a
  component — and a row in `ui/right-pane-options.ts`. `Pane` (what the
  keyboard and the drag work on) is narrower: only a pane showing a list.
  - `leftView` / `rightView` live in the UI store and are read resolved
    through `usePaneViews` (`hooks/use-pane-view.ts`). Open and close through
    `operations/panes.ts`, not the store writers: the task editor sits over
    the right pane, so changing that pane commits the editor first.
  - The left pane is the primary one: a sidebar click opens there, and its
    view is the row that reads as selected. Next and This Week are fixed
    sidebar rows (`sidebar/view-row.tsx`) above the projects. "Open in Secondary Pane" and
    the pane's own "Close Pane" drive the right one. A view is on screen
    once — opening it where the other pane already has it swaps the two.
  - The left pane always shows something — there is no "nothing selected".
    `usePaneViews` falls back to Next when the stored view is missing or
    its list is gone.
  - The right pane is off by default (`isRightPaneOpen`, persisted). The
    toggle button (`panes/right-pane-toggle.tsx`) and Cmd-Period switch it
    (`toggleRightPane`); opening a
    view in it switches it on. Hiding it and "Close Pane" are the same
    thing: both clear the view and switch it off, so it always comes back
    empty. Switched on with nothing in it, it shows `panes/empty-pane.tsx`: a
    menu of what can open there. The menu and the shortcut commands both
    come from one table, `ui/right-pane-options.ts` — add a row there, a
    `rightPane.<id>` command and a key, nothing else.
    The right _column_ is on screen while the pane is on or the task editor
    is up — ask `useIsRightColumnOpen`. Closing it ends the editor first
    (`closePane`).
  - Switching the left pane to another view closes the right pane
    (`openInPane`): what was beside the old view does not carry over.
  - The toggle button lives in whichever top toolbar touches the window's
    upper right corner: the left pane's while the right column is hidden,
    the right column's otherwise. `panes/pane-top-bar.tsx` decides that, so
    every pane and anything else filling the right column uses it for its
    top toolbar. A pane's title goes in that toolbar too (`PaneTitle`), not
    in the body.
  - **Logging.** Checking a task off leaves it in its list, crossed out.
    "Log Completed" in the list's bottom bar (`logCompletedTodos`) stamps
    `loggedAt` on every completed task of that list; a logged task shows
    only in the Logbook. The Logbook is per list: the pane shows the one
    for the list in the other pane (the view names no list), so it is only
    offered beside a list (`isOfferedBeside`).
    A task is in the Logbook of the list it was logged from and of its
    project, so a task finished from Next still shows under its project.
    Checking a task off stamps `completedAt`, and the Logbook is grouped by
    the month of it (`store/logbook.ts` names the index slices, one per
    list and month, so an empty month is never drawn). It works through
    the indexes in `createAppIndexes`: a logged row
    is in no `todosByList` slice, so nothing that reads a list has to
    filter. Unchecking a task clears `completedAt` and `loggedAt`, which
    puts it back where it was.
  - One pane is the _active_ one: the pane last clicked in, selected in, or
    opened into (`activePaneId`, session state). Commands with no row to
    work on — New task, New section — go to `activePane()` in
    `operations/selection.ts`, never to a pane picked some other way.
  - Cmd-0 opens Next and Cmd-1 to Cmd-9 the projects in sidebar order
    (`openListByNumber`). Cmd-Shift-T, Cmd-Shift-W and Cmd-Shift-L show
    Next, This Week and the Logbook in the right pane, switching the pane on if it is off, and
    close the pane when that view is already showing (`toggleInRightPane`).
  - Where a shortcut is shown on screen, get the text from
    `shortcutLabel(commandId)` in `keyboard/keymap.ts` ("⇧⌘L") rather than
    typing it out, so the label cannot drift from the binding.
  - The smoke scripts still expect the old layout (project left, Today
    always right; Today is now Next). Their setup needs to open Next in the secondary pane
    first; what they assert is unchanged.
- **Icons are SF Symbols, drawn by `ui/sf-icon.tsx`**:
  `<SfIcon name="star.fill" className="size-4 text-amber-500" />`. The
  symbols are SVG files in `src/icons/`, named exactly as Apple names them.
  Need one that isn't there? Export it with `npm run icon -- trash`
  (`scripts/export-sf-symbols.sh`, needs the `sfsym` CLI) and commit the
  file. No icon libraries, no inline `<svg>`, no glyph characters like ★.
  - An icon next to a text label is small (`size-3` to `size-3.5`). An icon
    that is the whole button, with no label, is larger (`size-5`) so it
    reads as a button and is easy to hit.
- **Components** are grouped by feature under `src/components/`
  (`sidebar/`, `panes/`, `task-list/`). Default exports, kebab-case
  filenames. Generic presentational primitives live in `src/ui/`.
- **Domain hooks are co-located with their component.** A hook specific to
  one component lives in that component's feature folder; only generic hooks
  with no ties to a single component belong in `src/hooks/`.
- **Creation is inline, never a dialog.** "New project" and "New task"
  create an untitled row right away and open its inline editor, by setting
  the edit value in the same transaction as the insert. Both rows rename
  through one `ui/inline-edit-input.tsx`, which owns the draft and the rule
  for what is worth committing. Double-click starts a rename.
- **Anything absent resolves to something drawable, in one place.** A name
  goes through `displayName()` (`ui/display-name.ts`), a project's icon
  through `projectIcon()` (`ui/project-icons.ts`), so an unnamed row or an
  unrecognized icon key looks the same everywhere and no caller re-derives
  the fallback.
