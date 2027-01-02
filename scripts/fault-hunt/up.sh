#!/bin/bash
# Brings the fault hunt's stage up on a copy of .output (build.sh), its compressed front door beside it: up.sh <folder>
set -e
dir="$1"
mkdir -p "$dir"
for pid in stage front; do [ -f "$dir/$pid.pid" ] && kill "$(cat "$dir/$pid.pid")" 2>/dev/null || true; done
sleep 2
rm -f "$dir/main.json"
rm -rf "$dir/output"; cp -r .output "$dir/output"
nohup bun scripts/room-playthrough/stage.ts --state="$dir/main.json" --output="$dir/output" > "$dir/main.log" 2>&1 &
echo $! > "$dir/stage.pid"
for _ in $(seq 1 200); do [ -f "$dir/main.json" ] && break; kill -0 "$(cat "$dir/stage.pid")" || { tail -5 "$dir/main.log"; exit 1; }; sleep 0.5; done
nohup bun scripts/fault-hunt/front.ts > "$dir/front.log" 2>&1 &
echo $! > "$dir/front.pid"
sed 's/:4400/:4410/' "$dir/main.json" > "$dir/front.json"
tail -1 "$dir/main.log"
