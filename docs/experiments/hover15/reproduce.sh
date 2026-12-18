#!/usr/bin/env bash
# From the repository root. Keep everything except the final comparison in scratch.
set -euo pipefail
d=docs/experiments/hover15
out=$(mktemp -d)
echo "Writing trial data to $out"
for p in base cap early retry rescue poise reserve; do
  bun "$d/certify.ts" "$p"
done > "$out/combined15.jsonl"
bun "$d/certify.ts" reserve alternates >> "$out/combined15.jsonl"
bun "$d/margin.ts" "$out/combined15.jsonl" > "$out/tolerance15.jsonl"
bun "$d/select.ts" "$out/combined15.jsonl" "$out/tolerance15.jsonl" > "$out/qualified.jsonl"
cmp "$out/qualified.jsonl" "$d/qualified.jsonl"
bun "$d/verify.ts"
for p in average good great near elite fixed; do
  bun "$d/replicate.ts" "$p"
done > "$out/repeat15.csv"
# Offset control. The checked-in observer is never edited.
mkdir -p "$out/docs/experiments/survival" "$out/$d"
ln -s "$PWD/src" "$out/src"
ln -s "$PWD/scripts" "$out/scripts"
cp "$d"/{replicate,trials}.ts "$out/$d/"
cp docs/experiments/survival/diagnosis.ts "$out/docs/experiments/survival/"
sed 's/let rem = 0,/let rem = m - 1,/' docs/experiments/survival/player.ts > "$out/docs/experiments/survival/player.ts"
bun "$out/$d/replicate.ts" fixed > "$out/first-fixed15.csv"
for p in average good great near elite; do
  bun "$d/pilot.ts" "$p" 5 > "$out/pilot-$p.csv"
  WIDE=1 bun "$d/pilot.ts" "$p" 2 > "$out/wide-$p.csv"
done
for p in wide precise thin; do bun "$d/pilot.ts" "$p" > "$out/pilot-$p.csv"; done
FRONT=first bun "$d/pilot.ts" thin > "$out/pilot-first.csv"
for p in delay jitter slow; do WIDE=1 bun "$d/pilot.ts" "$p" > "$out/wide-$p.csv"; done
cp "$d/summarize.py" "$out/"
python3 "$out/summarize.py" "$out"
for f in outcomes.csv margins.csv; do cmp "$out/$f" "$d/$f"; done
