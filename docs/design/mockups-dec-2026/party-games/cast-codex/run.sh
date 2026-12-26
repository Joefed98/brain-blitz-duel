#!/bin/sh
set -eu
work=$1
shift
blender -b -t 4 --python-exit-code 1 -P render.py -- "$work" "$@"
