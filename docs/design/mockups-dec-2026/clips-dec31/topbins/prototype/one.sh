#!/bin/bash
# one.sh <film.json> <masters dir> : one film to a high quality master. Plays run at 60 pictures a second, the rest at 30; the controls at half speed.
set -e; here=$(dirname "$(readlink -f "$0")"); n=$(basename "$1" .json); d=$2/$n.d; step=2; fps=30; ratio=2
case $n in play-*) step=1; fps=60;; controls) step=1;; vary-*) ratio=1;; esac
rm -rf "$d"; node "$here/render.mjs" film "$1" "$d" $ratio $step
ffmpeg -v error -y -framerate $fps -i "$d/%05d.jpg" -c:v libx264 -preset fast -crf 13 -pix_fmt yuv420p "$2/$n.mp4"; rm -rf "$d"
