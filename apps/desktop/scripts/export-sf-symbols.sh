#!/bin/sh
#
# Exports SF Symbols as SVG files into src/icons, where <SfIcon> picks them up
# by name. Run it whenever the app needs an icon it does not have yet:
#
#   npm run icon -- star.fill trash
#
# Needs sfsym: brew install yapstudios/tap/sfsym

set -eu
cd "$(dirname "$0")/.."

if [ $# -eq 0 ]; then
  echo "Usage: npm run icon -- symbol.name [another.symbol]" >&2
  exit 64
fi

mkdir -p src/icons
for symbol in "$@"; do
  sfsym export "$symbol" --mode monochrome --current-color --no-dimensions \
    -o "src/icons/$symbol.svg"
  echo "src/icons/$symbol.svg"
done
