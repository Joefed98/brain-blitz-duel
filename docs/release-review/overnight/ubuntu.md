# Ubuntu on WSL • clean overnight procedure

Start with a fresh WSL session. Save work in all distributions before using `wsl --shutdown` from Windows PowerShell. Open Ubuntu, connect AC power, prevent sleep for the run, and close other heavy applications. Use the Linux home filesystem with free space for a fresh clone, a full detached worktree, dependencies, Playwright and reports. The successful pair test used a new clone. Do not use a worktree, shared object store or dependency directory from the damaged repository.

## Prepare and preview

Use GitHub HTTPS authentication for the private repository, Git, Bun and the usual Ubuntu suite prerequisites. The wrapper checks PostgreSQL, iproute2, util-linux, Playwright's Chromium and OS libraries. Follow its prerequisite instructions if it stops. The first block only prepares and previews. The pin is for reviewing this packet. When a newer overnight SHA is agreed, replace the pin and start from a new directory.

```bash
set -euo pipefail
SHA=c6dff0c764afd488b29c560fc6bb427e1d60fe67
ROOT=$(mktemp -d "$HOME/joulz-night-XXXXXXXX")
echo "Save this directory for recovery: $ROOT"
unset GIT_DIR GIT_WORK_TREE GIT_OBJECT_DIRECTORY GIT_ALTERNATE_OBJECT_DIRECTORIES
unset JOULZ_TIMEOUT_SCALE CHECKS_FULL PLAYWRIGHT_CHROMIUM
git clone --single-branch --branch codex/consolidated-release-dec15 \
  https://github.com/Joefed98/brain-blitz-duel.git "$ROOT/repo"
cd "$ROOT/repo"
git fsck --full --strict 2>&1 | tee "$ROOT/git-fsck.log"
git merge-base --is-ancestor "$SHA" HEAD
git show HEAD:docs/release-review/overnight/ubuntu.sh > "$ROOT/run.sh"
echo "c3ff0a8ec3da8a44d93ec09164c9ec682fcb45a41d17e573bc633f44bff5b301  $ROOT/run.sh" | sha256sum --check -
git switch --detach "$SHA"
test "$(git rev-parse HEAD)" = "$SHA"
test -z "$(git status --porcelain)"
printf '%s\n' "$SHA" > "$ROOT/sha"
bash "$ROOT/run.sh" "$SHA" plan
```

If Git reports corrupt or missing objects, stop. Retain the integrity log. Repeat the network clone into a different new directory. Do not borrow objects from the original clone. If clean clones repeatedly fail integrity checks, investigate storage or memory first.

## Overnight only after the release decision

From the same terminal in the clean repo, after Joe's adviser agrees to run that exact revision, use the normal browser suite depth with one shard at a time. There is no additional depth override. The wrapper applies the usual low-memory policy automatically.

```bash
bash "$ROOT/run.sh" "$SHA" overnight
```

## Recovery and logs

If the terminal closes or a command returns failure with `set -e`, reopen Ubuntu and use the saved directory. Confirm that the original process has actually stopped before rerunning. Replace the example directory name below.

```bash
ROOT="$HOME/joulz-night-XXXXXXXX"
cd "$ROOT/repo" || exit 1
SHA=$(cat "$ROOT/sha")
test "$(git rev-parse HEAD)" = "$SHA" || exit 1
ls -td "$ROOT"/results/*
```

Every invocation saves its own machine summary, console log, exit status if the wrapper returns, and the runner's normal files in a unique directory. For the latest overnight attempt:

```bash
RUN=$(ls -td "$ROOT"/results/overnight-* | head -1)
test -d "$RUN" && test -n "$RUN" || exit 1
tail -n 60 "$RUN/console.log"
if test -f "$RUN/$SHA.txt"; then cat "$RUN/$SHA.txt"; fi
ls -la "$RUN/$SHA/logs"
tar -C "$RUN" -czf "$RUN.tar.gz" .
printf 'Archive %s\n' "$RUN.tar.gz"
```

Archive after the run stops. If a Vite crash recurs, keep the console, dev-server logs and any crash report. Save recent kernel messages with `dmesg -T | tail -120 > "$ROOT/kernel.txt"` if permitted. A missing final table or interrupted process is incomplete. Restart WSL only after saving other work and logs. Check the fresh clone again with `git fsck --full --strict`. Reuse that verified SHA for isolated reruns. Examples follow.

```bash
bash "$ROOT/run.sh" "$SHA" checks first-paint-check.ts
bash "$ROOT/run.sh" "$SHA" checks arcade-play-desktop-check.ts@1/2
bash "$ROOT/run.sh" "$SHA" shards play3,play5,play21
```

Select only the failed entries or missing shards. Recovery invocations are subset runs, each with independent evidence. There is no automatic full-run resume. Keep the original table and every rerun together. An interrupted run without complete results cannot be called a full pass.
