#!/usr/bin/env bash
# Joe's phone test of 3D Tilt (the 3D engine, round 3, 14 Dec 2026; docs/three-engine.md "Trying it on a phone").
#
# Runs THIS checkout's development server on the laptop (inside WSL2 Ubuntu) so a phone on the same Wi-Fi can open it.
# It never deploys, never touches the live Worker or joulz.uk, and changes no file in the checkout (bun.lock is
# restored exactly after the install). The 3D view is turned on only by the link's `?3d=tilt`, for that visit only.
#
#   bash scripts/phone-test-3d.sh
#
# It installs the packages, prints the Windows commands that let the phone reach the laptop (with this machine's
# addresses filled in) and the link to open on the phone, then runs the server until Ctrl+C.
set -euo pipefail
cd "$(dirname "$0")/.."
PORT=8080

if ! command -v bun >/dev/null; then
  echo "bun is not installed in this Ubuntu: see docs/local-deploy.md, Windows step 4." >&2
  exit 1
fi

# The install (as CI does it): bun.lock names Lovable's private npm cache for some packages, so the install reads the
# public registry instead, then bun.lock is put back exactly.
orig="$(mktemp)"
cp bun.lock "$orig"
trap 'cp "$orig" bun.lock; rm -f "$orig"' EXIT
sed -i -E 's#https://europe-west[0-9]+-npm\.pkg\.dev/lovable-core-prod/[^/]+/#https://registry.npmjs.org/#g' bun.lock
bun install --frozen-lockfile
cp "$orig" bun.lock
git diff --quiet -- bun.lock || { echo "bun.lock changed during the install: stopping." >&2; exit 1; }

wsl_ip="$(hostname -I | awk '{print $1}')"
mode="$(wslinfo --networking-mode 2>/dev/null || echo nat)"
cat <<EOF

================================================================================================================
 3D Tilt phone test: this laptop's development server, port $PORT
================================================================================================================

 ONE TIME on this laptop: open "Windows PowerShell" as administrator (Start, type PowerShell, right-click,
 "Run as administrator") and paste these, one at a time:

EOF
if [ "$mode" = "mirrored" ]; then
  cat <<EOF
   New-NetFirewallHyperVRule -Name JoulzPhoneTest -DisplayName "Joulz phone test" -Direction Inbound -VMCreatorId '{40E0AC32-46A5-438A-A0B2-2B479E8F2E90}' -Protocol TCP -LocalPorts $PORT
   New-NetFirewallRule -DisplayName "Joulz phone test" -Direction Inbound -Protocol TCP -LocalPort $PORT -Action Allow -Profile Any
EOF
else
  cat <<EOF
   netsh interface portproxy add v4tov4 listenport=$PORT listenaddress=0.0.0.0 connectport=$PORT connectaddress=$wsl_ip
   New-NetFirewallRule -DisplayName "Joulz phone test" -Direction Inbound -Protocol TCP -LocalPort $PORT -Action Allow -Profile Any

 (Ubuntu's address changes when Windows restarts: if the phone can't connect another day, run this script again and
  paste its new netsh line; netsh replaces the old one.)
EOF
fi
cat <<EOF

 Then, still in PowerShell, this prints the laptop's Wi-Fi address (four numbers like 192.168.1.23):

   (Get-NetIPAddress -AddressFamily IPv4 -InterfaceAlias Wi-Fi).IPAddress

 ON THE PHONE (same Wi-Fi as the laptop; Low Power Mode, Reduce Motion and the app's Battery saver off), open:

   http://<the Wi-Fi address>:$PORT/practice?game=tilt&3d=tilt

 Tap Ready. Tilt draws in 3D for that visit only; close the tab (or open the link with ?3d=off) to go back to 2D.

 WHEN FINISHED: Ctrl+C here, and in the administrator PowerShell:

EOF
if [ "$mode" = "mirrored" ]; then
  echo "   Remove-NetFirewallHyperVRule -Name JoulzPhoneTest"
else
  echo "   netsh interface portproxy delete v4tov4 listenport=$PORT listenaddress=0.0.0.0"
fi
cat <<EOF
   Remove-NetFirewallRule -DisplayName "Joulz phone test"
================================================================================================================

EOF
trap - EXIT
rm -f "$orig"
exec bun run dev
