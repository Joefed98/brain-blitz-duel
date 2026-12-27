#!/usr/bin/env bash
# Run from the repo root with the Blender venv, Bun, DejaVu Sans, Chromium and ffmpeg.
set -eu
ref=580bb7eefa3ff1f4bf2b941aaf76115231608e38
scratch=$(mktemp -d)
echo "Keeping comparison frames in $scratch"
art=scripts/three-art/captain
shots=scripts/shots/captain-shop
out=docs/design/captain-shop-dec26
mkdir -p "$scratch"/{before,review} "$out"
git archive "$ref" docs/design/room-moments/captain public/identity/captain | tar -xf - -C "$scratch/before"
git show "$ref":public/3d/captain/captain.glb >"$scratch/before/captain.glb"
git show "$ref":src/lib/three/captain3d.data.ts >"$scratch/before/captain3d.data.ts"
git show "$ref":src/lib/arcade/captain2d.renderer.ts >"$scratch/review/old2d.ts"
cp -r docs/design/room-moments/captain "$scratch/final"
frames=$(seq -s, 0 2 78)
python "$art/studio_take.py" "$scratch/old" --before="$scratch/before" --frames="$frames"
python "$art/studio_take.py" "$scratch/new" --frames="$frames"
bun "$shots/body.ts" "$scratch/review"
bun "$shots-dec26.ts" "$scratch/review" "$ref"
for take in study land shop; do python "$shots/sheets.py" "$take" "$scratch"; done
encode=(-c:v libx264 -crf 14 -pix_fmt yuv420p -movflags +faststart)
ffmpeg -y -loglevel error -framerate 8 -i "$scratch/review/study%02d.png" "${encode[@]}" "$out/captain.mp4"
ffmpeg -y -loglevel error -framerate 30 -i "$scratch/review/landing%02d.png" "${encode[@]}" "$out/landing.mp4"
ffmpeg -y -loglevel error -framerate 8 -i "$scratch/review/cards-After-375-%02d.png" \
  -framerate 8 -i "$scratch/review/frames-After-375-%02d.png" -filter_complex 'hstack,pad=750:668' "${encode[@]}" "$out/shop.mp4"
