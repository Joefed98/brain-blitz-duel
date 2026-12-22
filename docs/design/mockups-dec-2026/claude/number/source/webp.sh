#!/bin/bash
# webp.sh: turns every rendered PNG (frames and sheets) into the WebP that is committed, and removes the PNG.
cd "$(dirname "$0")/.." || exit 1
find . -name '*.png' -print0 | xargs -0 -P4 -I{} sh -c 'convert "$1" -quality 93 "${1%.png}.webp" && rm "$1"' _ {}
