#!/usr/bin/env bash
# Builds a commit for scripts/frame-rate.ts (a tool, not a check; docs/audit-dec24/frame-rate.md): a production-style build
# (minified React, no dev server), its functions left readable for the profile, with the dev-only input hook
# (src/lib/arcade/auditInput.ts) and the 3D full tier switch (src/lib/three/host.ts) left on so a recorded run can be played.
#   scripts/frame-rate-build.sh <commit> <folder>     builds in a throwaway worktree at <folder>; never in this checkout
set -euo pipefail
commit=$1; dir=$2
root=$(git rev-parse --show-toplevel)
if [ -d "$dir" ]; then git -C "$dir" checkout -q -f --detach "$commit"; else git -C "$root" worktree add -q --detach "$dir" "$commit"; fi
[ -e "$dir/node_modules" ] || ln -s "$root/node_modules" "$dir/node_modules"
[ -e "$dir/.env" ] || cp "$root/.env" "$dir/.env" 2>/dev/null || true
sed -i 's/import\.meta\.env\.DEV/true/g' "$dir/src/lib/arcade/auditInput.ts" "$dir/src/lib/three/host.ts"
cd "$dir"
NODE_OPTIONS=--max-old-space-size=9000 NITRO_PRESET=node-server npx vite build --minify false > build.log 2>&1 || { tail -30 build.log; exit 1; }
echo "built $(git rev-parse --short HEAD) in $dir"
