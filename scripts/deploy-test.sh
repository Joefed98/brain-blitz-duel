#!/usr/bin/env bash
# Deploys the branch you are on to the TEST ADDRESS, https://test.joulz.uk (docs/test-address.md). Never to joulz.uk: that is
# scripts/deploy-local.sh, which this mirrors step for step.
#
#   bash scripts/deploy-test.sh --rehearse   every step up to the first change, then stops: nothing applied, nothing deployed
#   bash scripts/deploy-test.sh              the same, then asks for "TEST" and deploys
#
# It reads five values from the environment (the cloud environment "Joulz deploy") and prints none of them:
# CLOUDFLARE_API_TOKEN, CLOUDFLARE_ACCOUNT_ID, TEST_SUPABASE_PROJECT_REF, TEST_SUPABASE_ACCESS_TOKEN, TEST_DOOR_CODE.
# The names of its Workers and its address are written here and in src/config/testAddressConfig.ts, never taken as an option.
# It stops at the first failure, and at any doubt about which database it has been given.

set -euo pipefail
set +x
umask 077

# Pinned exactly as in deploy-local.sh.
BUN_VERSION="1.4.2"
NODE_MAJOR="22"
WRANGLER_VERSION="4.153.0"
COMPAT_DATE="2026-10-15"
TEST_URL="https://test.joulz.uk"
WORKER_NAME="joulz-test"
LIVE_WORKER_NAME="joulz-live-test"
export WRANGLER_SEND_METRICS="false"

step() { printf '\n== %s\n' "$*"; }
CHANGED="Nothing was changed anywhere."
fail() { printf '\nFAILED: %s\n%s joulz.uk is untouched.\n' "$*" "$CHANGED" >&2; exit 1; }

MODE="${1:-}"
case "$MODE" in ""|--rehearse) ;; *) fail "usage: bash scripts/deploy-test.sh [--rehearse]";; esac
case "$WORKER_NAME $LIVE_WORKER_NAME" in "joulz-test joulz-live-test") ;; *) fail "the Worker names were changed; only joulz-test and joulz-live-test are allowed";; esac

ROOT="$(git rev-parse --show-toplevel 2>/dev/null)" || fail "run this from inside the brain-blitz-duel checkout"
cd "$ROOT"
[ -f scripts/deploy-local.sh ] && [ -f scripts/migrate.ts ] || fail "$ROOT is not the brain-blitz-duel repo"

# joulz.uk's own values are kept only to be refused. No later step has them under a name anything uses.
if [ -n "${SUPABASE_URL:-}" ]; then export LIVE_SUPABASE_URL="$SUPABASE_URL"; fi
if [ -n "${SUPABASE_PROJECT_REF:-}" ]; then export LIVE_SUPABASE_PROJECT_REF="$SUPABASE_PROJECT_REF"; fi
if [ -n "${SUPABASE_ACCESS_TOKEN:-}" ]; then export LIVE_SUPABASE_ACCESS_TOKEN="$SUPABASE_ACCESS_TOKEN"; fi
# A stand-in for Supabase is for trying a rehearsal only, never for a deploy.
[ "$MODE" = "--rehearse" ] || unset TEST_ADDRESS_STANDIN
unset SUPABASE_URL SUPABASE_PROJECT_REF SUPABASE_ACCESS_TOKEN SUPABASE_PUBLISHABLE_KEY SUPABASE_SERVICE_ROLE_KEY
CF_TOKEN="${CLOUDFLARE_API_TOKEN:-}"; CF_ACCOUNT="${CLOUDFLARE_ACCOUNT_ID:-}"
unset CLOUDFLARE_API_TOKEN CLOUDFLARE_ACCOUNT_ID

TMP="$(mktemp -d "${TMPDIR:-/tmp}/joulz-test-deploy.XXXXXX")"
LOCK_BACKUP="$TMP/bun.lock.orig"
cleanup() {
  if [ -f "$LOCK_BACKUP" ]; then cp "$LOCK_BACKUP" "$ROOT/bun.lock"; fi
  rm -rf "$TMP"
}
trap cleanup EXIT

step "The checkout is clean, and on GitHub"
BRANCH="$(git rev-parse --abbrev-ref HEAD)"
[ -z "$(git status --porcelain)" ] || fail "the working tree has changes; commit and push them first (git status)"
SHA="$(git rev-parse HEAD)"
# Asked of GitHub directly: a fetch in a cloud checkout (which holds only recent commits) can take many minutes.
HEADS="$(git ls-remote --heads origin)" || fail "couldn't ask GitHub for its branches"
grep -q "^$SHA" <<<"$HEADS" || fail "this commit isn't the newest one of any branch on GitHub; push it, or pull the newest first"
echo "For the test address: ${SHA:0:10} ($BRANCH): $(git log -1 --format=%s)"

step "Tools: bun $BUN_VERSION, node $NODE_MAJOR, npx, PostgreSQL"
[ "$(bun --version 2>/dev/null)" = "$BUN_VERSION" ] || fail "bun $BUN_VERSION is needed (found: $(bun --version 2>/dev/null || echo none)); see docs/test-address.md, \"For the Claude session\""
node_v="$(node --version 2>/dev/null || true)"
case "$node_v" in "v$NODE_MAJOR".*) ;; *) fail "node $NODE_MAJOR is needed (found: ${node_v:-none})";; esac
command -v npx >/dev/null || fail "npx is missing (it comes with node)"
[ -n "${JOULZ_PG_BIN:-}" ] || ls -d /usr/lib/postgresql/*/bin >/dev/null 2>&1 || fail "no PostgreSQL found (sudo apt install postgresql)"

step "Install dependencies (public registry for the install only; bun.lock restored exactly)"
cp bun.lock "$LOCK_BACKUP"
node -e '
  const fs = require("fs");
  const t = fs.readFileSync("bun.lock", "utf8");
  fs.writeFileSync("bun.lock", t.replace(/https:\/\/europe-west[0-9]+-npm\.pkg\.dev\/lovable-core-prod\/[^/]+\//g, "https://registry.npmjs.org/"));
'
bun install --frozen-lockfile || fail "bun install"
cp "$LOCK_BACKUP" bun.lock
rm -f "$LOCK_BACKUP"
git diff --quiet -- bun.lock || fail "bun.lock changed during the install"

step "WHICH ONE: this is pointed at the TEST copy"
[ -n "$CF_TOKEN" ] && [ -n "$CF_ACCOUNT" ] || fail "not set in this environment: CLOUDFLARE_API_TOKEN or CLOUDFLARE_ACCOUNT_ID"
bun scripts/test-address/setup.ts guard || fail "this isn't certainly the test copy"
bun scripts/test-address/setup.ts keys "$TMP" || fail "the test project's keys"
TEST_DB_URL="https://$TEST_SUPABASE_PROJECT_REF.supabase.co"
# The live one's address, to prove it isn't in the build either.
LIVE_DB_URL="$(curl -sSI -m 30 https://joulz.uk/ | grep -oE 'https://[a-z0-9]{20}\.supabase\.co' | head -1)" || true
[ -n "$LIVE_DB_URL" ] || fail "couldn't ask joulz.uk which database it uses"

step "Migrations apply to a fresh local PostgreSQL"
TMPDIR=/tmp bun scripts/migrate.ts --local > "$TMP/local.log" 2>&1 || { tail -30 "$TMP/local.log"; fail "the migrations did not apply cleanly to a fresh database"; }
tail -1 "$TMP/local.log"

step "Build, for $TEST_URL"
build_once() {
  JOULZ_TEST_BUILD=1 VITE_SUPABASE_URL="$TEST_DB_URL" VITE_SUPABASE_PUBLISHABLE_KEY="$(cat "$TMP/publishable")" \
    VITE_SUPABASE_PROJECT_ID="$TEST_SUPABASE_PROJECT_REF" bun run build > "$TMP/build.log" 2>&1
}
rm -rf .output .wrangler/deploy
# The two crashes deploy-local.sh knows (SIGABRT, a segmentation fault) get one more try; anything else fails at once.
build_rc=0
build_once || build_rc=$?
if [ "$build_rc" = 134 ] || [ "$build_rc" = 6 ] || [ "$build_rc" = 139 ] || [ "$build_rc" = 11 ] || { [ "$build_rc" != 0 ] && grep -q "Segmentation fault" "$TMP/build.log"; }; then
  echo "The build crashed (exit $build_rc); trying once more."
  build_rc=0
  RAYON_NUM_THREADS=1 build_once || build_rc=$?
fi
[ "$build_rc" = 0 ] || { tail -40 "$TMP/build.log"; fail "the build"; }
[ -f .output/server/index.mjs ] && [ -f .output/server/wrangler.json ] || fail "the build wrote no Worker"
grep -F "[test-address]" "$TMP/build.log" | head -1 || fail "this wasn't a build for the test address"

step "The build talks to the test database and the test address only"
if grep -rqF -- "$LIVE_DB_URL" .output; then fail "the LIVE database's address is in the build"; fi
old_host="$(sed -n -E 's/^VITE_SUPABASE_URL="?https:\/\/([^"]*)"?$/\1/p' .env)"
[ -n "$old_host" ] || fail "could not read .env's Lovable values"
if grep -rqF -- "$old_host" .output; then fail "the old Lovable database's address is in the build"; fi
grep -rqF -- "$TEST_DB_URL" .output/public/assets || fail "the test database's address is not in the browser bundle"
grep -rqF -- "$(cat "$TMP/publishable")" .output/public/assets || fail "the test database's publishable key is not in the browser bundle"
grep -rqF -- "$TEST_URL" .output/public/assets || fail "the test address is not in the browser bundle"
if grep -rqE -- "https://joulz\.uk[\"'\`/]" .output/public/assets; then fail "joulz.uk's address is still in the browser bundle: a link would lead there"; fi
echo "Only the test database and $TEST_URL are in it."

step "The door in front of it, and the live server beside it (dry runs)"
bun scripts/test-address/door.ts || fail "the door"
# Neither command line can name another Worker: each names the test one, and the settings files are the test ones.
app_deploy() { npx --yes "wrangler@$WRANGLER_VERSION" deploy --config .output/server/wrangler.test.json --name "$WORKER_NAME" --compatibility-date "$COMPAT_DATE" "$@"; }
live_deploy() {
  (cd workers/live && npx --yes "wrangler@$WRANGLER_VERSION" deploy --config wrangler.jsonc --name "$LIVE_WORKER_NAME" --compatibility-date "$COMPAT_DATE" \
    --var LIVE_FIELD:on --var LIVE_CROWD:on --var LIVE_SHOW:on --var "APP_SETTLE_URL:$TEST_URL/api/live/settle" "$@")
}
live_deploy --dry-run --outdir "$TMP/dry-live" > "$TMP/dry-live.log" 2>&1 || { cat "$TMP/dry-live.log"; fail "the live server's dry run"; }
app_deploy --dry-run --outdir "$TMP/dry" > "$TMP/dry.log" 2>&1 || { cat "$TMP/dry.log"; fail "the app's dry run"; }
grep -hE "Total Upload" "$TMP/dry-live.log" "$TMP/dry.log" | sed 's/^ */  /' || true

step "Migrations the TEST database would get (dry run, nothing applied)"
bun scripts/test-address/setup.ts migrate --dry-run || fail "the test database's dry run"

step "The Cloudflare token works"
CLOUDFLARE_API_TOKEN="$CF_TOKEN" CLOUDFLARE_ACCOUNT_ID="$CF_ACCOUNT" npx --yes "wrangler@$WRANGLER_VERSION" whoami > "$TMP/whoami.log" 2>&1 \
  || fail "Cloudflare refused CLOUDFLARE_API_TOKEN"
echo "Cloudflare knows it."

if [ "$MODE" = "--rehearse" ]; then
  printf '\nRehearsal passed for %s, for the TEST address. Nothing was applied to any database and nothing was deployed.\n' "${SHA:0:10}"
  exit 0
fi

printf '\nAbout to put %s on the TEST address, %s (Workers %s and %s, and the test database). joulz.uk is not touched.\n' "${SHA:0:10}" "$TEST_URL" "$WORKER_NAME" "$LIVE_WORKER_NAME"
printf 'Type TEST to continue: '
read -r answer || answer=""
[ "$answer" = "TEST" ] || fail "not confirmed"

step "The TEST database: migrations and sign-in settings"
CHANGED="Some migrations may be on the test database; the test address still runs what it had."
bun scripts/test-address/setup.ts migrate || fail "a migration failed on the test database (it rolled back)"
bun scripts/test-address/setup.ts auth || fail "the test project's sign-in settings"

export_cf() { export CLOUDFLARE_API_TOKEN="$CF_TOKEN" CLOUDFLARE_ACCOUNT_ID="$CF_ACCOUNT"; }
step "Deploy the live server to $LIVE_WORKER_NAME, switched on"
(export_cf; live_deploy --secrets-file "$TMP/live.json" --message "${SHA:0:10} (test)") > "$TMP/live.log" 2>&1 || { cat "$TMP/live.log"; fail "the test live server"; }
grep -E "Total Upload|Current Version ID" "$TMP/live.log" | sed 's/^ */  /' || true

step "Deploy the app to $WORKER_NAME"
CHANGED="The test database and test live server may be newer than the test app."
(export_cf; app_deploy --secrets-file "$TMP/app.json" --message "${SHA:0:10} $BRANCH (test)") > "$TMP/app.log" 2>&1 || { cat "$TMP/app.log"; fail "the test app"; }
grep -E "Worker Startup Time|Total Upload|Current Version ID|schedule:" "$TMP/app.log" | sed 's/^ */  /' || true

step "Look at $TEST_URL"
CHANGED="It is deployed."
bun scripts/test-address/setup.ts look || fail "the test address isn't right yet. After the very first deploy this is expected: give it its address (docs/test-address.md, part 6), then run: bun scripts/test-address/setup.ts look"
printf '\nThe TEST address, %s, now runs %s (%s). joulz.uk was not touched.\n' "$TEST_URL" "${SHA:0:10}" "$BRANCH"
