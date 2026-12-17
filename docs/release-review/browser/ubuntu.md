# Ubuntu runbook

Wait for Joe and the planning adviser to choose the run and SHA. The current value is a diagnostic checkpoint only. Use the existing Ubuntu WSL clone on Linux storage, plugged in with sleep off, Bun 1.4.2 on PATH, Git, PostgreSQL tools, Chromium dependencies and free disk for a detached install, temporary databases and logs. Close competing builds and local servers. Keep one shard at a time on 8 GB. No production credentials or deployment commands are needed.

## Set up and inspect

Run from the repository root. Use the same terminal for subsequent blocks. Launch from matching scripts to avoid mixing versions. The wrapper itself makes disposable test slots.

```bash
SHA=9eec407643e6ab834bf62c06c343b1a74323cd6c
BASE="${JOULZ_FULL_SUITE_HOME:-$HOME/.joulz/full-suite}"
RUN="$(date -u +%Y%m%dT%H%M%SZ)"
export JOULZ_FULL_SUITE_HOME="$BASE/overnight-$RUN"
printf 'Record run directory %s\n' "$JOULZ_FULL_SUITE_HOME"
command -v bun && command -v bunx &&
git fetch origin codex/consolidated-release-dec15 &&
git cat-file -e "$SHA^{commit}" &&
git worktree add --detach "$BASE/runner-$RUN" "$SHA" &&
cd "$BASE/runner-$RUN" &&
bash scripts/full-suite-local.sh "$SHA" --jobs 1 --dry-run
```

Stop on any error or unexpected plan. Expect 41 shards and 304 entries. Check that the selected commit is the intended one. The wrapper installs frozen dependencies and handles Chromium. Leave the laptop guard, timeout scaling and network checks at their defaults.

## Earliest hardware comparison

After the proposed Speed check is approved and installed, use the new SHA above. With the machine otherwise idle, run the scheduled desktop part by itself first. It includes other games. The unchanged 18.3 ms desktop threshold matters. A failure here is reason to hold the overnight run.

```bash
JOULZ_FULL_SUITE_HOME="$BASE/desktop-$RUN" bash scripts/full-suite-local.sh "$SHA" --jobs 1 --checks arcade-play-desktop-check.ts@1/2
```

## Focused browser gates

These are reruns on the approved implementation only. Use the new SHA throughout, including for setup and dry run. Keep the original logs. Test the unchanged timeout and storage limits and inspect every FAIL line. Run one block at a time.

```bash
JOULZ_FULL_SUITE_HOME="$BASE/gates-$RUN" bash scripts/full-suite-local.sh "$SHA" --jobs 1 --checks offline-check.ts,word-demos-check.ts,retro-demos-check.ts,number-demos-check.ts@2/2,practice-switch-check.ts,phone-gap-check.ts,puzzle-frame-check.ts,answer-board-size-check.ts,standard-live-check.ts
JOULZ_FULL_SUITE_HOME="$BASE/speed-$RUN" bash scripts/full-suite-local.sh "$SHA" --jobs 1 --checks arcade-play-check.ts@1/5,arcade-play-check.ts@4/5,arcade-lowend-check.ts,first-paint-check.ts
```

## Overnight browser matrix, only after authorisation

```bash
bash scripts/full-suite-local.sh "$SHA" --jobs 1
```

No --full flag for workflow parity. That flag opts into deeper checks. Preserve the process exit status and all failures. An interrupted run has no complete verdict.

## Retrieve immediately

```bash
cat "$JOULZ_FULL_SUITE_HOME/$SHA.txt"
tar -C "$JOULZ_FULL_SUITE_HOME" -czf "$JOULZ_FULL_SUITE_HOME/$SHA-complete.tgz" "$SHA.txt" "$SHA"
explorer.exe "$(wslpath -w "$JOULZ_FULL_SUITE_HOME")"
```

The report is a sibling of the SHA directory. The archive includes the logs under SHA/logs. In a new shell restore SHA and JOULZ_FULL_SUITE_HOME from the recorded values first. A missing final report requires investigation. Inspect logs for sensitive data before sharing.

## Separate reruns

Use different output roots to protect the full report. For repeated reruns refresh RUN. Pass the exact part suffix from the report when present. Use one selector per invocation.

```bash
JOULZ_FULL_SUITE_HOME="$BASE/check-$RUN" bash scripts/full-suite-local.sh "$SHA" --jobs 1 --checks puzzle-frame-check.ts
JOULZ_FULL_SUITE_HOME="$BASE/parts-$RUN" bash scripts/full-suite-local.sh "$SHA" --jobs 1 --checks puzzle-frame-check.ts,number-demos-check.ts@2/2
JOULZ_FULL_SUITE_HOME="$BASE/shards-$RUN" bash scripts/full-suite-local.sh "$SHA" --jobs 1 --only play17,play20,play21
```

These are subset results. Use the same retrieval steps with the corresponding output root. The shell flags and paths were checked against scripts/full-suite-local.sh and scripts/full-suite-local.ts. The underlying planner was dry-run with the full selection, the three-shard selection and the two named entries. The overnight command has not been run here.
