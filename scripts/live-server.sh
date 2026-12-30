#!/usr/bin/env bash
# The live games server's one switch (docs/live/go-live.md). Run it in the repo, on main, on your own laptop:
#
#   bash scripts/live-server.sh off       puts the live server up, or back, with everything off (the first deploy is this)
#   bash scripts/live-server.sh on        two-player and whole-room matches may be played on it
#   bash scripts/live-server.sh on show   and the show channel to a room's TV
#   bash scripts/live-server.sh drain     matches already dealt are finished, and no more are dealt
#   bash scripts/live-server.sh look      asks it what is on; changes nothing
#
# Add --dry-run to a deploy to see what it would send. The files in the repo always say off: the settings go with the deploy,
# so a plain deploy by anybody can only ever turn it off. It uses your own Cloudflare login and holds no secret.
set -euo pipefail

SITE="https://joulz.uk"
WRANGLER="wrangler@4.153.0"
fail() { printf '\nSTOPPED: %s\nNothing was changed.\n' "$*" >&2; exit 1; }

look() {
  local health
  health="$(curl -s -m 15 -o /dev/null -w '%{http_code}' "$SITE/live/health" || true)"
  if [ "$health" != 200 ]; then echo "The live server isn't on the site ($SITE/live/health answers $health)."; return; fi
  echo "The live server is on the site."
  for kind in field crowd; do
    case "$(curl -s -m 15 "$SITE/live/$kind/supported" || true)" in
      *'"on":true'*) on="ON" ;;
      *'"on":false'*) on="off" ;;
      *) on="no answer" ;;
    esac
    [ "$kind" = field ] && echo "  Two-player matches: $on" || echo "  Whole-room matches: $on"
  done
}

MODE="${1:-}"; shift || true
SHOW="off"; DRY=""
for arg in "$@"; do
  case "$arg" in
    show) [ "$MODE" = on ] || fail "\"show\" goes with \"on\""; SHOW="on" ;;
    --dry-run) DRY="--dry-run" ;;
    *) fail "unknown word: $arg" ;;
  esac
done
case "$MODE" in
  look) look; exit 0 ;;
  on|off|drain) ;;
  *) fail "say one of: off, on, drain, look" ;;
esac

cd "$(git rev-parse --show-toplevel)"
if [ -z "$DRY" ]; then
  git fetch --quiet origin main || fail "could not reach GitHub"
  [ "$(git rev-parse HEAD)" = "$(git rev-parse origin/main)" ] || fail "this isn't the latest main; run: git checkout main && git pull --ff-only"
  [ -z "$(git status --porcelain)" ] || fail "there are changed files here; deploy only a clean main"
fi
cd workers/live
# The address stays set when it is off too, so a match that ended just before can still be handed in.
bunx "$WRANGLER" deploy $DRY --var "LIVE_FIELD:$MODE" --var "LIVE_CROWD:$MODE" --var "LIVE_SHOW:$SHOW" --var "APP_SETTLE_URL:$SITE/api/live/settle"
[ -n "$DRY" ] && exit 0
echo; echo "Sent. Cloudflare can take a few minutes to change every match over."
sleep 10
look
