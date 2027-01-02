// Sprite artwork adapted from the signed gallery, 09 (6bcf68e7).
import {
  verticalCamera,
  type C,
  charge,
  glow,
  noGlow,
  rr,
  clock,
  chip,
  pips,
  space,
  sparks,
  finish,
  label,
} from "./retroOrbit.renderer";
import { artCanvas, artContext, type ArtCanvas } from "./cache.renderer";
import {
  type WavState,
  wavShapeBox,
  wavBossW,
  wavCannonX,
  wavCoreOpen,
  wavDiverCentre,
  wavShipY,
  wavLivesOf,
  WAV_V14_CHARGE_TICKS,
  WAV_ARMOUR_CODE,
  WAV_BOSS_Y,
} from "./wavefront";
import {
  ATK_BARRICADE,
  ATK_VOLLEY,
  fleetBody,
  fleetBossH,
  fleetHalf,
  fleetGift,
  fleetPartOpen,
  FLEET_SHIP_Y,
  FLEET_WORLD_H,
  LEAD_ARMOUR,
  LEAD_SHIELD,
  PART_CORE,
  PART_GENERATOR,
} from "./wavefrontFleet";
import { FLEET_TUNING } from "./wavefrontFleetTuning";

type Sprite = { c: ArtCanvas | null; w: number; h: number; paint: (c: C) => void };

const sprites: Record<string, Sprite> = {};
function sprite(key: string, w: number, h: number, P: number, paint: (c: C) => void) {
  if (sprites[key]) return sprites[key]!;
  const c = artCanvas(Math.ceil(w / P), Math.ceil(h / P));
  const x = c && (artContext(c) as C | null);
  if (!c || !x) return { c: null, w, h, paint };
  x.scale(1 / P, 1 / P);
  x.translate(w / 2, h / 2);
  paint(x);
  x.shadowBlur = 0;
  const d = x.getImageData(0, 0, c.width, c.height);
  for (let i = 3; i < d.data.length; i += 4) d.data[i] = d.data[i]! < 110 ? 0 : 255;
  x.putImageData(d, 0, 0);
  return (sprites[key] = { c, w, h, paint });
}
function blit(ctx: C, spr: Sprite, x: number, y: number, col: string, blur: number) {
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  if (col) glow(ctx, col, blur);
  if (!spr.c) {
    ctx.translate(x, y);
    spr.paint(ctx);
    ctx.restore();
    return;
  }
  ctx.drawImage(spr.c, Math.round(x - spr.w / 2), Math.round(y - spr.h / 2), spr.w, spr.h);
  ctx.restore();
}
const px = (ctx: C, x: number, y: number, w: number, h: number, col: string) => {
  ctx.fillStyle = col;
  ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
};

// Today's ships, lit. The fighter: gunmetal-and-orange swept wings, twin cannons, a glowing core (cyan, or green on
// the carrier). The gunship: an orange-gridded crate with a gold window and three cannons.
function enemyBody(ctx: C, kind: number, flash: boolean, armour: number) {
  const W0 = flash ? "#FFFFFF" : null;
  if (kind === 2) {
    const g = ctx.createLinearGradient(0, -14, 0, 14);
    g.addColorStop(0, W0 || "#F7A05A");
    g.addColorStop(1, W0 || "#9A3E14");
    ctx.fillStyle = g;
    rr(ctx, -17, -14, 34, 28, 3);
    ctx.fill();
    ctx.strokeStyle = "rgba(60,20,0,0.95)";
    ctx.lineWidth = 2.6;
    for (const gx of [-6, 6]) {
      ctx.beginPath();
      ctx.moveTo(gx, -13);
      ctx.lineTo(gx, 13);
      ctx.stroke();
    }
    for (const gy of [-4, 5]) {
      ctx.beginPath();
      ctx.moveTo(-16, gy);
      ctx.lineTo(16, gy);
      ctx.stroke();
    }
    ctx.fillStyle = "rgba(255,230,190,0.75)";
    ctx.fillRect(-15, -13, 30, 3);
    ctx.fillStyle = "#3A1606";
    for (const cx of [-10, 0, 10]) ctx.fillRect(cx - 2, -20, 4, 7);
    ctx.fillStyle = "#FFD45A";
    ctx.fillRect(-4, 6, 8, 5);
    if (armour || kind === 2) {
      for (let i = 0; i < 3; i++) {
        ctx.fillStyle = i < armour ? "#FFE9A0" : "#4A3A20";
        ctx.fillRect(-12 + i * 8.5, 16, 6, 3.5);
      }
    }
  } else {
    ctx.fillStyle = W0 || "#5F6678";
    ctx.beginPath();
    ctx.moveTo(0, -10);
    ctx.lineTo(20, 4);
    ctx.lineTo(20, 10);
    ctx.lineTo(6, 6);
    ctx.lineTo(0, 16);
    ctx.lineTo(-6, 6);
    ctx.lineTo(-20, 10);
    ctx.lineTo(-20, 4);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = W0 || "#F2A23A";
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.fillStyle = "rgba(255,255,255,0.45)";
    ctx.beginPath();
    ctx.moveTo(0, -9);
    ctx.lineTo(17, 4);
    ctx.lineTo(0, 1);
    ctx.lineTo(-17, 4);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#3A3F4E";
    ctx.fillRect(-10, -17, 4, 11);
    ctx.fillRect(6, -17, 4, 11);
    ctx.fillStyle = W0 || "#C9CEDA";
    rr(ctx, -5, -12, 10, 24, 2);
    ctx.fill();
    const core = kind === 1 ? "#5CFF7A" : "#3EE6FF";
    ctx.fillStyle = core;
    ctx.beginPath();
    ctx.moveTo(0, -4);
    ctx.lineTo(6, 3);
    ctx.lineTo(0, 10);
    ctx.lineTo(-6, 3);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#FFFFFF";
    ctx.fillRect(-1.5, 0, 3, 3);
  }
}
function enemy(
  ctx: C,
  kind: number,
  x: number,
  y: number,
  sz: number,
  t: number,
  flash: boolean,
  armour: number,
) {
  const s = sz / 40,
    P = 2.5;
  // engine fire above (they fly down), blue-hot core: live, in whole pixels
  const fl = Math.floor(2 + 2 * Math.sin(t / 40 + x));
  for (const ex of [-7, 3]) {
    px(ctx, x + ex * s, y + (-21 - fl) * s, 4 * s, (5 + fl) * s, "rgba(255,150,60,0.85)");
    px(ctx, x + (ex + 1) * s, y - 17 * s, 2 * s, 3 * s, "#9FE8FF");
  }
  const spr = sprite(
    `e${kind}${flash ? 1 : 0}${armour}${Math.round(sz)}`,
    sz * 1.25,
    sz * 1.25,
    P,
    (c) => {
      c.scale(kind === 2 ? 1.26 : 1.02, kind === 2 ? 1.08 : 1.22);
      enemyBody(c, kind, flash, armour);
    },
  );
  blit(
    ctx,
    spr,
    x,
    y,
    flash ? "#FFFFFF" : kind === 1 ? "#5CFF7A" : "#F2782F",
    kind === 2 ? 12 : 10,
  );
}
// Round 5: today's hero ship (drawFighter's arrow: a pointed nose, wings swept back to gold tip fins, a blue cockpit,
// an orange engine; in play a cream-white hull with a cyan-blue spine), upgraded with light and depth in the same
// pixel style: a dark outline, the wings lit from the top left and shaded on the right, a darker trailing edge, a
// glinting canopy and a lit engine. Drawn at round 4's size (53 px, 13.5 % of the width).
function heroBody(ctx: C) {
  // today's outline: a pointed nose, a wide cyan-blue spine, and cream wings tapering to points at their tips
  const hull = (c: C) => {
    c.beginPath();
    c.moveTo(0, -25);
    c.lineTo(5, -11);
    c.lineTo(8, -8);
    c.lineTo(25, -2);
    c.lineTo(25, 3);
    c.lineTo(8, 12);
    c.lineTo(6, 13);
    c.lineTo(-6, 13);
    c.lineTo(-8, 12);
    c.lineTo(-25, 3);
    c.lineTo(-25, -2);
    c.lineTo(-8, -8);
    c.lineTo(-5, -11);
    c.closePath();
  };
  ctx.strokeStyle = "#0E1530";
  ctx.lineWidth = 3;
  ctx.lineJoin = "round";
  hull(ctx);
  ctx.stroke();
  const g = ctx.createLinearGradient(0, -25, 0, 12);
  g.addColorStop(0, "#FFFFFF");
  g.addColorStop(0.55, "#F6F0DC");
  g.addColorStop(1, "#C9A868");
  ctx.fillStyle = g;
  hull(ctx);
  ctx.fill();
  // light from the top left: the left wing's leading edge lit white, the right wing shaded, a warm underside
  ctx.save();
  hull(ctx);
  ctx.clip();
  ctx.fillStyle = "#FFFFFF";
  ctx.beginPath();
  ctx.moveTo(-8, -8);
  ctx.lineTo(-25, -2);
  ctx.lineTo(-25, 0.5);
  ctx.lineTo(-8, -4.5);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "rgba(60,70,110,0.30)";
  ctx.beginPath();
  ctx.moveTo(8, -8);
  ctx.lineTo(25, -2);
  ctx.lineTo(25, 3);
  ctx.lineTo(8, 12);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "rgba(150,100,40,0.55)";
  ctx.beginPath();
  ctx.moveTo(-25, 3);
  ctx.lineTo(-8, 12);
  ctx.lineTo(8, 12);
  ctx.lineTo(25, 3);
  ctx.lineTo(25, 7);
  ctx.lineTo(-25, 7);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  // gold tips
  for (const d of [-1, 1]) {
    ctx.fillStyle = "#F2B43A";
    ctx.fillRect(d > 0 ? 21 : -25, -2, 4, 5);
    ctx.fillStyle = "#FFE9A0";
    ctx.fillRect(d > 0 ? 21 : -25, -2, 4, 1.5);
  }
  // the cyan-blue spine and canopy
  ctx.fillStyle = "#0E1530";
  rr(ctx, -6.5, -17, 13, 29, 4);
  ctx.fill();
  const sp = ctx.createLinearGradient(0, -16, 0, 11);
  sp.addColorStop(0, "#CFFBFF");
  sp.addColorStop(0.35, "#4FC8FF");
  sp.addColorStop(1, "#2A5FD0");
  ctx.fillStyle = sp;
  rr(ctx, -5, -15.5, 10, 26, 3);
  ctx.fill();
  ctx.fillStyle = "rgba(14,21,48,0.45)";
  ctx.fillRect(1.6, -12, 3.4, 20); // its shaded side
  ctx.fillStyle = "#FFFFFF";
  ctx.fillRect(-3, -13, 2.4, 7); // canopy glint
  ctx.fillStyle = "#E9FFFF";
  ctx.fillRect(-3, -4, 2.4, 2.4);
  // engine housing
  ctx.fillStyle = "#3A2A1E";
  ctx.fillRect(-5.5, 10, 11, 5);
  ctx.fillStyle = "#E86A2A";
  ctx.fillRect(-4, 11, 8, 3);
}
function player(ctx: C, x: number, y: number, sz: number, t: number, shield: boolean) {
  const s = sz / 48,
    P = 2.5;
  if (shield) {
    glow(ctx, "#36E2F5", 10);
    ctx.strokeStyle = `rgba(54,226,245,${0.55 + 0.2 * Math.sin(t / 200)})`;
    ctx.lineWidth = 2;
    ctx.setLineDash([4, 3]);
    ctx.beginPath();
    ctx.arc(x, y, 32 * s, 0, 7);
    ctx.stroke();
    ctx.setLineDash([]);
    noGlow(ctx);
  }
  // the engine's light under the ship, then its fire in stacked pixel rows with a white-hot core
  const eg = ctx.createRadialGradient(x, y + 16 * s, 0, x, y + 16 * s, 20 * s);
  eg.addColorStop(0, "rgba(255,170,80,0.55)");
  eg.addColorStop(1, "rgba(255,120,40,0)");
  ctx.fillStyle = eg;
  ctx.fillRect(x - 20 * s, y - 4 * s, 40 * s, 40 * s);
  const fl = Math.floor(5 + 2 * Math.sin(t / 35));
  glow(ctx, "#FF9A3D", 14);
  for (let i = 0; i < 4 + fl; i++) {
    const w = Math.max(1, 5.4 - i * 0.56);
    px(
      ctx,
      x - w * 1.25 * s,
      y + (15 + i * 2.5) * s,
      w * 2.5 * s,
      2.5 * s,
      i < 3 ? "#FFFFFF" : i < 5 ? "#FFE9A0" : "#FF9A3D",
    );
  }
  noGlow(ctx);
  const spr = sprite(`p5${Math.round(sz)}`, sz * 1.15, sz * 1.15, P, (c) => {
    c.scale(s, s);
    heroBody(c);
  });
  blit(ctx, spr, x, y, "#BFFBFF", 12);
}
// Today's UFO, a little smaller than round 2: its grey dome and magenta edge, a gold underlight and blinking lights.
function saucer(ctx: C, x: number, y: number, t: number) {
  const halo = ctx.createRadialGradient(x, y, 0, x, y, 28);
  halo.addColorStop(0, "rgba(255,212,90,0.28)");
  halo.addColorStop(1, "rgba(255,212,90,0)");
  ctx.fillStyle = halo;
  ctx.fillRect(x - 30, y - 30, 60, 60);
  const spr = sprite("ufo", 40, 24, 2, (c) => {
    c.fillStyle = "#BFFBFF";
    c.beginPath();
    c.ellipse(0, -3, 6.5, 6, 0, Math.PI, 0);
    c.fill();
    const g = c.createLinearGradient(0, -4, 0, 6);
    g.addColorStop(0, "#C9CEDA");
    g.addColorStop(1, "#4A5064");
    c.fillStyle = g;
    c.beginPath();
    c.ellipse(0, 1, 17, 5.5, 0, 0, 7);
    c.fill();
    c.strokeStyle = "#FF4FD8";
    c.lineWidth = 2;
    c.beginPath();
    c.ellipse(0, 1, 17, 5.5, 0, 0, 7);
    c.stroke();
    c.fillStyle = "#FFD45A";
    c.fillRect(-7, 7, 14, 2.5);
  });
  blit(ctx, spr, x, y, "#FF4FD8", 10);
  for (let i = 0; i < 4; i++)
    px(ctx, x - 9 + i * 6, y + 1, 2, 2, Math.floor(t / 100 + i) % 3 ? "#FFD45A" : "#FFFFFF");
}
// Today's mothership: the gunmetal grid panel with its cyan edge and notched keel, lit, with a core that opens gold.
function boss(ctx: C, x: number, y: number, W: number, t: number, hp: number, coreOpen: boolean) {
  const w = W - 4,
    h = W > 200 ? 110 : 44;
  const path = (c: C) => {
    c.beginPath();
    c.moveTo(-w / 2, -h / 2);
    c.lineTo(w / 2, -h / 2);
    c.lineTo(w / 2, h * 0.1);
    c.lineTo(w * 0.18, h * 0.25);
    c.lineTo(0, h / 2);
    c.lineTo(-w * 0.18, h * 0.25);
    c.lineTo(-w / 2, h * 0.1);
    c.closePath();
  };
  const spr = sprite(`boss${Math.round(W)}${coreOpen ? 1 : 0}`, w + 8, h + 60, 3, (c) => {
    c.translate(0, -18);
    const g = c.createLinearGradient(0, -h / 2, 0, h / 2);
    g.addColorStop(0, "#6A7184");
    g.addColorStop(0.55, "#3A4052");
    g.addColorStop(1, "#1C2030");
    c.fillStyle = g;
    path(c);
    c.fill();
    c.save();
    path(c);
    c.clip();
    c.strokeStyle = "#C2652A";
    c.lineWidth = 3;
    for (let i = 1; i < 8; i++) {
      const gx = -w / 2 + (i * w) / 8;
      c.beginPath();
      c.moveTo(gx, -h / 2);
      c.lineTo(gx, h / 2);
      c.stroke();
    }
    for (const gy of [-h * 0.18, h * 0.08]) {
      c.beginPath();
      c.moveTo(-w / 2, gy);
      c.lineTo(w / 2, gy);
      c.stroke();
    }
    c.fillStyle = "#8C93A6";
    c.fillRect(-w / 2, -h / 2, w, 6);
    c.restore();
    c.strokeStyle = "#36E2F5";
    c.lineWidth = 4;
    path(c);
    c.stroke();
    c.fillStyle = coreOpen ? "#FFD45A" : "#5A4A2A";
    c.beginPath();
    c.arc(0, h * 0.12, 12, 0, 7);
    c.fill();
    if (coreOpen) {
      c.fillStyle = "#FFFFFF";
      c.beginPath();
      c.arc(0, h * 0.12, 5, 0, 7);
      c.fill();
    }
  });
  blit(ctx, spr, x, y + 18, "#36E2F5", 18);
  if (coreOpen) {
    const cg = ctx.createRadialGradient(x, y + h * 0.12, 2, x, y + h * 0.12, 30);
    cg.addColorStop(0, "rgba(255,240,180,0.7)");
    cg.addColorStop(1, "rgba(242,120,47,0)");
    ctx.fillStyle = cg;
    ctx.fillRect(x - 30, y + h * 0.12 - 30, 60, 60);
  }
  const bw = w * 0.8,
    bx = x - bw / 2,
    by = y + h / 2 + 14,
    seg2 = 18;
  for (let i = 0; i < seg2; i++)
    px(
      ctx,
      bx + i * (bw / seg2) + 1,
      by,
      bw / seg2 - 2,
      5,
      i / seg2 < hp ? "#36E2F5" : "rgba(54,226,245,0.18)",
    );
}
// Protect the whole six-row manifest as ships leave. A kill must not
// recenter the remaining fleet. Keep the contact strip at the foot 1:1.
export function fleetCamera(s: WavState, h: number) {
  const spans: [number, number][] = [[52, 72]];
  if (s.boss) spans.push([WAV_BOSS_Y, WAV_BOSS_Y + (s.fleet ? fleetBossH(s.fleet.stage, s.rev) : s.boss.flagship ? 114 : 48)]);
  if (s.fleet) {
    // A row with a leader in it needs the leader's height.
    const tall = new Map<number, number>();
    s.fleet.slots.forEach((at, i) => tall.set(at[1], Math.max(tall.get(at[1]) ?? 0, fleetHalf(s, i, false)[1])));
    for (const [row, hh] of tall) spans.push([s.fy + row + 14 - hh, s.fy + row + 14 + hh]);
  } else if (!s.boss)
    for (let row = 0; row < 6; row++) {
      const top = s.fy + row * 56 - 8;
      spans.push([top, top + 44]);
    }
  for (const d of s.divers ?? []) {
    const cy = wavDiverCentre(d).y;
    const hh = s.fleet ? fleetHalf(s, d.cell, true)[1] : 22;
    spans.push([cy - hh, cy + hh]);
  }
  return verticalCamera(40, 680, 40, h - 120, spans);
}
/** What a leader gives, and the colour of its links: shield, armour, dives together, faster fire. */
const LEAD_MARK = ["O", "A", "V", "F"];
const LEAD_COLOUR = ["#36e2f5", "#c9ceda", "#ffd45a", "#ff8a3d"];
/** wavRev 19's rules, drawn plainly over the formation: links, shields, plates and what is about to come. */
function drawOrders(ctx: C, s: WavState, y: (v: number) => number) {
  const f = s.fleet!;
  const away = new Set((s.divers ?? []).map((d) => d.cell));
  const at = (i: number) => ({ x: s.fx + f.slots[i]![0] + 14, y: s.fy + f.slots[i]![1] + 14 });
  ctx.lineWidth = 1.5;
  for (const g of f.groups) {
    if (!s.shapes[g.slot] || away.has(g.slot)) continue;
    const from = at(g.slot);
    ctx.strokeStyle = LEAD_COLOUR[g.kind]!;
    ctx.globalAlpha = 0.45;
    for (const m of g.members) {
      if (!s.shapes[m] || away.has(m)) continue;
      ctx.beginPath();
      ctx.moveTo(from.x, y(from.y));
      ctx.lineTo(at(m).x, y(at(m).y));
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    label(ctx, LEAD_MARK[g.kind]!, from.x, y(from.y), LEAD_COLOUR[g.kind]!, "center", 11);
  }
  s.shapes.forEach((code, i) => {
    if (!code) return;
    const d = s.divers?.find((q) => q.cell === i);
    const p = d ? wavDiverCentre(d) : at(i);
    const top = y(p.y - 22),
      h = y(p.y + 22) - top;
    if (fleetGift(s, i) === LEAD_SHIELD) {
      ctx.strokeStyle = LEAD_COLOUR[LEAD_SHIELD]!;
      ctx.strokeRect(p.x - 21, top + 1, 42, h - 2);
    }
    if (f.plate[i]) px(ctx, p.x - 18, top + h - 6, 36, 5, LEAD_COLOUR[LEAD_ARMOUR]!);
  });
  const w = f.warn;
  if (!w) return;
  const lit = Math.trunc((s.tick - w.from) / 6) % 2 === 0;
  const low = s.boss ? WAV_BOSS_Y + fleetBossH(f.stage, s.rev) : Math.max(...w.cells.map((i) => at(i).y + 14), 0);
  if (w.k === ATK_BARRICADE) {
    const gap = f.lv.gapPx / 2;
    ctx.fillStyle = lit ? "rgba(255,79,110,0.8)" : "rgba(255,79,110,0.4)";
    ctx.fillRect(0, y(low) - 2, w.x - gap, 4);
    ctx.fillRect(w.x + gap, y(low) - 2, 390 - w.x - gap, 4);
  }
  const marks = [...w.cells.filter((i) => s.shapes[i] && !away.has(i)).map((i) => ({ x: at(i).x, y: at(i).y + 14 })), ...(s.boss ? w.parts.map((i) => ({ x: s.boss!.x + f.parts[i]!.x, y: low })) : [])];
  for (const m of marks) {
    if (w.k === ATK_VOLLEY) {
      ctx.strokeStyle = "rgba(255,79,110,0.5)";
      for (const v of [-1, 0, 1]) {
        ctx.beginPath();
        ctx.moveTo(m.x, y(m.y));
        ctx.lineTo(m.x + (v * FLEET_TUNING.volleyFanFp * 90) / f.lv.boltFp, y(m.y + 90));
        ctx.stroke();
      }
    }
    if (w.k !== ATK_BARRICADE) label(ctx, "!", m.x, y(m.y) + 10, lit ? "#ffffff" : "#ff4f6e", "center", 14);
  }
}
/** wavRev 19's boss parts, each at its own width: red to shoot, dim while closed, gone when shot off. */
function drawParts(ctx: C, s: WavState, foot: number) {
  const f = s.fleet!;
  f.parts.forEach((p, i) => {
    const x = s.boss!.x + p.x - p.w / 2;
    px(ctx, x, foot - 22, p.w, 22, "#151830");
    if (p.hp <= 0) return;
    const open = fleetPartOpen(s, i);
    const col = p.k === PART_CORE ? "#ffd45a" : p.k === PART_GENERATOR ? "#5cff7a" : "#ff4f6e";
    ctx.globalAlpha = open ? 1 : 0.35;
    px(ctx, x + 2, foot - 20, p.w - 4, 18, col);
    ctx.globalAlpha = 1;
    px(ctx, x + 4, foot - 8, ((p.w - 8) * p.hp) / p.max, 4, "#151830");
  });
}
export function drawFleet(ctx: C, s: WavState, size: { width: number; height: number }) {
  ctx.save();
  const scale = size.width / 390,
    h = size.height / scale,
    t = clock(s.tick);
  ctx.scale(scale, scale);
  space(ctx, h, t);
  const y = fleetCamera(s, h);
  const shipY = y(wavShipY(s)),
    win = !!s.bossKilled,
    ended = !!s.ended;
  const b = s.boss;
  ctx.save();
  for (let i = 0; i < s.shapes.length; i++) {
    const code = s.shapes[i];
    if (!code) continue;
    const d = s.divers?.find((a) => a.cell === i);
    const box = wavShapeBox(s, i),
      at = d ? wavDiverCentre(d) : { x: box.x + 14, y: box.y + 14 };
    const armor = code === WAV_ARMOUR_CODE;
    const top = y(at.y - 22),
      bottom = y(at.y + 22);
    ctx.save();
    ctx.translate(at.x, (top + bottom) / 2);
    ctx.scale(1, (bottom - top) / 44);
    enemy(ctx, armor ? 2 : Math.trunc((code - 1) / 3), 0, 0, 42, t, false, armor ? 2 : 0);
    ctx.restore();
    const carried = s.carry?.[i] ?? -1;
    if (carried >= 0) label(ctx, ["P", "S", "+"][carried] ?? "+", at.x, y(at.y), "#fff", "center");
  }
  if (s.fleet) drawOrders(ctx, s, y);
  if (s.saucerDir) {
    saucer(ctx, s.saucerX / 256, y(62), t);
    if (s.fleet) label(ctx, ["P", "S", "+"][s.fleet.gift] ?? "+", s.saucerX / 256, y(62), "#ffffff", "center", 10);
  }
  for (const p of s.pickups ?? []) {
    ctx.fillStyle = "#44d5ef";
    ctx.fillRect(p.x / 256 - 8, y(p.y / 256) - 8, 16, 16);
    label(ctx, ["P", "S", "+"][p.k] ?? "+", p.x / 256, y(p.y / 256), "#090924", "center", 10);
  }
  for (const group of [s.bolts, s.reds]) {
    const col = group === s.bolts ? "#7cf4ff" : "#ff4f6e";
    ctx.fillStyle = col;
    glow(ctx, col, 9);
    for (const bolt of group) {
      const top = bolt.y / 256;
      ctx.fillRect(bolt.x / 256 - 2, y(top), 4, y(top + 12) - y(top));
    }
    noGlow(ctx);
  }
  for (const e of s.bursts)
    if (e.c !== 4) sparks(ctx, e.x, y(e.y), (s.tick - e.t) / 24, "#ffd45a", 23);
  const bx = b ? b.x + wavBossW(b) / 2 : 195,
    by = y(WAV_BOSS_Y) + (b?.flagship ? 57 : 24);
  if (b && !win) {
    boss(ctx, bx, by, wavBossW(b), t, b.hp / (b.maxHp ?? 36), s.fleet ? fleetPartOpen(s, s.fleet.parts.length - 1) : wavCoreOpen(b, s.tick));
    if (s.fleet) drawParts(ctx, s, by + (b.flagship ? 57 : 24));
    for (const [i, hp] of (b.guns ?? []).entries()) {
      const gx = b.x + wavCannonX(b, i);
      const gy = by + (b.flagship ? 18 : 8);
      px(ctx, gx - 9, gy - 9, 18, 18, "#151830");
      if (hp) {
        glow(ctx, "#ff4f6e", 9);
        px(ctx, gx - 6, gy - 5, 12, 12, "#ff4f6e");
        noGlow(ctx);
      }
    }
  }
  if (!ended && s.chargeAt) {
    const fraction = Math.min(1, (s.tick - s.chargeAt) / WAV_V14_CHARGE_TICKS);
    ctx.fillStyle = "#2b3050";
    ctx.fillRect(s.shipX - 24, shipY + 34, 48, 4);
    ctx.fillStyle = fraction === 1 ? "#ffd45a" : "#36e2f5";
    ctx.fillRect(s.shipX - 24, shipY + 34, 48 * fraction, 4);
  }
  if (s.fleet && s.fleet.pulse > 0 && !ended) {
    const n = FLEET_TUNING.deflectPx;
    const { shipW, shipH } = fleetBody(s.rev);
    const top = y(FLEET_SHIP_Y - shipH / 2 - n);
    ctx.strokeStyle = "#ffd45a";
    ctx.lineWidth = 3;
    ctx.globalAlpha = 0.4 + (0.6 * s.fleet.pulse) / FLEET_TUNING.deflectTicks;
    ctx.strokeRect(s.shipX - shipW / 2 - n, top, shipW + 2 * n, Math.min(shipH + 2 * n, FLEET_WORLD_H - top));
    ctx.globalAlpha = 1;
  }
  if (!ended || win) player(ctx, s.shipX, shipY + 5, 49, t, !!s.shield);
  ctx.restore();
  chip(
    ctx,
    10,
    b ? (b.mid ? "GUNSHIP" : "BOSS") : "WAVE",
    b ? Math.ceil((100 * b.hp) / (b.maxHp ?? 36)) + "%" : s.wave + "/5",
  );
  chip(ctx, 195, "SHIELD", String(Number(!!s.shield)));
  pips(ctx, s.lives, wavLivesOf(s));
  charge(ctx, s, h);
  finish(
    ctx,
    "fleet",
    ended,
    s.tick,
    h,
    win,
    [
      { label: "SHIPS", value: s.shapesDown },
      s.fleet ? { label: "WAVES", value: s.wavesCleared } : { label: "SAUCERS", value: s.saucers },
    ],
    (k) => {
      ctx.save();

      if (win) {
        ctx.save();
        ctx.globalAlpha = Math.max(0, 1.5 - k * 2);
        boss(ctx, bx, by, 334, t, 0, true);
        ctx.restore();
        const light = Math.sin(Math.PI * Math.sqrt(k));
        ctx.save();
        ctx.globalCompositeOperation = "lighter";
        ctx.globalAlpha = light;
        const flash = ctx.createRadialGradient(bx, by, 3, bx, by, 172);
        flash.addColorStop(0, "#ffffef");
        flash.addColorStop(0.19, "#ffbc5288");
        flash.addColorStop(0.55, "#ff782536");
        flash.addColorStop(1, "#ff481100");
        ctx.fillStyle = flash;
        ctx.fillRect(bx - 172, by - 172, 344, 344);
        ctx.fillStyle = "rgba(255,247,230,0.20)";
        ctx.fillRect(0, 0, 390, h);
        glow(ctx, "#ffd45a", 16);
        for (const radius of [88, 142, 192]) {
          ctx.beginPath();
          ctx.arc(bx, by, radius * Math.sqrt(k), 0, Math.PI * 2);
          ctx.strokeStyle = "#ffda6e";
          ctx.lineWidth = 2;
          ctx.stroke();
        }
        ctx.fillStyle = "#fffced";
        ctx.beginPath();
        ctx.arc(bx, by, 16 * light, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
        sparks(ctx, bx, by, k, "#ffd45a", 156);
        for (const side of [-1, 1]) sparks(ctx, bx + side * 105, by, k - 0.18, "#ff6736");
      } else {
        const red = ctx.createLinearGradient(0, 0, 0, h);
        red.addColorStop(0, "#860b2666");
        red.addColorStop(0.65, "#91133277");
        red.addColorStop(1, "#47071988");
        ctx.fillStyle = red;
        ctx.fillRect(0, 0, 390, h);
        const ember = ctx.createRadialGradient(s.shipX, shipY, 1, s.shipX, shipY, 115);
        ember.addColorStop(0, "#fff2a7");
        ember.addColorStop(0.16, "#ff6736aa");
        ember.addColorStop(1, "#fa142800");
        ctx.save();
        ctx.globalAlpha = 1 - k;
        ctx.fillStyle = ember;
        ctx.fillRect(s.shipX - 115, shipY - 115, 230, 230);
        ctx.restore();
        for (let i = 0; i < 18; i++) {
          const a = i * 2.4,
            r = k * (60 + i * 6);
          ctx.save();
          ctx.globalAlpha = 1 - k;
          ctx.translate(s.shipX + Math.sin(a) * r, shipY - Math.abs(Math.cos(a)) * r + 24 * k * k);
          ctx.rotate(a + k * 7);
          px(ctx, -4, -5, 8, 10, ["#BFFBFF", "#50608A", "#ffd45a"][i % 3]!);
          ctx.restore();
        }
        sparks(ctx, s.shipX, shipY, k, "#ff5c5c", 90);
        sparks(ctx, s.shipX, shipY, k * 0.8, "#ffd45a", 48);
      }
      ctx.restore();
    },
  );
  ctx.restore();
}
