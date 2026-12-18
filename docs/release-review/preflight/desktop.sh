#!/usr/bin/env bash
# From a Joulz clone in Ubuntu. Only the two named games, no suite.
set -euo pipefail
SHA=875354cf1f3009d59964a82bcd558f64f54923a5
git fetch origin codex/consolidated-release-dec15
git merge-base --is-ancestor "$SHA" FETCH_HEAD
base="${JOULZ_FULL_SUITE_HOME:-$HOME/.joulz/full-suite}"
mkdir -p "$base"
dir=$(mktemp -d "$base/desktop.XXXXXXXX")
echo "Report: $dir/pair.log"
git worktree add --detach "$dir/source" "$SHA"
(
  cd "$dir/source"
  test "$(git rev-parse HEAD)" = "$SHA"
  sed -E -i.lovable 's#https://europe-west[0-9]+-npm\.pkg\.dev/lovable-core-prod/[^/]+/#https://registry.npmjs.org/#g' bun.lock
  trap 'mv bun.lock.lovable bun.lock' EXIT
  bun install --frozen-lockfile
)
(
  cd "$dir/source"
  git diff --exit-code -- bun.lock
  bunx playwright install chromium
  PLAYWRIGHT_CHROMIUM=$(bun -e 'import("playwright").then(m => console.log(m.chromium.executablePath()))')
  export PLAYWRIGHT_CHROMIUM
  test -x "$PLAYWRIGHT_CHROMIUM"
  git rev-parse HEAD
  bun scripts/arcade-play-check.ts --desktop tendrop whack
) 2>&1 | tee "$dir/pair.log"
