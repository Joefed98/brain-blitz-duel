import {COL,CORE6,tot,order,T16} from "./data.mjs";
const H=(ts,max=4.5,min=1.35)=>{const hi=Math.max(...ts),lo=Math.min(...ts);return t=>min+(max-min)*((t-lo)/(hi-lo||1))};
// spread: heights share a floor, then stretch the gaps
const set=(rows,o={})=>{const hi=Math.max(...rows.map(r=>r[1]+(r[2]??0)));const lo=Math.min(...rows.map(r=>r[1]));const b=lo*(o.base??.62);const k=(o.top??4.4)/(hi-b+hi*.06);return rows.map(([id,t,l,x])=>({id,c:COL[id],h:Math.max(.5,(t-b+hi*.06)*k),live:(l??0)*k,...(x??{})}))};
const V="#FF4D4D",W="#4D8CFF",SP="#4CC24A",REST="#5b78c8";
const l5={priya:118,sam:126,ali:148,kit:131,jo:84,nkechi:62};
const st4=order(4);
const six={colW:1.15,gap:.35};
const capL={x:-5.0,z:2.2,s:1.55,yaw:.45};
const low=(ids,o)=>ids.map(id=>({id,c:COL[id],h:1.5,...(typeof o=="function"?o(id):o)}));
const ids16=T16.map(r=>r[0]);
export const PLATES={
 pair:{accent:REST,core:"live",coreY:5.2,coreS:2.6,wall:.6,cols:[],captain:{pose:"listen",x:-5.2,z:3,s:1.7,yaw:.35}},
 lobby6:{accent:REST,core:"rest",shiftX:270,...six,cols:low(CORE6,id=>id=="jo"?{dim:.75}:{live:.34}),wall:.8,coreY:5.6},
 lobby2:{accent:REST,core:"rest",shiftX:270,colW:1.5,gap:1.6,cols:low(["priya","sam"],id=>id=="sam"?{dim:.75}:{live:.34}),wall:.8,coreY:5.6},
 lobby16:{accent:REST,core:"rest",shiftX:270,colW:.46,gap:.125,cols:ids16.map(id=>({id,c:COL[id],h:1.5,...(["lu","bart","oskar"].includes(id)?{dim:.75}:{live:.3})})),wall:.8,coreY:5.6},
 open6:{accent:REST,core:"live",...six,colsX:1.3,cols:low(CORE6,{live:.34}),captain:{pose:"welcome",...capL,s:1.9,x:-4.6,z:3},coreX:1.2,coreY:5.6},
 intro6:{accent:COL.priya,core:"rest",camZ:10.5,camY:2.7,shiftX:-330,shiftY:60,colW:1.3,gap:.75,wall:.45,colsX:0,cols:["sam","ali","priya","kit","jo"].map(id=>({id,c:COL[id],h:id=="priya"?2.1:1.5,...(id=="priya"?{live:.4}:{dim:.8})})),spots:[{x:0,z:0,o:.34,i:240,h:11,r:1.5}],coreY:6,coreX:4},
 intro2:{accent:REST,core:"live",camZ:12.5,camY:2.6,shiftY:20,colW:1.7,gap:4.8,cols:[{id:"priya",c:COL.priya,h:2.3,live:.4},{id:"sam",c:COL.sam,h:2.3,live:.4}],spots:[{x:-3.25,o:.3},{x:3.25,o:.3}],coreY:4.2,coreS:2.3},
 intro16:{accent:REST,core:"rest",camZ:15,colW:.62,gap:.32,cols:ids16.slice(0,8).map((id,i)=>({id,c:COL[id],h:1.9,...(i<4?{live:.36}:{dim:.78})})),spots:[{x:-1.95,o:.22,r:3.4}],coreY:6},
 title1:{accent:W,core:"rest",cols:[],captain:{pose:"present",x:-4.1,z:4,s:1.75,yaw:.3},wall:1.1,coreX:6.5,coreY:5},
 title5:{accent:V,core:"rest",cols:[],captain:{pose:"count",x:-4.1,z:4,s:1.75,yaw:.3},wall:1.1,coreX:6.5,coreY:5},
 livep6:{accent:W,core:"live",coreX:-1,shiftX:260,...six,cols:set(CORE6.map(id=>[id,300,({priya:118,sam:131,ali:96,kit:104,jo:72,nkechi:58})[id],id=="sam"?{gold:1}:{}]),{base:.75,top:4.4})},
 livep16:{accent:W,core:"live",coreX:-1,shiftX:260,colW:.46,gap:.125,cols:set(ids16.map((id,i)=>[id,300,[118,131,122,96,110,88,101,104,72,64,58,80,49,66,39,52][i],id=="sam"?{gold:1}:{}]),{base:.75,top:4.4})},
 live6:{accent:V,core:"live",coreX:-1,shiftX:260,...six,cols:set(st4.map(id=>[id,tot(id,4),l5[id],id=="priya"?{gold:1}:{}]),{base:.7})},
 live2:{accent:V,core:"live",coreX:0,coreS:1.7,coreY:3.6,shiftX:260,colW:1.6,gap:2.4,cols:set([["priya",674,118,{gold:1}],["sam",639,126]],{base:.8})},
 live16:{accent:V,core:"live",coreX:-1,shiftX:260,colW:.46,gap:.125,cols:set(T16.map(([id,t],i)=>[id,t-[118,142,150,181,133,120,111,163,96,104,74,88,69,92,61,57][i],[88,96,101,120,90,84,77,131,64,70,62,58,47,61,39,41][i],id=="priya"?{gold:1}:{}]),{base:.66})},
 surge:{accent:V,core:"live",camZ:11,camY:3.2,shiftX:330,shiftY:150,colW:1.15,gap:.35,coreX:-3,wall:.5,cols:set(["ali","jo","nkechi","kit"].map(id=>[id,tot(id,4),l5[id],id=="kit"?{glow:2.0}:{dim:.7}]),{base:.7,top:4.2}).map((c,i)=>c),colsX:-.6,spots:[{x:1.65,o:.26,c:"#cfe9ff"}]},
 last10:{accent:V,core:"live",coreX:-1,shiftX:260,wall:1.5,...six,cols:set(st4.map(id=>[id,tot(id,4),({priya:118,sam:139,ali:170,kit:152,jo:91,nkechi:74})[id],id=="priya"?{gold:1,dim:.6}:id=="nkechi"?{dim:.6}:{glow:1.5}]),{base:.7})},
 h2h2:{accent:SP,core:"rest",wall:.9,coreX:8,colW:1.5,gap:6.6,cols:[{id:"priya",c:COL.priya,h:2.2,live:1.5,gold:1},{id:"sam",c:COL.sam,h:2.2,live:1.0}]},
 h2h6:{accent:SP,core:"rest",coreX:9,wall:.9,colW:.8,gap:0,cols:[],pairs:1},
 h2h16:{accent:SP,core:"rest",wall:.9,coreX:9,shiftX:270,colW:1.2,gap:4.6,cols:[{id:"priya",c:COL.priya,h:2.2,live:1.5,gold:1},{id:"ali",c:COL.ali,h:2.2,live:1.2}]},
 reveal6:{accent:V,core:"rest",...six,colsX:1.35,coreX:1.4,cols:set([...CORE6].sort((a,b)=>tot(b,5)-tot(a,5)).map(id=>[id,tot(id,4),tot(id,5)-tot(id,4),id=="ali"?{glow:1.9}:{}]),{base:.68}),captain:{pose:"present",...capL}},
 reveal16:{accent:V,core:"rest",colW:.62,gap:.2,cols:set(T16.map(([id,t],i)=>[id,t-[118,142,150,181,133,120,111,163,96,104,74,88,69,92,61,57][i],[118,142,150,181,133,120,111,163,96,104,74,88,69,92,61,57][i],id=="ali"?{glow:1.9}:{}]),{base:.64})},
 best:{accent:V,core:"rest",dark:.55,coreX:0,wall:.5,...six,gap:1.1,cols:[],captain:{pose:"applaud",x:-5.1,z:2.6,s:1.6,yaw:.45}},
 stand6:{accent:REST,core:"rest",...six,colsX:1.35,coreX:1.4,cols:set(order(5).map((id,i)=>[id,tot(id,5),0,i==0?{gold:1}:{}]),{base:.66}),captain:{pose:"doubt",...capL}},
 stand2:{accent:REST,core:"rest",colW:1.7,gap:2.6,colsX:1.2,coreX:1.2,coreY:4,coreS:1.6,cols:set([["priya",792,0,{gold:1}],["sam",781]],{base:.82}),captain:{pose:"lean",...capL}},
 stand16:{accent:REST,core:"rest",colW:.62,gap:.2,cols:set(T16.map(([id,t],i)=>[id,t,0,i==0?{gold:1}:{}]),{base:.6})},
 twist:{accent:REST,core:"rest",dark:.45,wall:.7,coreX:9,colW:1.5,colsX:-1.9,cols:[{id:"nkechi",c:COL.nkechi,h:1.5}],spots:[{x:-1.9,o:.36,i:260}],captain:{pose:"present",x:-5.1,z:2.4,s:1.6,yaw:.5}},
 vote:{accent:REST,core:"live",wall:1,coreX:9,cols:[],captain:{pose:"presentR",x:5.1,z:2.6,s:1.6,yaw:-.45}},
 teams:{accent:REST,core:"rest",colW:2.5,gap:1.5,colsX:1.2,coreX:1.2,coreY:5.2,cols:[{id:"priya",c:COL.sam,h:4.0,disc:null},{id:"sam",c:COL.ali,h:3.3,disc:null}],captain:{pose:"welcome",...capL}},
 final:{accent:REST,core:"out",dark:.92,...six,wall:.6,cols:order(5).map((id,i)=>({id,c:COL[id],h:2.6,dim:.62,fill:.25})),captain:{pose:"listen",x:-4.75,z:3,s:1.6,yaw:.5,lit:.12,rim:.7}},
 rise:{accent:"#E2C07A",core:"out",dark:.72,...six,colsX:0,wall:.4,cols:set([["kit",812,0,{dim:.5}],["ali",919,0,{dim:.25}],["sam",940,0,{glow:2}],["priya",940,0,{}],["jo",813,0,{dim:.5}],["nkechi",792,0,{dim:.5}]],{base:.8,top:4.2}),spots:[{x:-.75,o:.25},{x:.75,o:.25}]},
 win6:{accent:"#E2C07A",core:"gold",coreY:4.5,coreS:3.3,colW:1.3,gap:.62,wall:.9,bloom:.5,cols:set([["kit",812],["ali",919],["sam",967,0,{gold:1,r:.85}],["priya",943],["jo",813],["nkechi",792]],{base:.75,top:3.7}),colsX:.96,captain:{pose:"cheer",x:-4.7,z:3,s:1.6,yaw:.5,y:.2}},
 win2:{accent:"#E2C07A",core:"gold",coreY:4.5,coreS:3.3,colW:1.7,gap:2.2,wall:.9,colsX:1.95,cols:set([["sam",967,0,{gold:1,r:.9}],["priya",943]],{base:.88,top:3.6}),captain:{pose:"cheer",x:-4.3,z:3,s:1.7,yaw:.45,y:.2}},
 win16:{accent:"#E2C07A",core:"gold",coreY:4.5,coreS:3.3,colW:.9,gap:.3,wall:.9,cols:(()=>{const o=["tamsin","freya","ali","sam","priya","hana","dev"];const t={sam:967,priya:943,ali:919,freya:902,tamsin:895,hana:871,dev:850};return set(o.map(id=>[id,t[id],0,id=="sam"?{gold:1,r:.8}:{}]),{base:.75,top:3.6})})()},
 sign:{accent:REST,core:"gold",dark:.35,wall:.5,coreX:0,coreY:5.2,coreS:2.2,cols:[],captain:{pose:"back",x:-5,z:2.6,s:1.6,yaw:Math.PI-.3}},
 pause:{accent:REST,core:"rest",dark:.4,wall:.5,...six,colsX:1.35,cols:set(order(4).map(id=>[id,tot(id,4),0,id=="jo"?{dim:.9}:{dim:.3}]),{base:.66}),captain:{pose:"doubt",...capL}},
 lost:{accent:REST,core:"out",dark:.8,wall:.3,cols:[],captain:{pose:"stand",x:-4.6,z:3,s:1.7,yaw:.4,lit:.6}},
 // Match Night
 a_open:{fins:false,core:"none",accent:"#dfe8ff",dark:.25,cols:[],floods:[-7.6,-3.8,0,3.8,7.6].map(x=>({x,y:7.2,z:-7,nx:7,ny:4,rx:.3,k:1.5})),captain:{pose:"back",x:0,z:4.2,s:1.75,yaw:Math.PI,lit:.35,rim:2.4},bloom:.75,camY:1.7,shiftY:40},
 a_walk:{fins:false,core:"none",accent:"#dfe8ff",dark:.35,cols:[],floods:[-7,0,7].map(x=>({x,y:7.6,z:-8,nx:9,ny:3,rx:.3,k:1.3})),spots:[-6,-3.6,-1.2,1.2,3.6,6].map(x=>({x,z:-1,o:.13,i:90})),bloom:.6},
 a_desk:{fins:false,core:"none",accent:"#dfe8ff",dark:.3,cols:[],camZ:9,camY:2.9,shiftY:-60,shiftX:0,floods:[-5,5].map(x=>({x,y:6.2,z:-8,nx:8,ny:4,rx:.2,k:.9})),captain:{pose:"listen",x:0,z:1,s:1.5,yaw:.15},bloom:.5},
 a_win:{fins:false,core:"none",accent:"#E2C07A",dark:.1,cols:[],floods:[-7.6,-3.8,0,3.8,7.6].map(x=>({x,y:7.4,z:-7,nx:7,ny:4,rx:.3,k:1.4,c:"#ffd98a"})),spots:[{x:0,o:.4,c:"#ffd98a",i:260}],bloom:.8,captain:{pose:"applaud",x:-5,z:3,s:1.6,yaw:.5}},
};
PLATES.h2h6={accent:SP,core:"rest",coreX:9,wall:.9,colW:.62,gap:0,cols:[]};
for(const [i,a,b,ga] of [[0,"priya","ali",[5,3]],[1,"sam","kit",[4,2]],[2,"nkechi","jo",[4,4]]]){const cx=(i-1)*4.55;for(const [s,id,g] of [[-1,a,ga[0]],[1,b,ga[1]]])PLATES.h2h6.cols.push({id,c:COL[id],h:1.3,live:.18+g*.42,abs:cx+s*1.78,gold:0,r:.42})}

PLATES.live6h={...PLATES.live6,captain:{pose:"lean",x:-3.9,z:3.6,s:1.05,yaw:.5}};
PLATES.reveal6n={...PLATES.reveal6,captain:undefined};

const P=PLATES,mod=(k,o)=>Object.assign(P[k],o);const cap_=(k,o)=>Object.assign(P[k].captain,o);
mod("pair",{coreX:-3.9,coreY:4.6,coreS:3.4});cap_("pair",{x:-4.1});
mod("open6",{coreX:-5.0,coreY:5.0,coreS:3.4});
for(const k of ["lobby6","lobby2","lobby16"])mod(k,{coreX:1.9,coreY:6.1,coreS:1.7});
mod("intro6",{core:"none",colsX:-4.1,shiftX:60,cols:["jo","kit","sam","ali","priya"].map(id=>({id,c:COL[id],h:id=="priya"?2.1:1.5,...(id=="priya"?{live:.4}:{dim:.8})}))});
mod("intro2",{shiftY:95});
mod("intro16",{colsX:-2.55,spots:[{x:-4.45,o:.22,r:3.0}],coreX:2.6,coreS:1.7});
for(const k of ["h2h2","h2h6","h2h16","twist","vote","teams","stand2","best"])mod(k,{core:"none"});
mod("surge",{colsX:.15,coreX:-4.2,coreY:4.4,cols:P.surge.cols.slice(1)});
mod("win2",{});cap_("win2",{s:1.3,x:-4.6,y:0});
mod("sign",{coreX:-5.6,coreY:4.6,coreS:3.4});
mod("reveal6",{coreX:4.6,coreS:1.6,coreY:5.6});mod("reveal6n",{coreX:4.6,coreS:1.6,coreY:5.6});mod("reveal6",{core:"none"});mod("reveal6n",{core:"none"});
mod("stand6",{coreX:-5.4,coreY:4.6,coreS:3.0});mod("pause",{coreX:-5.4,coreY:4.6,coreS:3.0});
for(const k of ["open6","stand6","pause","sign","surge"])mod(k,{coreZ:-5.0,coreX:-4.7});
mod("pair",{coreZ:-5.0,coreX:-4.9});mod("surge",{coreX:-3.9});
mod("intro16",{colsX:-1.75,spots:[{x:-3.6,o:.22,r:3.0}]});
mod("a_desk",{floods:[{x:0.2,y:5.0,z:-8,nx:12,ny:4,rx:.1,k:.8}]});mod("a_walk",{floods:[-4.2,0,4.2].map(x=>({x,y:7.6,z:-8,nx:7,ny:3,rx:.3,k:1.3}))});
mod("a_desk",{floods:undefined});
PLATES.live6h={...PLATES.live6,colW:.92,gap:.25,colsX:.62,captain:{pose:"lean",x:-3.45,z:2.6,s:1.35,yaw:.5}};
