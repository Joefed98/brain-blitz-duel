// node shoot.cjs <jobs.json|name,name> [dpr]: the pictures in jobs.json, as PNG on a clear ground, with where the feet stand
const {chromium}=require('playwright');const fs=require('fs');const O=process.env.OUT||__dirname+'/out/';const J=JSON.parse(fs.readFileSync(__dirname+'/jobs.json'));
const [names='all',dp]=process.argv.slice(2);
(async()=>{const br=await chromium.launch({executablePath:"/opt/pw-browsers/chromium",args:["--use-angle=swiftshader","--enable-unsafe-swiftshader","--ignore-gpu-blocklist"]});
const meta=fs.existsSync(O+'meta.json')?JSON.parse(fs.readFileSync(O+'meta.json')):{};
for(const n of names==='all'?Object.keys(J):names.split(',')){const j=J[n],d=+(dp||j.dpr||2);const t=Date.now();const c=await br.newContext({viewport:{width:j.w,height:j.h},deviceScaleFactor:d});const p=await c.newPage();
p.on('console',m=>{if(m.type()==='error'||/FAILED/.test(m.text()))console.log(n,m.text().slice(0,700))});p.on('pageerror',e=>console.log('ERR',e.message));
await p.goto(`http://127.0.0.1:5301/art.html?shot=${j.shot}&w=${j.w}&h=${j.h}&dpr=${d}&${j.q}`);
await p.waitForFunction('window.__done',null,{timeout:400000});
const m=await p.evaluate('({foot:window.__foot,mitt:window.__mitt,err:window.__err,info:window.__info})');
await p.screenshot({path:O+n+'.png',omitBackground:true,timeout:400000});await c.close();meta[n]={w:j.w,h:j.h,dpr:d,...m};fs.writeFileSync(O+'meta.json',JSON.stringify(meta,null,1));console.log(n,JSON.stringify(m),(Date.now()-t)/1000)}
await br.close()})()
