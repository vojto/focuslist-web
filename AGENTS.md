# Agent Instructions

## About this project

A local-first todo app ("focuslist"): Weekly (the days of this week, each
with one focus task), a Backlog and an Icebox, plus per-project lists.
React 19 + Vite + TypeScript (strict, `noUncheckedIndexedAccess`) + Tailwind
v4, TinyBase v9 for the document, Zustand for UI state, `@dnd-kit/react` for
drag and drop, `@base-ui/react` for menus and dialogs. No router. Synced
through Cloudflare, behind an email sign-in.

An npm-workspaces monorepo:

| Folder          | What                                                                                |
| --------------- | ----------------------------------------------------------------------------------- |
| `apps/desktop`  | The Mac app: Vite + React, wrapped by Tauri (`src-tauri/`)                          |
| `apps/mobile`   | The iPhone app: Expo / React Native (early: today + Backlog)                        |
| `apps/sync`     | The sync server: a Cloudflare Worker (sync + sign-in)                               |
| `apps/cli`      | `fl`, the command line                                                              |
| `packages/core` | `@focuslist/core`: what they share — schema, operations, UI store, sync and sign-in |

Shared code is imported as `@focuslist/core/<file>` (no build step: the
package exports its `.ts` sources). Below, `core/x` means
`packages/core/src/x`, and a bare path like `ui/top-bar.tsx` is in
`apps/desktop/src`. Only code that two apps need goes in core; screens and
components stay in their app (React Native has no DOM). React must be one
version across the repo — the one the Expo SDK pins — or the phone gets two
copies of it.

## Programming preferences

Apply the "uberskill" in `~/.agents/skills/uberskill` for every coding task
(implementing, changing, reviewing, or refactoring). Read its `SKILL.md`,
then the relevant references — always `references/general-programming.md`,
plus `references/typescript-react.md` for the work in this repo. It governs
code structure, helper extraction, naming, change scope, and verification.

## Workflow

- The user tests changes in the running app themselves. Leave the dev server
  running (`npm run dev`: the desktop app on port 5174 and the sync server
  on 8787) and hand off; don't drive the app with Playwright unprompted.
- Acceptance scripts for drag and drop live in `apps/desktop/scripts/smoke-*.cjs`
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
- The user iterates on the design and changes their mind often. When a
  feature comes off the screen, hide it rather than delete it: keep its
  code, stop opening it, and say in AGENTS.md how to bring it back.
- Labels and copy are yours to write: don't echo the user's words
  literally. Work out how the feature behaves, then name it the way Apple
  would, short and friendly ("Set as Focus", not "mark as the golden
  task of the day").
- The user edits the tree while you work. When `git status` shows files you
  did not touch, stage your own paths explicitly instead of `git add -A`.
- The app ships as a Tauri v2 Mac app (`apps/desktop/src-tauri/`).
  `npm run deploy` builds it, replaces `/Applications/FocusList.app` and
  opens it. The Rust side is a shell that only registers the file plugin.
- **Sync and sign-in.** The apps open on a sign-in screen until an account
  is signed in: an email, then a six-digit code the server emails
  (`core/use-sign-in.ts`, `core/account.ts`; the account and its token are
  kept by each app's `store/account.ts`). The document is a TinyBase
  _mergeable_ store: every cell carries the time it was written, and the
  newer write wins. While the app runs, `core/use-account-sync.ts` syncs it
  over a WebSocket (`core/sync.ts`, which reconnects on its own) with the
  account's copy on the server. The cloud at the foot of the sidebar
  (`sidebar/account-menu.tsx`) shows the state and holds Sign Out, which
  waits for a connection because it deletes this device's copy.
  - A change that arrives from another device clears undo
    (`forgetUndoHistory`), so Cmd-Z can't revert it and sync that back.
  - The server is `apps/sync`: one Worker at `sync.focuslist.app` with a
    Durable Object per account (`DocumentRoom`, TinyBase's
    `WsServerDurableObject`, kept in its SQLite) and one `Accounts` object
    for codes and sessions. Codes go out through Cloudflare Email Sending
    from `signin@focuslist.app`. Config is `cloudflare.config.ts` (the `cf`
    CLI); deploy with `npm run deploy:sync`. Locally (`npm run dev`) it
    runs at `localhost:8787` and prints each code in its log — dev builds
    of both apps sign in against it, release builds against production.
- In the Mac app the device's copy is a JSON file:
  `~/Library/Application Support/net.rinik.focuslist/data.json`, written by
  `store/file-persister.ts` (a TinyBase custom persister over
  `@tauri-apps/plugin-fs`). It is the same format TinyBase's Node
  `persister-file` writes, so outside tools can share the file. The app
  watches it and loads changes made elsewhere. Files from before sync held
  plain content; they load and are written back mergeable. In a plain
  browser (`npm run dev`) the copy stays in localStorage; on the phone in
  SQLite. UI state (pane widths, open views) is still localStorage.
- `fl` is the CLI (`apps/cli/src/`): `fl lists`, `fl show books`,
  `fl add Buy milk -l books`, `fl done 2`, `fl log`, `fl --help` for the
  rest. Each run
  loads that data file, runs one command through the same
  `core/operations/` the app uses, and saves. It does not sync itself: the
  Mac app picks the change up from the file and syncs it while it runs.
  `npm run install:cli` bundles it with esbuild into `apps/cli/dist/fl.mjs`
  and links it at `~/.local/bin/fl`; `npm run deploy` does that too.
  - The CLI calls only operations that leave UI state alone (`addTodo`,
    `addProject`, `moveTodo`, `deleteTodo`...). The ones that open an inline
    editor or a pane (`createTodoInPane`, `createProject`) are for the app.
  - To try it without touching real data, point it at another home:
    `HOME=/some/scratch/dir fl lists`.
  - What the apps and the CLI all need to set up a store lives in
    `core/schema.ts` (`createAppStore`, `createAppIndexes`) and
    `core/operations/load.ts` (`tidyLoadedDocument`, run after loading).
- The Mac window has no title bar (`titleBarStyle: Overlay`), so every
  pane and the sidebar start with a top toolbar, `ui/top-bar.tsx` (the
  twin of `ui/bottom-bar.tsx`), which drags the window. The traffic lights
  sit in the sidebar's, centered by `trafficLightPosition` in
  `apps/desktop/src-tauri/tauri.conf.json` (adjust it if the bar's height changes). A
  new top-level panel needs one too. Icon-only buttons in those bars are
  `ui/toolbar-icon-button.tsx`: just the glyph, no padding or hover box.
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

- All mutations live in `core/operations/`; components never write
  cells directly. The layer holds rules, not just writes — what a piece of
  state _means_ belongs there too, so a menu and the keyboard get the same
  answer.
- Every user action seals exactly one undo step via `asUndoStep`. Building
  blocks a gesture calls repeatedly leave sealing to the gesture. Never seal
  on the way _into_ an action: a checkpoint taken before changing anything
  undoes nothing, which reads as a dead keypress. `operations/undo.ts` is
  the only module that touches checkpoints.
- Ordering uses fractional positions (midpoint inserts, no renumbering).
- Hooks come from `core/hooks.ts`, the single schema-typed cast of
  `tinybase/ui-react/with-schemas`. TinyBase's row/cell _writing_ hooks are
  deliberately not re-exported there — a component has nothing to reach for
  but the operations.
- Keep the document to tables. The values schema is empty on purpose, so a
  checkpoint is document state and nothing else and undo cannot rewind the
  way the app looks.
- UI state that only one component needs (an in-flight drag width, an edit
  draft) is plain React state. Everything else about how the app looks lives
  in `core/ui-store.ts` — including anything a second component could
  need to open, close, or address. Components read it with
  `useUiStore(selector)` or a named reader in `src/hooks/`; the operations
  layer reads it outside React through `uiState()`. Selectors must return
  primitives, never fresh objects.
- Session state (selection, edit mode, open editor, open picker) is simply
  not persisted; only chrome goes in `partialize`. Every id resolves against
  the document, so a stale one is inert and needs no cleanup.
- Verify TinyBase APIs against `node_modules/tinybase/agents.md` (at the repo root) and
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
- **The fixed lists: Backlog, Icebox** (`BACKLOG_LIST_ID`,
  `ICEBOX_LIST_ID` in `core/schema.ts`; kinds `"backlog"`, `"icebox"`).
  Their tasks need not belong to a project. The Backlog is the queue of
  what's next, the Icebox what's set aside. **There is no Today list:**
  what is planned for a day is a date on the task (see "Putting a task on
  a day"), shown on Weekly. `restoreFixedLists` writes the fixed lists on
  every load. It also upgrades older documents, which had a list under
  the id `"today"` (first Next, then Today): its tasks move to the
  Backlog, open ones from Today are scheduled for the day of the upgrade,
  and the row is deleted. Their icons, and Weekly's, live in
  `ui/fixed-lists.ts`.
- **The screen is a sidebar and two panes** (`screens/main-screen.tsx`).
  A pane shows a _view_,
  never a bare list id. `PaneView` in `core/schema.ts` is a union tagged by
  `kind`: `"list"` (the fixed lists are lists like any other), `"logbook"`
  and `"week"` (Weekly, the days of the current week; see below). Either pane can show any view. A new
  kind (snoozed tasks) is a new union member, a case in
  `panes/view-pane.tsx` — the one place that turns a view into a component
  — plus a way to open it in `operations/panes.ts`. `Pane` (what the keyboard and the
  drag work on) is narrower: only a pane showing a list.
  - `leftView` / `rightView` live in the UI store and are read resolved
    through `usePaneViews` (`hooks/use-pane-view.ts`). While the panes move
    together, only the left view counts: the right pane always shows what
    the sidebar puts beside it, and nothing (or a deleted list, or the
    Logbook) on the left means Weekly. Open through `operations/panes.ts`, not the store
    writers: the task editor sits over the right pane, so changing the
    panes commits the editor first.
  - **For now the panes move together.** Every way of opening fills both
    (Weekly beside the Backlog, the Backlog beside the Icebox,
    a project beside its Logbook). There is no close button
    (the X is commented out in `screens/main-screen.tsx`; the panes still
    draw it when given `onClose`), no "Open in Right Pane", and no
    shortcut that opens one pane alone.
  - The sidebar (`sidebar/sidebar.tsx`) lists **Weekly** and the
    **Backlog**, then the projects (`sidebar/project-list.tsx`). Each row
    fills both panes (`openWeek` / `openBacklog` / `openProject` in
    `operations/panes.ts`): Weekly on the left with the Backlog on the
    right; the Backlog on the left with the Icebox on the right (the Icebox
    has no row of its own); a project with its own Logbook. The row for what
    the left pane shows is highlighted. A row's shortcut shows only while
    the pointer is over it. Projects are created, renamed
    (double-click), reordered (drag), re-iconed and deleted there.
  - A pane's title goes in its top toolbar (`panes/pane-top-bar.tsx`,
    `PaneTitle`), not in the body.
  - **One history for both panes**, like a browser (`history` in the UI
    store, session only). Each entry is what both panes showed. Each opening,
    which fills both panes, is one step (`openViews`). The back and forward buttons at the
    right of the sidebar's toolbar (`sidebar/history-buttons.tsx`) and
    Cmd-[ / Cmd-] walk it (`goBack` / `goForward`).
  - Both panes may show the same view, even the same list. That is why drag
    ids name the pane as well as the task (`task-list/dnd-ids.ts`).
  - **Logging.** Checking a task off leaves it in its list, crossed out.
    "Log Completed" in the list's bottom bar (`logCompletedTodos`) stamps
    `loggedAt` on every completed task of that list; a logged task shows
    only in the Logbook. The Logbook is per list: the pane shows the one
    for the list in the other pane (the view names no list). With no list
    there it shows every logged task (the `ALL_LISTS` slices in
    `core/logbook.ts`), so it is always on offer.
    A task is in the Logbook of the list it was logged from and of its
    project, so a task finished from the Backlog still shows under its project.
    Checking a task off stamps `completedAt`, and the Logbook is grouped by
    the month of it (`core/logbook.ts` names the index slices, one per
    list and month, so an empty month is never drawn). It works through
    the indexes in `createAppIndexes`: a logged row
    is in no `todosByList` slice, so nothing that reads a list has to
    filter. Unchecking a task clears `completedAt` and `loggedAt`, which
    puts it back where it was.
  - **Weekly** (`panes/week-pane.tsx`; "This Week" in older code and
    comments): a list with a section per day, the day's heading over its
    focus (its words highlighted, a star after them) and then the tasks
    scheduled for it, with some room below to drop onto. Days take the
    height they need and the pane scrolls; days gone by sit on grey.
    A task on any day of this week is off its list (in no
    `todosByList` slice, `hiddenDays` in `createAppIndexes`) and comes back
    when taken off the day. "This week" is read when the indexes are
    made, i.e. at launch.
  - **The focus.** One task a day is the focus. The star after a task's
    title (`FocusStar` in `task-list/task-row-card.tsx`) sets it: an
    outline shows on hover, pressing it makes the task the focus; the
    focus has a filled star, and pressing it removes the focus. Each
    caller passes `onToggleFocus`: a list row makes the task today's
    focus (`setFocus`, also "Set as Focus" in its menu), a Weekly task
    the focus of its own day.
  - **Overdue tasks go back to the Backlog.** At launch (app and CLI),
    `moveOverdueToBacklog` takes every open task whose day has gone by
    off its day and puts it at the top of the Backlog, oldest on top.
    Checked-off tasks stay on their days.
  - **Hidden: Today's focus block and the Today/Weekly switch.**
    `panes/today-focus.tsx` (the focus slot at the top of the old Today
    list) and `panes/today-side-switch.tsx` (the switch in the title of
    the pane beside Today; `todaySide` in the UI store) are kept but no
    longer rendered. To bring the slot back, render `<TodayFocus />` above
    a list in `panes/task-list-pane.tsx`; for the switch, pass it as the
    right pane's `title` in `screens/main-screen.tsx`.
  - **Putting a task on a day** (`operations/planning.ts`). Two cells, a
    task has at most one: `plannedOn` makes it that day's focus (one per
    day, `todosByDay` index), `scheduledOn` schedules it (any number,
    `scheduledByDay`, ordered by `dayPosition`). Both are local dates
    (`core/days.ts`). A task dropped on a day goes where it was
    dropped (`planPreviewIndex`, by the tasks' midlines, as in a list),
    so dragging within a day reorders it; one that stops being the focus
    goes first. Dropping on
    a day of Weekly schedules it (`scheduleTodo`); the star makes it the
    focus (`focusTodo`; the old focus stays on that day, scheduled). A day's slot
    (`panes/use-day-slot.ts`: `useFocusSlot`, `useWeekDaySlot`) registers
    as a droppable (`dayDndId`). Today could have a slot in two places at
    once (the hidden focus slot too), so slot and block ids name the place too (`DaySlotPlace` in
    `core/days.ts`), and `use-task-dnd.ts` checks the card's center
    against those first: over a slot, the list is left alone and
    `planPreview*` in the UI store make the slot show the task as it will
    look. A task's block on a day drags too (`plannedDndId`):
    onto another day to move it, or over a list, where it is taken off its
    day (`clearPlan`) and placed like a row. Its slot keeps the block
    mounted for the whole drag (`planDrag*`), since it is the drag's
    source.
  - One pane is the _active_ one: the pane last clicked in, selected in, or
    opened into (`activePaneId`, session state). Commands with no row to
    work on — New task, New section — go to `activePane()` in
    `operations/selection.ts`, never to a pane picked some other way.
  - **Find** (⌘F, `components/panes/find-bar.tsx`) opens a bar over the
    active pane and searches the text it draws, like a browser, so it works
    for any view. Matches are DOM ranges; the bar draws a box over each
    (not the CSS Highlight API, which WebKit won't paint on `select-none`
    text). Moving to one scrolls it into
    view. `findPaneId` in the UI store says which pane has the bar.
  - Cmd-T opens Weekly, Cmd-B the Backlog and Cmd-1 to Cmd-9 the projects
    in order (`openProjectByNumber`), exactly as their sidebar rows do.
  - Where a shortcut is shown on screen, get the text from
    `shortcutLabel(commandId)` in `keyboard/keymap.ts` ("⌘T") rather than
    typing it out, so the label cannot drift from the binding.
  - The smoke scripts still expect an old layout (a project beside the old Next list).
    The app can't show that while the panes move together, so they need
    reworking before they can run again.
- **Automatic estimates.** A task's `estimate` cell is the one set by hand;
  `autoEstimate` is the one TypeSafe's Jev picked, and `autoEstimateFor` the
  title it picked it for. The badge shows the manual one, else Jev's, and a
  braille spinner (`ui/terminal-spinner.tsx`, FoodMark's TerminalSpinner)
  while Jev is working. `store/auto-estimate.ts` is the model callback: a
  row listener on `todos` asks Jev (`store/jev.ts`, one choice question)
  whenever `isAutoEstimateDue` (`operations/estimates.ts`) says so — an
  open task with a title, no manual estimate, and a title other than
  `autoEstimateFor`. The answer is written outside undo.
  - The key is FoodMark's: `vite.config.ts` reads `TYPESAFE_API_KEY` from
    the environment, `.env.local`, or `../foodmark/.env` /
    `../foodmark/rails/.env`, and bakes it into the bundle (fine while the
    app runs only here). TypeSafe rejects browser origins, so the Mac app
    calls it through `@tauri-apps/plugin-http` (feature `unsafe-headers`,
    `Origin: ""` drops the header) and `npm run dev` through the dev
    server's `/typesafe` proxy.
- **Icons are SF Symbols, drawn by `ui/sf-icon.tsx`** (on the phone,
  `expo-symbols`' `SymbolView`):
  `<SfIcon name="star.fill" className="size-4 text-amber-500" />`. The
  symbols are SVG files in `src/icons/`, named exactly as Apple names them.
  Need one that isn't there? Export it with `npm run icon -w @focuslist/desktop -- trash`
  (`apps/desktop/scripts/export-sf-symbols.sh`, needs the `sfsym` CLI) and commit the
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
  goes through `displayName()` (`core/display-name.ts`), a project's icon
  through `projectIcon()` (`ui/project-icons.ts`), so an unnamed row or an
  unrecognized icon key looks the same everywhere and no caller re-derives
  the fallback.
