// Headless play test for the four Joulz prototypes (not an app check; run by hand).
//   node prototypes/joulz-dec-2026/test/play-test.cjs [--shots=<dir>]
// Plays a full round of each page at 390x844 (mouse) and 375x667 (touch through CDP),
// with scripted input, on a fixed seed in ?test=1 mode (time moves only through __joulz.advance).
// Fails on any page or console error, or a round that doesn't reach its end screen.
const {chromium}=require('playwright');
const path=require('path');
const DIR=path.resolve(__dirname,'..');
const shotsArg=process.argv.find(a=>a.startsWith('--shots='));
const SHOTS=shotsArg?path.resolve(shotsArg.slice(8)):null;
const GAMES=[['1-the-storm','storm'],['2-pulse-runner','pulse'],['3-charge-and-bank','charge'],['4-circuit-duel','circuit']];
const SIZES=[{w:390,h:844,touch:false},{w:375,h:667,touch:true}];
const SEED=4242;
const ONLY=process.argv.filter(a=>!a.startsWith('--')).slice(2);
function prng(a){return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}

async function makeInput(page,touch){
  if(!touch){return{
    tap:async(x,y)=>{await page.mouse.move(x,y);await page.mouse.down();await page.mouse.up();},
    down:async(x,y)=>{await page.mouse.move(x,y);await page.mouse.down();},
    move:async(x,y)=>{await page.mouse.move(x,y);},
    up:async()=>{await page.mouse.up();},
  };}
  const cdp=await page.context().newCDPSession(page);let held=null;
  const send=(type,pts)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:pts});
  return{
    tap:async(x,y)=>{await send('touchStart',[{x,y,id:7}]);await send('touchEnd',[]);},
    down:async(x,y)=>{held={x,y};await send('touchStart',[{x,y,id:1}]);},
    move:async(x,y)=>{held={x,y};await send('touchMove',[{x,y,id:1}]);await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>r())));}, // touch moves are delivered on the next frame
    up:async()=>{held=null;await send('touchEnd',[]);},
  };
}
const adv=(page,s)=>page.evaluate(s=>__joulz.advance(s),s);
const st=page=>page.evaluate(()=>__joulz.state());
const ph=page=>page.evaluate(()=>__joulz.phase);
async function waitPhase(page,want){for(let i=0;i<20;i++){if(await ph(page)===want)return want;await page.waitForTimeout(50);}return ph(page);}

/* ---- bots: decisions from state, input through real pointer/touch events ---- */
async function stormBot(page,inp,size,onMid){const r=prng(9);let fx=size.w/2,fy=size.h*0.6;await inp.down(fx,fy);let mid=false;
  while(await ph(page)==='play'){const s=await st(page);const {W,H}=await page.evaluate(()=>__joulz.layout());
    if(!mid&&s.t>=30){mid=true;await onMid();}
    let best=null,bs=1e9;for(let dx=-1;dx<=1;dx++)for(let dy=-1;dy<=1;dy++){const x=Math.min(W-16,Math.max(16,s.P.x+dx*34)),y=Math.min(H-28,Math.max(s.TOP+16,s.P.y+dy*34));let sc=Math.hypot(x-W/2,y-H*0.62)*0.02;
      for(const h of s.haz){if(h.k==='bolt'){if(Math.abs(x-h.x)<h.w/2+22)sc+=h.done?400:100+300*(h.age/h.warn);}
        else if(h.k==='orb'){for(const k of [0,0.25,0.5]){const d=Math.hypot(x-(h.x+h.vx*k),y-(h.y+h.vy*k));if(d<40)sc+=(40-d)*8;}}
        else if(h.k==='ring'){const d=Math.hypot(x-h.x,y-h.y);const rr=(h.rad||0);if(h.age<h.warn){if(d<60)sc+=(60-d)*3;}else if(d>rr-10&&d<rr+60)sc+=200-Math.abs(d-rr-20);}
        else if(h.k==='wall'){if(y>h.y-20&&y-h.y<150){const off=Math.abs(x-h.gx)-h.gw/2+14;if(off>0)sc+=off*4+(150-(y-h.y));}}}
      for(const c of s.cells){sc-=Math.max(0,140-Math.hypot(x-c.x,y-c.y))*0.6;}
      sc+=r()*2;if(sc<bs){bs=sc;best=[x,y];}}
    const ddx=(best[0]-s.P.x)/1.35,ddy=(best[1]-s.P.y)/1.35;fx+=ddx;fy+=ddy;
    if(fx<5||fx>size.w-5||fy<5||fy>size.h-5){await inp.up();fx=size.w/2;fy=size.h/2;await inp.down(fx,fy);fx+=ddx;fy+=ddy;}
    await inp.move(fx,fy);await adv(page,1/15);}
  await inp.up();}
async function pulseBot(page,inp,size,onMid){const r=prng(3);let mid=false;let doubled=-1;
  while(await ph(page)==='play'){const s=await st(page);if(!mid&&s.t>=37){mid=true;await onMid();}
    const n=s.next;if(n){const tr=n.dist/s.v;
      if(n.settled&&n.sw===n.haz&&tr<0.35){if(r()<0.9)await inp.tap(size.w/2,size.h/2);}
      else if(n.settled&&n.sw!==n.haz&&tr<0.17&&doubled!==n.k&&r()<0.35){doubled=n.k;await inp.tap(size.w/2,size.h/2);await inp.tap(size.w/2,size.h/2);}}
    await adv(page,1/30);}}
async function chargeBot(page,inp,size,onMid){const r=prng(5);let mid=false;let greed=2;
  while(await ph(page)==='play'){const s=await st(page);if(!mid&&s.t>=30){mid=true;await onMid();}
    const L=s.layout;if(s.st==='tell'&&s.pipsLit>=greed&&s.c>0){await inp.tap(L.bank.x+L.bank.w/2,L.bank.y+L.bank.h/2);greed=r()<0.5?3:2;}
    else if(s.t>58.6&&s.c>0)await inp.tap(L.bank.x+L.bank.w/2,L.bank.y+L.bank.h/2);
    else if(s.value>1500&&r()<0.05)await inp.tap(L.bank.x+L.bank.w/2,L.bank.y+L.bank.h/2);
    else await inp.tap(L.pad.x+L.pad.w*(0.3+0.4*r()),L.pad.y+L.pad.h*(0.3+0.4*r()));
    await adv(page,0.09);}}
async function circuitBot(page,inp,size,onMid){let mid=false;let lastD=0;const N=1,E=2,S=4,W=8,DX={1:0,2:1,4:0,8:-1},DY={1:-1,2:0,4:1,8:0},OPP={1:4,2:8,4:1,8:2};const rot=m=>((m<<1)|(m>>3))&15;
  const exitFor=(m,from)=>m===15?OPP[from]:m&~from;let odOn=false;
  while(await ph(page)==='play'){const s=await st(page);if(process.env.DBG&&s.deaths>lastD){lastD=s.deaths;console.log('death',s.t.toFixed(2),s.cause,JSON.stringify(s.pulse),JSON.stringify(s.src));}
    if(!mid&&s.t>=40){mid=true;await onMid();}
    const want=s.t>20&&s.t<45;if(want!==odOn){odOn=want;await page.keyboard[want?'down':'up']('Space');}
    let tx,ty,entry;if(s.pulse){tx=s.pulse.x+DX[s.pulse.to];ty=s.pulse.y+DY[s.pulse.to];entry=OPP[s.pulse.to];}else{tx=s.src.x;ty=s.src.y;entry=s.src.side;}
    // plan up to three tiles ahead: pick the turn whose route stays on the board longest
    const inb=(x,y)=>x>=0&&y>=0&&x<6&&y<8;
    const depth=(x,y,entry,d)=>{if(!inb(x,y))return -1;if(d===0)return 0;let m=s.grid[y][x],best=-1;for(let k=0;k<4;k++){if(m&entry){const ex=exitFor(m,entry);best=Math.max(best,1+depth(x+DX[ex],y+DY[ex],OPP[ex],d-1));}m=rot(m);}return best;};
    if(inb(tx,ty)){let m=s.grid[ty][tx],turns=-1,bestD=-2;
      for(let k=0;k<4;k++){if(m&entry){const ex=exitFor(m,entry);const dd=depth(tx+DX[ex],ty+DY[ex],OPP[ex],2);if(dd>bestD){bestD=dd;turns=k;}}m=rot(m);}
      if(turns<0)turns=0;
      for(let k=0;k<turns;k++)await inp.tap(s.ox+(tx+0.5)*s.cell,s.oy+(ty+0.5)*s.cell);}
    await adv(page,0.05);}
  if(odOn)await page.keyboard.up('Space');}
const BOTS={storm:stormBot,pulse:pulseBot,charge:chargeBot,circuit:circuitBot};

(async()=>{let browser;try{browser=await chromium.launch();}catch(e){browser=await chromium.launch({executablePath:'/opt/pw-browsers/chromium'});}let fails=0;const report=[];
  for(const [file,key] of GAMES)for(const size of SIZES){if(ONLY.length&&!ONLY.includes(key))continue;
    const ctx=await browser.newContext({viewport:{width:size.w,height:size.h},deviceScaleFactor:2,hasTouch:size.touch,isMobile:size.touch});
    const page=await ctx.newPage();const errs=[];page.on('pageerror',e=>errs.push(String(e)));page.on('console',m=>{if(m.type()==='error')errs.push(m.text())});
    await page.goto('file://'+path.join(DIR,file+'.html')+'?test=1&seed='+SEED);
    const tag=`${key}-${size.w}x${size.h}`;const shot=async n=>{if(SHOTS)await page.screenshot({path:path.join(SHOTS,`${file}-${size.w}x${size.h}-${n}.png`)});};
    await shot('1-start');
    const inp=await makeInput(page,size.touch);const go=await page.locator('#go').boundingBox();await inp.tap(go.x+go.width/2,go.y+go.height/2);
    const started=await waitPhase(page,'play');
    await BOTS[key](page,inp,size,()=>shot('2-mid'));
    const end=await page.evaluate(()=>({phase:__joulz.phase,t:__joulz.state().t,score:document.getElementById('score').textContent,shown:!document.getElementById('end').classList.contains('hide')}));
    await shot('3-end');
    // Play again must start a fresh round (after a person's pause: a tap within the double-tap window of
    // lifting the drag finger is swallowed by Chromium's gesture detector)
    await page.waitForTimeout(400);const again=await page.locator('#again').boundingBox();await inp.tap(again.x+again.width/2,again.y+again.height/2);const restarted=await waitPhase(page,'play');
    const ok=started==='play'&&end.phase==='end'&&end.shown&&errs.length===0&&restarted==='play';
    if(!ok)fails++;report.push({tag,ok,started,...end,restarted,errors:errs});
    if(!ok)console.log(JSON.stringify(report[report.length-1]));
    console.log(`${ok?'PASS':'FAIL'} ${tag}  round ended at ${end.t.toFixed(1)} s, score ${end.score}${errs.length?'  errors: '+errs.join(' | '):''}`);
    await ctx.close();}
  await browser.close();console.log(fails?`FAIL: ${fails} of ${report.length}`:`PASS: all ${report.length} rounds`);process.exit(fails?1:0);})();
