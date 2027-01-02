#!/bin/sh
# slot.sh <name> <count> <command…> : runs the command once one of <count> places is free (four cores shared by everyone measuring).
name=$1; count=$2; shift 2
while :; do
  i=0
  while [ "$i" -lt "$count" ]; do
    f="/tmp/rr-$name-$i.lock"
    exec 9>"$f"
    if flock -n 9; then RR_SLOT=1 exec "$@"; fi
    i=$((i + 1))
  done
  sleep 0.4
done
