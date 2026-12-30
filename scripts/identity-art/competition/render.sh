#!/usr/bin/env bash
# From the repo root, pass an empty working directory. Use --check for verification without publishing.
set -eu
art=$(cd "$(dirname "$0")" && pwd)
mkdir -p "$1/raw"
out=$(cd "$1" && pwd)
export PYTHONDONTWRITEBYTECODE=1
(
  cd "$out"
  for model in ladder cups jewels podium rail; do
    blender -b -t 3 --python-exit-code 1 -P "$art/$model.py" -- a m d v
  done
  python "$art/light.py"
  python "$art/tier_light.py"
)
python "$art/prepare.py" "$out" --competition "${@:2}"
python "$art/../publish_rewards.py" "$out" --emblems-only "${@:2}"
python "$art/../publish_trophies.py" "$out" --competition --close=bolts "${@:2}"
