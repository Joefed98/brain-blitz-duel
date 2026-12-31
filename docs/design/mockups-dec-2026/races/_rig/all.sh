#!/bin/bash
# Every paper player of a game at both levels, side by side: all.sh <game> [runs]
cd "$(dirname "$0")/../$1"
for l in normal expert; do for p in ${3:-best master good beginner}; do echo "$p $l"; done; done | xargs -P 4 -L 1 sh -c 'bun try.ts '"${2:-6}"' $0 $1' | sort
