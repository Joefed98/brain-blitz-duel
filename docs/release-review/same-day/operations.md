# Joe's release sequence • held pending approval

## Before any merge

The production workflow in [.github/workflows/deploy-cloudflare.yml](../../../.github/workflows/deploy-cloudflare.yml) triggers on a push to main. GitHub reported it active. [The latest main job](https://github.com/Joefed98/brain-blitz-duel/runs/151869007988) was blocked before execution by billing. Recheck before any approval. A billing lock can clear. If active, merging can deploy immediately. Arrange a single controlled deployment path with Joe first. Never race a manual deployment against CI. No production access was used for this plan.

1. Re-fetch main and codex/consolidated-release-dec15. At review, main was `5461428745cd8846e753b1e1748d70b82425c7b1`, an ancestor. Stop for any unexpected executable differences. Check build, typecheck, targeted gates, migration scope and risk decisions at the final revision. Save the approved head and its tree ID.
2. Record the live Worker version, previous known good Worker, latest backup and recovery point. Verify the database project and the existing catalogue mirror privately. Resolve any unexpected retirement IDs, previously applied puzzle-specific migrations, or unrelated pending SQL before authorising. Do not edit migration history.
3. After final authorisation integrate only the consolidated branch once. Do not merge the category branches separately. Verify the resulting main tree against the approved tree, including the migration. Use the actual post-merge main SHA for deployment.

## Ubuntu diagnostic fallback only

No laptop run requested now. Both selections passed the TypeScript runner dry plan in the integration checkout. The shell wrapper ran out of scratch space creating the additional worktree on this machine, so its end-to-end execution remains unverified here. Use an idle WSL instance, Node 22 and Bun 1.4.2. Start from a new Linux directory. The selected commands below are for an independent reproduction only if cloud evidence is insufficient. Avoid sharing a results directory with a previous run.

```bash
set -euo pipefail
run=$(mktemp -d "$HOME/joulz-recovery.XXXXXXXX")
git clone --single-branch --branch codex/consolidated-release-dec15 https://github.com/Joefed98/brain-blitz-duel.git "$run/repo"
cd "$run/repo"
sha=4192669289735ad81329819c507a8e49724123c6
git checkout --detach "$sha"
git fsck --full --no-dangling
test "$(git rev-parse HEAD)" = "$sha"
test -z "$(git status --porcelain)"
export JOULZ_FULL_SUITE_HOME="$run/results"
printf 'Save this path %s\n' "$run"
bash scripts/full-suite-local.sh "$sha" --full --jobs 1 --checks first-paint-check.ts,fission-repeat-check.ts --dry-run
```

Only if specifically requested, in that shell run the selected command. The second alternative is the full affected shard for original import corruption, including its passing controls. Do not repeat it if equivalent clean evidence has been obtained.

```bash
bash scripts/full-suite-local.sh "$sha" --full --jobs 1 --checks first-paint-check.ts,fission-repeat-check.ts 2>&1 | tee "$run/controls.log"
```

```bash
bash scripts/full-suite-local.sh "$sha" --full --jobs 1 --only play21 2>&1 | tee "$run/play21.log"
```

On failure keep the logs. From a fresh shell restore run to the printed absolute path and archive before any retry.

```bash
mkdir -p "$run/results"
cp "$run"/*.log "$run/results/"
tar -C "$run" --exclude=results/work -czf "$run/recovery.tgz" results
```

## Ubuntu production • only after approval and main verification

Follow [local deploy](../../local-deploy.md) and [rollback](../../runbook/rollback.md). Use Joe's existing six-value external file, mode 600 or 400. The production script requires current main even for rehearsal. It is unsuitable for testing the integration branch.

```bash
set -euo pipefail
read -rp 'Approved merged main SHA ' release
read -rp 'Approved integration tree ID ' tree
read -rp 'Absolute secrets file path ' secrets
repo=$(mktemp -d "$HOME/joulz-main.XXXXXXXX")
git clone --single-branch --branch main https://github.com/Joefed98/brain-blitz-duel.git "$repo"
cd "$repo"
git fsck --full --no-dangling
test "$(git rev-parse HEAD)" = "$release"
test "$(git rev-parse HEAD^{tree})" = "$tree"
test -z "$(git status --porcelain)"
bash scripts/deploy-local.sh "$secrets" --rehearse
```

Inspect the rehearsal results. From the reviewed base the only new migration is `20261216090000_consolidated_retirements.sql`. It upserts the singleton retirement mirror to 30 retired IDs and 222 available stars. It rejects unknown IDs. Require exactly the expected pending list and correct Worker secret names. If the rehearsal and approval still hold, Joe alone runs the following and confirms DEPLOY at the prompt.

```bash
test "$(git rev-parse HEAD)" = "$release" && bash scripts/deploy-local.sh "$secrets"
```

Record the new Worker version, confirm retained secrets and test loading, joining a room, Daily, saved progress, old results, four-game versus five-game Score Attack and offline refresh. Stop on missing progress, wrong grading, input failure or crash.

## Recovery

If migration fails, stop before deployment and inspect transaction and migration history. If Worker upload fails after migration, assume the mirror changed. Check which version is live. For a broken release use Cloudflare Workers & Pages → joulz → Deployments → previous known good version → Rollback. Verify the version and test fresh and already-open clients between screens. Worker rollback leaves the database at 30 and 222. The previous client may offer retired games or display different totals. Check that mismatch immediately. Coordinate a forward migration if needed. Never erase earned progress or restore the entire database for a catalogue mismatch. Suspend another deploy until main and the mirror are reconciled.
