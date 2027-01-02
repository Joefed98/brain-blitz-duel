import { banked, progress } from "./strategyFrame.renderer";
import { hudInWorld, noteHud } from "./hudPlacement";
import { INK_FLEX, inkBendDepth, inkFlexGiveAt, inkFlexReach } from "./inkFlex";
import { inkFlexRev, INK_REV_RIBBON, INK_RIBBON_HALF, INK_RIBBON_BIRD_W, INK_RIBBON_BIRD_H, inkSkyWorld, INK_SKY_H } from "./inkBridge";
import { bowSky, drawBowPlay } from "./inkRainbow.renderer";
import { drawPluckPlay } from "./inkPluck.renderer";
import { seaDeviceScale, seaLayer } from "./seas.renderer";
import { island, skyBackdrop, sideBird, skyPot, skyPotDepth, flightBird, cloudBank } from "./inkSky.renderer";
import { successHud, successFrame, SUCCESS_ACCENTS } from "./success.renderer";
import { drawFinishPlaque, finishPlaqueAge } from "./finishPlaque.renderer";
import { strategyImage } from "./strategyArt";
import { fxAmount, fxMemory, strategyFx } from "./strategyFx";
import { arcadeReducedEffects } from "@/lib/fx/lowEnd";
import { arcadeFx } from "./arcadeFx.renderer";
import { inkBridgeFxFor } from "./arcadeFxGames.renderer";
import { reducedMotion } from "./art.renderer";
/** Rainbow Ink Bridge. Presentation only; all geometry comes from the unchanged sim. */
import type { CanvasSize } from './engine';
import { inkBridgeGame, inkBridgeGameFor, inkBlockH, inkBucketX, inkBudget, inkBudgetFor, inkBudgetNow, inkBirdDx, inkIsLive, inkLiveNow, inkWorldH, INK_BLOCK_H, INK_BUCKET_H, INK_BUCKET_W, INK_CLOUD_HW, INK_CLOUD_R, INK_FAILS, INK_LEVELS, inkClover, inkNoDrawZone, INK_LIVE_PRE_CAP, INK_SHAMROCK_R, INK_SILVER_R, INK_STAR_R, INK_REV_HILLS, INK_WORLD_H, INK_WORLD_W, type InkCloud, type InkState, type InkWind } from './inkBridge';
import { artCanvas, artContext, type ArtCanvas } from './cache.renderer';
import { sceneBelow, sceneBlades, sceneFill, sceneSides, type ArenaSceneView } from './arenaScene.renderer';
import { artHash } from './art.renderer';
import { drawHudPill, hudPillWidth, HUD_PILL_GAP, HUD_PILL_H } from './hudPill.renderer';
import { COUNTRY_SKY as SKY, COUNTRY_GRASS as GRASS, countryCloud as cloud, countryClock, countryStamp } from './countryside.renderer';

/* Private geometry mirrors: 7px coin, 4px rim caps, 6px stroke. */
const FP = 256, BALL_R = 7, RIM_R = 4, STROKE_W = 6;
const GOLD = '#FFD54B', GOLD_EDGE = '#986519', SHINE = '#FFF8C9';
const POT = '#181B21', POT_EDGE = '#39414B', TEXT = '#24333C';
const RED = '#E93640', RED_EDGE = '#AA202C', EMPTY = '#D2E3E9';
export const INK_RAINBOW = ['#F04448', '#F59332', '#F3D63D', '#3BAE65', '#278DE1', '#514EB5', '#AB57C7'] as const;
export const INK_ART_BG = SKY;
const sprites = new Map<string, ArtCanvas>();
const BIRD = '#FFFFFF', BIRD_EDGE = '#26313F';
/**
 * One white bird filling a 32×13 cell (drawn scaled into its share of the
 * collision box): wingtips reach both ends, body spans the full height.
 * Four cached flap frames; render only.
 */
function birdFrame(c: CanvasRenderingContext2D, f: number): void {
  const lift = [1, 4.5, 9, 4.5][f] ?? 1; // wingtip height from the top
  c.lineJoin = 'round';
  c.fillStyle = BIRD; c.strokeStyle = BIRD_EDGE; c.lineWidth = 1.3;
  // Wings.
  c.beginPath();
  c.moveTo(0.5, lift); c.quadraticCurveTo(8, lift + 1, 13, 6); c.lineTo(19, 6); c.quadraticCurveTo(24, lift + 1, 31.5, lift);
  c.quadraticCurveTo(24, lift + 4, 19, 9); c.lineTo(13, 9); c.quadraticCurveTo(8, lift + 4, 0.5, lift); c.closePath();
  c.fill(); c.stroke();
  // Body and head (full height of the cell).
  c.beginPath(); c.ellipse(16, 6.5, 5, 6, 0, 0, Math.PI * 2); c.fill(); c.stroke();
  c.fillStyle = '#F5B82E'; c.beginPath(); c.moveTo(19.5, 5); c.lineTo(23, 6.5); c.lineTo(19.5, 8); c.fill();
  c.fillStyle = '#1C2430'; c.fillRect(17.5, 4, 1.4, 1.4);
  // Polish A2: a soft grey under the wing roots and belly, so the white reads against pale sky.
  c.fillStyle = 'rgba(38,49,63,0.16)'; c.beginPath(); c.ellipse(16, 9.2, 3.6, 2.2, 0, 0, Math.PI * 2); c.fill();
}
/** A flock filling the obstacle box exactly, flapping in place. */
export function drawBirds(c: CanvasRenderingContext2D, b: { x0: number; x1: number; y: number }, h: number, tick: number, scared?: (i: number, cx: number, cy: number, w: number) => number, side=false): void {
  const len = b.x1 - b.x0;
  // inkRev 14's thicker birds (10 px) keep the cell's shape: one bird every 24 px of the box (18 px at 6.5 px and below).
  // inkRev 15 (the Strategy overhaul, 14 px birds): bigger birds, one every 36 px or so, filling the box exactly
  // (what is drawn is what collides), each flapping on its own beat so the flock reads loose, not as a row.
  if (h === INK_RIBBON_BIRD_H) {
    for(let i=0;i<len/INK_RIBBON_BIRD_W;i++){
      const x=b.x0+i*INK_RIBBON_BIRD_W;
      const near=scared?.(i,x+26,b.y+16,52)??0;
      const phase=reducedMotion()?0:Math.floor((tick+11*i+b.x0)/(near>.2?4:10))%4;
      const img=sprite("flight"+phase,52,32,m=>flightBird(m,phase),3);
      c.save();
      c.shadowColor="rgba(32,48,84,.34)";c.shadowBlur=2;c.shadowOffsetY=1;
      if(img)c.drawImage(img,x,b.y,52,32);
      else {c.translate(x,b.y);flightBird(c,phase);}
      c.restore();
    }
    return;
  }
  if (h > 12) {
    const n15 = Math.max(1, Math.round(len / (side?29:36))), w15 = len / n15;
    for (let i = 0; i < n15; i++) {
      // The Strategy overhaul, stage 2: a bird the coin passed close to beats its wings fast for a moment and lifts
      // a pixel (inside the arcade bounds rule), shedding a feather (scared: 0 calm, up to 1 just passed).
      const fright = scared ? scared(i, b.x0 + i * w15 + w15 / 2, b.y + h / 2, w15) : 0;
      const f = Math.floor((tick + ((i * 11 + Math.round(b.x0)) % 13)) / (fright > 0 ? 3 : 8)) % 4;
      const lift = fright * 1.5;
      if (fright > 0.2) { c.fillStyle = `rgba(255,255,255,${0.7 * fright})`; c.beginPath(); c.ellipse(b.x0 + i * w15 + w15 * 0.5 + (1 - fright) * 6, b.y + h + (1 - fright) * 10, 2.2, 1, 0.6, 0, Math.PI * 2); c.fill(); }
      if(side){
        const frame=reducedMotion()?1:f;
        const bird=sprite(`side-bird-${frame}`,34,22,m=>sideBird(m,frame));
        if(bird)c.drawImage(bird,b.x0+i*w15,b.y-lift,w15,h);
        else { c.save();c.translate(b.x0+i*w15,b.y);c.scale(w15/34,h/22);sideBird(c,frame);c.restore(); }
        continue;
      }
      const img = sprite(`bird${f}`, 64, 26, (m) => { m.scale(2, 2); birdFrame(m, f); });
      if (img) c.drawImage(img, b.x0 + i * w15, b.y - lift, w15, h);
      else { c.save(); c.translate(b.x0 + i * w15, b.y); c.scale(w15 / 32, h / 13); birdFrame(c, f); c.restore(); }
    }
    return;
  }
  const n = Math.max(1, Math.round(len / (h > 7 ? 24 : 18))), w = len / n;
  for (let i = 0; i < n; i++) {
    const f = Math.floor((tick + i * 5) / 7) % 4;
    const img = sprite(`bird${f}`, 64, 26, (m) => { m.scale(2, 2); birdFrame(m, f); });
    if (img) c.drawImage(img, b.x0 + i * w, b.y, w, h);
    else { c.save(); c.translate(b.x0 + i * w, b.y); c.scale(w / 32, h / 13); birdFrame(c, f); c.restore(); }
  }
}
function sprite(key: string, w: number, h: number, draw: (c: CanvasRenderingContext2D) => void, k = 2): ArtCanvas | null {
  const id = k === 2 ? key : `${key}@${k}`;
  const cached = sprites.get(id); if (cached) return cached;
  const surface = artCanvas(Math.max(1, Math.round(w * k)), Math.max(1, Math.round(h * k))); if (!surface) return null;
  const native = artContext(surface); if (!native) return null;
  const c = native as CanvasRenderingContext2D; c.scale(surface.width / w, surface.height / h); draw(c);
  sprites.set(id, surface); return surface;
}
/**
 * Low-end performance (16 Oct 2026): sprites are painted at 2× and scaled to the canvas every frame.
 * In reduced effects (lib/fx/lowEnd.ts, slow devices only) the world-sized ones (sky, grass, the
 * drawn bridge) are painted at the canvas's own scale instead, so they are copied 1:1, not resampled.
 */
function layerScale(c: CanvasRenderingContext2D, w: number): number {
  if (w < INK_WORLD_W || !arcadeReducedEffects() || typeof c.getTransform !== "function") return 2;
  const t = c.getTransform();
  return Math.round(Math.max(0.25, Math.hypot(t.a, t.b)) * 1000) / 1000;
}
function stamp(c: CanvasRenderingContext2D, key: string, w: number, h: number, x: number, y: number, draw: (c: CanvasRenderingContext2D) => void): void {
  const image = sprite(key, w, h, draw, layerScale(c, w));
  if (image) c.drawImage(image, x, y, w, h);
  else { c.save(); c.translate(x, y); draw(c); c.restore(); }
}
/** Captain Joulz by the pot: his drawn height (world px) and how long he cheers after a coin lands in the pot (ticks). */
export const INK_CAPTAIN_H = 70;
export const INK_CAPTAIN_CHEER_TICKS = 75;
function leprechaun(c:CanvasRenderingContext2D):void {
 c.fillStyle='#183F36';c.fillRect(6,14,10,10);c.fillRect(5,27,6,3);c.fillRect(13,27,6,3);
 c.fillStyle='#557F48';c.fillRect(7,22,3,5);c.fillRect(13,22,3,5);
 c.fillStyle='#DDB17B';c.beginPath();c.ellipse(11,10,5,6,0,0,Math.PI*2);c.fill();
 c.fillStyle='#B06434';c.beginPath();c.moveTo(6,12);c.lineTo(11,19);c.lineTo(16,12);c.closePath();c.fill();
 c.fillStyle='#225C4B';c.fillRect(6,2,10,6);c.fillRect(3,7,16,2);c.fillStyle='#C5AC6D';c.fillRect(6,5,10,1);
 c.fillStyle='#24333C';c.fillRect(8,10,1,1);c.fillRect(13,10,1,1);
 // Polish A2: a little more detail in the same pixel style: the hat's shine and gold buckle, rosy
 // cheeks, a lighter beard edge, the coat's lapels and buttons, a belt and buckle, sleeves and shoe buckles.
 c.fillStyle='#2F7560';c.fillRect(7,2,2,3);
 c.fillStyle='#E7C85A';c.fillRect(10,5,2,1);c.fillStyle='#8E7330';c.fillRect(10,4,2,1);
 c.fillStyle='rgba(226,120,110,0.7)';c.fillRect(7,11,1,1);c.fillRect(14,11,1,1);
 c.fillStyle='#D07A42';c.fillRect(8,13,6,1);c.fillStyle='#8A4A26';c.fillRect(10,18,2,1);
 c.fillStyle='#235A49';c.fillRect(6,14,2,6);c.fillRect(14,14,2,6);
 c.fillStyle='#E7C85A';c.fillRect(10,16,1,1);c.fillRect(10,20,1,1);
 c.fillStyle='#24333C';c.fillRect(6,21,10,2);c.fillStyle='#E7C85A';c.fillRect(10,21,2,2);c.fillStyle='#24333C';c.fillRect(10.5,21.5,1,1);
 c.fillStyle='#235A49';c.fillRect(3,15,3,6);c.fillRect(16,15,3,6);c.fillStyle='#DDB17B';c.fillRect(3,21,3,2);c.fillRect(16,21,3,2);
 c.fillStyle='#24333C';c.fillRect(5,27,6,1);c.fillRect(13,27,6,1);c.fillStyle='#E7C85A';c.fillRect(7,28,2,1);c.fillRect(15,28,2,1);
}
export function coin(c: CanvasRenderingContext2D): void {
  c.fillStyle = GOLD_EDGE; c.beginPath(); c.arc(7,7,BALL_R,0,Math.PI*2); c.fill();
  c.fillStyle = GOLD; c.beginPath(); c.arc(7,7,6,0,Math.PI*2); c.fill();
  c.strokeStyle = GOLD_EDGE; c.lineWidth = 0.7; c.beginPath(); c.arc(7,7,4.4,0,Math.PI*2); c.stroke();
  c.fillStyle = SHINE; c.beginPath(); c.ellipse(4.7,4,1.1,2.5,0.7,0,Math.PI*2); c.fill();
  c.strokeStyle = GOLD_EDGE; c.lineWidth = 1; c.beginPath(); c.moveTo(7,4); c.lineTo(7,10); c.stroke();
}
/**
 * The coin at radius `r` (inkRev 14's bigger coin; 7 on every older level): the 14 px painter, cached at 4× and drawn to
 * the coin's collision circle exactly.
 */
export function drawCoin(c: CanvasRenderingContext2D, x: number, y: number, r: number): void {
  const metal=strategyImage("inkbridge-coin");
  if(metal && r>=8){c.drawImage(metal,x-r,y-r,r*2,r*2);return;}
  if (r === BALL_R) { stamp(c,'coin',BALL_R*2,BALL_R*2,x-BALL_R,y-BALL_R,coin); return; }
  const img = sprite('coin', 14, 14, coin, 4);
  if (img) c.drawImage(img, x - r, y - r, 2 * r, 2 * r);
  else { c.save(); c.translate(x - r, y - r); c.scale(r / BALL_R, r / BALL_R); coin(c); c.restore(); }
}
/** The clover at radius `r` (inkRev 14's bigger one), the 18 px painter scaled to its pickup circle exactly. */
function drawClover(c: CanvasRenderingContext2D, x: number, y: number, r: number): void {
  if (r === INK_SHAMROCK_R) { stamp(c,'shamrock',r*2,r*2,x-r,y-r,shamrock); return; }
  const img = sprite('shamrock', INK_SHAMROCK_R * 2, INK_SHAMROCK_R * 2, shamrock, 4);
  if (img) c.drawImage(img, x - r, y - r, 2 * r, 2 * r);
  else { c.save(); c.translate(x - r, y - r); c.scale(r / INK_SHAMROCK_R, r / INK_SHAMROCK_R); shamrock(c); c.restore(); }
}
export function pot(c: CanvasRenderingContext2D): void {
  // Exact body rectangle and opening width; only the authoritative rim caps protrude.
  // The Strategy overhaul (15 Nov 2026, display only, every revision): a rendered cast-iron pot of gold: a rounded
  // iron body lit from the upper left with a soft (never glaring) highlight, a thick rim band, and a heaped mound of
  // gold coins, each with its own edge and shine, all inside the 64 × 36 body.
  const body = c.createRadialGradient(18, 12, 2, 30, 20, 44);
  body.addColorStop(0, '#5A606B'); body.addColorStop(0.35, '#2C3038'); body.addColorStop(1, '#0B0C10');
  c.fillStyle = body; c.beginPath(); c.moveTo(0,0); c.lineTo(64,0); c.lineTo(64,19); c.quadraticCurveTo(64,36,48,36); c.lineTo(16,36); c.quadraticCurveTo(0,36,0,19); c.closePath(); c.fill();
  c.fillStyle = 'rgba(255,255,255,0.14)'; c.beginPath(); c.ellipse(15,20,4,9,0.15,0,Math.PI*2); c.fill();
  c.fillStyle = 'rgba(0,0,0,0.35)'; c.fillRect(2,24,60,2);
  // The heap of coins in the mouth: back row, then front row, each coin a lit ellipse with a darker edge.
  const coinAt = (x: number, y: number, r: number, k: number) => {
    const g = c.createLinearGradient(x - r, y - r, x + r, y + r);
    g.addColorStop(0, '#FFF2B8'); g.addColorStop(0.45, k % 2 ? '#F2C24A' : '#FFD45E'); g.addColorStop(1, '#B07A1C');
    c.fillStyle = g; c.beginPath(); c.ellipse(x, y, r, r * 0.62, 0.15 * (k % 3), 0, Math.PI * 2); c.fill();
    c.strokeStyle = 'rgba(120,76,10,0.8)'; c.lineWidth = 0.6; c.stroke();
  };
  for (let i = 0; i < 8; i++) coinAt(8 + i * 6.8, 4.2 - (i % 2) * 0.8, 3.4, i);
  for (let i = 0; i < 7; i++) coinAt(11 + i * 7, 6.6, 3.6, i + 1);
  c.fillStyle = 'rgba(255,255,240,0.85)'; c.fillRect(26,3,2,1); c.fillRect(41,4,1.5,1);
  // The rim band.
  const rim = c.createLinearGradient(0, 7, 0, 11);
  rim.addColorStop(0, '#4A505A'); rim.addColorStop(1, '#16181D');
  c.fillStyle = rim; c.fillRect(0,8,64,3);
  c.fillStyle = POT_EDGE; c.fillRect(0,0,64,1.5);
}
/** Polish A2: a soft round glow (cached once per colour), for the coin and the pot's gold. */
function glowSprite(key: string, rgb: string): ArtCanvas | null {
  return sprite(`glow-${key}`, 64, 64, (m) => {
    const g = m.createRadialGradient(32, 32, 2, 32, 32, 32);
    g.addColorStop(0, `rgba(${rgb},0.75)`); g.addColorStop(0.45, `rgba(${rgb},0.3)`); g.addColorStop(1, `rgba(${rgb},0)`);
    m.fillStyle = g; m.fillRect(0, 0, 64, 64);
  }, 1);
}
function drawGlow(c: CanvasRenderingContext2D, key: string, rgb: string, x: number, y: number, rx: number, ry: number, alpha: number): void {
  if (arcadeReducedEffects()) return;
  const g = glowSprite(key, rgb);
  if (!g) return;
  c.globalAlpha = alpha; c.drawImage(g, x - rx, y - ry, rx * 2, ry * 2); c.globalAlpha = 1;
}
export function drawPot(c: CanvasRenderingContext2D, x: number, y: number, flash: boolean, w: number = INK_BUCKET_W): void {
  // Polish A2: the gold glowing out of the pot's mouth (behind the pot, above its rim).
  const t = countryClock();
  drawGlow(c, 'gold', '255,214,80', x, y + 2, 46, 24, 0.75 + 0.15 * Math.sin(t * 2.2));
  // Stage 3: a level's own pot width, the same art drawn to its rim caps (its own sprite key; today's 64 px unchanged).
  stamp(c,w===INK_BUCKET_W?'pot':`pot-${w}`,w,INK_BUCKET_H,x-w/2,y,(m)=>{ if(w===INK_BUCKET_W)pot(m); else { m.save(); m.scale(w/INK_BUCKET_W,1); pot(m); m.restore(); } });
  c.fillStyle = POT;
  for (const rx of [x-w/2,x+w/2]) { c.beginPath(); c.arc(rx,y,RIM_R,0,Math.PI*2); c.fill(); }
  if (flash) { c.fillStyle = SHINE; c.globalAlpha=0.6; c.fillRect(x-w/2+4,y+2,w-8,5); c.globalAlpha=1; }
}
/** Failure classification reads the recorded failed position, never changes physics. */
export function inkFailedOnBlock(state: InkState): boolean {
  const b = state.failedBall, lvl = state.list[Math.min(state.level,state.list.length-1)];
  if (state.flashKind !== 2 || !b || !lvl) return false;
  const x=b.x/FP,y=b.y/FP;
  return lvl.blocks.some(block => {
    const sx=inkBirdDx(lvl,block,state.flashTick);
    const dx=x-Math.max(block.x0+sx,Math.min(block.x1+sx,x));
    const dy=y-Math.max(block.y,Math.min(block.y+inkBlockH(block),y));
    const r=lvl.ballR??BALL_R;
    return dx*dx+dy*dy<=r*r;
  });
}
/** inkRev 18 on share the ribbon, its coin and its sky. */
const ribbonRev = (rev?: number | null) => rev === INK_REV_RIBBON || inkFlexRev(rev);
export function rainbow(c: CanvasRenderingContext2D, x0:number,y0:number,x1:number,y1:number,offset:number,len:number): CanvasGradient {
  const gradient=c.createLinearGradient(x0,y0,x1,y1);
  const colour=(d:number)=>INK_RAINBOW[((Math.floor(d/3)%7)+7)%7] ?? INK_RAINBOW[0];
  gradient.addColorStop(0,colour(offset));
  for(let d=(Math.floor(offset/3)+1)*3;d<offset+len;d+=3) gradient.addColorStop((d-offset)/len,colour(d));
  gradient.addColorStop(1,colour(offset+len)); return gradient;
}
export function paintBridge(c: CanvasRenderingContext2D,state:InkState):void {
  if(ribbonRev(state.rev)){
    // Parallel colour lanes follow the logged polyline. Round joins keep tight bends inside the capsule.
    c.save();c.lineJoin="round";c.lineCap="round";
    for(const [index,start] of state.strokeStarts.entries()){
      const segs=state.segs.slice(start,state.strokeStarts[index+1]);
      if(!segs.length)continue;
      const path=new Path2D();path.moveTo(segs[0]!.x0,segs[0]!.y0);
      for(const seg of segs)path.lineTo(seg.x1,seg.y1);
      c.lineWidth=INK_RIBBON_HALF*2;c.strokeStyle="#fff8a3";
      c.save();c.shadowColor="rgba(255,238,125,.44)";c.shadowBlur=8;c.stroke(path);c.restore();
      const spacing=INK_RIBBON_HALF*2/7;
      INK_RAINBOW.forEach((colour,lane)=>{
        const d=(lane-3)*spacing;
        c.beginPath();
        for(const [i,seg] of segs.entries()){
          const dx=seg.x1-seg.x0,dy=seg.y1-seg.y0;
          const len=Math.hypot(dx,dy)||1;
          const x=-dy*d/len,y=dx*d/len;
          if(i===0)c.moveTo(seg.x0+x,seg.y0+y);
          else c.lineTo(seg.x0+x,seg.y0+y);
          c.lineTo(seg.x1+x,seg.y1+y);
        }
        c.lineWidth=lane===0 || lane===6 ? spacing : spacing+.25;c.strokeStyle=colour;c.stroke();
      });
    }
    c.restore();return;
  }
  c.lineWidth=STROKE_W;c.lineCap='round';let distance=0;
  for(let i=0;i<state.segs.length;i++) {
    const s=state.segs[i];if(!s)continue;
    if(state.strokeStarts.includes(i))distance=0;
    const len=Math.hypot(s.x1-s.x0,s.y1-s.y0);if(!len)continue;
    c.strokeStyle=rainbow(c,s.x0,s.y0,s.x1,s.y1,distance,len);
    c.beginPath();c.moveTo(s.x0,s.y0);c.lineTo(s.x1,s.y1);c.stroke();distance+=len;
  }
  // The Strategy overhaul (15 Nov 2026, display only): the ink as a glossy glass tube, all inside the 6 px stroke: a
  // shade along its lower side, then a crisp white highlight on its upper side (Polish A2's shine, now sharper).
  const along=(off:number)=>{c.beginPath();for(const s of state.segs){
    if(!s)continue;const len=Math.hypot(s.x1-s.x0,s.y1-s.y0);if(!len)continue;
    let nx=-(s.y1-s.y0)/len,ny=(s.x1-s.x0)/len;if(ny>0){nx=-nx;ny=-ny;}
    c.moveTo(s.x0+nx*off,s.y0+ny*off);c.lineTo(s.x1+nx*off,s.y1+ny*off);
  }c.stroke();};
  c.lineWidth=1.6;c.strokeStyle='rgba(20,10,40,0.28)';along(-1.9);
  c.lineWidth=1.3;c.strokeStyle='rgba(255,255,255,0.86)';along(1.5);
}
type BridgeCache={surface:ArtCanvas|null;segs:InkState['segs'];starts:InkState['strokeStarts'];k:number;h:number};
const bridges=new WeakMap<CanvasRenderingContext2D,BridgeCache>();
/**
 * inkRev 19: the ink bent under the coin, from the sim's own bend: as deep as the coin has sunk where it stands, and less
 * and less towards the nearest hold. Null when no ink is bending.
 */
export function inkBentSegs(state:InkState):InkState["segs"]|null {
  const on=state.ball.on,bend=state.bend,holds=state.holds;
  const seg=state.segs[on];
  if(!bend||!holds||!seg)return null;
  const depth=inkBendDepth(bend)/FP,far=Math.max(1,inkFlexReach(state.segs,holds,on,state.ball.u/FP));
  const side=seg.x1>seg.x0?1:-1,nx=side*(seg.y0-seg.y1)/seg.len,ny=side*(seg.x1-seg.x0)/seg.len;
  let from=0,to=state.segs.length;
  for(const start of state.strokeStarts){if(start<=on)from=start;else {to=start;break;}}
  const out=state.segs.slice();
  const push=(i:number,u:number)=>depth*Math.min(1,inkFlexReach(state.segs,holds,i,u)/far);
  // Outwards from the coin each way, as far as the first hold.
  for(const step of [1,-1]){
    for(let i=on;i>=from&&i<to;i+=step){
      const s=state.segs[i]!,a=push(i,0),b=push(i,s.len);
      out[i]={...s,x0:s.x0+nx*a,y0:s.y0+ny*a,x1:s.x1+nx*b,y1:s.y1+ny*b};
      if((step>0?b:a)<.2)break;
    }
  }
  return out;
}
/**
 * inkRev 19, before Release: a dashed line under the ink, as far below it as the coin would push it landing there at full
 * speed (inkFlex.ts's own give and dip). No dashes where the ink is stiff.
 */
export function drawInkGive(c:CanvasRenderingContext2D,state:InkState):void {
  const holds=state.holds;
  if(!holds||holds.a.length!==state.segs.length)return;
  c.save();c.lineCap="round";c.lineJoin="round";
  const path=new Path2D();
  let open=false;
  for(const [i,s] of state.segs.entries()){
    if(state.strokeStarts.includes(i))open=false;
    if(s.x0===s.x1){open=false;continue;}
    const side=s.x1>s.x0?1:-1,nx=side*(s.y0-s.y1)/s.len,ny=side*(s.x1-s.x0)/s.len;
    for(const u of [0,s.len]){
      const give=inkFlexGiveAt(state.segs,holds,i,u);
      if(!give){open=false;continue;}
      const d=INK_RIBBON_HALF+2+INK_FLEX.dip*give/256,k=u/s.len;
      const x=s.x0+(s.x1-s.x0)*k+nx*d,y=s.y0+(s.y1-s.y0)*k+ny*d;
      if(open)path.lineTo(x,y);else path.moveTo(x,y);
      open=true;
    }
  }
  c.setLineDash([5,6]);
  c.strokeStyle="rgba(38,30,84,.75)";c.lineWidth=5;c.stroke(path);
  c.strokeStyle="#FFFFFF";c.lineWidth=2.5;c.stroke(path);
  c.restore();
}
/** inkRev 19 (plain until its look is built): the anchors, each ring exactly as far as it holds ink, and Easy's marked bridge. */
function drawInkAnchors(c:CanvasRenderingContext2D,lvl:InkState["list"][number],state:InkState):void {
  const anchors=lvl.anchors??[];
  c.save();
  const [a,b]=anchors;
  if(lvl.guide&&a&&b&&!state.segs.length){
    c.setLineDash([10,9]);c.lineCap="round";
    for(const [colour,width] of [["rgba(38,30,84,.6)",7],["#FFFFFF",4]] as const){c.strokeStyle=colour;c.lineWidth=width;c.beginPath();c.moveTo(a.x,a.y);c.lineTo(b.x,b.y);c.stroke();}
    c.setLineDash([]);
  }
  for(const p of anchors){
    c.fillStyle="rgba(38,30,84,.55)";c.strokeStyle="#FFFFFF";c.lineWidth=2;
    c.beginPath();c.arc(p.x,p.y,INK_FLEX.anchor-1,0,Math.PI*2);c.fill();c.stroke();
    c.fillStyle="#FFFFFF";c.beginPath();c.arc(p.x,p.y,4.5,0,Math.PI*2);c.fill();
  }
  c.restore();
}
function drawBridge(c:CanvasRenderingContext2D,state:InkState):void {
  const bent=inkBentSegs(state);
  if(bent){paintBridge(c,{...state,segs:bent});return;}
  let cache=bridges.get(c);
  const k=layerScale(c,INK_WORLD_W);
  const H=inkWorldH(state);
  const same=cache && cache.k===k && cache.h===H && cache.segs.length===state.segs.length && cache.segs.every((s,i)=>s===state.segs[i]) && cache.starts.length===state.strokeStarts.length && cache.starts.every((s,i)=>s===state.strokeStarts[i]);
  if(!same) {
    const pw=Math.max(1,Math.round(INK_WORLD_W*k)), ph=Math.max(1,Math.round(H*k));
    const surface=cache?.surface && cache.k===k && cache.h===H ? cache.surface : artCanvas(pw,ph);
    const native=surface?artContext(surface):null;
    if(native) { const ctx=native as CanvasRenderingContext2D;ctx.clearRect(0,0,pw,ph);ctx.save();ctx.scale(pw/INK_WORLD_W,ph/H);paintBridge(ctx,state);ctx.restore(); }
    cache={surface,segs:state.segs,starts:state.strokeStarts,k,h:H};bridges.set(c,cache);
  }
  if(cache?.surface)c.drawImage(cache.surface,0,0,INK_WORLD_W,H);else paintBridge(c,state);
}
/** Rev 4 gold star: five points filling the star's draw circle (radius INK_STAR_R). */
function goldStar(m: CanvasRenderingContext2D): void {
  const r = INK_STAR_R;
  m.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const k = i % 2 === 0 ? r - 0.5 : r * 0.45;
    m.lineTo(r + Math.cos(a) * k, r + Math.sin(a) * k);
  }
  m.closePath();
  m.fillStyle = GOLD;
  m.fill();
  m.strokeStyle = GOLD_EDGE;
  m.lineWidth = 1;
  m.stroke();
  m.fillStyle = SHINE;
  m.beginPath();
  m.arc(r - 2, r - 2, 1.6, 0, Math.PI * 2);
  m.fill();
}

/* ===================== Tuning D: sky and grass (art only) ===================== */
/** Polish A2: a richer blue at the top, the same pale haze at the horizon (the arena scene's sides use these too). */
const INK_SKY_STOPS = [[0, '#2A86DA'], [0.45, '#6BBDF0'], [0.85, '#C3E8F8'], [1, '#E4F5FA']] as const;
/**
 * Polish A2: a shaded cloud in the same 48×26 cell as the shared countryside cloud: white puffs lit
 * from the top, a soft blue-grey underside.
 */
function inkCloud(c: CanvasRenderingContext2D): void {
  c.fillStyle = '#D4E6F2'; c.beginPath(); c.roundRect(0, 10, 48, 16, 8); c.fill();
  const puffs = [[12, 13, 10], [26, 11, 11], [38, 16, 9]] as const;
  for (const [x, y, r] of puffs) {
    const g = c.createLinearGradient(0, y - r, 0, y + r);
    g.addColorStop(0, '#FFFFFF'); g.addColorStop(0.6, '#F6FBFF'); g.addColorStop(1, '#DCEAF4');
    c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill();
  }
  c.fillStyle = 'rgba(150,180,205,0.35)'; c.beginPath(); c.roundRect(3, 20, 42, 5, 3); c.fill();
  c.fillStyle = 'rgba(255,255,255,0.9)'; c.beginPath(); c.ellipse(23, 4.5, 5, 1.6, -0.2, 0, Math.PI * 2); c.fill();
}
/**
 * Deep-to-pale daylight sky, a sun haze and hazy far hills; baked once. No
 * rainbow in the sky: rainbow lines are what the player draws.
 */
function inkSky(m: CanvasRenderingContext2D, H = INK_WORLD_H): void {
  const W = INK_WORLD_W;
  // inkRev 10's taller world: the far hills sit as far above its bottom as they did above 620's.
  const dy = H - INK_WORLD_H;
  const sky = m.createLinearGradient(0, 0, 0, H);
  for (const [at, colour] of INK_SKY_STOPS) sky.addColorStop(at, colour);
  m.fillStyle = sky; m.fillRect(0, 0, W, H);
  // Polish A2: soft sun rays fanning from the sun in the top right.
  m.save(); m.translate(330, 86);
  for (let i = 0; i < 9; i++) {
    const a = Math.PI * (0.55 + i * 0.105);
    const ray = m.createLinearGradient(0, 0, Math.cos(a) * 420, Math.sin(a) * 420);
    ray.addColorStop(0, 'rgba(255,250,220,0.12)'); ray.addColorStop(1, 'rgba(255,250,220,0)');
    m.fillStyle = ray; m.beginPath(); m.moveTo(0, 0);
    m.lineTo(Math.cos(a - 0.03) * 420, Math.sin(a - 0.03) * 420); m.lineTo(Math.cos(a + 0.03) * 420, Math.sin(a + 0.03) * 420);
    m.closePath(); m.fill();
  }
  m.restore();
  // Sun haze in the top right, behind the HUD's ink meter.
  const sun = m.createRadialGradient(330, 86, 0, 330, 86, 150);
  sun.addColorStop(0, 'rgba(255,252,228,0.9)'); sun.addColorStop(0.12, 'rgba(255,246,205,0.55)'); sun.addColorStop(1, 'rgba(255,246,205,0)');
  m.fillStyle = sun; m.fillRect(180, 0, W - 180, 240);
  // High wisps.
  m.strokeStyle = 'rgba(255,255,255,0.22)'; m.lineWidth = 3; m.lineCap = 'round';
  for (let i = 0; i < 6; i++) { const x = 14 + (i * 83) % (W - 90), y = 70 + (i * 67) % 260; m.beginPath(); m.moveTo(x, y); m.bezierCurveTo(x + 20, y - 5, x + 52, y + 4, x + 80, y - 2); m.stroke(); }
  // Far hills: a hazy blue ridge, then a softer green one with tiny trees.
  m.fillStyle = 'rgba(132,186,196,0.55)';
  m.save(); m.translate(0, dy);
  m.beginPath(); m.moveTo(0, 548); m.quadraticCurveTo(70, 508, 150, 540); m.quadraticCurveTo(250, 500, 330, 534); m.quadraticCurveTo(370, 520, W, 528); m.lineTo(W, H - dy); m.lineTo(0, H - dy); m.closePath(); m.fill();
  m.fillStyle = 'rgba(146,206,128,0.8)';
  m.beginPath(); m.moveTo(0, 578); m.quadraticCurveTo(110, 548, 220, 574); m.quadraticCurveTo(310, 556, W, 570); m.lineTo(W, H - dy); m.lineTo(0, H - dy); m.closePath(); m.fill();
  for (const [x, y, r] of [[40, 566, 5], [52, 568, 4], [262, 566, 5], [336, 563, 4], [350, 565, 5]] as const) {
    m.fillStyle = '#6B9F63'; m.fillRect(x - 0.6, y, 1.2, 5);
    m.fillStyle = '#5E9A5A'; m.beginPath(); m.arc(x, y - r * 0.6, r, 0, Math.PI * 2); m.fill();
  }
  m.restore();
}
/** Blades in two tones, clover clumps and a scatter of small flowers; clipped into the hill. */
function inkGrass(m: CanvasRenderingContext2D, H = INK_WORLD_H): void {
  const W = INK_WORLD_W;
  for (let i = 0; i < 70; i++) {
    const x = (i * 97) % W, y = 30 + (i * 53) % (H - 30);
    m.fillStyle = i % 2 ? 'rgba(40,110,45,0.16)' : 'rgba(170,230,120,0.14)';
    m.beginPath(); m.ellipse(x, y, 10 + (i % 4) * 3, 3 + (i % 3), 0, 0, Math.PI * 2); m.fill();
  }
  m.lineWidth = 0.9; m.lineCap = 'round';
  for (let i = 0; i < 1100; i++) {
    const x = (i * 47 + (i >> 4) * 13) % W, y = 10 + (i * 31) % (H - 10), lean = ((i * 7) % 5) - 2;
    m.strokeStyle = i % 3 === 0 ? 'rgba(220,255,170,0.22)' : i % 3 === 1 ? 'rgba(28,90,38,0.24)' : 'rgba(70,150,60,0.22)';
    m.beginPath(); m.moveTo(x, y); m.lineTo(x + lean, y - 5 - (i % 3)); m.stroke();
  }
  const petals = ['#FFFFFF', '#FFE45C', '#FF9EC4', '#C9B6FF'];
  for (let i = 0; i < 46; i++) {
    const x = 6 + (i * 151) % (W - 12), y = 24 + (i * 89) % (H - 30), r = 1.3 + (i % 3) * 0.3;
    m.fillStyle = petals[i % petals.length]!;
    for (let k = 0; k < 4; k++) { m.beginPath(); m.arc(x + Math.cos(k * Math.PI / 2) * r, y + Math.sin(k * Math.PI / 2) * r, r * 0.8, 0, Math.PI * 2); m.fill(); }
    m.fillStyle = '#F3B33D'; m.beginPath(); m.arc(x, y, r * 0.6, 0, Math.PI * 2); m.fill();
  }
}
/** Same ground outline as the shared countryside hill: its flat crest meets the pot's base. */
function inkGroundPath(c: CanvasRenderingContext2D, base: number, x: number, H = INK_WORLD_H): void {
  c.beginPath(); c.moveTo(0,base+12);
  c.quadraticCurveTo(Math.max(0,x-80),base+12,x-32,base);
  c.lineTo(x+32,base);
  c.quadraticCurveTo(Math.min(INK_WORLD_W,x+80),base+12,INK_WORLD_W,base+12);
  c.lineTo(INK_WORLD_W,H);c.lineTo(0,H);c.closePath();
}
/** Sprite keys for the world-sized layers: the 620 world keeps its original keys. */
const sizedKey = (key: string, H: number) => (H === INK_WORLD_H ? key : `${key}${H}`);
/**
 * The Strategy overhaul (inkRev 15, display only): the sky turns from day to sunset over the ten levels, the same for
 * every player (from the level reached alone): 0 on level 1, 1 on level 10.
 */
export function inkRunClosed(state:InkState){return !!state.ended && inkSkyWorld(state.rev);}
export function inkSunset(state: { rev?: number | undefined; level: number; list?: readonly unknown[] }): number {
  return state.rev === INK_REV_HILLS || inkSkyWorld(state.rev) ? Math.max(0, Math.min(1, state.level / ((state.list?.length ?? INK_LEVELS) - 1))) : 0;
}
/** The sunset wash over the sky (world y 0…H), at strength k (0–1): navy above, rose, then peach at the horizon. */
export function inkSunsetWash(c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, H: number, k: number): void {
  if (k <= 0 || w <= 0 || h <= 0) return;
  const g = c.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, `rgba(24,30,78,${0.78 * k})`);
  g.addColorStop(0.45, `rgba(170,96,138,${0.5 * k})`);
  g.addColorStop(0.8, `rgba(255,162,104,${0.55 * k})`);
  g.addColorStop(1, `rgba(255,196,140,${0.5 * k})`);
  c.fillStyle = g;
  c.fillRect(x, y, w, h);
}
let sunsetNow = 0;
function drawInkBackdrop(c: CanvasRenderingContext2D, H = INK_WORLD_H): void {
  stamp(c,sizedKey('inksky',H),INK_WORLD_W,H,0,0,(m)=>inkSky(m,H));
  inkSunsetWash(c, 0, 0, INK_WORLD_W, H, H, sunsetNow);
  const t=countryClock();
  for(const [x,y,f,a] of [[38,100,0.55,0.75],[278,146,0.7,0.8],[152,218,0.4,0.6],[300,300,0.35,0.5],[70,350,0.3,0.45]] as const) {
    c.save();c.globalAlpha=a;c.translate(x+Math.sin(t*0.08+y)*5,y);c.scale(f,f);
    countryStamp(c,'inkcloud',48,26,0,0,inkCloud);c.restore();
  }
}
function drawInkGround(c: CanvasRenderingContext2D, base: number, x: number, H = INK_WORLD_H): void {
  const fill=c.createLinearGradient(0,base,0,H);
  fill.addColorStop(0,'#78C957');fill.addColorStop(0.35,GRASS);fill.addColorStop(1,'#3C8A36');
  c.save();inkGroundPath(c,base,x,H);c.fillStyle=fill;c.fill();c.clip();
  stamp(c,sizedKey('inkgrass',H),INK_WORLD_W,H,0,0,(m)=>inkGrass(m,H));
  // A sunlit crest line along the top of the hill (inside the ground). Only the crest: the
  // outline's sides and bottom are the world's edges, which meet the arena scene unlined.
  c.beginPath();c.moveTo(0,base+12);
  c.quadraticCurveTo(Math.max(0,x-80),base+12,x-32,base);
  c.lineTo(x+32,base);
  c.quadraticCurveTo(Math.min(INK_WORLD_W,x+80),base+12,INK_WORLD_W,base+12);
  c.strokeStyle='#B4E88A';c.lineWidth=3;c.stroke();
  c.restore();
}

/** The game's drawing through the shared success layer (presentation only). */
export function drawInkBridgeArt(c: CanvasRenderingContext2D, state: InkState, size: CanvasSize, introDock = 0): void {
  // inkRev 19 on (flexible ink): the December 2026 look, its sky drawn here only where no arena is behind.
  if (inkFlexRev(state.rev)) {
    if (introDock || !c.canvas?.closest?.("[data-arcade-play]")) {
      const w = size.width, h = size.height + introDock;
      seaLayer(c, "bow-sky", w, h, seaDeviceScale(c), (q) => bowSky(q, { left: 0, right: w, bottom: h }));
    } else c.clearRect(0, 0, size.width, size.height);
    // Its own moments replace the shared layer's words and rings (no labels over the play).
    if (state.pluck) drawPluckPlay(c, state, size);
    else drawBowPlay(c, state, size);
    return;
  }
  arcadeFx(c, inkBridgeFxFor(state), state, () => drawInkBridgeArtWorld(c, state, size, introDock), size);
  if (inkShowsFinish(state)) drawInkFinish(c, state, size);
}

/**
 * Stage 12 F5 (5 Dec 2026): an inkRev 13+ run that ends short of every level ends on the Strategy family's plaque (a
 * run of every level keeps ALL 10 LEVELS! and the Captain's cheer).
 */
export const inkShowsFinish = (state: InkState): boolean => state.ended !== 0 && inkClover(state.rev) && (inkSkyWorld(state.rev) || state.levels < state.list.length);

// Presentation only, after the simulation has judged the miss.
function skyMiss(c: CanvasRenderingContext2D, x: number, y: number, radius: number, k: number) {
  const dir = x < 195 ? 1 : -1,
    edge = x + dir * 68;
  const t = progress(k / 0.59);
  if (t < 1) drawCoin(c, edge + dir * 45 * t, y + 42 + (INK_SKY_H - y - 62) * t - 230 * t * (1 - t), radius);
  else
    for (let i = 0; i < 24; i++) {
      const p = progress((k - 0.59) / 0.41);
      c.fillStyle = "#B4B8E9";
      c.beginPath();
      c.arc(
        edge + dir * 45 + Math.sin(i * 7) * p * 70,
        INK_SKY_H - 20 - p * (80 + i * 4) + 90 * p * p,
        (9 + i % 7) * (1 - p),
        0,
        7,
      );
      c.fill();
    }
  if (t >= 1) {
    const p=progress((k-.59)/.41);
    for(let i=0;i<15 && p<1;i++){
      const cx=edge+dir*45+Math.sin(i*7)*95*p,cy=INK_SKY_H-25-4*p*(1-p)*(42+i*5),r=(18+i%5*3)*(1-p*p);
      const foam=c.createRadialGradient(cx-3,cy-4,1,cx,cy,r+1);
      foam.addColorStop(0,"white");foam.addColorStop(.5,"#F5F2FF");foam.addColorStop(.83,"#B4C1EB");foam.addColorStop(1,"rgba(167,169,219,0)");
      c.fillStyle=foam;c.beginPath();c.arc(cx,cy,r,0,7);c.fill();
    }
    c.strokeStyle = "rgba(126,132,199,.6)";
    c.lineWidth = 2;
    c.beginPath();
    c.ellipse(edge + dir * 45, INK_SKY_H - 20, 80 * k, 12 * k, 0, 0, 7);
    c.stroke();
  }
}

/** The finish (the arcade finishes audit: a poor run "cut just after LEVEL 7!"): the levels counting up, the coins
 *  potted in a row under them and the run's par levels, trick shots and clovers (display only; the stage holds
 *  FINISH_PLAQUE_MS). */
function drawInkFinish(c: CanvasRenderingContext2D, state: InkState, size: CanvasSize): void {
  const n = state.levels;
  if (inkSkyWorld(state.rev)) {
    const won = n === state.list.length,
      ms = finishPlaqueAge(c, state.endedTick, "inkbridge");
    const lvl = state.list[Math.min(state.level, state.list.length - 1)]!;
    const k = reducedMotion() ? 1 : progress(ms / 980);
    const scale = Math.min(size.width / INK_WORLD_W, size.height / INK_SKY_H);
    const x = inkBucketX(lvl, state.tick),
      y = lvl.bucketY;
    c.save();
    c.translate((size.width - 390 * scale) / 2, (size.height - INK_SKY_H * scale) / 2);
    c.scale(scale, scale);
    if (won) {
      drawGlow(c, "gold", "255,214,80", x, y, 95, 120, 0.7);
      if (!reducedMotion())
        for (let i = 0; i < 24; i++) {
          const t = progress((k - (i % 6) * 0.065) * 1.5);
          if(t<=0||t>=1)continue;
          drawCoin(c, x + Math.sin(i * 7)*Math.sin(t*Math.PI)*46, y - 4 * t * (1 - t) * (64 + i * 5), 9);
        }
    } else if (!reducedMotion()) {
      skyMiss(c, x, y, lvl.ballR ?? 10, k);
    }
    c.restore();
    banked(
      c,
      size,
      ms,
      won,
      won ? (n === 6 ? "All six levels complete" : "All ten levels complete") : `Time up on level ${state.level + 1}`,
      inkFlexRev(state.rev) ? `${n} potted · ${state.parLevels ?? 0} within par` : `${n} potted · ${state.parLevels ?? 0} under par · ${state.tricks ?? 0} trick shots`,
    );
    return;
  }
  drawFinishPlaque(
    c,
    size.width,
    size.height,
    finishPlaqueAge(c, state.endedTick, "inkbridge"),
    {
      count: { value: n, after: n === 1 ? " LEVEL" : " LEVELS" },
      line: n === 1 ? "COIN IN THE POT" : "COINS IN THE POT",
      chips: [
        { label: "Under par", value: state.parLevels ?? 0 },
        { label: "Trick shots", value: state.tricks ?? 0 },
        { label: "Clovers", value: state.shamrocks ?? 0 },
      ],
    },
    { still: reducedMotion(), cy: size.height * 0.4 },
  );
}

/* ===================== inkRev 10: bounce clouds (art only) ===================== */
/** The bounce cloud's cell: the 52 × 20 capsule (INK_CLOUD_HW, INK_CLOUD_R) plus 2 px all round. */
const BCLOUD_W = 2 * (INK_CLOUD_HW + INK_CLOUD_R) + 4, BCLOUD_H = 2 * INK_CLOUD_R + 4;
/**
 * A springy cloud in the shaded-cloud style (lit white puffs, a blue-grey underside), its outline the
 * collision capsule exactly: the puffs sit inside the capsule, so nothing drawn reaches more than 2 px
 * past what bounces the coin. A golden spring line across its belly marks it as bouncy. Cached once.
 */
function bounceCloud(m: CanvasRenderingContext2D): void {
  const r = INK_CLOUD_R, hw = INK_CLOUD_HW, cx = BCLOUD_W / 2, cy = BCLOUD_H / 2;
  const capsule = () => { m.beginPath(); m.roundRect(cx - hw - r, cy - r, 2 * (hw + r), 2 * r, r); };
  capsule(); m.fillStyle = '#CFE2F0'; m.fill();
  m.save(); capsule(); m.clip();
  const puffs = [[cx - hw + 2, cy + 1, 9], [cx - 4, cy - 2, 11], [cx + hw - 3, cy + 1, 9]] as const;
  for (const [x, y, pr] of puffs) {
    const g = m.createLinearGradient(0, y - pr, 0, y + pr);
    g.addColorStop(0, '#FFFFFF'); g.addColorStop(0.6, '#F4FAFF'); g.addColorStop(1, '#D6E7F3');
    m.fillStyle = g; m.beginPath(); m.arc(x, y, pr, 0, Math.PI * 2); m.fill();
  }
  m.fillStyle = 'rgba(140,172,200,0.4)'; m.fillRect(cx - hw - r, cy + r - 5, 2 * (hw + r), 5);
  // The spring: a gentle golden zigzag across its belly.
  m.strokeStyle = 'rgba(245,184,46,0.8)'; m.lineWidth = 1.4; m.lineJoin = 'round'; m.beginPath();
  for (let i = 0; i <= 8; i++) { const x = cx - hw + (i * 2 * hw) / 8, y = cy + 4 + (i % 2 ? -2 : 2); if (i) m.lineTo(x, y); else m.moveTo(x, y); }
  m.stroke();
  m.restore();
  // A bright rim along the lit top, and a soft outline on the capsule itself.
  m.strokeStyle = 'rgba(255,255,255,0.95)'; m.lineWidth = 1.5; m.lineCap = 'round';
  m.beginPath(); m.arc(cx - 4, cy - 2, 9, Math.PI * 1.15, Math.PI * 1.75); m.stroke();
  // A gold edge (the rainbow world's interactive gold), so a bounce cloud never reads as a backdrop cloud.
  capsule(); m.strokeStyle = 'rgba(190,140,30,0.85)'; m.lineWidth = 1.4; m.stroke();
}
/** Ticks a hit cloud squashes for, and how much wider it gets at most (×). */
const BCLOUD_SQUASH = 14;
const BCLOUD_WIDEN = 0.04;
/** Test hook (ink-expand-check's bounds proof): the bounce cloud's cell, painter and widest squash. */
export const INK_BCLOUD_ART = { w: BCLOUD_W, h: BCLOUD_H, paint: bounceCloud, widen: BCLOUD_WIDEN } as const;
function drawBounceClouds(c: CanvasRenderingContext2D, clouds: readonly InkCloud[], state: InkState): void {
  const age = state.tick - (state.cloudTick ?? -100);
  for (let i = 0; i < clouds.length; i++) {
    const cl = clouds[i]!;
    // A hit cloud squashes and springs back (flatter and a hair wider: 1 px a side at most); still under reduced motion.
    let sx = 1, sy = 1;
    if (i === state.cloudIdx && age >= 0 && age < BCLOUD_SQUASH && !reducedMotion()) {
      const k = Math.sin((age / BCLOUD_SQUASH) * Math.PI) * (1 - age / BCLOUD_SQUASH);
      sy = 1 - 0.3 * k; sx = 1 + BCLOUD_WIDEN * k;
    }
    if (sx === 1 && sy === 1) { stamp(c, 'bcloud', BCLOUD_W, BCLOUD_H, cl.x - BCLOUD_W / 2, cl.y - BCLOUD_H / 2, bounceCloud); continue; }
    c.save(); c.translate(cl.x, cl.y); c.scale(sx, sy);
    stamp(c, 'bcloud', BCLOUD_W, BCLOUD_H, -BCLOUD_W / 2, -BCLOUD_H / 2, bounceCloud);
    c.restore();
  }
}

/* ============ inkRev 10: wind zones, silver coins and the shamrock (art only) ============ */
/** A silver coin filling its pickup circle (radius INK_SILVER_R): a bright rim, a darker face and a shine. */
function silverCoin(m: CanvasRenderingContext2D): void {
  const r = INK_SILVER_R;
  const g = m.createLinearGradient(0, 0, 2 * r, 2 * r);
  g.addColorStop(0, '#FFFFFF'); g.addColorStop(0.45, '#D9E1E8'); g.addColorStop(1, '#8D9AA6');
  m.fillStyle = g; m.beginPath(); m.arc(r, r, r - 0.5, 0, Math.PI * 2); m.fill();
  m.strokeStyle = '#5E6B77'; m.lineWidth = 1; m.stroke();
  m.strokeStyle = 'rgba(94,107,119,0.55)'; m.beginPath(); m.arc(r, r, r - 2.6, 0, Math.PI * 2); m.stroke();
  m.fillStyle = 'rgba(255,255,255,0.95)'; m.beginPath(); m.arc(r - 1.8, r - 1.8, 1.2, 0, Math.PI * 2); m.fill();
}
/** The shamrock: three heart leaves and a stem inside its pickup circle (radius INK_SHAMROCK_R). */
function shamrock(m: CanvasRenderingContext2D): void {
  const r = INK_SHAMROCK_R, cx = r, cy = r;
  m.lineJoin = 'round';
  m.strokeStyle = '#1E6B34'; m.lineWidth = 1.6; m.lineCap = 'round';
  m.beginPath(); m.moveTo(cx, cy + 1); m.quadraticCurveTo(cx + 1.5, cy + r * 0.6, cx + 3, r * 2 - 1); m.stroke();
  for (let i = 0; i < 3; i++) {
    const a = -Math.PI / 2 + (i * 2 * Math.PI) / 3;
    const lx = cx + Math.cos(a) * r * 0.42, ly = cy + Math.sin(a) * r * 0.42;
    m.save(); m.translate(lx, ly); m.rotate(a + Math.PI / 2);
    const k = r * 0.52;
    m.beginPath(); m.moveTo(0, k * 0.75);
    m.bezierCurveTo(-k * 1.25, -k * 0.1, -k * 0.55, -k * 1.05, 0, -k * 0.35);
    m.bezierCurveTo(k * 0.55, -k * 1.05, k * 1.25, -k * 0.1, 0, k * 0.75);
    m.closePath();
    m.fillStyle = '#3BAE65'; m.fill(); m.strokeStyle = '#1E6B34'; m.lineWidth = 1; m.stroke();
    m.restore();
  }
  m.fillStyle = 'rgba(255,255,255,0.7)'; m.beginPath(); m.arc(cx - 2.2, cy - 3.6, 1.1, 0, Math.PI * 2); m.fill();
}
/** Test hook (ink-v14-check's bounds proof): the coin, the clover and a flock drawn at any size, as play draws them. */
export const INK_SIZED_ART = { coin: drawCoin, clover: drawClover, birds: drawBirds } as const;
/** Test hook (the x200 check's bounds proof): each pickup's cell side and painter. */
export const INK_PICKUP_ART = { silver: { w: INK_SILVER_R * 2, paint: silverCoin }, shamrock: { w: INK_SHAMROCK_R * 2, paint: shamrock } } as const;
/**
 * A wind zone: a soft band over exactly its rectangle, with streaks drifting the way it pushes (on the sim tick, so
 * a replay draws the same; still under reduced motion) and a chevron at its leading edge.
 */
function drawWind(c: CanvasRenderingContext2D, w: InkWind, tick: number): void {
  const wd = w.x1 - w.x0, ht = w.y1 - w.y0, dir = w.ax > 0 ? 1 : -1;
  c.save();
  c.beginPath(); c.rect(w.x0, w.y0, wd, ht); c.clip();
  c.fillStyle = 'rgba(255,255,255,0.16)'; c.fillRect(w.x0, w.y0, wd, ht);
  const speed = reducedMotion() ? 0 : 0.9 + Math.abs(w.ax) / 24;
  c.strokeStyle = 'rgba(255,255,255,0.7)'; c.lineWidth = 1.6; c.lineCap = 'round';
  const rows = Math.max(3, Math.floor(ht / 18));
  for (let i = 0; i < rows; i++) {
    const y = w.y0 + ((i + 0.5) * ht) / rows;
    const span = wd + 60;
    const off = ((tick * speed + i * 37) % span + span) % span;
    for (let k = -1; k <= 1; k++) {
      const x = dir > 0 ? w.x0 - 30 + off + k * (span / 2) : w.x1 + 30 - off - k * (span / 2);
      c.beginPath(); c.moveTo(x - dir * 22, y); c.lineTo(x, y); c.stroke();
    }
  }
  c.restore();
  // The edges: a dashed outline (inside the zone) and a chevron at the downwind edge.
  c.save(); c.strokeStyle = 'rgba(255,255,255,0.55)'; c.setLineDash([5, 5]); c.lineWidth = 1;
  c.strokeRect(w.x0 + 0.5, w.y0 + 0.5, wd - 1, ht - 1); c.setLineDash([]);
  const ex = dir > 0 ? w.x1 - 4 : w.x0 + 4, my = (w.y0 + w.y1) / 2;
  c.strokeStyle = 'rgba(255,255,255,0.85)'; c.lineWidth = 2; c.lineJoin = 'round';
  c.beginPath(); c.moveTo(ex - dir * 8, my - 8); c.lineTo(ex, my); c.lineTo(ex - dir * 8, my + 8); c.stroke();
  c.restore();
}
function drawPickups(c: CanvasRenderingContext2D, lvl: InkState['list'][number], state: InkState): void {
  const coins = lvl.silver ?? [];
  for (let i = 0; i < coins.length; i++) {
    if ((state.silverGot ?? 0) & (1 << i)) continue;
    const p = coins[i]!;
    stamp(c, 'silver', INK_SILVER_R * 2, INK_SILVER_R * 2, p.x - INK_SILVER_R, p.y - INK_SILVER_R, silverCoin);
  }
  const sh = lvl.shamrock;
  if (sh && !state.shamrockGot) drawClover(c, sh.x, sh.y, lvl.cloverR ?? INK_SHAMROCK_R);
}

function drawInkBridgeArtWorld(c:CanvasRenderingContext2D,state:InkState,size:CanvasSize, introDock: number):void {
  const lvl=state.list[Math.min(state.level,state.list.length-1)];if(!lvl)return;
  const H=inkWorldH(state);
  const scale=Math.min(size.width/INK_WORLD_W,size.height/H);
  const panorama=ribbonRev(state.rev) && !!c.canvas?.closest?.("[data-arcade-play]");
  c.save();
  if (introDock && ribbonRev(state.rev)) {
    inkArenaScene(c, { worldW: INK_WORLD_W, worldH: H, left: 0, right: size.width,
      top: 0, bottom: H + introDock, scale }, inkSceneGround(state), H, inkSunset(state));
  } else if(panorama)c.clearRect(0,0,size.width,size.height);
  else{c.fillStyle=SKY;c.fillRect(0,0,size.width,size.height);}
  c.translate((size.width-INK_WORLD_W*scale)/2,(size.height-H*scale)/2);c.scale(scale,scale);
  sunsetNow = inkSunset(state);
  const sky=inkSkyWorld(state.rev);
  if(!introDock && !panorama && sky)stamp(c,`sky-${sunsetNow>.5}`,INK_WORLD_W,H,0,0,m=>skyBackdrop(m,INK_WORLD_W,H,sunsetNow));
  else if(!sky)drawInkBackdrop(c,H);
  // Background only, below the pot opening and every level block; touchable art paints above it.
  const bx=inkBucketX(lvl,state.tick), base=lvl.bucketY+(sky?skyPotDepth(lvl.potW??INK_BUCKET_W):INK_BUCKET_H);
  if(!sky) drawInkGround(c,base,bx,H);
  const lx=Math.min(INK_WORLD_W-24,Math.max(2,bx+40));
  // Captain Joulz stands just clear of the pot (Joe, 15 Nov: about 70 px tall), on its right, or on its left where the
  // pot is near the right edge; the old figure keeps its place.
  const captainHeight = sky ? ((lvl.potW ?? 0) > 90 ? 110 : 92) : INK_CAPTAIN_H;
  const potHalfW=(lvl.potW??INK_BUCKET_W)/2,capW=sky?Math.ceil(captainHeight/2):INK_CAPTAIN_H*0.5,capRight=bx+potHalfW+6+capW/2<=INK_WORLD_W-capW/2-2;
  const capX=capRight?bx+potHalfW+6+capW/2:bx-potHalfW-6-capW/2;
  // Polish A2: his soft shadow on the grass.
  if(sky){const w=Math.max(180,potHalfW*2+102);island(c,Math.max(w/2,Math.min(INK_WORLD_W-w/2,(bx+capX)/2)),base+5,w);}
  const shadowX=strategyImage("inkbridge-captain-ready")?capX:lx+11,shadowR=strategyImage("inkbridge-captain-ready")?17:11;
  c.fillStyle='rgba(20,60,25,0.28)';c.beginPath();c.ellipse(shadowX,base+2.5,shadowR,3,0,0,Math.PI*2);c.fill();
  // The Strategy overhaul (stage 2, Joe: Captain Joulz by the pot): the 3D Captain (PR #423's model, rendered by
  // strategy_art.py) waits by the pot and cheers, arms up, for 1.25 s after the coin lands in it; display only, every
  // revision. The old figure is drawn only until his images have loaded (and in checks, where there is no Image).
  const cheering=(sky && state.levels===state.list.length)||state.flashKind===1&&state.tick-state.flashTick>=0&&state.tick-state.flashTick<INK_CAPTAIN_CHEER_TICKS;
  const captain=strategyImage(cheering?"inkbridge-captain-win":"inkbridge-captain-ready");
  if(captain){const h=captainHeight,w=h*captain.naturalWidth/captain.naturalHeight;c.save();if(sky && !reducedMotion() && (state.flashKind===2 && state.tick-state.flashTick<35 || state.ended && state.levels<state.list.length)){
    c.translate(capX,base);c.rotate(capRight?-.22:.22);c.translate(-capX,-base);
  }if(!capRight){c.translate(capX*2,0);c.scale(-1,1);}const jump=sky&&cheering&&!reducedMotion()?Math.abs(Math.sin((state.ended?finishPlaqueAge(c,state.endedTick,"inkbridge")/140:state.tick/8)))*12:0;
  c.drawImage(captain,capX-w/2,base+2-h-jump,w,h);c.restore();}
  else stamp(c,"leprechaun",22,30,lx,base-27,leprechaun);
  if(sky){
    c.save();if(ribbonRev(state.rev))c.translate(0,27);
    const brass=c.createLinearGradient(lvl.spoutX-18,0,lvl.spoutX+18,0);
    brass.addColorStop(0,"#8A6420");brass.addColorStop(.45,"#F2C75C");brass.addColorStop(1,"#855412");
    c.fillStyle=brass;c.fillRect(lvl.spoutX-16,16,32,19);c.fillRect(lvl.spoutX-20,32,40,8);c.restore();
  }else countryStamp(c,'inkcloud',48,26,lvl.spoutX-24,19,inkCloud);
  // The Strategy overhaul, stage 2 (display only; the kit's variants, strategyFx.ts): memory of this drop for the coin's
  // wobble on release, the birds it passes close to, and a miss falling away.
  const fxm=fxMemory(c,"ink-strategy",state.tick,()=>({tick:-1,dropping:0,release:-1000,passes:new Map<string,number>()}));
  if(state.tick!==fxm.tick){ if(state.dropping&&!fxm.dropping)fxm.release=state.tick; fxm.dropping=state.dropping?1:0; fxm.tick=state.tick; }
  const birdFx=strategyFx("nearMiss");
  for(const b of lvl.blocks) {
    if(b.h){
      const bh=inkBlockH(b);
      // Stage 3 (Expert): a swaying bird drawn where it is on this tick (its box exactly; the effect keyed by its place).
      const dx=inkBirdDx(lvl,b,state.tick);
      drawBirds(c,dx?{...b,x0:b.x0+dx,x1:b.x1+dx}:b,bh,state.tick,birdFx==="reduced"?undefined:(i,cx,cy,w)=>{
        const key=`${b.x0},${b.y},${i}`;
        if(state.dropping&&Math.hypot(state.ball.x/FP-cx,state.ball.y/FP-cy)<w/2+26)fxm.passes.set(key,state.tick);
        const at=fxm.passes.get(key);const age=at===undefined?99:state.tick-at;
        return age<40?(1-age/40)*fxAmount(birdFx):0;
      },inkSkyWorld(state.rev));
      continue;
    }
    // Fully fill all 4px of every hazard, never an inset silhouette.
    c.fillStyle=RED;c.fillRect(b.x0,b.y,b.x1-b.x0,INK_BLOCK_H);
    c.fillStyle=RED_EDGE;c.fillRect(b.x0,b.y+INK_BLOCK_H-1,b.x1-b.x0,1);
  }
  // inkRev 10: this level's wind zone (behind everything it pushes) and bounce clouds (drawn to their capsules).
  if(lvl.wind)drawWind(c,lvl.wind,state.tick);
  if(lvl.clouds)drawBounceClouds(c,lvl.clouds,state);
  if(sky)skyPot(c,bx,lvl.bucketY,lvl.potW??INK_BUCKET_W);
  else drawPot(c,inkBucketX(lvl,state.tick),lvl.bucketY,state.flashKind===1&&state.tick-state.flashTick<20,lvl.potW??INK_BUCKET_W);
  // The Strategy overhaul, stage 2 (display only): a potted coin sends a small burst of rainbow coins up out of the pot
  // for half a second (fixed arcs, the same every time), then they fall back in.
  if(state.flashKind===1&&state.tick-state.flashTick>=0&&state.tick-state.flashTick<30&&!reducedMotion()&&!arcadeReducedEffects()){
    const age=state.tick-state.flashTick,px=inkBucketX(lvl,state.tick),py=lvl.bucketY+4;
    const hues=['#FF5A5A','#FFB23E','#FFE14D','#5BD66B','#4DA6FF','#9C6BFF'];
    for(let i=0;i<6;i++){
      const vx=(i-2.5)*0.9,vy=-3.4-(i%3)*0.5,x=px+vx*age,y=py+vy*age+0.16*age*age;
      if(y>py+2)continue;
      c.globalAlpha=Math.max(0,1-age/30);c.fillStyle=hues[i]!;c.beginPath();c.arc(x,y,3,0,Math.PI*2);c.fill();
      c.fillStyle='rgba(255,255,255,0.7)';c.beginPath();c.arc(x-0.9,y-0.9,1,0,Math.PI*2);c.fill();
    }
    c.globalAlpha=1;
  }
  // Rev 4: this level's gold star, until the coin in flight touches it (then it rides as a glow).
  if(lvl.star){ if(!state.starGot) stamp(c,'star',INK_STAR_R*2,INK_STAR_R*2,lvl.star.x-INK_STAR_R,lvl.star.y-INK_STAR_R,goldStar); else { c.save();c.globalAlpha=0.5;c.strokeStyle=GOLD;c.lineWidth=2;c.beginPath();c.arc(state.ball.x/FP,state.ball.y/FP,BALL_R+4,0,Math.PI*2);c.stroke();c.restore(); } }
  // inkRev 10: silver coins and the shamrock, until the coin in flight takes them.
  drawPickups(c,lvl,state);
  if(inkFlexRev(state.rev)){drawInkAnchors(c,lvl,state);if(!state.dropping&&!state.ended)drawInkGive(c,state);}
  drawBridge(c,state);
  if(state.dropping) {
    const trail=state.positions.slice(-5);c.strokeStyle=GOLD;c.lineWidth=2;c.lineCap='round';
    for(let i=1;i<trail.length;i++){const a=trail[i-1],b=trail[i];if(!a||!b)continue;c.globalAlpha=i/trail.length*0.35;c.beginPath();c.moveTo(a.x/FP,a.y/FP);c.lineTo(b.x/FP,b.y/FP);c.stroke();}c.globalAlpha=1;
  }
  const ballR=lvl.ballR??BALL_R;
  if(!sky || !state.ended){
  drawGlow(c,'gold','255,214,80',state.ball.x/FP,state.ball.y/FP,ballR*2.4,ballR*2.4,0.7);
  {
    const bx0=state.ball.x/FP,by0=state.ball.y/FP,coinFx=strategyFx("drop"),amt=fxAmount(coinFx),age=state.tick-fxm.release;
    // A miss: once the coin is below the pot's rim and still falling, pale speed lines over it as it falls away.
    const falling=state.dropping&&by0>lvl.bucketY+INK_BUCKET_H+8;
    if(falling&&amt){c.strokeStyle='rgba(255,255,255,0.45)';c.lineWidth=1.5;c.lineCap='round';for(const dx of [-ballR*0.6,0,ballR*0.6]){c.beginPath();c.moveTo(bx0+dx,by0-ballR-4);c.lineTo(bx0+dx,by0-ballR-4-10*amt);c.stroke();}}
    // On release the coin wobbles on its edge for a moment (turned about its centre: what collides is unchanged).
    const wob=state.dropping&&age>=0&&age<14?Math.sin(age*1.5)*0.35*amt*(1-age/14):falling?state.tick*0.25*amt:0;
    if(wob){c.save();c.translate(bx0,by0);c.rotate(wob);c.translate(-bx0,-by0);drawCoin(c,bx0,by0,ballR);c.restore();}
    else drawCoin(c,bx0,by0,ballR);
  }
  }
  // Live levels while dropping: faded, non-solid draft strokes (clipped off any birds) and a
  // no-draw ring where the next draft point would be rejected.
  if (inkLiveNow(state)&&state.dropping) {
    c.save();c.beginPath();c.rect(0,0,INK_WORLD_W,H);
    for(const b of lvl.blocks) if(b.h) c.rect(b.x0+inkBirdDx(lvl,b,state.tick),b.y,b.x1-b.x0,inkBlockH(b));
    c.clip('evenodd');
    c.strokeStyle=GOLD;c.lineCap='round';c.setLineDash([6,6]);c.globalAlpha=0.35;c.lineWidth=4;
    for(const seg of state.draftSegs){c.beginPath();c.moveTo(seg.x0,seg.y0);c.lineTo(seg.x1,seg.y1);c.stroke();}
    c.setLineDash([]);c.globalAlpha=1;c.restore();
    c.save();c.strokeStyle='rgba(255,255,255,0.55)';c.setLineDash([3,4]);c.lineWidth=1.5;
    c.beginPath();c.arc(state.ball.x/FP,state.ball.y/FP,inkNoDrawZone(state),0,Math.PI*2);c.stroke();
    c.setLineDash([]);c.restore();
  }
  const caughtLevel=state.list[Math.max(0,state.level-1)]??lvl;
  successFrame(c,{id:'inkbridge',tick:state.tick,count:state.levels,misses:state.fails,eventTick:state.flashKind===1?state.flashTick:0,colour:GOLD,width:INK_WORLD_W,height:H,point:{x:inkBucketX(caughtLevel,state.flashTick),y:caughtLevel.bucketY,shape:'spark'}});
  const age=state.tick-state.flashTick;
  if(sky && !state.ended && state.flashKind===2 && state.failedBall && age<36 && !reducedMotion() && !inkFailedOnBlock(state)){
    skyMiss(c,bx,lvl.bucketY,ballR,progress(age/36));
  }else if(state.flashKind===2&&state.failedBall&&age<20) {
    c.globalAlpha=1-age/20;drawCoin(c,state.failedBall.x/FP,state.failedBall.y/FP,ballR);
    if(inkFailedOnBlock(state)){c.fillStyle=RED;c.globalAlpha=(1-age/20)*0.7;c.beginPath();c.arc(state.failedBall.x/FP,state.failedBall.y/FP,ballR,0,Math.PI*2);c.fill();}c.globalAlpha=1;
  }
  drawInkHud(c,state,lvl);
  c.restore();
}
/**
 * The HUD (3 Nov 2026, Joe's audit; display only, every revision): the shared HUD pills, "Level 3 / 10" top left as the
 * main count, then the ink this level has taken against its par ("Ink 18 · par 54", red over par; inkRev 13 and 14) or
 * the misses (older revisions, three end the run), and the ink left as a rainbow bar emptying from the left. A second row
 * only on live levels: LIVE, and LINE LIMIT once the first line reaches its cap.
 */
function drawInkHud(c: CanvasRenderingContext2D, state: InkState, lvl: InkState['list'][number]): void {
  const X = 6, Y = 6, budget = inkBudgetNow(state);
  const remaining = Math.max(0, Math.min(1, state.ink / (budget * FP)));
  const levelValue = `${Math.min(state.level + 1, state.list.length)} / ${state.list.length}`;
  if(inkSkyWorld(state.rev)){
    const par=lvl.inkPar??budget;
    const used=Math.ceil((budget*FP-state.ink)/FP);
    const gold=used>0 && used<=par && (!state.penDown||state.dropping);
    const width=drawHudPill(c,6,2,"Level",levelValue,{h:30});
    if(!hudInWorld()){noteHud({label:"Ink",value:inkInkText(used,par)});return;}
    const x=width+12,left=x+40,w=390-left-57,mark=left+w*par/budget;
    c.save();c.fillStyle="rgba(16,21,35,.91)";c.strokeStyle=gold?GOLD:"rgba(255,255,255,.18)";
    c.beginPath();c.roundRect(x,2,384-x,32,16);c.fill();c.stroke();
    c.textAlign="left";c.fillStyle="#CFD6E4";c.font="600 13px Archivo,sans-serif";c.fillText("Ink",x+11,22);
    c.fillStyle="#354057";c.beginPath();c.roundRect(left,8,w,9,5);c.fill();
    c.save();c.clip();
    c.fillStyle=gold?GOLD:rainbow(c,left,8,left+w,8,0,w);
    c.fillRect(left,8,w*Math.min(used,par)/budget,9);
    if(used>par){c.fillStyle=RED;c.fillRect(mark,8,w*(used-par)/budget,9);}
    c.restore();
    c.fillStyle="#fff";c.fillRect(mark-1,5,2,15);c.textAlign="center";c.font="800 12px Archivo,sans-serif";
    c.fillText("PAR",Math.max(left+12,Math.min(left+w-12,mark)),31);
    c.fillStyle=gold?GOLD:"#fff";c.font="800 15px Archivo,sans-serif";c.fillText(String(used),360,23);
    if(!state.ended && inkLiveNow(state)){
      const capped=!state.dropping&&state.preInkUsed>=(INK_LIVE_PRE_CAP-2)*FP;
      drawHudPill(c,lvl.spoutX<195?330:55,40,"",capped?"Line limit":"LIVE",{align:"center",alert:capped});
      if(!state.dropping)c.fillRect(left+w*INK_LIVE_PRE_CAP/budget,7,2,12);
    }
    c.restore();return;
  }
  const levelW = hudPillWidth(c, 'Level', levelValue);
  successHud(c, 'inkbridge', state.tick, X + levelW / 2, Y + HUD_PILL_H / 2, () => drawHudPill(c, X, Y, 'Level', levelValue));
  let x = X + levelW + HUD_PILL_GAP;
  const par = inkClover(state.rev) ? lvl.inkPar : undefined;
  if (par !== undefined) {
    const used = Math.max(0, Math.ceil((budget * FP - state.ink) / FP));
    x += drawHudPill(c, x, Y, 'Ink', inkInkText(used, par), { alert: used > par }) + HUD_PILL_GAP;
  } else {
    x += drawHudPill(c, x, Y, 'Misses', `${state.fails} / ${INK_FAILS}`, { alert: state.fails > 0 && state.fails >= INK_FAILS - 1 }) + HUD_PILL_GAP;
  }
  // The ink left: a pill-shaped track to the world's right edge, the rainbow emptying from the left (clipped, not rescaled).
  const right = INK_WORLD_W - X, TW = Math.max(56, Math.min(120, right - x)), tx = right - TW, h = HUD_PILL_H;
  c.save();
  c.fillStyle = 'rgba(6,8,16,0.72)'; c.beginPath(); c.roundRect(tx, Y, TW, h, h / 2); c.fill();
  c.strokeStyle = 'rgba(255,255,255,0.16)'; c.lineWidth = 1; c.stroke();
  c.font = `700 ${Math.round(h * 0.43)}px 'Archivo', system-ui, sans-serif`; c.fillStyle = 'rgba(235,238,248,0.72)'; c.textBaseline = 'middle'; c.textAlign = 'left';
  c.fillText('Left', tx + 10, Y + h / 2 + 0.5);
  const MX = tx + 10 + Math.ceil(c.measureText('Left').width) + 6, MW = Math.max(16, tx + TW - 10 - MX), MY = Y + h / 2 - 4;
  c.fillStyle = 'rgba(255,255,255,0.18)'; c.beginPath(); c.roundRect(MX, MY, MW, 8, 4); c.fill();
  c.beginPath(); c.rect(MX + MW * (1 - remaining), MY, MW * remaining, 8); c.clip();
  const meter = sprite('meter', 100, 8, (m) => { m.fillStyle = rainbow(m, 0, 0, 100, 0, 0, 100); m.fillRect(0, 0, 100, 8); });
  if (meter) c.drawImage(meter, MX, MY, MW, 8);
  c.restore();
  // Live levels before release: mark how far the capped first line can drain the meter, and flag the cap once reached.
  const live = inkLiveNow(state);
  const Y2 = Y + h + HUD_PILL_GAP;
  if (live) drawHudPill(c, X, Y2, '', 'LIVE', { gold: true });
  if (live && !state.dropping) {
    const mx = MX + MW * Math.min(1, INK_LIVE_PRE_CAP / budget);
    c.fillStyle = '#FFFFFF'; c.fillRect(mx - 1, MY - 3, 2, 14);
    if (state.preInkUsed >= (INK_LIVE_PRE_CAP - 2) * FP) {
      const pulse = 0.55 + 0.45 * Math.sin(state.tick / 3);
      c.save(); c.globalAlpha = pulse; c.strokeStyle = RED; c.lineWidth = 2; c.beginPath(); c.roundRect(tx - 1, Y - 1, TW + 2, h + 2, h / 2 + 1); c.stroke();
      const last = state.segs[state.segs.length - 1];
      if (last) { c.beginPath(); c.arc(last.x1, last.y1, 7, 0, Math.PI * 2); c.stroke(); }
      c.restore();
      drawHudPill(c, right, Y2, '', 'Line limit', { align: 'right', alert: true });
    }
  }
}
/** The ink readout's value: the ink this level has taken, then its par ("18 · par 54"). */
export function inkInkText(used: number, par: number): string {
  return `${used} · par ${par}`;
}
/** Fixed intro art shares the same sprites; no gameplay inputs or demo log changes. */
export function drawInkRainbowExample(c:CanvasRenderingContext2D):void {
  c.fillStyle=SKY;c.fillRect(0,0,168,130);
  c.fillStyle=GRASS;c.beginPath();c.moveTo(0,130);c.quadraticCurveTo(90,130,118,122);c.lineTo(150,122);c.lineTo(168,127);c.lineTo(168,130);c.lineTo(0,130);c.fill();
  c.save();c.translate(30,0);c.scale(0.75,0.75);countryStamp(c,'cloud',48,26,0,0,cloud);c.restore();
  stamp(c,'coin',14,14,41,16,coin);
  drawBirds(c,{x0:30,x1:70,y:56},5,0);
  c.strokeStyle=rainbow(c,36,34,132,94,0,113);c.lineCap='round';c.lineWidth=3;c.beginPath();c.moveTo(36,34);c.lineTo(132,94);c.stroke();
  c.save();c.translate(134,104);c.scale(0.5,0.5);drawPot(c,0,0,false);c.restore();
  // A bounce cloud and a clover (inkRev 13: the ink stars are gone), two of the optional bonuses.
  c.save();c.translate(18,96);c.scale(0.6,0.6);stamp(c,'bcloud',BCLOUD_W,BCLOUD_H,-BCLOUD_W/2,-BCLOUD_H/2,bounceCloud);c.restore();
  c.save();c.translate(96,40);c.scale(0.8,0.8);stamp(c,'shamrock',INK_SHAMROCK_R*2,INK_SHAMROCK_R*2,-INK_SHAMROCK_R,-INK_SHAMROCK_R,shamrock);c.restore();
}
export const inkBridgeArtGame={...inkBridgeGame,draw:drawInkBridgeArt};
export const inkBridgeArtGameFor=(rev?:number|null,level?:unknown)=>({...inkBridgeGameFor(rev,level),draw:drawInkBridgeArt});

/**
 * Arena scene (15 Oct 2026, display only; arenaScene.renderer.ts): more grass and hillside
 * below the ground, out to the arena box's edges (and, beside the world on a narrower
 * phone, the same sky, far hills and ground at this level's ground line, `groundY`). Grass,
 * clover and a few flowers only: no pot, coin, birds, blocks or rainbow, and nothing moves.
 */
export function inkArenaScene(ctx: CanvasRenderingContext2D, view: ArenaSceneView, groundY: number, H = INK_WORLD_H, sunset = 0): void {
  if(H===INK_SKY_H){
    ctx.save();ctx.translate(view.left,0);
    skyBackdrop(ctx,view.right-view.left,H,sunset,view.bottom);
    cloudBank(ctx,view.right-view.left,H,sunset>.5);
    ctx.restore();return;
  }
  const dy = H - INK_WORLD_H;
  for (const side of sceneSides(view)) {
    const left = side.x < 0;
    sceneFill(ctx, side, 0, H, INK_SKY_STOPS);
    // inkRev 15: the same sunset wash as the world's sky, so the sides meet it with no seam.
    inkSunsetWash(ctx, side.x, side.y, side.w, Math.min(side.h, H - side.y), H, sunset);
    ctx.fillStyle = 'rgba(132,186,196,0.55)';
    ctx.fillRect(side.x, (left ? 548 : 528) + dy, side.w, H);
    ctx.fillStyle = 'rgba(146,206,128,0.8)';
    ctx.fillRect(side.x, (left ? 578 : 570) + dy, side.w, H);
    const ground = { x: side.x, y: groundY, w: side.w, h: H - groundY };
    if (ground.h > 0) {
      sceneFill(ctx, ground, groundY - 12, H, [[0, '#78C957'], [0.35, GRASS], [1, '#3C8A36']]);
      ctx.fillStyle = '#B4E88A';
      ctx.fillRect(side.x, groundY - 1.5, side.w, 3);
    }
  }
  const below = sceneBelow(view);
  if (!below) return;
  sceneFill(ctx, below, H, view.bottom, [[0, '#3C8A36'], [Math.min(1, 150 / below.h), '#347C30'], [1, '#2B6A2A']]);
  // Hillside: soft rolling folds in the turf, lighter on their upper edge.
  ctx.save();
  for (let k = 0, y = H + 34; y < view.bottom - 10; k++, y += 46 + (k % 3) * 10) {
    const lift = 10 + (k % 2) * 6;
    ctx.fillStyle = k % 2 ? 'rgba(20,70,25,0.16)' : 'rgba(170,230,120,0.08)';
    ctx.beginPath();
    ctx.moveTo(below.x, y + lift);
    ctx.quadraticCurveTo(below.x + below.w * (0.3 + (k % 3) * 0.15), y - lift, below.x + below.w, y + lift * 0.4);
    ctx.lineTo(below.x + below.w, y + 40);
    ctx.lineTo(below.x, y + 40);
    ctx.closePath();
    ctx.fill();
  }
  // Clover clumps, then blades in the world's two tones.
  const clumps = Math.round((below.w * below.h) / 2200);
  for (let i = 0; i < clumps; i++) {
    const h = artHash(i, 517);
    const x = below.x + (h % 10007) / 10007 * below.w, y = below.y + 6 + ((h >>> 14) % 9973) / 9973 * Math.max(0, below.h - 8);
    ctx.fillStyle = i % 2 ? 'rgba(40,110,45,0.16)' : 'rgba(170,230,120,0.12)';
    ctx.beginPath(); ctx.ellipse(x, y, 10 + (i % 4) * 3, 3 + (i % 3), 0, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
  sceneBlades(ctx, below, 0x1b1d, ['rgba(220,255,170,0.2)', 'rgba(28,90,38,0.26)', 'rgba(70,150,60,0.22)'], 45, 6);
  const petals = ['#FFFFFF', '#FFE45C', '#FF9EC4', '#C9B6FF'];
  const flowers = Math.round((below.w * below.h) / 3600);
  for (let i = 0; i < flowers; i++) {
    const h = artHash(i, 523);
    const x = below.x + 6 + (h % 10007) / 10007 * (below.w - 12), y = below.y + 10 + ((h >>> 14) % 9973) / 9973 * Math.max(0, below.h - 16), r = 1.3 + (i % 3) * 0.3;
    ctx.fillStyle = petals[i % petals.length]!;
    for (let k = 0; k < 4; k++) { ctx.beginPath(); ctx.arc(x + Math.cos(k * Math.PI / 2) * r, y + Math.sin(k * Math.PI / 2) * r, r * 0.8, 0, Math.PI * 2); ctx.fill(); }
    ctx.fillStyle = '#F3B33D'; ctx.beginPath(); ctx.arc(x, y, r * 0.6, 0, Math.PI * 2); ctx.fill();
  }
}

/** The world's ground line at its left and right edges for the current level (the scene meets it). */
export function inkSceneGround(state: InkState): number {
  const lvl = state.list[Math.min(state.level, state.list.length - 1)];
  return lvl ? lvl.bucketY + INK_BUCKET_H + 12 : inkWorldH(state);
}
