// Sprite artwork adapted from the signed gallery, 08 (6bcf68e7).
import {
  type C,
  charge,
  glow,
  noGlow,
  rr,
  rng,
  clock,
  chip,
  pips,
  space,
  sparks,
  finish,
  label,
} from "./retroOrbit.renderer";
import {
  CROSS_DOCKS,
  crossFastAward,
  crossColumnCentreFp,
  crossCourse,
  crossLivesOf,
  crossSurvived,
  CROSS_KIND_BUS,
  CROSS_KIND_ISLAND,
  CROSS_HOP_TICKS,
  CROSS_RUN_TICKS,
  CROSS_PLAYER_R,
  type CrossState,
} from "./cross";
import { CROSS_CARGO_RUN_TICKS } from "./crossCargo";
const WW = 390;
const P = 3;
const px = (ctx: C, x: number, y: number, w: number, h: number, c: string) => {
  ctx.fillStyle = c;
  ctx.fillRect(Math.round(x), Math.round(y), w, h);
};
const shade = (hex: string, k: number) => {
  const n = parseInt(hex.slice(1), 16);
  const f = (v: number) =>
    Math.round(Math.min(255, Math.max(k > 0 ? v + (255 - v) * k : v * (1 + k), 0)));
  return `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})`;
};
// Today's ship: a pixel capsule in its colour with segment lines, a dark cockpit at the nose, exhaust nubs.
// Upgraded: the same sprite, lit (a light top row, a shade row below), a soft glow in its colour, an engine flicker.
function ship(
  ctx: C,
  x: number,
  y: number,
  w: number,
  h: number,
  col: string,
  dir: number,
  t: number,
) {
  ctx.save();
  ctx.translate(Math.round(x + w / 2), Math.round(y));
  if (dir < 0) ctx.scale(-1, 1);
  const bw = w - 12,
    bh = Math.max(4, Math.round(h / P)) * P,
    L = -w / 2 + 6,
    T = -bh / 2;
  ctx.fillStyle = "rgba(0,0,0,0.35)";
  ctx.fillRect(L + 6, bh / 2 + 3, bw - 6, P);
  glow(ctx, col, 8);
  px(ctx, L, T + P, bw, bh - 2 * P, col);
  noGlow(ctx);
  px(ctx, L + P, T, bw - 2 * P, P, shade(col, 0.45)); // lit top row (stepped corners)
  px(ctx, L + P, T + P, bw - 2 * P, P, shade(col, 0.2));
  px(ctx, L + P, T + bh - P, bw - 2 * P, P, shade(col, -0.35)); // shade row
  px(ctx, L, T + bh - 2 * P, bw, P, shade(col, -0.18));
  for (let i = L + 4 * P; i < L + bw - 7 * P; i += 4 * P)
    px(ctx, i, T + 2 * P, P, bh - 4 * P, shade(col, -0.22)); // segments
  px(ctx, L + bw, T + 2 * P, 2 * P, bh - 4 * P, shade(col, -0.1)); // nose
  px(ctx, L + bw - 6 * P, T + 2 * P, 3 * P, bh - 5 * P, "#121833");
  px(ctx, L + bw - 5 * P, T + 2 * P, P, P, "#BFFBFF"); // cockpit
  px(ctx, L - 2 * P, T + P, 2 * P, P, "#F2A23A");
  px(ctx, L - 2 * P, T + bh - 2 * P, 2 * P, P, "#F2A23A"); // nubs
  const fl = Math.floor(t / 70) % 3;
  px(ctx, L - (3 + fl) * P, -P / 2 - 1, (2 + fl) * P, P + 2, fl ? "#FFE08A" : "#FF9A3D");
  ctx.restore();
}
// Today's freighter: a train of grey and coloured containers with a white cab, square pixel boxes. Now you can
// ride it: a thin cyan rim round its roof and running lights along its foot.
function freighter(ctx: C, x: number, y: number, w: number, h: number, t: number, seed: number) {
  const cols = ["#5A6070", "#3EB4E0", "#5A6070", "#8EE04A", "#5A6070", "#F2782F"];
  const n = Math.floor((w - 26) / 24),
    bh = Math.round(h / P) * P,
    T = Math.round(y - bh / 2);
  x = Math.round(x);
  for (let i = 0; i < n; i++) {
    const c = cols[(i + seed) % cols.length]!,
      X0 = x + i * 24;
    px(ctx, X0, T, 21, bh, c);
    px(ctx, X0, T, 21, P, shade(c, 0.35));
    px(ctx, X0, T + bh - P, 21, P, shade(c, -0.35));
    px(ctx, X0 + 6, T + P, P, bh - 2 * P, shade(c, -0.2));
    px(ctx, X0 + 12, T + P, P, bh - 2 * P, shade(c, -0.2));
  }
  const cx = x + n * 24;
  px(ctx, cx, T, 24, bh, "#E8ECF4");
  px(ctx, cx, T + bh - P, 24, P, "#A8B0C4");
  px(ctx, cx + 3, T + 3, 15, P * 3, "#1A2342");
  px(ctx, cx + 6, T + 3, P, P, "#BFFBFF");
  glow(ctx, "#36E2F5", 6);
  ctx.strokeStyle = "rgba(54,226,245,0.85)";
  ctx.lineWidth = 2;
  ctx.strokeRect(x - 1, T - 1, n * 24 + 26, bh + 2);
  noGlow(ctx);
  for (let i = 0; i < (n * 24 + 24) / 12; i++)
    px(
      ctx,
      x + 3 + i * 12,
      T + bh + 2,
      P,
      2,
      Math.floor(t / 150 + i) % 4 === 0 ? "#FFFFFF" : "#36E2F5",
    );
}
// Round 3: the astronaut redrawn so it reads at once: a round white helmet with a gold visor, a backpack behind the
// shoulders, a chest panel, arms with grey gloves, two legs and boots. 13 × 16 sprite pixels at 3 px: 39 × 48 px
// (10 % of the width). Today's white suit and gold visor; a dark outline keeps it clear on every lane.
const SUIT = [
  "....WWWWW....",
  "...WWWWWWS...",
  "..WWVVVVVWS..",
  "..WVVHHVVVS..",
  "..WVVVHVVDS..",
  "..WWDDDDDWS..",
  "...WWWWWWS...",
  ".PPPWWWWSPPP.",
  "WWPWWCRBWSPWS",
  "WW.WWCCCWS.WS",
  "WW.WWWWWWS.WS",
  "KK.WWWKWWS.KK",
  "...WWS.WWS...",
  "...WWS.WWS...",
  "...WWS.WWS...",
  "..KKKK.KKKK..",
];
const SUIT_C: Record<string, string> = {
  W: "#F4F6FC",
  S: "#B9C2D8",
  V: "#E39A1C",
  D: "#8A5410",
  H: "#FFF4C8",
  P: "#8890A8",
  C: "#3ED6E6",
  R: "#FF5C5C",
  B: "#4BE37A",
  K: "#7A8298",
};
function astronaut(ctx: C, x: number, y: number, hop: number, riding: boolean) {
  ctx.save();
  ctx.translate(Math.round(x), Math.round(y - hop * 10));
  if (hop > 0) {
    glow(ctx, "#7CF4FF", 12);
    px(ctx, -2 * P, 8 * P, P, 2 * P, "rgba(124,244,255,0.85)");
    px(ctx, P, 8 * P, P, 2 * P, "rgba(124,244,255,0.85)");
    noGlow(ctx);
  }
  const ox = -6.5 * P,
    oy = -8 * P;
  ctx.fillStyle = "#141A33"; // outline
  SUIT.forEach((r, j) =>
    [...r].forEach((ch, i) => {
      if (ch !== ".")
        for (const [dx, dy] of [
          [-1, 0],
          [1, 0],
          [0, -1],
          [0, 1],
        ] as const)
          ctx.fillRect(ox + i * P + dx, oy + j * P + dy, P, P);
    }),
  );
  glow(ctx, "rgba(255,255,255,0.45)", 6);
  SUIT.forEach((r, j) =>
    [...r].forEach((ch, i) => {
      if (ch !== ".") {
        ctx.fillStyle = SUIT_C[ch]!;
        ctx.fillRect(ox + i * P, oy + j * P, P, P);
      }
    }),
  );
  noGlow(ctx);
  ctx.restore();
}
// Round 1's docking squares, now a skill layer: land in a bay to score the crossing.
const BAYS = 5,
  BAY_W = 52;
const bayX = (i: number) => 22 + i * ((WW - 44 - BAY_W) / (BAYS - 1));
/** crossRev 18: the five cargo symbols, each its own shape and colour (plain until the art pass). */
const CARGO_COLOURS = ["#FFD45A", "#FF7AC6", "#7CDC6A", "#36E2F5", "#FF8750"] as const;
function cargoSymbol(ctx: C, bay: number, x: number, y: number, r: number) {
  ctx.beginPath();
  if (bay === 0) ctx.arc(x, y, r, 0, Math.PI * 2);
  else if (bay === 4) {
    const t = r * 0.38;
    ctx.rect(x - t, y - r, t * 2, r * 2);
    ctx.rect(x - r, y - t, r * 2, t * 2);
  } else {
    const points = bay === 1 ? [[0, -1], [1, 0.85], [-1, 0.85]] : bay === 2 ? [[-0.9, -0.9], [0.9, -0.9], [0.9, 0.9], [-0.9, 0.9]] : [[0, -1.1], [0.85, 0], [0, 1.1], [-0.85, 0]];
    points.forEach(([px, py], i) => (i ? ctx.lineTo(x + px! * r, y + py! * r) : ctx.moveTo(x + px! * r, y + py! * r)));
    ctx.closePath();
  }
  ctx.fillStyle = CARGO_COLOURS[bay]!;
  ctx.fill();
}
/** A symbol on a dark plate, so it reads on any hull. */
function cargoPlate(ctx: C, bay: number, x: number, y: number, r = 8) {
  ctx.fillStyle = "rgba(5,9,26,0.88)";
  rr(ctx, x - r - 4, y - r - 4, r * 2 + 8, r * 2 + 8, 5);
  ctx.fill();
  cargoSymbol(ctx, bay, x, y, r);
}

export function drawDock(ctx: C, s: CrossState, size: { width: number; height: number }) {
  ctx.save();
  const scale = size.width / 390,
    WH = size.height / scale,
    t = clock(s.tick);
  ctx.scale(scale, scale);
  space(ctx, WH, t, true);
  const ROWS = 12,
    dockH = 104,
    deckH = 60,
    laneH = (WH - deckH - dockH) / ROWS;
  const rowY = (r: number) => (r === 0 ? WH - 30 : r > ROWS ? 74 : WH - 60 - (r - 0.5) * laneH);
  const win = crossSurvived(s),
    cargo = s.cargo,
    runTicks = cargo ? CROSS_CARGO_RUN_TICKS : CROSS_RUN_TICKS,
    ended = win || s.dead || s.tick >= runTicks;
  const docked = win || (s.tick < s.pauseUntil && s.tick - s.hitTick >= 60);
  const inBay = s.dock ?? 0;
  for (let r = 1; r <= ROWS; r++) {
    const lane = crossCourse(s).lanes[r - 1]!,
      y = rowY(r);
    const L = {
      k: lane.kind === CROSS_KIND_ISLAND ? "s" : lane.kind === CROSS_KIND_BUS ? "r" : "t",
    };
    if (L.k === "s") {
      // today's rest band: purple with magenta edges
      ctx.fillStyle = "rgba(110,40,140,0.55)";
      ctx.fillRect(0, y - laneH / 2, WW, laneH);
      glow(ctx, "#E040D8", 8);
      ctx.fillStyle = "#E040D8";
      ctx.fillRect(0, y - laneH / 2, WW, 2);
      ctx.fillRect(0, y + laneH / 2 - 2, WW, 2);
      noGlow(ctx);
      ctx.fillStyle = "rgba(255,180,255,0.35)";
      for (let i = 0; i < WW; i += 26) ctx.fillRect(i + 4, y - 1, 12, 2);
    } else if (L.k === "r") {
      // today's freighter track: a dark band with orange dashed edges
      ctx.fillStyle = "rgba(20,22,34,0.75)";
      ctx.fillRect(0, y - laneH / 2, WW, laneH);
      ctx.fillStyle = "#F2A23A";
      for (let i = 0; i < WW; i += 16) {
        ctx.fillRect(i, y - laneH / 2, 9, 2);
        ctx.fillRect(i, y + laneH / 2 - 2, 9, 2);
      }
    } else {
      ctx.fillStyle = "rgba(60,200,230,0.35)";
      for (let i = 0; i < WW; i += 30) ctx.fillRect(i + 8, y + laneH / 2 - 1, 10, 2);
    }
    if (L.k === "s") continue;
    const w = lane.blockW / 256,
      period = lane.period / 256;
    const origin = (lane.phase + lane.speed * lane.dir * (s.tick - s.crossStart)) / 256;
    for (let x = origin - Math.ceil(origin / period) * period; x < 390; x += period) {
      if (x + w < 0) continue;
      if (L.k === "t")
        ship(
          ctx,
          x,
          y,
          w,
          laneH * 0.55,
          ["#F06AC8", "#F2A23A", "#7CDC6A", "#A98BF0", "#3ED6E6", "#5AA8F0"][(r - 1) % 6]!,
          lane.dir,
          t,
        );
      else if (r === 6) {
        px(ctx, x, y - laneH * 0.35, w, laneH * 0.7, "#505477");
        px(ctx, x, y - laneH * 0.35, w, 2, "#7cf4ff");
        for (let i = 0; i < 6; i++)
          px(ctx, x + 4 + i * 15, y - 6, 9, 10, i % 2 ? "#929bbc" : "#303652");
      } else {
        ctx.save();
        ctx.translate(x, 0);
        ctx.scale(w / (24 * (Math.floor((w - 26) / 24) + 1)), 1);
        freighter(ctx, 0, y, w, laneH * 0.7, t, r);
        ctx.restore();
      }
      if (lane.syms) {
        const bay = lane.syms[((Math.round((x - origin) / period) % 5) + 5) % 5]!;
        ctx.globalAlpha = cargo!.bays & (1 << bay) ? 0.35 : 1;
        cargoPlate(ctx, bay, x + w / 2, y, 7);
        ctx.globalAlpha = 1;
      }
    }
  }
  const deckY = WH - deckH;
  ctx.fillStyle = "#151B30";
  ctx.fillRect(0, deckY, WW, deckH);
  ctx.strokeStyle = "rgba(255,255,255,0.07)";
  ctx.lineWidth = 1;
  for (let i = 0; i < WW; i += 26) {
    ctx.beginPath();
    ctx.moveTo(i, deckY);
    ctx.lineTo(i, WH);
    ctx.stroke();
  }
  for (const yy of [deckY + 3, deckY + 28])
    for (let i = 0; i < WW; i += 12) {
      ctx.fillStyle = "#3ED6E6";
      ctx.fillRect(i + 3, yy, 4, 2);
    }
  // the dock with round 1's docking squares
  const dockY = dockH / 2;
  ctx.fillStyle = "#151B30";
  ctx.fillRect(0, dockY - dockH / 2, WW, dockH);
  for (let i = 0; i < WW; i += 12) {
    ctx.fillStyle = "#3ED6E6";
    ctx.fillRect(i + 3, dockY + dockH / 2 - 3, 4, 2);
  }
  for (let i = 0; i < BAYS; i++) {
    const bx = bayX(i),
      by = dockY + dockH / 2 - 52,
      lit = cargo ? !!(cargo.bays & (1 << i)) : docked && i === inBay;
    ctx.fillStyle = lit ? "rgba(255,212,90,0.3)" : "rgba(54,226,245,0.08)";
    rr(ctx, bx, by, BAY_W, 44, 6);
    ctx.fill();
    glow(ctx, lit ? "#FFD45A" : "#36E2F5", lit ? 18 : 8);
    ctx.strokeStyle = lit ? "#FFD45A" : "rgba(54,226,245,0.8)";
    ctx.lineWidth = 2;
    rr(ctx, bx, by, BAY_W, 44, 6);
    ctx.stroke();
    noGlow(ctx);
    ctx.fillStyle = lit ? "#FFD45A" : "rgba(54,226,245,0.6)";
    for (const [cx, cy] of [
      [bx + 4, by + 4],
      [bx + BAY_W - 8, by + 4],
      [bx + 4, by + 36],
      [bx + BAY_W - 8, by + 36],
    ] as const)
      ctx.fillRect(cx, cy, 4, 4);
    if (cargo) cargoSymbol(ctx, i, bx + BAY_W / 2, by + 22, 11);
  }
  const x = docked ? bayX(inBay) + 26 : (crossColumnCentreFp(s.col) + (s.drift ?? 0)) / 256;
  const progress = s.hop ? 1 - s.hop / CROSS_HOP_TICKS : 0;
  const y = docked
    ? 74
    : rowY(s.lane) +
      (rowY(s.lane + s.hopDir) - rowY(s.lane)) * progress -
      (s.riding ? laneH * 0.35 + 24 : 0);
  // Keep the Fast clock still during a forced respawn. The four transfers
  // between crossings are already budgeted in the full-run par.
  const elapsed = (s.tick < s.pauseUntil && !docked ? s.pauseUntil : s.tick) - (s.fastHitWait ?? 0);
  const dockLabel = () => {
    const mx = Math.min(322, Math.max(68, x));
    if (s.fastPar !== undefined) {
      ctx.fillStyle = "rgba(5,9,26,0.88)";
      rr(ctx, mx - 65, 113, 130, 41, 6);
      ctx.fill();
    }
    label(ctx, cargo ? "DELIVERED" : "DOCKED", mx, 124, "#ffd45a", "center", 14);
    if (s.fastPar !== undefined) {
      const pending = crossFastAward(s.fastPool ?? 0, elapsed, s.fastPar);
      // The estimate can fall as the clock runs past par. Only dock five banks it.
      ctx.save();
      ctx.translate(mx, 144);
      if (!win) ctx.scale(0.8, 1);
      label(ctx, win ? `FAST +${s.fast}` : `FAST EST. ${pending}`, 0, 0, "#7cf4ff", "center");
      ctx.restore();
    } else if (s.lastFast) label(ctx, `FAST +${s.lastFast}`, mx, 144, "#7cf4ff", "center");
  };
  if (docked && !ended) dockLabel();
  if (!ended) astronaut(ctx, x, y, Math.sin(progress * Math.PI), !!s.riding);
  if (s.riding) {
    const dir = crossCourse(s).lanes[s.lane - 1]!.dir;
    for (let i = 0; i < 3; i++)
      px(ctx, x - dir * (26 + ((t / 8 + i * 16) % 36)), y + 6 + i * 6, 12, 2, "#bffbff");
    px(ctx, x - 10, y + 24, 20, 3, "#7cf4ff");
  }
  if (cargo && cargo.carrying >= 0 && !ended && !docked) cargoPlate(ctx, cargo.carrying, x + CROSS_PLAYER_R + 12, y - 14, 6);
  chip(ctx, 10, cargo ? "DELIVERIES" : "CROSSINGS", `${s.crossings}/${CROSS_DOCKS}`);
  const left = Math.ceil((runTicks - s.tick) / 60);
  chip(ctx, 195, "TIME", Math.floor(left / 60) + ":" + String(left % 60).padStart(2, "0"));
  pips(ctx, s.lives, crossLivesOf(s));
  if (s.fastPar !== undefined && !ended) {
    const remaining = s.fastPar - elapsed;
    const pace = remaining >= 0
      ? `PAR ${(Math.ceil(remaining / 6) / 10).toFixed(1)}s`
      : `${Math.ceil(-remaining / 60)}s LATE`;
    const left = !s.lane && !docked && x < 170 ? 236 : 10;
    label(ctx, "FAST AT 5/5", left, WH - 44, "#7cf4ff");
    label(ctx, pace, left, WH - 14, remaining >= 0 ? "#fff" : "#ffd45a");
  }
  if (s.streak) {
    const left = s.fastPar !== undefined && !s.lane && !docked && x < 170;
    label(ctx, "NO-STOP ×" + s.streak, left ? 10 : 378, WH - 14, "#ffd45a", left ? "left" : "right", 10);
  }
  charge(ctx, s, WH);
  finish(
    ctx,
    "dock",
    ended,
    s.tick,
    WH,
    win,
    cargo
      ? [
          { label: "DELIVERIES", value: s.crossings },
          { label: "DAMAGE-FREE", value: s.clean },
        ]
      : [
          { label: "CROSSINGS", value: s.crossings },
          { label: "FAST", value: s.fast ?? 0 },
        ],
    (k) => {
      if (win) {
        sparks(ctx, x, 74, k, "#ffd45a", 110);
        for (const radius of [36, 52, 68]) {
          ctx.strokeStyle = "#ffd45a";
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(x, 74, radius * k * 1.8, 0, 7);
          ctx.stroke();
        }
        dockLabel();
        astronaut(ctx, x, 74 + Math.max(0, 1 - k * 3) * 32, 0, false);
      } else {
        sparks(ctx, x, y, k, "#ff8750");
        ctx.save();
        ctx.translate(x + (x < 195 ? 1 : -1) * k * 100, y - k * 115);
        ctx.rotate(k * 5);
        ctx.scale(1 - k * 0.65, 1 - k * 0.65);
        astronaut(ctx, 0, 0, 0, false);
        ctx.restore();
      }
    },
  );
  ctx.restore();
}
