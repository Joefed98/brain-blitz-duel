// Adapted from the signed gallery’s assets/kit.js. Coordinates are logical
// units. Only distances between objects respond to changes in portrait height.
import { withRetroTextFloor } from "./retro.renderer";
import { arcadeReducedEffects } from "../fx/lowEnd";
type Ctx = CanvasRenderingContext2D;

export function portrait(
  c: Ctx,
  size: { width: number; height: number },
  width: number,
  paint: (height: number) => void,
) {
  const scale = size.width / width;
  const height = size.height / scale;
  c.save();
  c.scale(scale, scale);
  c.beginPath();
  c.rect(0, 0, width, height);
  c.clip();
  withRetroTextFloor(width, height, () => paint(height));
  c.restore();
}

export function light(c: Ctx, col: string, blur: number) {
  if (!arcadeReducedEffects()) {
    c.shadowColor = col;
    c.shadowBlur = blur;
  }
}
export function unlight(c: Ctx) {
  c.shadowBlur = 0;
}
export function pool(c: Ctx, x: number, y: number, r: number, col: string) {
  const g = c.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, col);
  g.addColorStop(1, "rgba(0,0,0,0)");
  c.fillStyle = g;
  c.fillRect(x - r, y - r, 2 * r, 2 * r);
}
export function rng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let x = s;
    x = Math.imul(x ^ (x >>> 15), x | 1);
    x ^= x + Math.imul(x ^ (x >>> 7), x | 61);
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
  };
}
export const spectrum = [
  "#FFE48A",
  "#FFC93D",
  "#FF9A3D",
  "#FF6B5C",
  "#FF4FA0",
  "#E14FD8",
  "#B26BFF",
  "#8E6BFF",
  "#7468E8",
  "#5E5ACF",
  "#4C4BB5",
];
export function shatter(
  ctx: Ctx,
  x: number,
  y: number,
  k: number,
  cols: readonly string[] = spectrum,
) {
  if (k < 0 || k >= 1) return;
  const r = rng(3);
  ctx.save();
  for (let i = 0; i < 38; i++) {
    const a = r() * Math.PI * 2,
      sp = 195 * (0.4 + r() * 0.8);
    ctx.globalAlpha = 1 - k;
    ctx.fillStyle = cols[i % cols.length]!;
    ctx.save();
    ctx.translate(x + Math.cos(a) * sp * k, y + Math.sin(a) * sp * k + 160 * k * k);
    ctx.rotate(k * 8 + i);
    ctx.fillRect(-4, -2, 8 + (i % 3) * 3, 4);
    ctx.restore();
  }
  ctx.restore();
}
export function nova(c: Ctx, w: number, h: number, x: number, y: number, k: number) {
  if (k < 0 || k >= 1) return;
  c.save();
  c.fillStyle = "#FFF1B8";
  c.globalAlpha = 0.58 * Math.max(0, 1 - 2.6 * k);
  c.fillRect(0, 0, w, h);
  c.globalAlpha = 1 - k;
  pool(c, x, y, 145, "rgba(255,181,32,.62)");
  shatter(c, x, y, k, ["#FFD45A", "#FFF1B8", "#FFFFFF", "#F2782F"]);
  for (let i = 0; i < 3; i++) {
    const a = k - i * 0.17;
    if (a < 0) continue;
    light(c, "#FFD45A", 14);
    c.strokeStyle = "#FFD45A";
    c.lineWidth = 5 - 4 * a;
    c.globalAlpha = 1 - a;
    c.beginPath();
    c.arc(x, y, 20 + a * 176, 0, 2 * Math.PI);
    c.stroke();
  }
  c.restore();
}

// Reuse the slot's background canvas in the bottom inset. Capture its transform
// on resize and paint only the exposed strip on the same frame as the world.
export function sceneFoot<T>(paint:(c:Ctx,s:T,height:number,bottom:number)=>void) {
  let layer: {ctx:Ctx; matrix:DOMMatrix; bottom:number; width:number} | undefined;
  return {
    attach(ctx:Ctx, view:import("./arenaScene.renderer").ArenaSceneView) {
      layer={ctx,matrix:ctx.getTransform(),bottom:view.bottom,width:view.worldW};
    },
    draw(state:T,size:{width:number;height:number}){
      if(!layer)return;
      const {ctx,matrix,bottom,width}=layer;
      const height=size.height*width/size.width;
      if(bottom<=height)return;
      ctx.save();
      ctx.setTransform(matrix);
      ctx.beginPath();
      ctx.rect(0,height-.5,width,bottom-height+1);
      ctx.clip();
      paint(ctx,state,height,bottom);
      ctx.restore();
    }
  };
}
