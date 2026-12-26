#!/bin/bash
set -eu
dir=$1
shift
blender -b -t 4 --python-exit-code 1 -P squad.py -- "$dir" "$@"
