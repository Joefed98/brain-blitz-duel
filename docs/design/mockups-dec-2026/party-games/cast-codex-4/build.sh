#!/bin/bash
# Run from this directory. Keep intermediate meshes and frames off the branch.
set -eu
export PYTHONDONTWRITEBYTECODE=1 OPENBLAS_NUM_THREADS=1
work=$(mktemp -d)
echo "Working directory $work"
python poses.py "$work"
bash run.sh "$work" studio-{veil,luna,relay,switch,surge,bank,captain}
bash run.sh "$work" play-{captain,veil,switch,bank,surge,relay,luna}
bash run.sh "$work" loop-{veil,bank,switch,surge,relay,luna}
python display.py "$work"
