#!/bin/bash
# compose.sh <masters> <labels> <out> : the published clips and a still of each, from the masters.
# Four panels are clips already made: the same film, not drawn twice.
set -e; M=$1; L=$2; O=$3; mkdir -p $O; X="-c:v libx264 -preset slow -tune animation -crf 25 -pix_fmt yuv420p -movflags +faststart -an"
side() { # name label panel-width still-second film...
  local n=$1 l=$2 w=$3 at=$4; shift 4; local in="" f="" k=0 longest=0
  for c in "$@"; do in="$in -i $M/$c.mp4"; d=$(ffprobe -v error -show_entries format=duration -of csv=p=0 $M/$c.mp4); longest=$(python3 -c "print(max($longest,$d))"); done
  for c in "$@"; do f="$f[$k]scale=$w:-2,tpad=stop_mode=clone:stop_duration=30[p$k];"; k=$((k+1)); done
  local h=""; for ((i=0;i<k;i++)); do h="$h[p$i]"; done
  ffmpeg -v error -y $in -loop 1 -framerate 30 -i $L/label-$l.png -filter_complex "$f${h}hstack=$k[r];[$k]format=yuv420p[t];[t][r]vstack[v]" -map "[v]" -t $longest $X $O/$n.mp4
  ffmpeg -v error -y -ss $at -i $O/$n.mp4 -frames:v 1 -q:v 4 $O/$n.jpg; }
solo() { ffmpeg -v error -y -i $M/$1.mp4 $X $O/$1.mp4; ffmpeg -v error -y -ss $2 -i $O/$1.mp4 -frames:v 1 -q:v 4 $O/$1.jpg; }
[ "${4:-all}" = all ] && { same() { [ -f $M/$2.mp4 ] || ffmpeg -v error -y -i $M/$1.mp4 -vf "fps=30$3" -c:v libx264 -preset fast -crf 13 -pix_fmt yuv420p $M/$2.mp4; }; same play-through camera-through-a; same play-cross camera-cross-a; same first-time vary-2 ,scale=390:844; same play-through vary-3 ,scale=390:844; }
case ${4:-all} in
  a) solo play-through 3.45; solo play-cross 7.0; solo play-onetwo 4.6; solo play-freekick 1.35; solo play-freekick-worked 3.2;;
  b) solo breakdown 5.6; solo controls 13.7;;
  e) solo weight-soft 2.6; solo weight-right 2.6; solo weight-hard 2.6; solo curl-straight 1.2; solo curl-round 1.2; solo first-slow 4.0; solo camera-through-b 1.9; solo camera-cross-b 3.4
     ffmpeg -v error -y -i $M/first-time.mp4 $X $O/first-time-alone.mp4; ffmpeg -v error -y -ss 4 -i $O/first-time-alone.mp4 -frames:v 1 -q:v 4 $O/first-time-alone.jpg;;
  f) solo round-master 7.5; solo round-beginner 7.5;;
  c) side weight weight 480 2.6 weight-soft weight-right weight-hard; side curl curl 540 1.2 curl-straight curl-round; side first-time first 540 4.0 first-time first-slow;;
  d) side camera-through camera 540 1.9 camera-through-a camera-through-b; side camera-cross camera 540 3.4 camera-cross-a camera-cross-b; side rounds round 540 7.5 round-master round-beginner
     ffmpeg -v error -y -i $M/vary-1.mp4 -i $M/vary-2.mp4 -i $M/vary-3.mp4 -i $M/vary-4.mp4 -filter_complex "[0]tpad=stop_mode=clone:stop_duration=3[a];[1]tpad=stop_mode=clone:stop_duration=3[b];[2]tpad=stop_mode=clone:stop_duration=3[c];[3]tpad=stop_mode=clone:stop_duration=3[d];[a][b]hstack[e];[c][d]hstack[f];[e][f]vstack[v]" -map "[v]" -t 7.3 $X $O/variety.mp4; ffmpeg -v error -y -ss 2.2 -i $O/variety.mp4 -frames:v 1 -q:v 4 $O/variety.jpg;;
  all) printf '%s\n' f c d a b e | xargs -P3 -I{} $0 $M $L $O {};;
esac
