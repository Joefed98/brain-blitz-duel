#!/usr/bin/env bash
# Use from a new clone on the Linux filesystem. Run each selection in its own output directory.
set -euo pipefail
sha=${1:?Supply the reviewed 40-character commit}
action=${2:?Choose plan, overnight, shards or checks}
[[ "$sha" =~ ^[0-9a-f]{40}$ && "$(git rev-parse HEAD)" == "$sha" ]] || { echo "Unexpected checkout" >&2; exit 1; }
[[ -z "$(git status --porcelain)" ]] || { echo "Checkout not clean" >&2; exit 1; }
case "$action" in
  plan) args=(--dry-run) ;;
  overnight) args=() ;;
  shards) args=(--only "${3:?Comma-separated play shards}") ;;
  checks) args=(--checks "${3:?Comma-separated check entries}") ;;
  *) exit 2 ;;
esac
base="$(dirname "$PWD")/results"
mkdir -p "$base"
dest=$(mktemp -d "$base/$action-XXXXXXXX")
export JOULZ_FULL_SUITE_HOME="$dest"
echo "Results directory $dest"
{
  date -Is
  git rev-parse HEAD
  bun --version
  df -h .
  free -h
} | tee "$dest/machine.txt"
result=0
bash scripts/full-suite-local.sh "$sha" --jobs 1 "${args[@]}" 2>&1 | tee "$dest/console.log" || result=$?
printf '%s\n' "$result" > "$dest/exit-code"
if [[ -f "$dest/$sha.txt" ]]; then
  echo "Report $dest/$sha.txt"
elif [[ "$action" != plan ]]; then
  echo "No complete report. Inspect $dest/console.log" >&2
  if [[ "$result" == 0 ]]; then result=1; fi
fi
echo "Run files $dest"
exit "$result"
