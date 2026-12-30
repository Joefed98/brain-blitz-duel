#!/bin/bash
# Commits one game's folder (and the rig) and pushes the branch: _rig/push.sh "<message>" <paths…>
set -e
cd "$(git rev-parse --show-toplevel)"; m="$1"; shift
exec 9>/tmp/mech-push.lock; flock 9
git fetch -q origin main; git merge -q --no-edit origin/main
git add docs/design/mockups-dec-2026/mechanics/claude/_rig "$@"
git diff --quiet -- bun.lock || { echo "bun.lock changed"; exit 1; }
git commit -q -m "$m

Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_011WK1FgA6pXW4KUrRfbTHNm"
for i in 1 2 3 4; do git push -q -u origin claude/mechanic-ideas-a-dec30 && break; sleep $((i*4)); done
git log --oneline -1; git diff --stat origin/main... -- . ':!docs' | tail -1
