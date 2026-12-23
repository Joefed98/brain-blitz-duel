#!/bin/bash
# build.sh [names…]: rebuilds the models, textures, lightmaps and probes for the five games into $WORK/assets.
# Needs WORK (an empty folder), MH_DATA (makehuman/data), TEXDIR (a scratch folder) and PYTHON (a Python with bpy;
# see ../README.md).
set -e
cd "$(dirname "$0")"
: "${WORK:?set WORK to an output folder}" "${PYTHON:=python3}"
mkdir -p "$WORK/assets" "$WORK/out"
"$PYTHON" fonts.py
all="ringer puck puckprops swish swishprops flight flightprops arena arenalong curl curler"
for n in ${*:-$all}; do
  "$PYTHON" "$n.py" >"$WORK/$n.log" 2>&1 || { tail -20 "$WORK/$n.log"; exit 1; }
  grep '^\[' "$WORK/$n.log" || true
  # the baked light: speckle out, seams filled
  case $n in
    ringer) "$PYTHON" lmfix.py "$WORK/assets/ringer-lm.png" "$WORK/assets/ringer-ring-lm.png" ;;
    puck | swish) "$PYTHON" lmfix.py "$WORK/assets/$n-lm.png" ;;
  esac
done
