#!/bin/sh
# Deals 40 rounds a level and runs every made-up player on them, four at a time: sh tools/run-players.sh <folder>
cd "$(dirname "$0")/.." && O=$1 && mkdir -p "$O"
for l in easy normal hard expert; do node tools/deals.mjs $l 40 "$O/deals-$l.json" > "$O/deals-$l.txt" & done; wait
printf '%s\n' "easy anywhere mixed" "normal anywhere mixed" "hard anywhere mixed" "expert anywhere mixed" "easy ring mixed" "normal ring mixed" "easy bridge mixed" "normal bridge mixed" "easy anywhere roll" "normal anywhere roll" |
  xargs -P 4 -L 1 sh -c 'node tools/players.mjs $1 "$0/deals-$1.json" $2 $3 > "$0/$1-$2-$3.txt"' "$O"
