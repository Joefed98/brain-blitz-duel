#!/usr/bin/env bash
# From the repo root on the actual candidate. Supply the matching pre-edit control tree.
set -euo pipefail
control=${1:?Supply control tree or commit}
mode=${2:-played}
dir=docs/reveals-finishes-jan2
export BENCH_DIR=$(mktemp -d)
echo "Data directory $BENCH_DIR"
mkdir "$BENCH_DIR/before" "$BENCH_DIR/after"
git rev-parse "$control" HEAD > "$BENCH_DIR/revisions"
git diff --exit-code HEAD -- src >/dev/null
# Both builds use today's browser harness, assets and server grader. Vite overlays
# only source paths present in the control. New modules are unreachable from it.
git diff --name-only --diff-filter=ACMRT HEAD "$control" -- src | while read -r file; do
  case "$file" in
    *.ts|*.tsx|*.css)
      mkdir -p "$BENCH_DIR/before/$(dirname "$file")"
      git show "$control:$file" > "$BENCH_DIR/before/$file"
      ;;
  esac
done
driver=$(mktemp scripts/measure-XXXXXXXX.ts)
trap 'mv "$driver" "$BENCH_DIR/driver.ts"' EXIT
cp "$dir/measure.ts.txt" "$driver"
run_sample() {
  local label=$1 tag=after
  shift
  if [[ $label == b* ]]; then tag=before; fi
  RUN=data LABEL=$label TAG=$tag bun "$driver" "$@"
}
case "$mode" in
  played)
    export IDLE=0
    run_sample b1 vertigo target storm kakuro divide balance
    run_sample a1 vertigo target storm kakuro divide balance
    run_sample a2 balance divide kakuro storm target vertigo
    run_sample b2 balance divide kakuro storm target vertigo
    ;;
  catalogue)
    export IDLE=1
    mapfile -t catalogue < <(bun -e 'import {ACTIVE_PUZZLE_TYPES as games} from "./src/lib/duel/catalogue"; console.log(games.join("\n"))')
    test "${#catalogue[@]}" -gt 0
    games=()
    recorded=()
    # These boards need actual inputs to reach a measurable finish.
    for game in "${catalogue[@]}"; do
      case "$game" in
        beat|breaker|bubble|cross|matchup|pinball|rally|skyline|snake) recorded+=("$game");;
        *) games+=("$game");;
      esac
    done
    failed=0
    for ((i=0; i<${#games[@]}; i+=10)); do
      labels="b1 a1"
      if ((i % 20)); then labels="a1 b1"; fi
      for label in $labels; do
        run_sample "$label" "${games[@]:i:10}" || failed=1
      done
    done
    export IDLE=0
    for ((i=0; i<${#recorded[@]}; i+=6)); do
      for label in b1 a1; do
        run_sample "$label" "${recorded[@]:i:6}" || failed=1
      done
    done
    for game in "${catalogue[@]}"; do
      for label in b1 a1; do
        if [[ ! -s "$BENCH_DIR/data/$label-$game.json" ]]; then
          echo "Missing $label $game" >&2
          failed=1
        fi
      done
    done
    test "$failed" = 0
    ;;
  *) echo "Choose played or catalogue" >&2; exit 1;;
esac
python3 "$dir/frame-report.py" "$BENCH_DIR/data" "$BENCH_DIR/gaps.csv" | tee "$BENCH_DIR/means.md"
