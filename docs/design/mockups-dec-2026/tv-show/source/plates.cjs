// usage: node plates.cjs plates.mjs [k/n] [filter]
const {chromium}=require('playwright');const fs=require('fs');(async()=>{const {PLATES}=await import(process.argv[2].startsWith('/')?process.argv[2]:process.cwd()+'/'+process.argv[2]);const [k,n]=(process.argv[3]||'1/1').split('/').map(Number);const f=process.argv[4]?new RegExp(process.argv[4]):/./;
const keys=Object.keys(PLATES).filter(x=>f.test(x)).filter((_,i)=>i%n==k-1);const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});const p=await b.newPage({viewport:{width:1920,height:1080}});p.on('pageerror',e=>console.log('ERR',e.message));p.on('console',m=>m.type()=='error'&&console.log(m.text().slice(0,400)));
await p.goto('http://localhost:8765/b/stage.html');await p.waitForFunction('window.done');await p.evaluate('init()');fs.mkdirSync('plates',{recursive:true});
for(const key of keys){const t=Date.now();const a=await p.evaluate(q=>stage(q),PLATES[key]);await p.screenshot({path:`plates/${key}.webp.png`});fs.writeFileSync(`plates/${key}.json`,JSON.stringify(a));console.log(key,Date.now()-t)}
await b.close()})()
