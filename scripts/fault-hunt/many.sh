#!/bin/bash
# Several journeys at once, and what each found: FH_STAGE=<file> many.sh <out> <pace> <journey>…
out="$1"; pace="$2"; shift 2; mkdir -p "$out"
for j in "$@"; do bun scripts/fault-hunt/journeys.ts "$j" --pace="$pace" --limit="${LIMIT:-280}" --out="$out" > "$out/${j/:/-}.txt" 2>&1 & done
wait
for j in "$@"; do cut -c1-"${WIDE:-420}" "$out/${j/:/-}.txt"; done
