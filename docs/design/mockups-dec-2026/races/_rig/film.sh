#!/bin/bash
# Films every cut of every race (about a quarter of an hour): film.sh [games…]
cd "$(dirname "$0")/../../../../.."
for g in ${@:-hover vertigo downhill swerve}; do ids=$(bun -e "const l=require('./docs/design/mockups-dec-2026/races/$g/cuts.json').map(q=>q.id);const n=$([ $g = hover ] && echo 1 || echo 2);for(let i=0;i<n;i++)console.log('$g '+l.filter((_,k)=>k%n===i).join(','))"); echo "$ids"; done | xargs -P 4 -L 1 bash -c 'nice bun docs/design/mockups-dec-2026/races/_rig/shoot.ts $0 $1 --scale=1.5' 
