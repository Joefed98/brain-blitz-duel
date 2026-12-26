#!/bin/bash
# Rebuild from this folder. Nothing outside the round goes into git.
set -eu
work=$(mktemp -d)
export PYTHONDONTWRITEBYTECODE=1 OPENBLAS_NUM_THREADS=1
python -c 'import sys; sys.path.insert(0,"../cast-codex-2"); import pose; pose.build("captain")' "$work"
bash render.sh "$work" H{1..12} F{1..8} L{1..4} K{1..8} B{0..4} P{1..3}
python boards.py "$work"
