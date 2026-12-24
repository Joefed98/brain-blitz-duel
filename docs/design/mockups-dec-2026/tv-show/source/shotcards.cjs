const {chromium}=require('playwright');const fs=require('fs');(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1300,height:900},deviceScaleFactor:2});p.on('pageerror',e=>console.log('ERR',e.message));p.on('console',m=>m.type()=='error'&&console.log(m.text()));
await p.goto('http://localhost:8765/b/cards.html');await p.waitForLoadState('networkidle');await p.waitForTimeout(1500);fs.mkdirSync('cards',{recursive:true});
await p.screenshot({path:'cards/all.png',clip:{x:0,y:0,width:1300,height:1600},fullPage:true});
for(const h of await p.$$('[id^=full-],[id^=mini-],[id^=band-],[id^=disc-]')){const id=await h.getAttribute('id');const c=await h.$(':scope > *');await c.screenshot({path:`cards/${id}.png`,omitBackground:true});}
await b.close()})()
