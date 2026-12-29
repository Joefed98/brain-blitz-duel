// Sprite artwork adapted from the signed gallery, 10 (6bcf68e7).
import {
  verticalCamera,
  type C,
  charge,
  glow,
  noGlow,
  rng,
  clock,
  sparks,
  finish,
  label,
} from "./retroOrbit.renderer";
import {
  type BurstState,
  burstCeilingOf,
  burstRadius,
  burstAtomsOf,
  BURST_SHORT_LEN,
  BURST_GOLD_R,
  BURST_COLOURS,
  burstLivesOf,
} from "./burst";
import { fusionRadius } from "./burstFusion";
import { BOUNCE_HEAVY, BOUNCE_LIGHT, FUSION_TUNING } from "./burstFusionTuning";
const WW = 390;
function atom(ctx: C, a: { r: number; col: string }, x: number, y: number, t: number) {
  const halo = ctx.createRadialGradient(x, y, a.r * 0.4, x, y, a.r * 2);
  halo.addColorStop(0, a.col + "66");
  halo.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = halo;
  ctx.fillRect(x - a.r * 2, y - a.r * 2, a.r * 4, a.r * 4);
  const g = ctx.createRadialGradient(x - a.r * 0.35, y - a.r * 0.35, a.r * 0.1, x, y, a.r);
  g.addColorStop(0, "#FFFFFF");
  g.addColorStop(0.35, a.col);
  g.addColorStop(1, "#140A2A");
  glow(ctx, a.col, 18);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, a.r, 0, 7);
  ctx.fill();
  noGlow(ctx);
  ctx.strokeStyle = "rgba(255,255,255,0.7)";
  ctx.lineWidth = 1.2;
  for (let i = 0; i < 2; i++) {
    ctx.beginPath();
    ctx.ellipse(x, y, a.r, a.r * 0.42, t / 600 + (i * Math.PI) / 2, 0, 7);
    ctx.stroke();
    const an = t / 200 + i * 3;
    ctx.fillStyle = "#FFFFFF";
    const ex = Math.cos(an) * a.r,
      ey = Math.sin(an) * a.r * 0.42,
      ro = t / 600 + (i * Math.PI) / 2;
    ctx.beginPath();
    ctx.arc(
      x + ex * Math.cos(ro) - ey * Math.sin(ro),
      y + ex * Math.sin(ro) + ey * Math.cos(ro),
      2.2,
      0,
      7,
    );
    ctx.fill();
  }
}
// Today's green phosphor chamber, made a reactor: its dark green field and scanlines, now with a core glow, rods and
// coolant behind glass, a glass sheen, lit side frames and a floor line in today's cyan-green.
const G = "#4BE88A",
  GD = "#2FBF6A",
  HUD_H = 52;
function chamber(ctx: C, FLOOR: number, WH: number, t: number) {
  const bg = ctx.createLinearGradient(0, 0, 0, WH);
  bg.addColorStop(0, "#061A12");
  bg.addColorStop(0.6, "#04130D");
  bg.addColorStop(1, "#020A07");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, WW, WH);
  const core = ctx.createRadialGradient(WW / 2, WH * 0.5, 20, WW / 2, WH * 0.5, WH * 0.6);
  core.addColorStop(0, `rgba(75,232,138,${0.16 + 0.05 * Math.sin(t / 500)})`);
  core.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = core;
  ctx.fillRect(0, 0, WW, WH);
  // today's faint stars (round 3: no rods, coolant streaks or scanlines behind the glass)
  const r = rng(3);
  for (let i = 0; i < 70; i++) {
    ctx.globalAlpha = 0.25 + 0.4 * r();
    ctx.fillStyle = "#CFFFE0";
    ctx.fillRect(Math.round(r() * WW), Math.round(r() * WH), 1, 1);
  }
  ctx.globalAlpha = 1;
  const glass = ctx.createLinearGradient(0, 0, WW, 0);
  glass.addColorStop(0, "rgba(200,255,220,0.10)");
  glass.addColorStop(0.08, "rgba(200,255,220,0.02)");
  glass.addColorStop(0.85, "rgba(200,255,220,0)");
  glass.addColorStop(1, "rgba(200,255,220,0.07)");
  ctx.fillStyle = glass;
  ctx.fillRect(0, 0, WW, WH);
  for (const x of [0, WW - 10]) {
    const g = ctx.createLinearGradient(x, 0, x + 10, 0);
    g.addColorStop(0, "#0E2A1C");
    g.addColorStop(1, "#071810");
    ctx.fillStyle = g;
    ctx.fillRect(x, 0, 10, WH);
    glow(ctx, G, 10);
    ctx.fillStyle = GD;
    ctx.fillRect(x === 0 ? 9 : WW - 10.5, 0, 1.5, WH);
    noGlow(ctx);
  }
  // today's HUD band: a darker strip under the header text, its cyan-green rule
  ctx.fillStyle = "rgba(2,10,7,0.72)";
  ctx.fillRect(0, 0, WW, HUD_H);
  glow(ctx, "#5CF0D8", 6);
  ctx.fillStyle = "rgba(92,240,216,0.55)";
  ctx.fillRect(0, HUD_H, WW, 1.5);
  noGlow(ctx);
  // the floor line (today's cyan-green)
  // The hold zones continue over the same glass below the contact line.
  glow(ctx, "#5CF0D8", 12);
  ctx.fillStyle = "#5CF0D8";
  ctx.fillRect(0, FLOOR, WW, 2);
  noGlow(ctx);
}
// Today's cannon, gold as today: the stepped pixel triangle on a 3 px grid, 33 px wide (8.5 % of 390), with today's
// details (a dark port under the tip, the band across the base with its two rivets, the notched feet). Round 5 lights
// it: a dark outline, a white-gold tip, four shade bands across each step (lit left, shaded right), a highlight on
// every step's top, a darker gold plinth and a shadow on the floor, and a glowing muzzle that flares white as it fires.
const CANNON = [1, 1, 1, 3, 3, 3, 5, 5, 7, 7, 9, 9, 11, 11];
function player(ctx: C, FLOOR: number, x: number, t: number, firing: boolean, alpha = 1) {
  const P = 2.55,
    y = FLOOR,
    top = y - CANNON.length * P,
    cx = Math.round(x);
  ctx.save();
  ctx.globalAlpha *= alpha;
  // light pool and shadow on the floor
  const pool = ctx.createRadialGradient(cx, y, 2, cx, y, 40);
  pool.addColorStop(0, "rgba(255,212,90,0.32)");
  pool.addColorStop(1, "rgba(255,212,90,0)");
  ctx.fillStyle = pool;
  ctx.fillRect(cx - 42, y - 30, 84, 36);
  ctx.fillStyle = "rgba(0,0,0,0.55)";
  ctx.fillRect(cx - 19, y + 3, 38, 2);
  // the glow and dark outline round the silhouette
  glow(ctx, firing ? "#FFFFFF" : "#FFD45A", firing ? 22 : 12);
  ctx.fillStyle = "#2A1A04";
  CANNON.forEach((n, row) =>
    ctx.fillRect(cx - (n * 3) / 2 - 1, top + row * P - 1, n * 3 + 2, P + 2),
  );
  noGlow(ctx);
  CANNON.forEach((n, row) => {
    const ry = top + row * P,
      x0 = cx - (n * 3) / 2;
    for (let i = 0; i < n; i++) {
      const u = n > 1 ? i / (n - 1) : 0.3;
      let col =
        row < 3
          ? "#FFF0B0"
          : u < 0.15
            ? "#FFE68A"
            : u < 0.45
              ? "#FFC93A"
              : u < 0.75
                ? "#E9A82A"
                : u < 0.95
                  ? "#B8761A"
                  : "#7A4A0C";
      if (row === 4 && i === 1) col = "#2A1A04"; // today's dark port under the tip
      if (row === 9) col = i === 2 || i === n - 3 ? "#FFE68A" : i === 0 ? "#B8761A" : "#5A3A08"; // the base band and its rivets
      if (row === 13 && (i === 2 || i === n - 3)) col = "#2A1A04"; // the notched feet
      if (firing && row < 6 && col !== "#2A1A04") col = "#FFFFFF";
      ctx.fillStyle = col;
      ctx.fillRect(x0 + i * 3, ry, 3, P);
    }
    // a highlight on each step's top edge
    if (row === 0 || CANNON[row - 1] !== n) {
      ctx.fillStyle = "rgba(255,251,230,0.75)";
      ctx.fillRect(x0, ry, n * 3 - 3, 1);
    }
  });
  // the plinth: a darker gold step under it, lit along its top
  ctx.fillStyle = "#2A1A04";
  ctx.fillRect(cx - 18, y - 4, 36, 6);
  ctx.fillStyle = "#6A440C";
  ctx.fillRect(cx - 17, y - 3, 34, 4);
  ctx.fillStyle = "#C8861E";
  ctx.fillRect(cx - 17, y - 3, 34, 1);
  // the muzzle: a white-hot point with a soft gold glow, pulsing, a white flare as it fires
  const mr = firing ? 18 : 9 + 2 * Math.sin(t / 160),
    my = top - 1;
  const mg = ctx.createRadialGradient(cx, my, 0, cx, my, mr);
  mg.addColorStop(0, firing ? "rgba(255,255,255,0.95)" : "rgba(255,246,204,0.85)");
  mg.addColorStop(0.4, "rgba(255,212,90,0.45)");
  mg.addColorStop(1, "rgba(255,212,90,0)");
  ctx.fillStyle = mg;
  ctx.fillRect(cx - mr, my - mr, mr * 2, mr * 2);
  ctx.fillStyle = "#FFFFFF";
  ctx.fillRect(cx - 1.5, top, 3, 3);
  if (firing) {
    ctx.fillStyle = "#FFFFFF";
    for (const [dx, dy] of [
      [-6, -4],
      [6, -4],
      [-4, -8],
      [4, -8],
    ] as const)
      ctx.fillRect(cx + dx - 1, my + dy - 1, 2, 2);
  }
  ctx.restore();
}
/**
 * burstRev 18's marks, drawn plainly inside each atom's own circle: a white double ring on an unstable atom, a small arrow
 * (up: light, down: heavy) for its bounce, and the boss's unbroken rings round its body.
 */
function fusionMarks(ctx: C, s: BurstState, b: BurstState["balls"][number], x: number, y: (v: number) => number) {
  const cy = b.y / 256,
    body = burstRadius(s, b.size),
    ring = (r: number, col: string, w: number) => {
      ctx.strokeStyle = col;
      ctx.lineWidth = w;
      ctx.beginPath();
      ctx.ellipse(x, (y(cy - r) + y(cy + r)) / 2, r, (y(cy + r) - y(cy - r)) / 2, 0, 0, Math.PI * 2);
      ctx.stroke();
    };
  for (let i = 1; i <= (b.ring ?? 0); i++) ring(body + i * FUSION_TUNING.ringPx - 1.5, "#ffd45a", 3);
  if (b.unstable) {
    ring(body - 1.5, "white", 3);
    ring(body * 0.55, "white", 2);
  }
  if (b.bounce === BOUNCE_LIGHT || b.bounce === BOUNCE_HEAVY) {
    const h = Math.max(3, body * 0.28) * (b.bounce === BOUNCE_LIGHT ? 1 : -1),
      my = y(cy);
    ctx.fillStyle = "#0a1a12";
    ctx.beginPath();
    ctx.moveTo(x - Math.abs(h), my + h * 0.6);
    ctx.lineTo(x + Math.abs(h), my + h * 0.6);
    ctx.lineTo(x, my - h);
    ctx.fill();
  }
}
export function drawReactor(ctx: C, s: BurstState, size: { width: number; height: number }) {
  ctx.save();
  const scale = size.width / 390,
    h = size.height / scale,
    t = clock(s.tick),
    floor = h - Math.max(32, h * 0.05);
  ctx.scale(scale, scale);
  chamber(ctx, floor, h, t);
  const ceil = burstCeilingOf(s);
  // Keep the floor and the lowest 100 px (all cannon contacts) at native scale.
  const spans: [number, number][] = s.balls.map((b) => {
    const r = fusionRadius(s, b);
    return [b.y / 256 - r, b.y / 256 + r];
  });
  if ((s.gn ?? -1) >= 0) {
    const cy = (s.gy ?? 0) / 256;
    spans.push([cy - BURST_GOLD_R, cy + BURST_GOLD_R]);
  }
  const y = verticalCamera(ceil, 550, 55, floor - 100, spans);
  const x = s.x / 256,
    win = !!s.done,
    ended = !!s.ended;
  ctx.fillStyle = "#49faad88";
  ctx.fillRect(9, y(ceil), 372, 2);
  for (const shot of s.shots) {
    const top = y(shot.top / 256),
      height = (shot.short ? y(shot.top / 256 + BURST_SHORT_LEN) : floor) - top;
    glow(ctx, "#4be88a", 12);
    ctx.fillStyle = "#58ffad";
    ctx.fillRect(shot.x / 256 - 3, top, 6, height);
    ctx.fillStyle = "white";
    ctx.fillRect(shot.x / 256 - 1, top, 2, height);
    noGlow(ctx);
  }
  if (s.miss && s.tick - s.miss.tick < 35) {
    const mx = s.miss.x / 256,
      my = y(s.miss.y / 256);
    ctx.fillStyle = "#ff4f6e70";
    ctx.fillRect(mx - 2, my, 4, floor - my);
    label(ctx, "×", mx, Math.max(69, my + 14), "#ff4f6e", "center", 24);
  }
  // Project both contact edges, including atoms that straddle the change of scale.
  function drawAtom(cx: number, cy: number, r: number, col: string) {
    const top = y(cy - r);
    const bottom = y(cy + r);
    ctx.save();
    ctx.translate(cx, (top + bottom) / 2);
    ctx.scale(1, (bottom - top) / (2 * r));
    atom(ctx, { r, col }, 0, 0, t);
    ctx.restore();
  }
  for (const b of s.balls) {
    const bx = b.x / 256,
      by = b.y / 256;
    drawAtom(bx, by, burstRadius(s, b.size), BURST_COLOURS[b.size]!);
    if (s.fu) fusionMarks(ctx, s, b, bx, y);
    if (s.carriers?.some((a) => a.id === b.id)) label(ctx, "+", bx, y(by), "white", "center");
  }
  if ((s.gn ?? -1) >= 0) drawAtom((s.gx ?? 0) / 256, (s.gy ?? 0) / 256, BURST_GOLD_R, "#ffd45a");
  for (const i of s.icons)
    label(
      ctx,
      ["B", "+", "F", "D"][i.kind] ?? "+",
      i.x / 256,
      y(i.y / 256),
      "#ffd45a",
      "center",
      14,
    );
  if (!ended || win)
    player(ctx, floor, x, t, !!s.shots.length, s.invuln && Math.floor(t / 90) % 2 ? 0.45 : 1);
  if (s.fu && !ended) {
    // The shield: a dome over the cannon's box; the fusion: a ring opening where the two met.
    if (s.shield) {
      ctx.strokeStyle = "#9fe8ff";
      ctx.lineWidth = 2;
      ctx.strokeRect(x - 18, floor - 37, 36, 37);
    }
    const age = (s.tick - s.fu.fuseAt) / 24;
    if (age < 1) {
      ctx.globalAlpha = 1 - age;
      ctx.strokeStyle = "white";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(s.fu.fuseX / 256, y(s.fu.fuseY / 256), 10 + 60 * age, 0, 7);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }
  }
  label(ctx, "WAVE " + Math.min(5, s.wave) + " OF 5", 10, 18);
  for (let i = 0; i < burstLivesOf(s); i++)
    for (let j = 0; j < 3; j++) {
      ctx.fillStyle = i < s.lives ? "#ffd45a" : "#4a4030";
      ctx.fillRect(153 + i * 18 - j * 3, 12 + 4 * j, 3 + j * 6, 4);
    }
  label(
    ctx,
    "ATOMS LEFT " + (s.fu ? (s.wave ? s.fu.worth[s.wave - 1]! - s.fu.done[s.wave - 1]! : 0) : s.balls.reduce((a, b) => a + burstAtomsOf(b.size), 0)),
    380,
    18,
    "#aaffcf",
    "right",
  );
  label(
    ctx,
    s.fu ? (s.shield ? "SHIELD" : "") : s.freeze ? "FREEZE " + Math.ceil(s.freeze / 60) : s.burst ? "BURST" : s.double ? "DOUBLE" : "",
    380,
    38,
    "#9fe8ff",
    "right",
    10,
  );
  if (!ended && s.tick - s.popTick < 18)
    sparks(ctx, s.popX / 256, y(s.popY / 256), (s.tick - s.popTick) / 18, "#6bff9a", 26);
  charge(ctx, s, h);
  finish(
    ctx,
    "reactor",
    ended,
    s.tick,
    h,
    win,
    [
      { label: "ATOMS", value: s.hits },
      { label: "WAVES", value: s.cleared },
    ],
    (k) => {
      if (win) {
        const px = s.popX / 256,
          py = y(s.popY / 256);
        sparks(ctx, px, py, k, "#6bff9a", 96);
        ctx.save();
        glow(ctx, "#ffd45a", 14);
        ctx.globalAlpha = 1 - k * k;
        for (const radius of [136, 180]) {
          ctx.strokeStyle = radius === 136 ? "#fff2ab" : "#ffd45a";
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.arc(px, py, 8 + radius * Math.sqrt(k), 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.restore();
        sparks(ctx, px, py, k * 0.75, "#ffd45a", 152);
        glow(ctx, G, 18);
        ctx.fillStyle = G;
        ctx.fillRect(0, floor - 1, WW, 3);
        noGlow(ctx);
        for (const d of [-1, 1])
          atom(ctx, { r: 9 * (1 - k) + 1, col: "#6bff9a" }, px + d * k * 65, py - k * 45, t);
      } else {
        ctx.fillStyle = "rgba(255,42,52," + 0.48 * (1 - k) + ")";
        ctx.fillRect(0, 0, 390, h);
        ctx.save();
        ctx.translate(x, floor - 18);
        ctx.rotate(k * 2);
        player(ctx, 18, 0, t, false, 1 - k);
        ctx.restore();
        sparks(ctx, x, floor - 24, k, "#ff435a", 110);
        sparks(ctx, x, floor - 24, k * 0.85, "#ffd45a", 105);
      }
    },
  );
  ctx.restore();
}
