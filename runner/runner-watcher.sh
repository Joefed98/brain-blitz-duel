#!/usr/bin/env bash
# Joulz runner watcher (DRAFT, 28 Nov 2026; for the local trains while GitHub Actions is locked).
#
#   runner-watcher.sh <runner 1-4> <results branch> <base dir>          watch for good (launch detached)
#   runner-watcher.sh <runner 1-4> <results branch> <base dir> --list   show what it would take, then exit
#
# Every POLL seconds it lists origin's train/* branches. A train is taken when its head commit's message carries the
# trailers "Runners: go" and "Runner-<k>: <shards…>" for this runner (no line for this runner: nothing to do). Trains
# run one at a time, oldest head commit first; a train whose branch is gone or has moved before it starts is skipped.
# For a train it: fetches it and checks the commit, makes a clean worktree, installs as CI does (registry rewrite,
# --frozen-lockfile, bun.lock restored and diffed), copies the CI arcade baseline in, runs this runner's shards one at
# a time with the Full suite's environment (a "<shard> done" line after each, so a relaunch carries on), checks the
# tracked files after every shard, then commits a short result file (train, SHA, tree, "N of N passed", every check by
# name with its status, nothing else) to <results branch> only, and removes the worktree. Logs and failure lines stay
# under <base dir>/watch-logs, never on GitHub. A finished train (by commit) is never run again.
set -uo pipefail

K="${1:-}"; RBRANCH="${2:-}"; BASE="${3:-}"; MODE="${4:-}"
[[ "$K" =~ ^[1-4]$ ]] && [ -n "$RBRANCH" ] && [ -d "$BASE" ] || { echo "usage: runner-watcher.sh <1-4> <results branch> <base dir> [--list]"; exit 2; }
[[ "$RBRANCH" =~ ^claude/[A-Za-z0-9._-]+$ ]] || { echo "the results branch must be this session's claude/… branch"; exit 2; }
REPO="${JOULZ_REPO:-/home/user/brain-blitz-duel}"
POLL="${WATCH_POLL:-180}"
BUN_VERSION="1.4.2"
STATE="$BASE/watch-state"; LOGS="$BASE/watch-logs"; RW="$BASE/watch-results-wt"
NAME="Joefed98"; EMAIL="340780953+Joefed98@users.noreply.github.com"
mkdir -p "$STATE" "$LOGS"

say() { printf '%s %s\n' "$(date -u +%FT%TZ)" "$*" >> "$LOGS/watcher.log"; [ "$MODE" = "--list" ] && printf '%s\n' "$*"; }
bootid() { cat /proc/sys/kernel/random/boot_id 2>/dev/null || stat -c %Y /proc/1; }
beat() { printf '%s pid=%s boot=%s %s\n' "$(date -u +%FT%TZ)" "$$" "$(bootid)" "$*" > "$BASE/watcher.heartbeat"; }

[ "$(bun --version 2>/dev/null)" = "$BUN_VERSION" ] || { echo "bun $BUN_VERSION must be first on PATH"; exit 2; }
git -C "$REPO" rev-parse --git-dir > /dev/null 2>&1 || { echo "no clone at $REPO (set JOULZ_REPO)"; exit 2; }

if [ "$MODE" != "--list" ]; then
  exec 9> "$BASE/watcher.lock"
  flock -n 9 || { echo "another watcher holds $BASE/watcher.lock"; exit 3; }
  if pgrep -af "run-shard|run-checks|vite|chrom" | grep -v "^$$ " | grep -q .; then
    say "refusing to start: shard, check, dev-server or browser processes are already running"; exit 3
  fi
  echo "$$ $(bootid)" > "$BASE/watcher.pid"
  say "watcher started: runner R$K, results to $RBRANCH, poll ${POLL}s"
fi

safe() { printf '%s' "$1" | tr '/' '-' | tr -cd 'A-Za-z0-9._-'; }

# Read every train/* head once (by commit), record whether it is for this runner, and print the trains to take,
# oldest first, as "<commit time> <sha> <ref>".
scan() {
  local listing sha ref d msg shards
  listing="$(git -C "$REPO" ls-remote origin 'refs/heads/train/*' 2>> "$LOGS/watcher.log")" || { say "ls-remote failed"; return 1; }
  while read -r sha ref; do
    [ -n "$sha" ] || continue
    [[ "$sha" =~ ^[0-9a-f]{40}$ ]] && [[ "$ref" =~ ^refs/heads/train/[A-Za-z0-9._/-]+$ ]] || continue
    d="$STATE/$sha"
    [ -f "$d/FINISHED" ] || [ -f "$d/NOT_FOR_ME" ] && continue
    if [ ! -f "$d/INFO" ]; then
      git -C "$REPO" fetch -q --no-tags origin "+$ref:refs/watch/${ref#refs/heads/}" 2>> "$LOGS/watcher.log" || continue
      [ "$(git -C "$REPO" rev-parse "refs/watch/${ref#refs/heads/}")" = "$sha" ] || continue   # moved: next scan
      mkdir -p "$d"
      msg="$(git -C "$REPO" log -1 --format=%B "$sha" | git interpret-trailers --parse)"
      shards="$(printf '%s\n' "$msg" | sed -n "s/^Runner-$K: //p" | head -1)"
      if ! printf '%s\n' "$msg" | grep -qx "Runners: go" || [ -z "$shards" ]; then
        printf '%s\n' "$ref" > "$d/NOT_FOR_ME"; git -C "$REPO" update-ref -d "refs/watch/${ref#refs/heads/}" 2>/dev/null; continue
      fi
      printf 'ref=%s\nshards=%s\nctime=%s\n' "$ref" "$shards" "$(git -C "$REPO" log -1 --format=%ct "$sha")" > "$d/INFO"
    fi
    printf '%s %s %s\n' "$(sed -n 's/^ctime=//p' "$d/INFO")" "$sha" "$ref"
  done <<< "$listing" | sort -n -k1,1 -k3,3
}

branch_state() {   # <sha> <ref>: prints same, gone (deleted or moved) or unknown (ls-remote failed twice)
  local out i
  for i in 1 2; do
    if out="$(git -C "$REPO" ls-remote origin "$2" 2>/dev/null)"; then
      [ "$(printf '%s\n' "$out" | awk '{print $1}' | head -1)" = "$1" ] && echo same || echo gone; return
    fi
    sleep 10
  done
  echo unknown
}

push_result() {   # <file in RW> <message>
  local i
  for i in 1 2 3 4 5; do
    rm -rf "$RW"; git -C "$REPO" worktree prune
    if git -C "$REPO" fetch -q --no-tags origin "$RBRANCH" 2>/dev/null; then
      git -C "$REPO" worktree add -q --detach "$RW" FETCH_HEAD
    else
      git -C "$REPO" worktree add -q --detach "$RW" HEAD
    fi
    mkdir -p "$RW/runner-results"; cp "$1" "$RW/runner-results/"
    git -C "$RW" add "runner-results/$(basename "$1")"
    # Already there (a relaunch after the push but before FINISHED was written): nothing more to send.
    git -C "$RW" diff --cached --quiet && { rm -rf "$RW"; git -C "$REPO" worktree prune; return 0; }
    git -C "$RW" -c user.name="$NAME" -c user.email="$EMAIL" -c commit.gpgsign=false commit -q -m "$2" &&
      git -C "$RW" push -q origin "HEAD:refs/heads/$RBRANCH" 2>> "$LOGS/watcher.log" && { rm -rf "$RW"; git -C "$REPO" worktree prune; return 0; }
    sleep $((2 ** i))
  done
  rm -rf "$RW"; git -C "$REPO" worktree prune
  return 1
}

run_train() {   # <sha> <ref>
  local sha="$1" ref="$2" d="$STATE/$1" shards s wt tree L tag rc
  shards="$(sed -n 's/^shards=//p' "$d/INFO")"
  tag="$(safe "${ref#refs/heads/}")-${sha:0:8}"; L="$LOGS/$tag"; wt="$BASE/wt-${sha:0:8}"
  mkdir -p "$L" "$d/results" "$d/plans"
  if [ -f "$d/STARTED" ]; then
    echo "$(date -u +%FT%TZ) $(grep -c ' done$' "$d/PROGRESS" 2>/dev/null || echo 0)" >> "$d/RESUMES"
    say "resuming $ref $sha after a restart"
  else
    date -u +%FT%TZ > "$d/STARTED"; say "starting $ref $sha: $shards"
  fi
  beat "train $ref $sha"

  # A fresh worktree every time, also on a resume (finished shards keep their saved results).
  git -C "$REPO" worktree remove --force "$wt" 2>/dev/null; rm -rf "$wt"; git -C "$REPO" worktree prune
  git -C "$REPO" worktree add -q --detach "$wt" "$sha" || { echo "worktree" > "$d/SETUP_FAILED"; }
  if [ ! -f "$d/SETUP_FAILED" ]; then
    tree="$(git -C "$wt" rev-parse 'HEAD^{tree}')"; echo "$tree" > "$d/TREE"
    [ "$(git -C "$wt" rev-parse HEAD)" = "$sha" ] && [ -z "$(git -C "$wt" status --porcelain --untracked-files=no)" ] ||
      echo "checkout" > "$d/SETUP_FAILED"
  fi
  if [ ! -f "$d/SETUP_FAILED" ]; then
    install_once() {   # <log>: as CI; bun.lock restored and diffed whatever happens
      ( cd "$wt" && cp bun.lock "$L/bun.lock.orig" &&
        sed -i -E 's#https://europe-west[0-9]+-npm\.pkg\.dev/lovable-core-prod/[^/]+/#https://registry.npmjs.org/#g' bun.lock &&
        bun install --frozen-lockfile; rc=$?; cp "$L/bun.lock.orig" bun.lock
        [ "$rc" = 0 ] && git diff --quiet -- bun.lock ) > "$1" 2>&1
    }
    # One retry, 60 s later, before setup counts as failed.
    install_once "$L/install.log" || { say "install failed for $ref $sha; retrying in 60 s"; sleep 60; install_once "$L/install-retry.log"; } ||
      echo "install" > "$d/SETUP_FAILED"
  fi
  if [ ! -f "$d/SETUP_FAILED" ]; then
    ( cd "$wt" && if [ -f .github/ci/arcade-play-baseline.json ]; then cp .github/ci/arcade-play-baseline.json scripts/fixtures/arcade-play-baseline.json; else echo '{}' > scripts/fixtures/arcade-play-baseline.json; fi )
    for s in $shards; do
      [[ "$s" =~ ^[a-z0-9-]+$ ]] || { echo "$s bad-name" >> "$d/PROGRESS"; continue; }
      grep -qx "$s done" "$d/PROGRESS" 2>/dev/null && continue
      # A cancelled train (branch deleted or moved) runs no more shards; a failed lookup carries on.
      if [ "$(branch_state "$sha" "$ref")" = "gone" ]; then
        echo "branch gone or moved" > "$d/CANCELLED"; say "cancelled $ref $sha before $s: branch gone or moved"; break
      fi
      beat "train $ref $sha shard $s"
      ( cd "$wt" && SHARD="$s" bun -e 'const { shardPlan } = await import(process.cwd() + "/.github/ci/plan.ts"); console.log(shardPlan(process.env.SHARD).files.join("\n"))' ) > "$d/plans/$s.txt" 2> "$L/$s.plan.log" || : > "$d/plans/$s.txt"
      ( cd "$wt" && mkdir -p ci-results/dev-server &&
        DUELZ_DEV_SERVER_LOG_DIR="$wt/ci-results/dev-server" \
        NODE_OPTIONS="--require $wt/.github/ci/dev-server-log.cjs --report-on-fatalerror --report-directory=$wt/ci-results/dev-server --max-old-space-size=8192" \
        bun .github/ci/run-shard.ts "$s" ) > "$L/$s.log" 2>&1
      echo "$?" > "$d/results/$s.rc"
      cp "$wt/ci-results/$s.json" "$d/results/$s.json" 2>/dev/null
      rm -rf "$L/dev-server-$s"; cp -r "$wt/ci-results/dev-server" "$L/dev-server-$s" 2>/dev/null; rm -rf "$wt/ci-results/dev-server"
      # Tracked files unchanged apart from the baseline this script copies in and CI's own result files.
      git -C "$wt" status --porcelain --untracked-files=no -- . ':!scripts/fixtures/arcade-play-baseline.json' ':!ci-results' > "$L/$s.tracked"
      [ -s "$L/$s.tracked" ] && echo "$s" >> "$d/TRACKED_CHANGED"
      echo "$s done" >> "$d/PROGRESS"
    done
    git -C "$wt" checkout -q -- scripts/fixtures/arcade-play-baseline.json ci-results 2>/dev/null
  fi

  # The result file: names and statuses only.
  local out="$L/$tag.R$K.txt"
  D="$d" K="$K" REF="${ref#refs/heads/}" SHA="$sha" SHARDS="$shards" bun -e '
    const fs = require("fs"); const d = process.env.D; const read = (p) => (fs.existsSync(p) ? fs.readFileSync(p, "utf8") : "");
    const setup = read(d + "/SETUP_FAILED").trim(); const tracked = read(d + "/TRACKED_CHANGED").trim();
    const cancelled = read(d + "/CANCELLED").trim(); const done = new Set(read(d + "/PROGRESS").split("\n").filter((l) => l.endsWith(" done")).map((l) => l.slice(0, -5)));
    const resumes = read(d + "/RESUMES").trim().split("\n").filter(Boolean).length;
    const rows = []; let total = 0, passed = 0;
    for (const s of process.env.SHARDS.split(/\s+/).filter(Boolean)) {
      const plan = read(`${d}/plans/${s}.txt`).split("\n").filter(Boolean);
      const res = fs.existsSync(`${d}/results/${s}.json`) ? JSON.parse(read(`${d}/results/${s}.json`)).results ?? [] : [];
      const by = new Map(res.map((r) => [r.file, r.status]));
      if (cancelled && !done.has(s)) { rows.push(`cancelled\t${s}\t(not run)`); continue; }
      if (setup || plan.length === 0) { rows.push(`fail\t${s}\t(shard not run)`); total++; continue; }
      for (const f of plan) { const st = by.get(f) ?? "not run"; rows.push(`${st}\t${s}\t${f}`); total++; if (st === "pass") passed++; }
      for (const r of res) if (!plan.includes(r.file)) { rows.push(`${r.status}\t${s}\t${r.file}`); total++; if (r.status === "pass") passed++; }
      if (read(`${d}/results/${s}.rc`).trim() !== "0" && res.every((r) => r.status === "pass") && plan.every((f) => by.has(f)))
        { rows.push(`fail\t${s}\t(shard runner exited non-zero)`); total++; }
    }
    const lines = [
      `train ${process.env.REF}`, `runner R${process.env.K}`, `sha ${process.env.SHA}`, `tree ${read(d + "/TREE").trim() || "unknown"}`,
      `tracked files unchanged: ${tracked ? "NO (" + tracked.split("\n").join(" ") + ")" : setup ? "not checked" : "yes"}`,
      ...(setup ? [`setup failed: ${setup}`] : []),
      ...(cancelled ? [`cancelled: ${cancelled} (the counts are the shards run before it)`] : []),
      `resumed after a container restart: ${resumes}`,
      `shards ${process.env.SHARDS}`, `result ${passed} of ${total} passed`, "", ...rows, ""];
    fs.writeFileSync(process.argv[1], lines.join("\n"));
  ' "$out"
  local summary; summary="$(sed -n 's/^result //p' "$out")"
  if push_result "$out" "R$K: ${ref#refs/heads/} ${sha:0:8}: $summary"; then
    say "pushed result for $ref $sha: $summary"
  else
    echo "push failed" > "$d/PUSH_FAILED"; say "PUSH FAILED for $ref $sha: $summary (result kept at $out)"
  fi
  date -u +%FT%TZ > "$d/FINISHED"
  git -C "$REPO" worktree remove --force "$wt" 2>/dev/null; rm -rf "$wt"; git -C "$REPO" worktree prune
  git -C "$REPO" update-ref -d "refs/watch/${ref#refs/heads/}" 2>/dev/null
  # Keep the logs of the last 15 trains.
  ls -1dt "$LOGS"/*/ 2>/dev/null | tail -n +16 | xargs -r rm -rf
}

if [ "$MODE" = "--list" ]; then
  scan | while read -r _ sha ref; do echo "would take: $ref $sha ($(sed -n 's/^shards=//p' "$STATE/$sha/INFO"))"; done
  echo "(finished: $(ls "$STATE"/*/FINISHED 2>/dev/null | wc -l), not for R$K: $(ls "$STATE"/*/NOT_FOR_ME 2>/dev/null | wc -l))"
  exit 0
fi

while true; do
  beat "idle"
  # A train started before a restart comes first.
  next=""
  for f in "$STATE"/*/STARTED; do
    [ -e "$f" ] || continue; dd="${f%/STARTED}"; [ -f "$dd/FINISHED" ] && continue
    next="$(basename "$dd") $(sed -n 's/^ref=//p' "$dd/INFO")"; break
  done
  if [ -z "$next" ]; then
    while read -r _ sha ref; do
      [ -n "$sha" ] || continue
      case "$(branch_state "$sha" "$ref")" in
        same) next="$sha $ref"; break;;
        unknown) break;;
      esac
      printf 'gone or moved before it started: %s\n' "$ref" > "$STATE/$sha/NOT_FOR_ME"; say "skipped $ref $sha: gone or moved"
    done < <(scan)
  fi
  if [ -n "$next" ]; then run_train $next; continue; fi
  sleep "$POLL"
done
