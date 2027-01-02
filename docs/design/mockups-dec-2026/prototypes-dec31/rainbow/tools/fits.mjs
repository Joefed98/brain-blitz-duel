// Four phone sizes: nothing overflows, the switches work, leaving and running out of time work, no file is missing.
//   node tools/fits.mjs <outdir>
import { createRequire } from "node:module"; import { createServer } from "node:http"; import { readFileSync, existsSync, mkdirSync } from "node:fs"; import { join, extname, dirname } from "node:path"; import { fileURLToPath } from "node:url";
const { chromium } = createRequire(import.meta.url)("playwright"); const root=join(dirname(fileURLToPath(import.meta.url)),".."), out=process.argv[2]; mkdirSync(out,{recursive:true}); let bad=0; const must=(ok,what)=>{ if(!ok){bad++;console.log("FAIL",what);} };
const type={".js":"text/javascript",".html":"text/html",".webp":"image/webp",".mp3":"audio/mpeg",".woff2":"font/woff2"}; const missing=[];
const server=createServer((q,r)=>{const f=join(root,q.url.split("?")[0]==="/"?"index.html":q.url.split("?")[0]); if(!existsSync(f)){missing.push(q.url);r.writeHead(404);return r.end();} r.writeHead(200,{"content-type":type[extname(f)]??"text/plain"}); r.end(readFileSync(f));});
await new Promise(o=>server.listen(0,o)); const url=`http://localhost:${server.address().port}/`;
const b=await chromium.launch({executablePath:"/opt/pw-browsers/chromium"}); const errs=[];
await Promise.all([[390,664],[375,553],[360,640],[430,932]].map(async([w,h])=>{
 const c=await b.newContext({viewport:{width:w,height:h},hasTouch:true,isMobile:true}); const p=await c.newPage(); p.on("pageerror",e=>errs.push(e.message)); p.on("console",m=>m.type()==="error"&&errs.push(m.text()));
 await p.goto(url); await p.waitForTimeout(900); await p.screenshot({path:`${out}/${w}x${h}-start.png`});
 const press=(q)=>p.getAttribute(q,"aria-pressed");
 for (const g of ["ring","bridge","anywhere"]) { await p.click(`[data-grip=${g}]`); must(await p.evaluate(()=>RBpage.GRIP)===g,"hold "+g); }
 await p.click("#sound"); must(await press("#sound")==="false","sound off"); await p.click("#sound"); must(await press("#sound")==="true","sound on");
 await p.click("#start [data-level=hard]"); must(await press("#start [data-level=hard]")==="true","level");
 await p.click("#play"); await p.waitForFunction(()=>RBpage.S.screen==="play",null,{timeout:20000}); await p.click("#quit"); must(await p.isVisible("#start"),"leaving a round");
 await p.click("#start [data-level=easy]");
 await p.click("#play"); await p.waitForFunction(()=>RBpage.S.screen==="play",null,{timeout:20000});
 const over=()=>p.evaluate(()=>[document.documentElement.scrollWidth>innerWidth,document.documentElement.scrollHeight>innerHeight]);
 await p.waitForTimeout(300); await p.screenshot({path:`${out}/${w}x${h}-play.png`}); must(!(await over()).some(Boolean),`${w}x${h} overflows in play`);
 await p.evaluate(()=>{RBpage.S.clock=60*2}); await p.waitForFunction(()=>RBpage.S.screen==="end",null,{timeout:9000}); await p.waitForTimeout(500);
 await p.screenshot({path:`${out}/${w}x${h}-timeout.png`}); const s=await p.evaluate(()=>{const e=document.querySelector("#end .sheet")||document.querySelector("#end");return [e.scrollHeight,e.clientHeight,e.getBoundingClientRect().top]}); must(s[0]<=s[1]&&!(await over()).some(Boolean),`${w}x${h} end sheet needs scrolling`);
 await p.click("#again"); await p.waitForFunction(()=>RBpage.S.screen==="play"&&RBpage.S.clock>4000,null,{timeout:20000});
 await c.close();}));
must(!missing.length,"missing files "+missing); must(!errs.length,"page errors "+errs); console.log(bad?`FAIL: ${bad}`:"PASS: four sizes, switches, leaving, time out, play again"); await b.close(); server.close(); process.exit(bad?1:0);
