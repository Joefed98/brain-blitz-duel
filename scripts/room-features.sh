#!/usr/bin/env bash
# The kind of room, Connect a TV and watching on joulz.uk: who has them (docs/rooms-tv-jan2.md). Nothing is deployed by it.
#
#   bash scripts/room-features.sh who           what is open; changes nothing
#   bash scripts/room-features.sh open tv       opens one (kinds, tv or watch), for rooms hosted by the account live rounds are set to
#   bash scripts/room-features.sh shut tv       shuts it, for everybody
#   bash scripts/room-features.sh open all      opens the three
#   bash scripts/room-features.sh shut all      shuts the three. THE OFF SWITCH for everything live is live-server.sh joulz.uk stop
#
# --dry-run says what would be done. Whose rooms: bash scripts/live-server.sh joulz.uk host CODE. A build has the three in it only when it was
# deployed with JOULZ_LIVE_HOSTS=1 (or JOULZ_ROOM_FEATURES=kinds,tv,watch). Keys come from the cloud environment "Joulz deploy" and are never printed.
set -euo pipefail
set +x
cd "$(git rev-parse --show-toplevel)"
printf 'POINTED AT: the REAL joulz.uk, that players use\n\n'
case "${1:-}" in
  open|shut)
    case " $* " in *" --dry-run "*) ;; *)
      printf 'This changes who has it on joulz.uk (%s). Type joulz.uk to go on: ' "$*"
      read -r answer || answer=""
      [ "$answer" = "joulz.uk" ] || { printf '\nSTOPPED: not confirmed\nNothing was changed.\n' >&2; exit 1; } ;;
    esac ;;
esac
exec bun scripts/room-features/door.ts "$@"
