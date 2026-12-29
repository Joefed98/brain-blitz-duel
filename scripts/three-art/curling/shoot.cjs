// Shoots Curl Champ's pictures from the mockup's scene (README.md): OUT=<folder of PNGs> node shoot.cjs <job names|all> [dpr]
const {chromium}=require('playwright');const O=process.env.OUT+'/';
const TEE=28.35,REL=-15.35;
const AIM={e:[0,5.85,TEE-11.3],a:[0,0,TEE-2.96],f:48.3},HOUSE={e:[0,5.3,TEE-4.3],a:[0,0,TEE+.35],f:44},RELC={e:[.3,2.35,-5.9],a:[-.06,0,2.6],f:44.2},SWP={e:[.2,2.03,-4.25],a:[.34,.33,2],f:47.2};
const at=(p,z,x=0)=>({e:[p.e[0]+x,p.e[1],p.e[2]+z],a:[p.a[0]+x,p.a[1],p.a[2]+z],f:p.f});
const cam=(p)=>[p.e[2]+REL,p.e[1],p.a[2]+REL,p.a[1],p.f,p.e[0],p.a[0]].join(',');
const J={
 aim:{w:600,h:880,p:AIM,frame:'aim',q:'part=aim'},
 house:{w:600,h:880,p:HOUSE,frame:'aim',q:'part=house'},
 hall0:{w:600,h:880,p:at(RELC,-1.5),frame:'mid',q:'part=hall'},
};
[1,7,13,18,22,26].forEach((z,i)=>J['hall'+(i+1)]={w:600,h:880,p:at(SWP,z),frame:'mid',q:'part=hall&blur=5.5'});
// heroes: seen at the sheet's centre by the game's own cameras, stone at z 0
const hero=(kit,name,p,x,z,r=0)=>({w:600,h:880,p,frame:'mid',alpha:1,q:`part=hero&kit=${kit}&name=${name}&hx=${x}&hy=${z+REL}&hr=${r}`});
J.slide=hero('athlete','slide',at(RELC,0),0,0);
J.release=hero('athlete4','release',at(RELC,0),0,0);
J.sweepR=hero('athlete3','sweep',at(SWP,0),.14,.86,.3);
// the stone: 12 m off, so all but flat on; 0.225 m of radius (SR) is 100 px of the 256 px frame, the contact point at its middle
for(const el of [16,27,51])for(const who of ['g','r']){const r=el*Math.PI/180,D=12;J['stone-'+who+el]={w:256,h:256,alpha:1,frame:'aim',fk:1,raw:[-D*Math.cos(r),D*Math.sin(r),0,0,2*Math.atan(128/(100/.225)/D)*180/Math.PI,0,0].join(','),q:`part=stone&who=${who}`}}
const [names='all',dp='1.5']=process.argv.slice(2);
(async()=>{const br=await chromium.launch({executablePath:"/opt/pw-browsers/chromium",args:["--use-angle=swiftshader","--enable-unsafe-swiftshader","--ignore-gpu-blocklist"]});
for(const n of names==='all'?Object.keys(J):names.split(',')){const j=J[n];const t=Date.now();const c=await br.newContext({viewport:{width:j.w,height:j.h},deviceScaleFactor:+dp});const p=await c.newPage();
p.on('console',m=>{if(['error','log'].includes(m.type()))console.log(n,m.text().slice(0,900))});p.on('pageerror',e=>console.log('ERR',e.message));
await p.goto(`http://127.0.0.1:5300/?game=curlart&frame=${j.frame}&w=${j.w}&h=${j.h}&dpr=${dp}&${j.q}&fk=${j.fk??j.h/720}&cam=${j.raw??cam(j.p)}`);
await p.waitForFunction(()=>document.title==='done'||document.title==='fail',null,{timeout:400000});
await p.evaluate((a)=>{if(a){document.body.style.background='transparent';document.documentElement.style.background='transparent'};document.getElementById('hud').remove();window.__ctx&&window.__ctx.render()},j.alpha);
await p.screenshot({path:O+n+'.png',omitBackground:!!j.alpha,timeout:400000});await c.close();console.log(n,(Date.now()-t)/1000)}
await br.close()})()
