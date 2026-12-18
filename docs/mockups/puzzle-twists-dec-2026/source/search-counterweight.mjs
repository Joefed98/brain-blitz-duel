// Counterweight: search for two scales + a shared tray with exactly one full answer and a tempting dead end.
//   node docs/mockups/puzzle-twists-dec-2026/source/search-counterweight.mjs 5
const TR=Number(process.argv[2]||4);
// Counterweight shared tray: find two scales + tray with exactly one full answer
// (every tray weight hung, each scale balanced) and a tempting dead end.
let seed=7; const rnd=()=>{seed=(seed*1103515245+12345)&0x7fffffff;return seed/0x7fffffff};
const N=[-4,-3,-2,-1,1,2,3,4];
function solveScale(fixed, ws){ // fixed: {notch:w}; ws: array; return list of placements balanced
  const free=N.filter(n=>!(n in fixed)); const out=[];
  const base=Object.entries(fixed).reduce((s,[n,w])=>s+Number(n)*w,0);
  const rec=(i,used,tq,pl)=>{ if(i===ws.length){ if(tq===0) out.push(pl.slice()); return;}
    for(const n of free){ if(used.has(n)) continue; used.add(n); pl.push(n); rec(i+1,used,tq+n*ws[i],pl); pl.pop(); used.delete(n);} };
  rec(0,new Set(),base,[]); return out;
}
function splits(tray){ const r=[]; const k=tray.length; for(let m=0;m<(1<<k);m++){const a=[],b=[];tray.forEach((w,i)=>((m>>i)&1?a:b).push(w)); if(a.length&&b.length) r.push([a,b,m]);} return r;}
for(let t=0;t<2000000;t++){
  const mk=()=>{const f={};const c=1+Math.floor(rnd()*3);while(Object.keys(f).length<c){f[N[Math.floor(rnd()*8)]]=1+Math.floor(rnd()*9);}return f;};
  const A=mk(),B=mk(); const tray=[]; while(tray.length<TR){tray.push(1+Math.floor(rnd()*9));}
  if(new Set(tray).size<TR) continue; tray.sort((a,b)=>a-b);
  let sols=0, sol=null, traps=[];
  for(const [a,b] of splits(tray)){ const sa=solveScale(A,a), sb=solveScale(B,b); sols+=sa.length*sb.length; if(sa.length&&sb.length) sol={a,b,sa:sa[0],sb:sb[0]}; if(sa.length&&!sb.length&&a.length===2) traps.push({a,sa:sa[0]}); if(sols>1)break;}
  if(sols===1 && traps.length){ console.log(JSON.stringify({A,B,tray,sol,traps})); break; }
}
