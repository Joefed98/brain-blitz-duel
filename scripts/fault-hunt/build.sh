#!/bin/bash
# The production build the fault hunt plays (into .output), pointed at the stage's own gate: build.sh <log>. Serving: up.sh.
key="$(bun -e 'import { ANON_KEY } from "./scripts/server-fn-harness"; console.log(ANON_KEY)')"
NITRO_PRESET=node-server VITE_SUPABASE_URL=http://127.0.0.1:54321 VITE_SUPABASE_PUBLISHABLE_KEY="$key" NODE_OPTIONS=--max-old-space-size=6144 bunx vite build > "$1" 2>&1 || { tail -20 "$1"; exit 1; }
echo built
