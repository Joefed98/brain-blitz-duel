import { prAt, prCamera } from "../../../../../src/lib/arcade/puckrushView";
for (const [w,h] of [[390,730],[390,776],[320,599],[375,599]] as const) { const c=prCamera(w,h,"stick"); console.log(w,h,[[-1,1.8],[1,1.8],[-1,0],[-1,-1.8],[1,-1.8],[0,-1.8],[0,-1.65]].map(([x,y])=>{const p=prAt(c,x!,y!,0);return `${x},${y}:${p.x|0},${p.y|0}`}).join("  ")); }
