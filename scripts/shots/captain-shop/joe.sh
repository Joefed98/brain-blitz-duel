#!/usr/bin/env bash
# Run from the repository root with Blender's bpy, numpy, scipy, Pillow and Bun.
set -euo pipefail
work=$(mktemp -d)
echo "Review renders in $work"
snapshot() {
  mkdir -p "$work/$1"
  git archive "$2" docs/design/room-moments/captain public/identity/captain | tar -xf - -C "$work/$1"
  git show "$2:public/3d/captain/captain.glb" > "$work/$1/captain.glb"
  git show "$2:src/lib/three/captain3d.data.ts" > "$work/$1/captain3d.data.ts"
}
snapshot before 580bb7eefa3ff1f4bf2b941aaf76115231608e38
snapshot first c12d04f4e844e23b7d3148e73f7bf2e120ff33c6
studio=scripts/three-art/captain/studio_take.py
python "$studio" "$work/show-today" --joe --before="$work/before" --frames=8,20
python "$studio" "$work/show-first" --joe --first="$work/first" --frames=8,20
python "$studio" "$work/show-new" --joe --frames=8,20
python "$studio" "$work/endjoe" --joe --final --frames=14,39
python "$studio" docs/design/captain-shop-dec26/joe --portraits
bun scripts/shots/captain-shop/outline.ts "$work/outline"
python scripts/shots/captain-shop/joe.py "$work" plates edges
