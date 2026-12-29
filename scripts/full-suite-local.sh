#!/usr/bin/env bash
# Local full suite (DRAFT, 30 Nov 2026; for while GitHub Actions is locked). It does what .github/workflows/full-suite.yml
# does: every browser shard (the play* shards of .github/ci/shards.ts, through .github/ci/run-shard.ts, so run-checks'
# own timeouts and FAIL detection), on an exact commit, then one table. docs/ci/full-suite-local.md has the steps, written
# for a non-developer. Same shape as scripts/deploy-local.sh. Runs in WSL2 Ubuntu on Windows (or any Linux).
#
#   bash scripts/full-suite-local.sh <PR number or commit sha> [--jobs N] [--dry-run] [--full] [--only shard,shard]
#                                   [--checks entry,entry] [--fresh] [--page-jobs N]
#
#   --jobs N        shards at a time (default: from this machine's cores and memory)
#   --dry-run       list what would run; install nothing, run nothing
#   --full          full depth for the slow checks (CHECKS_FULL=1), as the workflow's manual "full" option
#   --only a,b      run only those shards (the result then says SUBSET, never FULL SUITE PASSED)
#   --checks a,b    run only those check entries, one at a time, each alone (e.g. nav-check.ts,theme-check.tsx@57/80),
#                   as the re-run rule runs one; the result says SUBSET, never FULL SUITE PASSED
#   --fresh         run every shard again, also those that already passed on this same commit (normally they are left out,
#                   so a run that crashed carries on where it stopped: just give the same command again)
#   --page-jobs N   page shards (play-theme-*, play-nowrap-*, play-page-*) at a time, after the others (default: from cores and memory)
#   --keep          keep the worktrees afterwards (to look at a failure)
#
# The commit is checked out into separate git worktrees under ~/.joulz/full-suite/work (your own working tree is never
# touched). Nothing is pushed, merged or deployed, and no secret is read. The table is saved to
# ~/.joulz/full-suite/<sha>.txt; the logs of every shard are in ~/.joulz/full-suite/<sha>/logs.

set -euo pipefail
umask 077

# Pinned as in the workflow (a different bun is only a warning here: the suite is not a deploy).
BUN_VERSION="1.4.2"

step() { printf '\n== %s\n' "$*"; }
fail() { printf '\nFAILED: %s\nNothing past this point ran.\n' "$*" >&2; exit 1; }

# ------------------------------------------------------------------ arguments
TARGET=""
JOBS=""
DRY=0
FULL=0
KEEP=0
ONLY=""
CHECKS=""
FRESH=0
PAGE_JOBS=""
PRETEND=""
PRETEND_STOP=""
while [ $# -gt 0 ]; do
  case "$1" in
    --jobs) [ $# -ge 2 ] || fail "--jobs needs a number"; JOBS="$2"; shift 2;;
    --jobs=*) JOBS="${1#--jobs=}"; shift;;
    --dry-run) DRY=1; shift;;
    --full) FULL=1; shift;;
    --keep) KEEP=1; shift;;
    --fresh) FRESH=1; shift;;
    --page-jobs) [ $# -ge 2 ] || fail "--page-jobs needs a number"; PAGE_JOBS="$2"; shift 2;;
    --page-jobs=*) PAGE_JOBS="${1#--page-jobs=}"; shift;;
    --pretend-timeout) [ $# -ge 2 ] || fail "--pretend-timeout needs a check entry"; PRETEND="$2"; shift 2;;  # test only: exercises the re-run rule
    --pretend-server-stop) [ $# -ge 2 ] || fail "--pretend-server-stop needs a check entry"; PRETEND_STOP="$2"; shift 2;;  # test only: the small-machine re-run rule
    --only) [ $# -ge 2 ] || fail "--only needs shard names, e.g. --only play5,play6"; ONLY="$2"; shift 2;;
    --only=*) ONLY="${1#--only=}"; shift;;
    --checks) [ $# -ge 2 ] || fail "--checks needs check entries, e.g. --checks nav-check.ts,theme-check.tsx@57/80"; CHECKS="$2"; shift 2;;
    --checks=*) CHECKS="${1#--checks=}"; shift;;
    -h|--help) sed -n 2,23p "$0"; exit 0;;
    -*) fail "unknown option: $1";;
    *) [ -z "$TARGET" ] || fail "one PR number or commit, not two"; TARGET="$1"; shift;;
  esac
done
[ -n "$TARGET" ] || fail "usage: bash scripts/full-suite-local.sh <PR number or commit sha> [--jobs N] [--dry-run] [--full] [--only shard,shard]"
[ -z "$ONLY" ] || [ -z "$CHECKS" ] || fail "--only and --checks can't be used together"
case "$JOBS" in ""|[1-9]|[1-9][0-9]) ;; *) fail "--jobs must be a whole number from 1";; esac
case "$PAGE_JOBS" in ""|[1-9]|[1-9][0-9]) ;; *) fail "--page-jobs must be a whole number from 1";; esac

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT"
git rev-parse --git-dir >/dev/null 2>&1 || fail "$ROOT is not a git clone"
HOME_DIR="${JOULZ_FULL_SUITE_HOME:-$HOME/.joulz/full-suite}"
mkdir -p "$HOME_DIR/work"

# ------------------------------------------------------------------ the exact commit
step "Which commit"
PR=""
if [[ "$TARGET" =~ ^[0-9]{1,5}$ ]]; then
  PR="$TARGET"
  git fetch --quiet origin "pull/$PR/head" || fail "could not fetch pull request $PR (is the number right, and are you signed in to GitHub in this clone?)"
  SHA="$(git rev-parse "FETCH_HEAD^{commit}")"
  echo "Pull request #$PR, head ${SHA:0:10}: $(git log -1 --format=%s "$SHA")"
else
  SHA="$(git rev-parse --verify --quiet "$TARGET^{commit}" || true)"
  if [ -z "$SHA" ]; then
    git fetch --quiet origin || fail "git fetch origin failed"
    SHA="$(git rev-parse --verify --quiet "origin/$TARGET^{commit}" || git rev-parse --verify --quiet "$TARGET^{commit}" || true)"
  fi
  if [ -z "$SHA" ]; then
    git fetch --quiet origin "$TARGET" 2>/dev/null && SHA="$(git rev-parse "FETCH_HEAD^{commit}")" || true
  fi
  [ -n "$SHA" ] || fail "no commit called $TARGET (a PR number, a full or short sha, or a branch on origin)"
  echo "Commit ${SHA:0:10}: $(git log -1 --format=%s "$SHA")"
fi
OUT="$HOME_DIR/$SHA"
WORK="$HOME_DIR/work/${SHA:0:10}-$$"

# ------------------------------------------------------------------ worktrees, removed on the way out
SLOTS=()
cleanup() {
  local s
  # Anything a stopped run left behind (dev servers, browsers) has a worktree path on its command line.
  if [ "${#SLOTS[@]}" -gt 0 ]; then pkill -f "$WORK/" >/dev/null 2>&1 || true; fi
  if [ "$KEEP" = 1 ] && [ "${#SLOTS[@]}" -gt 0 ]; then
    printf '\nWorktrees kept in %s (remove with: git worktree remove --force <dir>)\n' "$WORK"
    return
  fi
  for s in "${SLOTS[@]:-}"; do
    [ -n "$s" ] && git -C "$ROOT" worktree remove --force "$s" >/dev/null 2>&1 || true
  done
  rm -rf "$WORK"
  git -C "$ROOT" worktree prune >/dev/null 2>&1 || true
}
trap cleanup EXIT
trap 'exit 130' INT TERM
git worktree prune

make_slot() {
  local dir="$WORK/slot$1"
  git worktree add --detach --quiet "$dir" "$SHA" || fail "could not check $SHA out into a worktree"
  SLOTS+=("$dir")
}

RUNNER=(bun "$ROOT/scripts/full-suite-local.ts")
if [ -n "$ONLY" ]; then RUNNER+=(--only "$ONLY"); fi
if [ -n "$CHECKS" ]; then RUNNER+=(--checks "$CHECKS"); fi
if [ "$FULL" = 1 ]; then RUNNER+=(--full); fi
if [ "$FRESH" = 1 ]; then RUNNER+=(--fresh); fi
if [ -n "$PRETEND" ]; then RUNNER+=(--pretend-timeout "$PRETEND"); fi
if [ -n "$PRETEND_STOP" ]; then RUNNER+=(--pretend-server-stop "$PRETEND_STOP"); fi

# Machine: the suite was sized for 2-core runners with 16 GB, one shard each.
CORES="$(nproc 2>/dev/null || echo 2)"
MEM_MB="$(awk '/^MemTotal:/ {print int($2/1024)}' /proc/meminfo 2>/dev/null || echo 8192)"
# Memory this run may use is the least of the machine's and any container's or cgroup's limit (v2 memory.max, v1
# memory.limit_in_bytes, on this process's cgroup or any parent); /proc/meminfo alone does not show a limit like that.
CG_MB=""
while IFS=: read -r _ controllers cgpath; do
  [ -n "${cgpath:-}" ] || continue
  if [ -z "$controllers" ]; then root=/sys/fs/cgroup; file=memory.max
  elif [[ ",$controllers," == *,memory,* ]]; then root=/sys/fs/cgroup/memory; file=memory.limit_in_bytes
  else continue; fi
  d="$cgpath"
  while :; do
    if [ -r "$root$d/$file" ]; then
      v="$(cat "$root$d/$file" 2>/dev/null || true)"
      if [[ "$v" =~ ^[0-9]+$ ]] && [ "${#v}" -lt 16 ]; then
        v=$(( v / 1048576 )); { [ -z "$CG_MB" ] || [ "$v" -lt "$CG_MB" ]; } && CG_MB="$v"
      fi
    fi
    [ "$d" = "/" ] || [ "$d" = "." ] || [ -z "$d" ] && break
    d="$(dirname "$d")"
  done
done < /proc/self/cgroup
if [ -n "$CG_MB" ] && [ "$CG_MB" -lt "$MEM_MB" ]; then echo "A container or cgroup limits this run to $((CG_MB / 1024)) GB of the $((MEM_MB / 1024)) GB the machine has."; MEM_MB="$CG_MB"; fi
AUTO=$(( CORES / 2 )); MEM_JOBS=$(( MEM_MB / 4096 ))
[ "$MEM_JOBS" -lt "$AUTO" ] && AUTO="$MEM_JOBS"
[ "$AUTO" -lt 1 ] && AUTO=1
[ "$AUTO" -gt 8 ] && AUTO=8
echo "This machine: $CORES cores, $((MEM_MB / 1024)) GB memory available to Linux. Safe default: $AUTO shard(s) at a time."
[ -n "$JOBS" ] || JOBS="$AUTO"
# Page shards (every check draws the one bundled page) start no Vite, so a small machine holds
# several: one per two cores and per PAGE_SHARD_MB, after 1 GB for the rest (measured: docs/checks/suite-speed-dec24.md).
PAGE_SHARD_MB=1280
if [ -z "$PAGE_JOBS" ]; then
  PAGE_JOBS=$(( CORES / 2 )); PAGE_MEM=$(( (MEM_MB - 1024) / PAGE_SHARD_MB ))
  [ "$PAGE_MEM" -lt "$PAGE_JOBS" ] && PAGE_JOBS="$PAGE_MEM"
  [ "$PAGE_JOBS" -gt 8 ] && PAGE_JOBS=8
fi
[ "$PAGE_JOBS" -lt "$JOBS" ] && PAGE_JOBS="$JOBS"
# Only page shards use the extra worktrees: none are made when this run has no page shard.
if [ -n "$CHECKS" ] || { [ -n "$ONLY" ] && [[ "$ONLY" != *play-theme-* ]] && [[ "$ONLY" != *play-nowrap-* ]] && [[ "$ONLY" != *play-page-* ]]; }; then PAGE_JOBS="$JOBS"; fi
# --checks runs one entry at a time, alone, so one worktree is all it needs.
if [ -n "$CHECKS" ]; then JOBS=1; PAGE_JOBS=1; echo "--checks: one check at a time, each alone (one worktree)."; fi
if [ "$JOBS" -gt "$AUTO" ]; then echo "Note: --jobs $JOBS is more than the safe default ($AUTO); frame-rate checks may fail from load alone."; fi

# ------------------------------------------------------------------ dry run: the plan only (no install, nothing runs)
if [ "$DRY" = 1 ]; then
  command -v bun >/dev/null || fail "bun is not installed (see docs/ci/full-suite-local.md)"
  step "Dry run: reading the shard plan of ${SHA:0:10}"
  make_slot 1
  "${RUNNER[@]}" --dry-run --sha "$SHA" ${PR:+--pr "$PR"} --jobs "$JOBS" --page-jobs "$PAGE_JOBS" --slots "${SLOTS[0]}" --out "$OUT"
  exit 0
fi

# ------------------------------------------------------------------ tools
step "Tools"
command -v git >/dev/null || fail "git is missing"
command -v bun >/dev/null || fail "bun is not installed (see docs/ci/full-suite-local.md)"
have_bun="$(bun --version 2>/dev/null || true)"
if [ "$have_bun" = "$BUN_VERSION" ]; then echo "bun $have_bun"; else echo "bun $have_bun (the workflow pins $BUN_VERSION; carrying on)"; fi
command -v node >/dev/null && echo "node $(node --version)" || echo "node: not installed (the suite does not need it)"

# What needs a sudo step is collected and printed as ONE command at the end of this block, then the script stops.
NEED_APT=""

# PostgreSQL (the server-function checks start their own throw-away cluster from its programs).
pg_ok=0
if [ -n "${JOULZ_PG_BIN:-}" ] && [ -x "$JOULZ_PG_BIN/initdb" ]; then pg_ok=1
else for d in /usr/lib/postgresql/*/bin; do [ -x "$d/initdb" ] && [ -x "$d/pg_ctl" ] && [ -x "$d/psql" ] && pg_ok=1; done; fi
if [ "$pg_ok" = 1 ]; then echo "PostgreSQL programs: found"; else NEED_APT="$NEED_APT postgresql"; echo "PostgreSQL programs: missing"; fi

# unshare and ip give each shard its own private network, so shards can't fight over ports.
for tool in unshare ip; do
  command -v "$tool" >/dev/null || { NEED_APT="$NEED_APT $( [ "$tool" = ip ] && echo iproute2 || echo util-linux )"; echo "$tool: missing"; }
done

# ------------------------------------------------------------------ first slot: install, browser
step "Check out ${SHA:0:10} and install dependencies (public registry for the install only; bun.lock restored exactly)"
make_slot 1

install_deps() {
  local dir="$1"
  ( cd "$dir"
    sed -E -i.lovable 's#https://europe-west[0-9]+-npm\.pkg\.dev/lovable-core-prod/[^/]+/#https://registry.npmjs.org/#g' bun.lock
    bun install --frozen-lockfile || exit 1
    mv bun.lock.lovable bun.lock
    git diff --quiet -- bun.lock || exit 2
  ) || fail "bun install in $dir"
}
install_deps "${SLOTS[0]}"

# The browser: Playwright's own Chromium for the locked playwright version (no sudo for the download).
step "Chromium"
if [ -n "${PLAYWRIGHT_CHROMIUM:-}" ] && [ -x "$PLAYWRIGHT_CHROMIUM" ]; then
  CHROME="$PLAYWRIGHT_CHROMIUM"; echo "using PLAYWRIGHT_CHROMIUM from the environment: $CHROME"
else
  browser_path() { ( cd "${SLOTS[0]}" && bun -e 'import("playwright").then(m => console.log(m.chromium.executablePath()))' ); }
  CHROME="$(browser_path)"
  if [ -x "$CHROME" ]; then echo "browser: already downloaded ($CHROME)"
  else
    echo "browser: downloading Playwright's Chromium (about 150 MB, once)"
    ( cd "${SLOTS[0]}" && bunx playwright install chromium ) || fail "the Chromium download failed (network?)"
    CHROME="$(browser_path)"
    [ -x "$CHROME" ] || fail "Chromium was downloaded but $CHROME is not there"
  fi
fi
# Its system libraries: ask Playwright which packages are missing (a dry run; it installs nothing).
DEPS_OUT="$( cd "${SLOTS[0]}" && bunx playwright install-deps --dry-run chromium 2>&1 || true )"
LIBS="$(printf '%s\n' "$DEPS_OUT" | sed -n 's/^  \([^ ][^ ]*\)$/\1/p' | tr '\n' ' ')"
if [ -n "$LIBS" ]; then NEED_APT="$NEED_APT $LIBS"; echo "system libraries for Chromium: missing ($LIBS)"; else echo "system libraries for Chromium: already installed"; fi

if [ -n "${NEED_APT// /}" ]; then
  printf '\nA one-time sudo step is needed (packages the suite uses that this Linux does not have yet).\n'
  printf 'Copy this one line into the Ubuntu window, type your Linux password if it asks, then run this script again:\n\n'
  printf '    sudo apt-get update && sudo apt-get install -y%s\n\n' "$NEED_APT"
  exit 3
fi
"$CHROME" --headless --no-sandbox --disable-gpu --dump-dom about:blank >/dev/null 2>&1 || fail "Chromium does not start: $CHROME"
echo "chromium ready: $CHROME"

# ------------------------------------------------------------------ network isolation
step "Private network for each shard"
ISOLATE=on
if "${RUNNER[0]}" "${RUNNER[1]}" --probe --chromium "$CHROME" 2>"$WORK/probe.err"; then
  echo "works: each shard gets its own loopback, so shards can't clash on ports."
else
  ISOLATE=off
  echo "not available here: $(tail -n 1 "$WORK/probe.err" 2>/dev/null)"
  echo "Running one shard at a time instead (slower, but safe)."
  echo "(Ubuntu 24.04 can block this; to allow it: sudo sysctl -w kernel.apparmor_restrict_unprivileged_userns=0)"
  JOBS=1
  PAGE_JOBS=1
fi

# ------------------------------------------------------------------ one worktree per job
if [ "$PAGE_JOBS" -gt 1 ]; then
  step "More worktrees for $PAGE_JOBS shards at a time"
  i=2
  while [ "$i" -le "$PAGE_JOBS" ]; do
    make_slot "$i"
    install_deps "${SLOTS[$((i - 1))]}"
    i=$((i + 1))
  done
fi

# ------------------------------------------------------------------ the run
step "Run the full suite"
mkdir -p "$OUT/logs"
slots_csv="$(IFS=,; echo "${SLOTS[*]}")"
set +e
"${RUNNER[@]}" --sha "$SHA" ${PR:+--pr "$PR"} --jobs "$JOBS" --page-jobs "$PAGE_JOBS" --slots "$slots_csv" --out "$OUT" --chromium "$CHROME" --isolate "$ISOLATE"
status=$?
set -e
exit "$status"
