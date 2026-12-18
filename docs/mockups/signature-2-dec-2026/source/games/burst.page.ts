/**
 * Fission (`burst`), signature: DIRECTIONAL SPLITS. The arena, atoms, cannon, beams and pixel HUD are the live renderer's
 * own (burstRev 17, `drawReactor`), drawn from real states; the new pieces (the three zone bands under the atom the
 * beam will meet, the fragments' ghost arcs, iron and charged atoms, the in-world callouts) are drawn here in the
 * reactor's own neon and pixel font. The controls row is the live DOM row (◀ HOLD · ▲ TAP TO FIRE · HOLD ▶).
 *
 * Mockups only: the new rule's fragment speeds below are the proposal in design.md, integrated here for the pictures.
 */
import { phone, clone, ease, type FrameId, type Phone } from "../kit";
import { burstArtGameFor } from "@/lib/arcade/burst.renderer";
import { burstGameFor, burstRadius, burstCeilingOf, burstBounceOf, burstFloorY, BURST_COLOURS, BURST_GOLD_R, BURST_WORLD_W, type BurstState } from "@/lib/arcade/burst";
import { verticalCamera } from "@/lib/arcade/retroOrbit.renderer";

const REV = 17;
const FP = 256;
const GRAVITY = 32;
const KICK = 3 * FP;
const SPEED_X = [410, 495, 580, 666] as const;
const PX = '"Press Start 2P"';
const NEON = "#58ffad";
const NEON_D = "#2FBF6A";
const TEXT = "#94ffba";

type Ball = BurstState["balls"][number];
type Lv = "easy" | "hard" | "expert" | null;

/* ------------------------------------------------------------------ the live draw and its camera */

function drawLive(p: Phone, s: BurstState, level: Lv = null) {
  burstArtGameFor(REV, level).draw(p.ctx, s, p.size);
}

/** drawReactor's camera, so overlays sit exactly on the renderer's atoms. */
function camera(s: BurstState, size: { width: number; height: number }) {
  const h = size.height;
  const floor = h - Math.max(32, h * 0.05);
  const ceil = burstCeilingOf(s);
  const spans: [number, number][] = s.balls.map((b) => {
    const r = burstRadius(s, b.size);
    return [b.y / FP - r, b.y / FP + r];
  });
  if ((s.gn ?? -1) >= 0) {
    const cy = (s.gy ?? 0) / FP;
    spans.push([cy - BURST_GOLD_R, cy + BURST_GOLD_R]);
  }
  return { y: verticalCamera(ceil, 550, 55, floor - 100, spans), floor, h };
}

function scoreOf(s: BurstState, level: Lv = null): number {
  try {
    return burstGameFor(REV, level).score(s) as number;
  } catch {
    return 0;
  }
}

/** The live controls row (src/puzzles/burst.tsx), as DOM: two hold halves, the tap-to-fire tag. */
function controls(p: Phone, opts: { hold?: -1 | 1 | 0 } = {}) {
  const W = p.size.width, H = p.top + p.size.height;
  const top = H - 44;
  const zoneH = Math.round(0.18 * (H - 52) - 44); // 18cqh − 44 px of the column under the header (99 px at 390 × 844)
  const zoneTop = top - zoneH;
  const hw = W / 2;
  const half = (dir: -1 | 1) => {
    const on = opts.hold === dir;
    return `<div data-target="${dir < 0 ? "move-left" : "move-right"}" style="position:absolute;top:${top}px;${dir < 0 ? "left:0;border-right:1px dashed #4be88a88" : `left:${hw}px`};width:${hw}px;height:44px;box-sizing:border-box;background:${on ? "#4be88a26" : "transparent"};display:flex;align-items:flex-end;justify-content:${dir < 0 ? "flex-start" : "flex-end"};padding:0 12px 8px;font:12px/12px 'Press Start 2P';color:${TEXT}">${dir < 0 ? "◀ HOLD" : "HOLD ▶"}</div>`;
  };
  p.ui.innerHTML =
    `<div style="position:absolute;left:0;top:${zoneTop}px;width:${W}px;height:${zoneH}px;border-top:1px dashed #4be88a88;background:linear-gradient(#4be88a19,#4be88a06)"><div style="position:absolute;left:${hw - 1}px;top:0;bottom:0;border-left:1px dashed #4be88a88"></div></div>` +
    half(-1) +
    half(1) +
    `<div style="position:absolute;left:50%;transform:translateX(-50%);top:${H - 4 - 26}px;height:26px;box-sizing:border-box;white-space:nowrap;border:1px solid #4be88a;border-radius:6px;background:#03140c;padding:6px 8px;font:12px/12px 'Press Start 2P';color:${TEXT}">▲ TAP TO FIRE</div>`;
}

/* ------------------------------------------------------------------ the new rule (proposal) */

/** Which third of the atom a beam at `beamX` (px) meets: -1 its left third, 0 the centre, 1 its right third. */
function zoneOf(beamX: number, b: Ball, r: number): -1 | 0 | 1 {
  const dx = beamX - b.x / FP;
  if (3 * Math.abs(dx) <= r) return 0;
  return dx < 0 ? -1 : 1;
}

/** The two fragments' speeds (1/256 px a tick) for a hit in `zone` on an atom of `size` (charged: steers the other way). */
function splitVel(zone: -1 | 0 | 1, size: number, charged = false): { vx: number; vy: number }[] {
  const n = size + 1;
  const sx = SPEED_X[n]!;
  const flip = charged ? -1 : 1;
  if (zone === 0) {
    const v = Math.trunc(sx / 4);
    return [
      { vx: -v, vy: -Math.trunc((5 * KICK) / 2) },
      { vx: v, vy: -Math.trunc((5 * KICK) / 2) },
    ];
  }
  const d = -zone * flip; // a left-third hit throws both to the right
  return [
    { vx: d * sx, vy: -2 * KICK },
    { vx: d * Math.trunc((3 * sx) / 2), vy: -KICK },
  ];
}

/** One tick of an atom's flight (gravity, side walls, the floor's bounce), as the sim moves it. */
function fly(b: Ball, r: number, floorY: number, bounce: readonly number[]) {
  b.vy += GRAVITY;
  b.x += b.vx;
  b.y += b.vy;
  if (b.x < (10 + r) * FP) {
    b.x = (10 + r) * FP;
    b.vx = Math.abs(b.vx);
  } else if (b.x > (BURST_WORLD_W - 10 - r) * FP) {
    b.x = (BURST_WORLD_W - 10 - r) * FP;
    b.vx = -Math.abs(b.vx);
  }
  if (b.y > (floorY - r) * FP) {
    b.y = (floorY - r) * FP;
    b.vy = -bounce[b.size]!;
  }
}

/** The atom a beam from the cannon would meet first: the lowest one over the cannon. */
function targetOf(s: BurstState, shipX = s.x / FP): Ball | null {
  let best: Ball | null = null;
  for (const b of s.balls) {
    const r = burstRadius(s, b.size);
    if (Math.abs(shipX - b.x / FP) <= r && (!best || b.y > best.y)) best = b;
  }
  return best;
}

/* ------------------------------------------------------------------ the new pieces, drawn */

/** The zone bands under an atom: three pixel bars, the one the beam will meet lit, with its chevrons. */
function bands(p: Phone, s: BurstState, b: Ball, lit: -1 | 0 | 1 | null, o: { iron?: boolean; charged?: boolean; alpha?: number } = {}) {
  const { ctx } = p;
  const cam = camera(s, p.size);
  const r = burstRadius(s, b.size);
  const cx = b.x / FP;
  const by = cam.y(b.y / FP + r) + 6;
  const w = (2 * r) / 3;
  ctx.save();
  ctx.globalAlpha = o.alpha ?? 1;
  for (const z of [-1, 0, 1] as const) {
    const x0 = cx - r + (z + 1) * w + 1;
    const on = z === lit;
    const blocked = o.iron && z !== 0;
    ctx.fillStyle = blocked ? "#5E6B78" : on ? NEON : "rgba(75,232,138,0.30)";
    if (on) {
      ctx.shadowColor = NEON;
      ctx.shadowBlur = 10;
    }
    ctx.fillRect(Math.round(x0), Math.round(by), Math.max(3, Math.round(w - 2)), 6);
    ctx.shadowBlur = 0;
    if (on) {
      // chevrons: where the two fragments will go
      const dir = z === 0 ? 0 : -z * (o.charged ? -1 : 1);
      ctx.fillStyle = "#EFFFF5";
      // pixel chevrons (3 px cells) under the lit band: >> right, << left, ^^ up
      const q = 3;
      const mx = x0 + w / 2;
      const my = by + 17;
      ctx.shadowColor = NEON;
      ctx.shadowBlur = 6;
      for (let i = 0; i < 2; i++) {
        if (dir === 0) {
          const yy = my - 4 + i * 8;
          ctx.fillRect(mx - 2 * q, yy + q, q, q);
          ctx.fillRect(mx - q / 2, yy, q, q);
          ctx.fillRect(mx + q, yy + q, q, q);
        } else {
          const xx = mx + (i * 9 - 4) * dir;
          ctx.fillRect(xx - q * dir - q / 2, my - q, q, q);
          ctx.fillRect(xx - q / 2, my, q, q);
          ctx.fillRect(xx - q * dir - q / 2, my + q, q, q);
        }
      }
      ctx.shadowBlur = 0;
    }
  }
  ctx.restore();
}

/** The two fragments' ghost arcs from a split of `b` in `zone`: dotted, in the fragments' own colour. */
function ghosts(p: Phone, s: BurstState, b: Ball, zone: -1 | 0 | 1, o: { charged?: boolean; ticks?: number; alpha?: number; color?: string } = {}) {
  if (b.size >= 3) return;
  const { ctx } = p;
  const cam = camera(s, p.size);
  const floorY = burstFloorY(s);
  const bounce = burstBounceOf(s);
  const n = b.size + 1;
  const r = burstRadius(s, n);
  const col = o.color ?? BURST_COLOURS[n]!;
  ctx.save();
  for (const v of splitVel(zone, b.size, o.charged)) {
    const f: Ball = { size: n, x: b.x, y: b.y, vx: v.vx, vy: v.vy };
    for (let t = 1; t <= (o.ticks ?? 54); t++) {
      fly(f, r, floorY, bounce);
      if (t % 5) continue;
      const k = 1 - t / ((o.ticks ?? 54) + 8);
      ctx.globalAlpha = (o.alpha ?? 0.85) * k;
      ctx.fillStyle = col;
      ctx.shadowColor = col;
      ctx.shadowBlur = 6;
      const x = f.x / FP;
      const y = cam.y(f.y / FP);
      ctx.fillRect(Math.round(x) - 2, Math.round(y) - 2, 4, 4);
    }
    // the ghost's landing: a ring where it first meets the floor's bounce
  }
  ctx.restore();
}

/** An iron atom: the reactor's atom forged in steel (no orbits), rivets round its rim. */
function ironAtom(p: Phone, s: BurstState, b: Ball) {
  const { ctx } = p;
  const cam = camera(s, p.size);
  const r = burstRadius(s, b.size);
  const x = b.x / FP;
  const y = cam.y(b.y / FP);
  ctx.save();
  const halo = ctx.createRadialGradient(x, y, r * 0.4, x, y, r * 1.9);
  halo.addColorStop(0, "rgba(170,190,210,0.35)");
  halo.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = halo;
  ctx.fillRect(x - r * 2, y - r * 2, r * 4, r * 4);
  const g = ctx.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.1, x, y, r);
  g.addColorStop(0, "#F4F8FF");
  g.addColorStop(0.35, "#9AA8B8");
  g.addColorStop(1, "#1A2028");
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, 7);
  ctx.fill();
  ctx.strokeStyle = "#2A323C";
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.strokeStyle = "rgba(255,255,255,0.55)";
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.arc(x, y, r * 0.62, 0, 7);
  ctx.stroke();
  ctx.fillStyle = "#DCE6F0";
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + 0.2;
    ctx.fillRect(Math.round(x + Math.cos(a) * r * 0.8) - 1, Math.round(y + Math.sin(a) * r * 0.8) - 1, 2, 2);
  }
  ctx.restore();
}

/** A charged atom: the renderer's atom, wrapped in a crimson charge ring with its two marks (it steers the other way). */
function chargedRing(p: Phone, s: BurstState, b: Ball, tick: number) {
  const { ctx } = p;
  const cam = camera(s, p.size);
  const r = burstRadius(s, b.size);
  const x = b.x / FP;
  const y = cam.y(b.y / FP);
  ctx.save();
  ctx.strokeStyle = "#FF4FD8";
  ctx.shadowColor = "#FF4FD8";
  ctx.shadowBlur = 10;
  ctx.lineWidth = 2;
  ctx.setLineDash([5, 4]);
  ctx.lineDashOffset = -tick / 2;
  ctx.beginPath();
  ctx.arc(x, y, r + 5, 0, 7);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.shadowBlur = 0;
  // the two charge marks, pixel + and −, either side
  ctx.fillStyle = "#FFB0F0";
  const px = x - r - 11;
  ctx.fillRect(px - 3, y - 1, 7, 2);
  ctx.fillRect(px - 1, y - 3, 2, 7);
  ctx.fillRect(x + r + 8, y - 1, 7, 2);
  ctx.restore();
}

/** In-world callout in the reactor's pixel font (never under 10 px). */
function tag(p: Phone, x: number, y: number, text: string, color = TEXT, align: CanvasTextAlign = "center", size = 10) {
  const { ctx } = p;
  ctx.save();
  ctx.font = `${size}px ${PX}`;
  const w = ctx.measureText(text).width;
  // kept inside the chamber's glass (10 px side frames)
  const left = Math.max(18, Math.min(p.size.width - 18 - w, align === "center" ? x - w / 2 : align === "right" ? x - w : x));
  ctx.fillStyle = "rgba(3,20,12,0.88)";
  ctx.strokeStyle = color;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.roundRect(Math.round(left - 6) + 0.5, Math.round(y - size / 2 - 5) + 0.5, Math.round(w + 12), size + 10, 5);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = color;
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.fillText(text, left, y + 1);
  ctx.restore();
}

/** The level pill under the HUD band. */
function levelPill(p: Phone, text: string) {
  tag(p, 380, 72, text, "#9fe8ff", "right", 10);
}

/** Joe's trim (18 Dec 2026) on a real state: no DOUBLE / BURST / FREEZE power-ups (falling icons, carriers' "+" marks,
 *  their HUD words) and no golden atoms. Overcharge is left exactly as it is. */
function trimmed(base: BurstState): BurstState {
  const s = clone(base);
  s.icons = [];
  s.carriers = [];
  s.gn = -1;
  s.freeze = 0;
  s.burst = 0;
  s.double = 0;
  s.burstT = 0;
  return s;
}

/** A fresh state with only these atoms in play (the run's own arena, wave and HUD). */
function only(base: BurstState, balls: Ball[], extra: Partial<BurstState> = {}): BurstState {
  const s = clone(base);
  s.balls = balls.map((b) => ({ ...b }));
  s.shots = [];
  s.icons = [];
  s.miss = undefined;
  s.carriers = [];
  s.gn = -1;
  s.oc = undefined;
  s.popTick = -100;
  s.freeze = 0;
  s.burst = 0;
  s.double = 0;
  Object.assign(s, extra);
  return s;
}

/** The L or M atom nearest the cannon (the one worth splitting), else the nearest. */
function bigNear(s: BurstState): Ball {
  const shipX = s.x / FP;
  const by = (a: Ball, b: Ball) => Math.abs(a.x / FP - shipX) - Math.abs(b.x / FP - shipX);
  return [...s.balls].filter((b) => b.size <= 1).sort(by)[0] ?? [...s.balls].sort(by)[0]!;
}

const ball = (size: number, x: number, y: number, vx = 0, vy = 0): Ball => ({ size, x: Math.round(x * FP), y: Math.round(y * FP), vx, vy });

/* ------------------------------------------------------------------ the frames */

export async function draw(frame: FrameId, k: { t: number; data: any }) {
  const D = k.data;
  const near = D.near;
  const st = (r: any, tick: number) => r.states[tick] as BurstState;
  const timeOf = (s: BurstState) => 1 - s.tick / 5400;
  const play = st(near, near.play);
  // The new frames' header scores: the new split (90 / 50 / 35 / 25) counted off the run (burst.node.ts splitOf).
  const nsc = (r: any, tick: number) => (r.split[tick] as { total: number }).total;

  if (frame === "today-play" || frame === "today-moment") {
    const s = st(near, frame === "today-play" ? near.play : near.moment);
    const p = phone({ game: "burst", score: scoreOf(s), time: timeOf(s) });
    drawLive(p, s);
    controls(p);
    return { tick: s.tick, atoms: s.balls.length };
  }
  if (frame === "today-win" || frame === "today-loss" || frame === "new-win" || frame === "new-loss") {
    const win = frame.endsWith("win");
    const r = win ? D.perfect : D.weak;
    const s = frame.startsWith("new") ? trimmed(st(r, r.lastTick)) : clone(st(r, r.lastTick));
    const p = phone({ game: "burst", score: frame.startsWith("new") ? nsc(r, r.lastTick) : (r.score ?? scoreOf(s)), time: timeOf(s) });
    drawLive(p, s);
    controls(p);
    // The finish is timed on the arcade clock: let the burst play, then the banked marquee (as main shows it).
    await new Promise((res) => setTimeout(res, 1900));
    p.ctx.save();
    p.ctx.setTransform(1, 0, 0, 1, 0, 0);
    p.ctx.clearRect(0, 0, p.canvas.width, p.canvas.height);
    p.ctx.restore();
    drawLive(p, s);
    if (frame === "new-win") newWinTally(p, s, r.split[r.lastTick]);
    if (frame === "new-loss") newLossCause(p, s, r);
    return { tick: s.tick, score: r.score };
  }
  if (frame === "new-play" || frame === "lv-normal") {
    // Mid-play on the same run: the atom over the cannon shows its zones, the left third lit, both ghosts to the right;
    // a pair thrown right by the last side split is still in flight on the right.
    const s = trimmed(play);
    const tgt = bigNear(s);
    // the cannon slid under that atom's left third (the run's own atoms where they are)
    s.x = tgt.x - Math.round(burstRadius(s, tgt.size) * 0.62 * FP);
    s.shots = [];
    s.miss = undefined;
    const p = phone({ game: "burst", score: nsc(near, near.play), time: timeOf(s) });
    drawLive(p, s);
    const z = zoneOf(s.x / FP, tgt, burstRadius(s, tgt.size));
    ghosts(p, s, tgt, z);
    bands(p, s, tgt, z);
    const cam = camera(s, p.size);
    tag(p, Math.max(120, Math.min(270, tgt.x / FP)), cam.y(tgt.y / FP + burstRadius(s, tgt.size)) + 46, "LEFT HIT  >> BOTH RIGHT", TEXT);
    if (frame === "lv-normal") levelPill(p, "NORMAL");
    controls(p);
    return { tick: s.tick, zone: z };
  }
  if (frame === "new-signature") {
    // The moment: the cannon stands under an M atom's left third and fires. The beam is a hair under the atom; the left
    // band is lit, its chevrons point right, and the two halves' ghost arcs both go right, away from the lane.
    const base = play;
    const s = only(base, [ball(1, 168, 360, 0, 0), ball(0, 300, 170, -410, -200), ball(2, 52, 520, 580, 300)]);
    const r = burstRadius(s, 1);
    const hitX = 168 - r * 0.62;
    s.x = Math.round(hitX * FP);
    s.shots = [{ x: s.x, top: Math.round((360 + r + 4) * FP), short: 0 }];
    const p = phone({ game: "burst", score: nsc(near, near.play), time: timeOf(base) });
    drawLive(p, s);
    const tgt = s.balls[0]!;
    const z = zoneOf(hitX, tgt, r);
    ghosts(p, s, tgt, z, { ticks: 70 });
    bands(p, s, tgt, z);
    const cam = camera(s, p.size);
    tag(p, 168, cam.y(360 - r) - 22, "LEFT THIRD LIT", TEXT);
    tag(p, 262, cam.y(360) + 44, "BOTH HALVES RIGHT >>", NEON);
    tag(p, hitX + 14, cam.floor - 150, "YOUR LANE STAYS CLEAR", "#9fe8ff", "left");
    controls(p, { hold: 0 });
    return { zone: z };
  }
  if (frame === "lv-easy" || frame === "lv-hard" || frame === "lv-expert") {
    // Each level's own run (its HUD, lives, atom size and wave), with the atom that shows what the level adds placed
    // mid-chamber over the cannon; the run's other atoms stay where they were, away from it.
    const level = frame.slice(3) as "easy" | "hard" | "expert";
    const r = D.lv[level];
    const tick = Number(Object.keys(r.states)[0]);
    const real = r.states[tick] as BurstState;
    const away = real.balls.filter((b) => b.y / FP > 150 && (Math.abs(b.x / FP - 195) > 90 || b.y / FP < 230)).slice(0, 3);
    const feat = ball(1, 196, 380, 0, 0);
    const extra = level === "easy" ? [ball(0, 300, 210, 0, 0)] : level === "hard" ? [ball(1, 312, 250, 0, 0)] : [ball(0, 96, 230, 0, 0)];
    const s = only(real, [feat, ...extra, ...away]);
    const R = burstRadius(s, 1);
    const p = phone({ game: "burst", score: nsc(r, tick), time: timeOf(real) });
    const cam = () => camera(s, p.size);
    if (level === "easy") {
      // Easy: bigger atoms; every atom's ghost arcs always on (each for the third the cannon would meet).
      s.x = Math.round((196 + R * 0.62) * FP);
      drawLive(p, s, level);
      for (const b of s.balls.slice(1)) ghosts(p, s, b, 0, { alpha: 0.5, ticks: 44 });
      ghosts(p, s, feat, 1);
      bands(p, s, feat, 1);
      tag(p, 196, cam().y(380 - R) - 24, "<< RIGHT HIT: BOTH LEFT", TEXT);
      levelPill(p, "EASY  GHOSTS ALWAYS ON");
    } else if (level === "hard") {
      // Hard adds iron atoms: only a centre hit splits one; a side hit just nudges it sideways.
      s.x = Math.round(196 * FP);
      drawLive(p, s, level);
      ironAtom(p, s, feat);
      bands(p, s, feat, 0, { iron: true });
      ghosts(p, s, feat, 0);
      bands(p, s, s.balls[1]!, null, { alpha: 0.7 });
      tag(p, 196, cam().y(380 - R) - 24, "IRON: CENTRE HIT ONLY", "#DCE6F0");
      tag(p, 196, cam().y(380 + R) + 40, "A SIDE HIT JUST PUSHES IT", "#DCE6F0");
      levelPill(p, "HARD  + IRON ATOMS");
    } else {
      // Expert adds charged atoms: they steer the other way (a left-third hit throws both halves LEFT). Two lives.
      s.x = Math.round((196 - R * 0.62) * FP);
      drawLive(p, s, level);
      chargedRing(p, s, feat, s.tick);
      ghosts(p, s, feat, -1, { charged: true, color: "#FF4FD8" });
      bands(p, s, feat, -1, { charged: true });
      tag(p, 196, cam().y(380 - R) - 26, "CHARGED: LEFT HIT << BOTH LEFT", "#FFB0F0");
      levelPill(p, "EXPERT  + CHARGED, 2 LIVES");
    }
    controls(p);
    return { tick: s.tick };
  }
  if (frame === "new-rival") return rival(D);
  if (frame === "clip") return clip(k.t, D);
  throw new Error(`unknown frame ${frame}`);
}

/** The win, new: the banked marquee as today, and the run's new counts under it. */
function newWinTally(p: Phone, s: BurstState, sp: { ctrlN: number; cleanN: number; atoms: number; ctrl: number; clean: number; acc: number }) {
  const cam = camera(s, p.size);
  tag(p, p.size.width / 2, cam.floor - 170, `CONTROLLED ${sp.ctrlN}  CLEAN WAVES ${sp.cleanN}/5`, "#ffd45a");
  tag(p, p.size.width / 2, cam.floor - 146, `${sp.atoms} + ${sp.ctrl} + ${sp.clean} + ${sp.acc} = ${sp.atoms + sp.ctrl + sp.clean + sp.acc}`, "#ffd45a");
}

/** Race / ghost / live / Versus: your run with a rival's mini-view (their real run on the same deal, same tick) and the
 *  header's race strip, as the app draws it (a 22 px row under the header, a dot a racer, yours ringed in gold). */
function rival(D: any) {
  const near = D.near;
  const tick = near.play as number;
  const me = trimmed(near.states[tick] as BurstState);
  const rt = Number(Object.keys(D.rival.states)[0]);
  const them = trimmed(D.rival.states[rt] as BurstState);
  const mine = near.split[tick];
  const theirs = D.rival.split[rt];
  const p = phone({ game: "burst", score: mine.total, time: 1 - me.tick / 5400, top: 74 });
  // the race strip row (app's race-strip.css: track on the line colour, 10 px dots, yours 14 px with a gold ring, the flag)
  const at = (v: number) => 16 + Math.round((v / 200) * (p.size.width - 16 - 16 - 22));
  const strip =
    `<div style="position:absolute;left:0;top:52px;width:${p.size.width}px;height:22px;background:#07070A">
      <div style="position:absolute;left:16px;right:38px;top:10px;height:2px;border-radius:1px;background:#2a2838"></div>
      <div style="position:absolute;left:${at(theirs.total) - 5}px;top:6px;width:10px;height:10px;border-radius:50%;background:#3FE6FF;box-shadow:0 0 0 1.5px #07070A"></div>
      <div style="position:absolute;left:${at(mine.total) - 7}px;top:4px;width:14px;height:14px;border-radius:50%;background:#58ffad;box-shadow:0 0 0 2px #F2C14E,0 0 0 3.5px #07070A"></div>
      <svg style="position:absolute;right:16px;top:0" viewBox="0 0 16 22" width="16" height="22"><rect x="1" y="2" width="1.6" height="19" fill="#A9A3BE"/>${[0, 1, 2]
        .flatMap((row) => [0, 1].map((col) => `<rect x="${3 + col * 5}" y="${2 + row * 4.5}" width="5" height="4.5" fill="${(row + col) % 2 === 0 ? "#07070A" : "#F4F1EA"}" stroke="#6b6680" stroke-width="0.5"/>`))
        .join("")}</svg>
    </div>`;
  drawLive(p, me);
  // the mini-view: the rival's own reactor, drawn by today's renderer and scaled into a card
  const off = document.createElement("canvas");
  const scale = 0.25;
  off.width = p.size.width * 2;
  off.height = p.size.height * 2;
  const octx = off.getContext("2d")!;
  octx.scale(2, 2);
  burstArtGameFor(REV, null).draw(octx, them, { width: p.size.width, height: p.size.height });
  const { ctx } = p;
  // the thumbnail leaves out the rival's own HUD line (its text would be under 10 px): the chamber from 34 px down
  const crop = 34;
  const cw = 132, tw = Math.round(p.size.width * scale), th = Math.round((p.size.height - crop) * scale);
  const cx = p.size.width - cw - 14, cy = 40;
  const ch = 22 + th + 58;
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(cx, cy, cw, ch, 10);
  ctx.fillStyle = "rgba(10, 10, 16, 0.9)";
  ctx.fill();
  ctx.strokeStyle = "#3FE6FF";
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.font = '800 11px "Archivo"';
  ctx.textBaseline = "middle";
  ctx.fillStyle = "#3FE6FF";
  ctx.textAlign = "left";
  ctx.fillText("● Rival", cx + 8, cy + 12);
  ctx.fillStyle = "#F2C14E";
  ctx.textAlign = "right";
  ctx.fillText(String(theirs.total), cx + cw - 8, cy + 12);
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(cx + (cw - tw) / 2, cy + 22, tw, th, 4);
  ctx.clip();
  ctx.drawImage(off, 0, crop * 2, p.size.width * 2, (p.size.height - crop) * 2, cx + (cw - tw) / 2, cy + 22, tw, th);
  ctx.restore();
  const left = (them.balls?.length ?? 0) as number;
  ctx.font = '700 10px "Archivo"';
  ctx.fillStyle = "#F4F1EA";
  ctx.textAlign = "left";
  ctx.fillText(`Wave ${them.wave} of 5 · ${left} atoms left`, cx + 8, cy + 22 + th + 12);
  ctx.fillStyle = "#58ffad";
  ctx.fillText(`Controlled splits ${theirs.ctrlN}`, cx + 8, cy + 22 + th + 28);
  ctx.fillText(`Clean waves ${theirs.cleanN} of 5`, cx + 8, cy + 22 + th + 44);
  ctx.restore();
  controls(p);
  p.ui.insertAdjacentHTML("beforeend", strip);
  return { tick, me: mine.total, rival: theirs.total };
}

/** The loss, new: the atom that ended the run, its real last 1.5 s traced, named in the world. */
function newLossCause(p: Phone, s: BurstState, r: any) {
  const cam = camera(s, p.size);
  const x = s.x / FP;
  const killer = [...s.balls].sort((a, b) => Math.hypot(a.x - s.x, a.y - 640 * FP) - Math.hypot(b.x - s.x, b.y - 640 * FP))[0];
  if (!killer) return;
  const { ctx } = p;
  ctx.save();
  ctx.fillStyle = "#ff4f6e";
  for (const t of r.trail as number[]) {
    const st = r.states[t] as BurstState;
    const b = st.balls.find((q) => q.id === killer.id);
    if (!b) continue;
    ctx.globalAlpha = 0.25 + 0.6 * (1 - (s.tick - t) / 90);
    ctx.fillRect(Math.round(b.x / FP) - 2, Math.round(cam.y(b.y / FP)) - 2, 4, 4);
  }
  ctx.restore();
  const name = ["AN L", "AN M", "AN S", "AN XS"][killer.size] ?? "AN";
  tag(p, Math.max(130, Math.min(260, x)), cam.floor - 200, `${name} ATOM ON YOUR LANE`, "#ff4f6e");
}

/* ------------------------------------------------------------------ the 8 s clip */

interface Clip {
  s: BurstState;
  score: number;
  callouts: { text: string; x: number; y: number; color: string; age: number }[];
  aim: { ball: Ball; zone: -1 | 0 | 1 } | null;
}

let clipCache: { key: string; frames: Clip[] } | null = null;

/**
 * A scripted 8 s scene on the run's own arena (the cannon driven like a player: 5 px a tick at most, leading its shot).
 * An S atom: the cannon slides under its left third and fires near the top of its bounce; both XS halves fly right,
 * off the lane; two beams take them (a controlled split). A second S: the cannon stands under its centre; the halves go
 * up high and narrow and come down together; two beams take them.
 */
function buildClip(D: any): Clip[] {
  const base = D.near.states[D.near.play] as BurstState;
  const s0 = only(base, [ball(2, 110, 330, 580, -700), ball(2, 300, 260, -580, 200)], { lives: 3 });
  const floorY = burstFloorY(s0);
  const bounce = burstBounceOf(s0);
  const rOf = (size: number) => burstRadius(s0, size);
  const tip = floorY - 36;
  const frames: Clip[] = [];
  let shipX = 200;
  let score = Math.max(0, (D.near.split[D.near.play] as { total: number }).total - 8);
  const callouts: Clip["callouts"] = [];
  let shots: { x: number; top: number }[] = [];
  let balls: Ball[] = s0.balls.map((b) => ({ ...b }));
  const A = balls[0]!;
  const B = balls[1]!;
  let popTick = -100, popX = 0, popY = 0, popSize = 0;
  const pairOf = new Map<Ball, Ball>();
  const bad = new Set<Ball>();
  const settled = new Set<Ball>();
  // the script: which atom to take next, from which third, and how high it must be when the beam meets it
  type Goal = { pick: () => Ball | undefined; zone: -1 | 0 | 1; minRise: number; after: number };
  const kidsOf = new Map<Ball, Ball[]>();
  const goals: Goal[] = [
    { pick: () => A, zone: -1, minRise: 200, after: 30 },
    { pick: () => kidsOf.get(A)?.slice().sort((p, q) => p.x - q.x)[0], zone: 0, minRise: 110, after: 16 },
    { pick: () => kidsOf.get(A)?.slice().sort((p, q) => p.x - q.x)[1], zone: 0, minRise: 90, after: 6 },
    { pick: () => B, zone: 0, minRise: 200, after: 18 },
    { pick: () => kidsOf.get(B)?.slice().sort((p, q) => p.x - q.x)[0], zone: 0, minRise: 120, after: 14 },
    { pick: () => kidsOf.get(B)?.slice().sort((p, q) => p.x - q.x)[1], zone: 0, minRise: 90, after: 6 },
  ];
  let gi = 0;
  let readyAt = 0;
  /** Where a beam fired now would meet `target` (x, its centre's height) if the cannon stood at the lead point. */
  function lead(target: Ball, zone: -1 | 0 | 1) {
    const g: Ball = { ...target };
    const r = rOf(g.size);
    for (let t = 1; t < 90; t++) {
      fly(g, r, floorY, bounce);
      if (tip - 9 * t <= g.y / FP + r) return { x: g.x / FP + zone * r * 0.62, y: g.y / FP, t };
    }
    return null;
  }
  let aim: Clip["aim"] = null;
  for (let tick = 0; tick < 480; tick++) {
    const goal = goals[gi];
    const target = goal?.pick();
    if (goal && target && balls.includes(target)) {
      const L = lead(target, goal.zone);
      if (L) {
        const dx = Math.max(-5, Math.min(5, L.x - shipX));
        shipX += dx;
        if (tick >= readyAt && Math.abs(L.x - shipX) < 1.5 && floorY - L.y >= goal.minRise && shots.length === 0) {
          // the goal moves on once its atom is gone (a miss fires again)
          shots.push({ x: shipX, top: tip });
          readyAt = tick + goal.after;
        }
      }
    } else if (goal && target && !balls.includes(target)) gi++;
    for (const b of balls) {
      const vy0 = b.vy;
      fly(b, rOf(b.size), floorY, bounce);
      if (pairOf.has(b) && !settled.has(b)) {
        if (Math.abs(b.x / FP - shipX) < 48 && b.y / FP > floorY - 140) bad.add(b);
        if (vy0 > 0 && b.vy < 0) settled.add(b);
      }
    }
    const keep: { x: number; top: number }[] = [];
    for (const sh of shots) {
      sh.top -= 9;
      const hit = balls.filter((b) => Math.abs(sh.x - b.x / FP) <= rOf(b.size) && sh.top <= b.y / FP + rOf(b.size)).sort((p, q) => q.y - p.y)[0];
      if (hit) {
        const r = rOf(hit.size);
        const zone = zoneOf(sh.x, hit, r);
        balls = balls.filter((b) => b !== hit);
        popTick = tick;
        popX = hit.x;
        popY = hit.y;
        popSize = hit.size;
        score += 1;
        settled.add(hit);
        if (hit.size < 3) {
          const kids = splitVel(zone, hit.size).map((v) => ({ size: hit.size + 1, x: hit.x, y: hit.y, vx: v.vx, vy: v.vy }));
          kidsOf.set(hit, kids);
          pairOf.set(kids[0]!, kids[1]!);
          pairOf.set(kids[1]!, kids[0]!);
          balls.push(...kids);
          callouts.push({ text: zone === 0 ? "CENTRE: BOTH UP ^^" : zone < 0 ? "LEFT THIRD: BOTH RIGHT >>" : "<< RIGHT THIRD: BOTH LEFT", x: hit.x / FP, y: hit.y / FP - r - 30, color: TEXT, age: tick });
        }
        const mate = pairOf.get(hit);
        if (mate && settled.has(mate) && !balls.includes(mate) && !bad.has(hit) && !bad.has(mate)) {
          score += 2;
          callouts.push({ text: "CONTROLLED SPLIT +1", x: hit.x / FP, y: hit.y / FP - 30, color: NEON, age: tick });
        }
        continue;
      }
      if (sh.top > 60) keep.push(sh);
    }
    shots = keep;
    if (tick % 2 === 0) {
      const sOut = only(base, balls, { x: Math.round(shipX * FP), tick: base.tick + tick, popTick: base.tick + popTick, popX, popY, popSize });
      sOut.shots = shots.map((sh) => ({ x: Math.round(sh.x * FP), top: Math.round(sh.top * FP), short: 0 }));
      const tgt = targetOf(sOut, shipX);
      aim = tgt ? { ball: tgt, zone: zoneOf(shipX, tgt, rOf(tgt.size)) } : null;
      frames.push({ s: sOut, score, callouts: callouts.filter((c) => tick - c.age < 70).map((c) => ({ ...c, age: tick - c.age })), aim });
    }
  }
  return frames;
}

function clip(t: number, D: any) {
  const key = String(D.near.play);
  if (!clipCache || clipCache.key !== key) clipCache = { key, frames: buildClip(D) };
  const i = Math.max(0, Math.min(clipCache.frames.length - 1, Math.round(t * 30)));
  const f = clipCache.frames[i]!;
  const p = phone({ game: "burst", score: f.score, time: 1 - (f.s.tick + 0) / 5400 });
  drawLive(p, f.s);
  if (f.aim && f.aim.ball.size < 3) {
    ghosts(p, f.s, f.aim.ball, f.aim.zone, { alpha: 0.7 });
    bands(p, f.s, f.aim.ball, f.aim.zone);
  } else if (f.aim) bands(p, f.s, f.aim.ball, f.aim.zone);
  const cam = camera(f.s, p.size);
  for (const c of f.callouts) {
    const a = c.age < 50 ? 1 : 1 - (c.age - 50) / 20;
    p.ctx.save();
    p.ctx.globalAlpha = Math.max(0.06, a);
    tag(p, Math.max(110, Math.min(280, c.x)), cam.y(c.y) - c.age * 0.25, c.text, c.color);
    p.ctx.restore();
  }
  controls(p);
  return { i };
}
