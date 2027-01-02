#!/usr/bin/env bash
# The live games server's switch, for one copy of Joulz at a time (docs/live/go-live.md). The first word says which copy, always:
#
#   bash scripts/live-server.sh test look          the test copy: joulz-live-test, at https://test.joulz.uk/live/
#   bash scripts/live-server.sh joulz.uk look      the real one:  joulz-live,      at https://joulz.uk/live/
#
#   … look        asks it what is on; changes nothing
#   … off         puts the live server up, or back, with everything off
#   … on          two-player and whole-room matches may be played on it
#   … on show     and the show channel to a room's TV
#   … drain       matches already dealt are finished, and no more are dealt
#
# Only for joulz.uk (scripts/deploy-test.sh does these for the test copy):
#
#   … stop        THE OFF SWITCH: no room is dealt a live round any more, from the next one. Nothing is deployed
#   … host CODE   live rounds are for rooms hosted by whoever hosts room CODE now, and nobody else
#   … open        those rooms may be dealt them
#   … who         whether it is open; changes nothing
#
#   … secret      gives the live server and the app the one secret they share; only while the live server is off
#   … route       leads joulz.uk/live/* to it
#   … unroute     takes that away: no phone can reach it, at once
#   … key         the secret into a file only this user can read, for scripts/live-rehearse.ts
#
# --dry-run says what would be done, and does nothing. Anything that changes a copy asks for its name first. The files in the repo always
# say off: the settings go with the deploy. Keys come from the environment (the cloud environment "Joulz deploy") and are never printed.
set -euo pipefail
set +x

WRANGLER="wrangler@4.153.0"
export WRANGLER_SEND_METRICS="false"
fail() { printf '\nSTOPPED: %s\nNothing was changed.\n' "$*" >&2; exit 1; }

# Which copy. Never guessed, never from the environment, the branch or an address.
COPY="${1:-}"
case "$COPY" in
  test)     SITE="https://test.joulz.uk"; WORKER="joulz-live-test"; WHAT="the TEST copy. joulz.uk is not touched" ;;
  joulz.uk) SITE="https://joulz.uk";      WORKER="joulz-live";      WHAT="the REAL joulz.uk, that players use" ;;
  *) fail "say which copy first: \"test\" or \"joulz.uk\". For example: bash scripts/live-server.sh test look" ;;
esac
shift
MODE="${1:-}"; shift || true
SHOW="off"; DRY=""; CODE=""
if [ "$MODE" = host ]; then CODE="${1:-}"; shift || true; case "$CODE" in ""|--*) fail "say the code of a room the host has open: host ABCD" ;; esac; fi
for arg in "$@"; do
  case "$arg" in
    show) [ "$MODE" = on ] || fail "\"show\" goes with \"on\""; SHOW="on" ;;
    --dry-run) DRY="--dry-run" ;;
    *) fail "unknown word: $arg" ;;
  esac
done
case "$MODE" in
  look|on|off|drain) ;;
  secret|route|unroute|key|host|open|stop|who) [ "$COPY" = joulz.uk ] || fail "the test copy has no $MODE of its own to set: scripts/deploy-test.sh gives it its secret, and its app leads to its live server (docs/test-address.md)" ;;
  *) fail "say what to do after \"$COPY\": look, on, on show, off or drain (and for joulz.uk: stop, host, open, who, secret, route, unroute, key)" ;;
esac
printf 'POINTED AT: %s\n  Address:     %s/live/\n  Live server: %s\n\n' "$WHAT" "$SITE" "$WORKER"

look() {
  local health on kind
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
  # The app's own address for finished matches answers an empty post with 401; a build without live rounds has no such address.
  case "$(curl -s -m 15 -o /dev/null -w '%{http_code}' -X POST "$SITE/api/live/settle" || true)" in
    401) echo "  The app's half: in this build" ;;
    *) echo "  The app's half: not in this build, so no room is dealt a live round" ;;
  esac
}
if [ "$MODE" = look ]; then look; exit 0; fi

cd "$(git rev-parse --show-toplevel)"
confirm() {
  printf 'This changes %s (%s). Type %s to go on: ' "$1" "$2" "$COPY"
  read -r answer || answer=""
  [ "$answer" = "$COPY" ] || fail "not confirmed"
}
# The door (scripts/live-door.ts) is a row of the database. Shutting it must never wait for a clean checkout or a newer main.
case "$MODE" in
  who) exec bun scripts/live-door.ts who ;;
  stop|open|host)
    [ -n "$DRY" ] || confirm "whose rooms on joulz.uk may be dealt live rounds" "$MODE${CODE:+ $CODE}"
    exec bun scripts/live-door.ts "$MODE" $CODE $DRY ;;
esac
if [ -z "$DRY" ]; then
  for name in CLOUDFLARE_API_TOKEN CLOUDFLARE_ACCOUNT_ID; do
    [ -n "${!name:-}" ] || fail "$name isn't set here. Run this in the cloud environment \"Joulz deploy\""
  done
  [ -z "$(git status --porcelain)" ] || fail "there are changed files here; use a clean checkout"
  if [ "$COPY" = joulz.uk ]; then
    git fetch --quiet origin main || fail "could not reach GitHub"
    [ "$(git rev-parse HEAD)" = "$(git rev-parse origin/main)" ] || fail "this isn't the latest main, and joulz.uk only ever gets that"
  else
    # Asked of GitHub directly, as deploy-test.sh does: a fetch of everything takes many minutes in a cloud checkout.
    HEADS="$(git ls-remote --heads origin)" || fail "could not reach GitHub"
    grep -q "^$(git rev-parse HEAD)" <<<"$HEADS" || fail "this commit isn't the newest one of any branch on GitHub; push it first"
  fi
  if [ "$MODE" != key ]; then
    confirm "$WORKER" "$MODE$([ "$SHOW" = on ] && echo ' show' || true)"
  fi
fi

case "$MODE" in
  secret|route|unroute|key) exec bun scripts/live-cloudflare.ts "$MODE" $DRY ;;
esac
cd workers/live
# The name goes with every deploy, so the settings file's own name is never what decides. The address stays set when it is off too, so a
# match that ended just before can still be handed in.
bunx "$WRANGLER" deploy $DRY --name "$WORKER" --var "LIVE_FIELD:$MODE" --var "LIVE_CROWD:$MODE" --var "LIVE_SHOW:$SHOW" --var "APP_SETTLE_URL:$SITE/api/live/settle"
[ -n "$DRY" ] && exit 0
echo; echo "Sent to $WORKER. Cloudflare can take a few minutes to change every match over."
sleep 10
look
