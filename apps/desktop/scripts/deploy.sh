#!/bin/sh
#
# Builds the Tauri app and puts it in /Applications, replacing the copy that
# is there, then opens it. Also rebuilds the `fl` command, so the app and the
# CLI never run different rules. Run it with `npm run deploy` after any
# change. Your tasks survive a deploy: they live in a file in Application
# Support, not in the app bundle.

set -eu
cd "$(dirname "$0")/.."

APP=FocusList.app
BUILT="src-tauri/target/release/bundle/macos/$APP"

npx tauri build
(cd ../.. && npm run install:cli)

# Quit the running copy, and wait for it to go, so the swap is clean.
osascript -e 'quit app "FocusList"' 2>/dev/null || true
while pgrep -x focuslist >/dev/null; do sleep 0.2; done

rm -rf "/Applications/$APP"
cp -R "$BUILT" "/Applications/$APP"
open "/Applications/$APP"
