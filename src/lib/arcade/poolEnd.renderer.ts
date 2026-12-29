/**
 * Cue Ball's finish seen from above (poolRev 9; display only): the light at a pocket, its run along the two rails, the
 * beam and the ring over the cloth, a ball's white trail and the room's dimming. The 3D view draws the same from the same
 * timing (poolEnd.ts) with its own meshes, so its figures are here too.
 */
import { POOL_CB, POOL_CL, POOL_CR, POOL_CT, POOL_CUE, POOL_MID_Y, POOL_BLACK, POOL_H, POOL_W, type PoolState } from "./pool";
import type { PoolEndView, PoolLight, PoolSpot } from "./poolEnd";

const at01 = (v: number) => Math.max(0, Math.min(1, v));
const smooth = (a: number, b: number, v: number) => {
  const k = at01((v - a) / (b - a));
  return k * k * (3 - 2 * k);
};

/** How strong each part of a pocket's light is (0 to 1) and how far its ring has run (world px). */
export function poolLightNow(l: PoolLight, still: boolean): { flare: number; rails: number; beam: number; ring: number; ringAt: number } {
  const t = l.since;
  if (t < 0 && !still) return { flare: 0, rails: 0, beam: 0, ring: 0, ringAt: 0 };
  if (!l.win) {
    const a = smooth(0, 120, t) * (1 - smooth(260, 880, t));
    return { flare: 0.62 * a, rails: 0.5 * a, beam: 0, ring: 0, ringAt: 0 };
  }
  // The win: up at once, over the whole table, then down to a glow that stays.
  if (still) return { flare: 0.34, rails: 0.34, beam: 0.5, ring: 0, ringAt: 0 };
  const up = smooth(0, 260, t);
  // A shot that ends as the black drops still gives the light its moment.
  const rest = Math.min(l.rest, t - 200);
  const down = smooth(500, 2300, rest);
  return {
    flare: up * (1 - 0.66 * down),
    rails: smooth(60, 420, t) * (1 - 0.66 * down),
    beam: smooth(120, 520, t) * (1 - 0.5 * down),
    ring: smooth(0, 200, rest) * (1 - smooth(1300, 2300, rest)),
    ringAt: 40 + 620 * (1 - Math.pow(1 - at01(rest / 2200), 2)),
  };
}

/** The rails' ends the light runs to from a pocket: along each cushion to the next pocket (world px, on the rail). */
export function poolRailRuns(p: PoolSpot): { x0: number; y0: number; x1: number; y1: number }[] {
  const left = p.x < POOL_W / 2;
  const x = left ? POOL_CL - 9 : POOL_CR + 9;
  if (Math.abs(p.y - POOL_MID_Y) < 20)
    return [
      { x0: x, y0: p.y, x1: x, y1: POOL_CT },
      { x0: x, y0: p.y, x1: x, y1: POOL_CB },
    ];
  const y = p.y < POOL_MID_Y ? POOL_CT - 9 : POOL_CB + 9;
  return [
    { x0: x, y0: p.y, x1: x, y1: POOL_MID_Y },
    { x0: p.x, y0: y, x1: left ? POOL_CR : POOL_CL, y1: y },
  ];
}

const WARM = "255,214,122";

function glow(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, a: number, core = "255,246,214"): void {
  if (a <= 0.01) return;
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, `rgba(${core},${a})`);
  g.addColorStop(0.18, `rgba(${WARM},${a * 0.72})`);
  g.addColorStop(0.5, `rgba(${WARM},${a * 0.2})`);
  g.addColorStop(1, `rgba(${WARM},0)`);
  ctx.fillStyle = g;
  ctx.fillRect(x - r, y - r, r * 2, r * 2);
}

/** A white streak behind a rolling ball: the shot at the black, and the white before it. */
export function drawPoolTrail(ctx: CanvasRenderingContext2D, pts: readonly { x: number; y: number }[], width: number): void {
  const n = pts.length;
  if (n < 3) return;
  ctx.save();
  ctx.lineCap = "round";
  for (let i = 1; i < n; i++) {
    const a = i / n;
    ctx.strokeStyle = `rgba(236,255,236,${0.5 * a * a})`;
    ctx.lineWidth = width * (0.25 + 0.75 * a);
    ctx.beginPath();
    ctx.moveTo(pts[i - 1]!.x, pts[i - 1]!.y);
    ctx.lineTo(pts[i]!.x, pts[i]!.y);
    ctx.stroke();
  }
  ctx.restore();
}

/** The balls whose streaks show: only on a shot that plays the black. */
export const POOL_TRAIL_IDS = [POOL_CUE, POOL_BLACK] as const;

/** Each streak of the shot in play so far (world px), oldest first: the ball's last few places. */
export function poolTrails(s: PoolState, track: readonly { tick: number; balls: { id: number; x: number; y: number; down: number }[] }[], ended = 0): { x: number; y: number }[][] {
  if (s.firstHit !== POOL_BLACK && !s.shotBlack) return [];
  const last = track[track.length - 1];
  if (!last || track.length < 4 || last.tick < s.tick - 1) return [];
  // Once the run is over the streaks run out where they lie.
  const gone = Math.floor(ended / 16);
  if (gone > 18) return [];
  return POOL_TRAIL_IDS.map((id) => {
    const out: { x: number; y: number }[] = [];
    for (let i = Math.max(0, track.length - 22 + gone); i < track.length; i++) {
      // The state the clock ends on has the balls settled already: no part of the way they rolled.
      if (s.over && track[i]!.tick >= s.tick) break;
      const b = track[i]!.balls.find((q) => q.id === id);
      if (b && !b.down) out.push({ x: b.x / 256, y: b.y / 256 });
    }
    const a = out[0];
    const z = out[out.length - 1];
    return a && z && Math.hypot(a.x - z.x, a.y - z.y) > 6 ? out : [];
  });
}

/** The win's light on the cloth itself: the beam, the ring and the wash (both views; the context adds light). */
export function paintPoolLight(ctx: CanvasRenderingContext2D, l: PoolLight, k: ReturnType<typeof poolLightNow>): void {
  const { x, y } = l.pocket;
  if (l.win) {
    ctx.save();
    ctx.beginPath();
    ctx.rect(POOL_CL, POOL_CT, POOL_CR - POOL_CL, POOL_CB - POOL_CT);
    ctx.clip();
    // The beam: out of the pocket across the cloth, widening.
    const to = Math.atan2(POOL_MID_Y + (y < POOL_MID_Y ? 160 : y > POOL_MID_Y + 20 ? -160 : 0) - y, POOL_W / 2 - x);
    const far = 640;
    const b = ctx.createRadialGradient(x, y, 6, x, y, far);
    b.addColorStop(0, `rgba(255,214,186,${0.058 * k.beam})`);
    b.addColorStop(0.3, `rgba(232,190,160,${0.055 * k.beam})`);
    b.addColorStop(1, "rgba(210,170,140,0)");
    // Many thin leaves, so its sides fall away softly.
    for (let i = 0; i < 9; i++) {
      const wide = 0.33 - i * 0.022;
      ctx.fillStyle = b;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.arc(x, y, far, to - wide, to + wide);
      ctx.closePath();
      ctx.fill();
    }
    // The ring running out over the cloth, a wash of light behind it.
    if (k.ring > 0.01) {
      const R = k.ringAt;
      const g = ctx.createRadialGradient(x, y, Math.max(0, R - 190), x, y, R + 6);
      g.addColorStop(0, "rgba(230,196,160,0)");
      g.addColorStop(0.9, `rgba(232,196,164,${0.14 * k.ring})`);
      g.addColorStop(0.965, `rgba(250,220,190,${0.21 * k.ring})`);
      g.addColorStop(1, "rgba(230,196,160,0)");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, POOL_W, POOL_H);
    }
    ctx.restore();
  }
  if (l.win) {
    // The whole near cloth takes the light.
    const wash = ctx.createRadialGradient(x, y, 40, x, y, 520);
    wash.addColorStop(0, `rgba(246,208,160,${0.46 * k.flare})`);
    wash.addColorStop(0.5, `rgba(226,184,150,${0.30 * k.flare})`);
    wash.addColorStop(1, "rgba(220,180,140,0)");
    ctx.fillStyle = wash;
    ctx.fillRect(POOL_CL, POOL_CT, POOL_CR - POOL_CL, POOL_CB - POOL_CT);
  }
}

/** Under the balls' light, over the table: the room dims, then the pocket's light. */
export function drawPoolEnd(ctx: CanvasRenderingContext2D, v: PoolEndView): void {
  if (v.dusk > 0) {
    // A cold dark on the cloth, deepest at the near end, as the lamps go down; the wood keeps most of its shine.
    const dark = (k: number, x: number, y: number, w: number, h: number) => {
      const g = ctx.createLinearGradient(0, 0, 0, POOL_H);
      g.addColorStop(0, `rgba(3,14,22,${0.44 * k})`);
      g.addColorStop(1, `rgba(2,12,24,${0.72 * k})`);
      ctx.fillStyle = g;
      ctx.fillRect(x, y, w, h);
    };
    dark(0.3 * v.dusk, 0, 0, POOL_W, POOL_H);
    // The cloth with its cushions, out to the wood.
    const c = 8;
    dark(0.85 * v.dusk, POOL_CL - c, POOL_CT - c, POOL_CR - POOL_CL + 2 * c, POOL_CB - POOL_CT + 2 * c);
  }
  const l = v.light;
  if (!l) return;
  const k = poolLightNow(l, v.still);
  if (k.flare <= 0.01 && k.beam <= 0.01) return;
  const { x, y } = l.pocket;
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  // Along both rails, brightest at the pocket.
  for (const r of poolRailRuns(l.pocket)) {
    const reach = 0.25 + 0.75 * at01(k.rails * 1.4);
    const x1 = r.x0 + (r.x1 - r.x0) * reach;
    const y1 = r.y0 + (r.y1 - r.y0) * reach;
    for (const [w, a] of [
      [16, 0.3],
      [6, 0.55],
      [1.8, 0.95],
    ] as const) {
      const g = ctx.createLinearGradient(r.x0, r.y0, x1, y1);
      g.addColorStop(0, `rgba(${WARM},${a * k.rails})`);
      g.addColorStop(l.win ? 0.8 : 0.4, `rgba(${WARM},${a * k.rails * (l.win ? 0.62 : 0.3)})`);
      g.addColorStop(1, `rgba(${WARM},0)`);
      ctx.strokeStyle = g;
      ctx.lineWidth = w;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(r.x0, r.y0);
      ctx.lineTo(x1, y1);
      ctx.stroke();
    }
    // The light catches the pocket it runs to.
    if (l.win) glow(ctx, r.x1, r.y1, 92, 0.85 * k.rails * smooth(0.5, 1, reach));
  }
  paintPoolLight(ctx, l, k);
  glow(ctx, x, y, l.win ? 190 : 110, k.flare);
  if (l.win && k.flare > 0.4) {
    // The star at its heart.
    const a = (k.flare - 0.4) / 0.6;
    ctx.fillStyle = `rgba(255,252,236,${0.9 * a})`;
    for (const [w, h] of [
      [58 * a, 1.3],
      [1.3, 46 * a],
    ] as const) {
      ctx.beginPath();
      ctx.ellipse(x, y, w, h, 0.12, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}
