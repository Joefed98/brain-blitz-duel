// Kakuro: search for a grid with several answers under today's rules and one under a digit supply.
//   node docs/mockups/puzzle-twists-dec-2026/source/search-kakuro.mjs 3
const L=["XXXXXX","XWWXWW","XWWWWW","XXWWWX","XWWWWW","XWWXWW"];
const W=[];L.forEach((r,y)=>[...r].forEach((c,x)=>{if(c==="W")W.push([y,x])}));
const idx=new Map(W.map(([y,x],i)=>[y*6+x,i]));
const runs=[];
for(let y=0;y<6;y++){let cur=[];for(let x=0;x<=6;x++){if(x<6&&L[y][x]==="W")cur.push(idx.get(y*6+x));else{if(cur.length>1)runs.push({cells:cur,dir:"a",y,x:x-cur.length-1});cur=[];}}}
for(let x=0;x<6;x++){let cur=[];for(let y=0;y<=6;y++){if(y<6&&L[y][x]==="W")cur.push(idx.get(y*6+x));else{if(cur.length>1)runs.push({cells:cur,dir:"d",x,y:y-cur.length-1});cur=[];}}}
const cellRuns=W.map((_,i)=>runs.filter(r=>r.cells.includes(i)));
let seed=Number(process.argv[2]||3);const rnd=()=>{seed=(seed*1103515245+12345)&0x7fffffff;return seed/0x7fffffff};
function count(sums,supply,limit){let n=0;const v=new Array(W.length).fill(0);const used={};
 const rec=i=>{if(n>=limit)return;if(i===W.length){n++;return;}
  for(let d=1;d<=9;d++){ if(supply[d]!==undefined&&(used[d]||0)>=supply[d])continue; let ok=true;
   for(const r of cellRuns[i]){let s=d,full=true;for(const c of r.cells){if(c===i)continue;if(v[c]===d){ok=false;break;}if(v[c])s+=v[c];else full=false;} if(!ok)break; if(s>r.sum||(full&&s!==r.sum)){ok=false;break;} }
   if(!ok)continue; v[i]=d;used[d]=(used[d]||0)+1;rec(i+1);v[i]=0;used[d]--;}
 };rec(0);return n;}
for(let t=0;t<4000;t++){
 const v=new Array(W.length).fill(0);
 const fill=i=>{if(i===W.length)return true;const ds=[1,2,3,4,5,6,7,8,9].sort(()=>rnd()-.5);for(const d of ds){if(cellRuns[i].some(r=>r.cells.some(c=>c!==i&&v[c]===d)))continue;v[i]=d;if(fill(i+1))return true;v[i]=0;}return false;};
 if(!fill(0))continue; runs.forEach(r=>r.sum=r.cells.reduce((s,c)=>s+v[c],0));
 const free=count(runs,{},50); if(free<2||free>=50)continue;
 const cnt={};v.forEach(d=>cnt[d]=(cnt[d]||0)+1);
 for(const a of [1,2,3,4,5,6,7,8,9]) for(const b of [1,2,3,4,5,6,7,8,9]){ if(b<=a)continue;
   const sup={[a]:cnt[a]||0,[b]:cnt[b]||0}; if(count(runs,sup,2)===1){ console.log(JSON.stringify({free,sup,v,runs:runs.map(r=>({dir:r.dir,y:r.y,x:r.x,sum:r.sum,cells:r.cells.map(c=>W[c])}))})); process.exit(0);} }
}
