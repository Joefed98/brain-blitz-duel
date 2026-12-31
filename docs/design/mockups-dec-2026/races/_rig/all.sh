#!/bin/bash
# Paper players of a game at both levels, side by side: all.sh <game> [runs] "[players]"
cd "$(dirname "$0")/../$1"
for l in normal expert; do for p in ${3:-best master good beginner}; do echo "$p $l"; done; done | xargs -P 6 -L 1 sh -c 'timeout 55 bun try.ts '"${2:-6}"' $0 $1 || echo "$1 $0 ran out of time"' | sort
