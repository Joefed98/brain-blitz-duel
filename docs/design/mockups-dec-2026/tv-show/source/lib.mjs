import fs from "fs";import {COL,NAME,TIER,TN,SIG,CORE6,R,tot,order,T16} from "./data.mjs";import {qrSvg} from "./qr.mjs";
export {COL,NAME,TIER,TN,SIG,CORE6,R,tot,order,T16,qrSvg};
export const BOLT="M19 .5 7 18.5h6.5L14.2 13.5zM13.5 18.5 8 33.5 21 13.5h-6.8z";
export const bolt=(h,c="var(--jz-gold)")=>`<svg width="${h*.5}" height="${h}" viewBox="6 0 16 34"><path d="${BOLT}" fill="${c}"/></svg>`;
export const wm=(s=36)=>`<span class="wm" style="font-size:${s}px">joulz ${bolt(s*1.05)}</span>`;
export const plate=k=>`<img class="plate" src="/b/plates/${k}.webp.png">`;
export const an=k=>JSON.parse(fs.readFileSync(new URL(`./plates/${k}.json`,import.meta.url)));
export const at=(x,y,w,h,html="",st="",cl="")=>`<div class="abs ${cl}" style="left:${x}px;top:${y}px;${w!=null?`width:${w}px;`:""}${h!=null?`height:${h}px;`:""}${st}">${html}</div>`;
export const tx=(x,y,s,t,o={})=>`<div class="abs nw ${o.cl??""}" style="left:${x}px;top:${y}px;font-size:${s}px;line-height:${o.lh??Math.round(s*1.15)}px;${o.w?`width:${o.w}px;`:""}${o.al?`text-align:${o.al};`:""}${o.c?`color:${o.c};`:""}${o.st??""}">${t}</div>`;
export const ctr=(x,y,s,t,o={})=>tx(x-500,y,s,t,{...o,w:1000,al:"center"});
// a game's signed picture, cropped: sx,sy,sw in the picture's own 780x1688; the box decides the rest
export const pic=(src,x,y,w,h,sx=0,sy=104,sw=780,o={})=>{const k=w/sw;return `<div class="pic ${o.cl??""}" style="left:${x}px;top:${y}px;width:${w}px;height:${h}px;background-image:url(/s/${src});background-size:${780*k*(o.iw??1)}px auto;background-position:${-sx*k}px ${-sy*k}px;${o.st??""}">${o.html??""}</div>`};
export const G={v1:"vertigo/look/mid.jpg",v2:"vertigo/look/plat.jpg",v3:"vertigo/look/start.jpg",v4:"vertigo/look/fall.jpg",v5:"vertigo/look/win-1.jpg",d1:"downhill/look/frames/split-390x844.webp",d2:"downhill/look/frames/tuck-390x844.webp",d3:"downhill/look/frames/turn1-390x844.webp",d4:"downhill/look/frames/turn2-390x844.webp",p1:"puckrush/look/full-set/390x844-mid.jpg",p2:"puckrush/look/full-set/390x844-win1.jpg",p0:"puckrush/look/full-set/390x844-start.jpg",p3:"puckrush/look/full-set/390x844-win3.jpg",f1:"freekick/look/full-set/390x844-m4.jpg",h1:"homerun/look/frames/hit-390x844.webp",s1:"slipstream/look/frames/mid-390x844.webp",a1:"racing/look/frames/park-390x844.webp",hv:"hover/look/mid-390x844.webp",o1:"orbit/look/mid.jpg"};
export const disc=(id,s,st="")=>`<img src="/b/cards/disc-${id}.png" style="width:${s}px;height:${s}px;${st}">`;
export const tier=(id,h)=>TIER[id]?`<img src="/identity/emblems/${TIER[id]}.webp" style="height:${h}px">`:"";
// the timer: a charge bar along the top edge (DESIGN.md timer colours), red digits only for the last ten seconds
export const timer=(p,q)=>`<div class="abs" style="left:0;top:0;width:1920px;height:14px;background:var(--jz-surface-2)"></div><div class="abs" style="left:0;top:0;width:${1920*p}px;height:14px;background:var(--jz-timer-${q})"></div>`;
export const head=(l,o={})=>at(48,38,null,null,`${wm(36)}${l?`<span style="font-size:32px;font-weight:700" class="t2 nw">${l}</span>`:""}${o.live?`<span class="live">live</span>`:""}`,"display:flex;align-items:center;gap:26px","sh")+(o.code===false?"":at(1420,34,452,null,`<span class="t2 nw" style="font-size:28px;font-weight:600">joulz.uk</span><b class="wide" style="font-size:44px;letter-spacing:.06em">ZK4P</b>`,"display:flex;align-items:center;justify-content:flex-end;gap:18px","sh"));
export const cap=(t,x=460,y=952,w=1000)=>`<div class="cap nw" style="${x<=60?`left:${x}px`:`left:${x+w/2}px;transform:translateX(-50%)`};${y<940?`top:${y}px`:"bottom:22px"}"><img src="/s/_shared/captain-joulz/2d/head-front.png"><p>${t}</p></div>`;
export const plc=n=>n<=3?`var(--jz-place-${n})`:"var(--jz-text-2)";
export const tick=(s,c="var(--jz-cyan)")=>`<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="${c}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5 10 17.5 19.5 7"/></svg>`;
export const up=(s,c="var(--jz-cyan)")=>`<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="${c}"><path d="M12 4 21 18H3z"/></svg>`;
export const down=(s,c="var(--jz-red)")=>`<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="${c}"><path d="M12 20 3 6h18z"/></svg>`;
// names under the columns: one line with room, two staggered lines in a big room
export const names=(k,o={})=>an(k).cols.map((c,i)=>{const many=an(k).cols.length>8;const y=c.base[1]+(o.dy??18)+(many&&i%2?40:0);const n=NAME[c.id];const s=many?28:(o.s??38);const long=n.length>12;return (many&&i%2?at(c.base[0]-1,c.base[1]+16,2,42,"","background:rgb(143 155 191/.6)"):"")+ctr(c.base[0],y,s,n,{cl:"sh",st:`font-weight:800;${long?"font-stretch:68%;":""}`})}).join("");
export const ptag=(id,s=34)=>`<span class="row" style="gap:14px">${disc(id,s*1.6)}<b style="font-size:${s}px">${NAME[id]}</b></span>`;
export {bolt as B};
