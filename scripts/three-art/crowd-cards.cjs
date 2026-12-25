const {chromium}=require('playwright');const fs=require('fs');const [glb,out,cw,ch,W,H]=process.argv.slice(2);
(async()=>{const b=await chromium.launch({args:["--use-angle=swiftshader","--enable-unsafe-swiftshader","--ignore-gpu-blocklist"]});const p=await b.newPage();
p.on('console',m=>console.log(m.text().slice(0,300)));p.on('pageerror',e=>console.log('ERR',e.message));
await p.setContent('<body></body>');await p.evaluate(([g,c])=>{window.GLB=g;window.CFG=c},[fs.readFileSync(glb).toString('base64'),{cw:+cw,ch:+ch,W:+W,H:+H}]);
await p.addScriptTag({content:fs.readFileSync(__dirname+'/crowd.js','utf8')});
await p.waitForFunction(()=>window.DONE,null,{timeout:60000});const d=await p.evaluate(()=>window.DONE);fs.writeFileSync(out,Buffer.from(d.split(',')[1],'base64'));await b.close()})()
