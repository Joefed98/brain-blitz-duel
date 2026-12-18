# Ubuntu runbook

Wait for Joe and the planning adviser to choose the run and SHA. The current value is a diagnostic checkpoint only. Use the existing Ubuntu WSL clone on Linux storage, plugged in with sleep off, Bun 1.4.2 on PATH, Git, PostgreSQL tools, Chromium dependencies and free disk for a detached install, temporary databases and logs. Close competing builds and local servers. Keep one shard at a time on 8 GB. No production credentials or deployment commands are needed.

## Set up and inspect

Run from the repository root. Use the same terminal for subsequent blocks. Launch from matching scripts to avoid mixing versions. The wrapper itself makes disposable test slots.

```bash
SHA=e4781e703429a16ddcc1879c77dbf4266a92e275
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
