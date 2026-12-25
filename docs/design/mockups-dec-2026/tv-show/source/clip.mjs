import {F,LV,I8,stacks} from "./r3.mjs";import {B16,G} from "./r3data.mjs";
let a=20261225;const rnd=()=>(a=(a*16807)%2147483647)/2147483647;
const from={priya:62,sam:55,tamsin:48,freya:51,ali:66,jo:40,nkechi:30,kit:44};
const N={priya:4,sam:5,tamsin:5,freya:4,ali:6,jo:4,nkechi:3,kit:7};
const EV={};for(const id of I8){const n=N[id],d=LV(id)-from[id];const w=[...Array(n)].map(()=>.6+rnd());const W=w.reduce((x,y)=>x+y,0);let c=0;const st=11/n;EV[id]=w.map((x,i)=>{c+=x;return {t:.7+st*i+rnd()*(st-.75),to:i==n-1?LV(id):from[id]+Math.round(d*c/W)}})}
const bez=(x)=>{// cubic-bezier(.2,.8,.2,1)
 let lo=0,hi=1;for(let i=0;i<24;i++){const m=(lo+hi)/2,q=1-m;const X=3*q*q*m*.2+3*q*m*m*.2+m*m*m;X<x?lo=m:hi=m}const m=(lo+hi)/2,q=1-m;return 3*q*q*m*.8+3*q*m*m+m*m*m};
export const gainAt=(id,t)=>{let v=from[id];for(const e of EV[id]){if(t<e.t)break;v+=(e.to-v)*bez(Math.min(1,(t-e.t)/.4))}return v};
export const flareAt=(id,t)=>{let f=0;for(const e of EV[id]){const d=t-e.t;if(d>=0&&d<.72)f=d<.12?d/.12:1-(d-.12)/.6}return f};
export const LEN=14;
export const frame=t=>{const T=I8.map(id=>Math.round(B16(id)+gainAt(id,t))).sort((x,y)=>y-x);const c=Math.max(19,32-Math.floor(t));
 let h=F.live8({gain:id=>gainAt(id,t),flare:id=>flareAt(id,t),clock:"0:"+c,fact:`${T[0]-T[1]} points between first and second`,left:t<6.5?"kit":"ali"});return h};
