/**
 * Hover: momentum gates. Today's frames are the live renderer (hover.renderer, hoverRev 14) on bot runs. The new frames
 * draw the same run and add each gate's own edges (the lips at its mouth and exit): tilted up = pass climbing, tilted
 * down = pass falling, flat = pass level. Each gate's ask here is the momentum the bot really passed it with, so the
 * frames show what a real run looks like; the loss frame's last gate is the one asked the other way.
 *
 * Trimmed set (Joe, 18 Dec): single gold stars and centre grading are cut (stripped from the state before today's
 * renderer draws it); star chains become drawn flight arcs (a dotted line on the flap's arc, no pickups to collect);
 * visible currents (streak columns that lift or sink the saucer) mark the open space; one optional shield sits on a
 * hard line. Tight gates stay.
 */
import { HOVER_DISC_X, HOVER_PILLAR_W, hoverGapTop, hoverWorldH, pillarX } from "../../../../src/lib/arcade/hover";
import { artFor, botRun, type Run } from "./today";
import { type Canvas, type Ctx, type ExtraRow, design, finishArena, phone, W, glow, noGlow, rivalCard, cardText } from "./kit";

const NAME = "Hover";
type Ask = "climb" | "fall" | "level";
const COL: Record<Ask, string> = { climb: "#3DFFE0", fall: "#FF4FD8", level: "#EEF2FF" };
const px = (fp: number) => fp / 256;

const clock = (tick: number) => {
  const left = Math.max(0, Math.ceil((3600 - tick) / 60));
  return `${Math.floor(left / 60)}:${String(left % 60).padStart(2, "0")}`;
};

/** The camera hover.renderer uses on a portrait stage (scale 1 at 390 wide). */
function view(s: any, h: number) {
  const worldH = hoverWorldH(s);
  const zoom = Math.max(1.15, h / worldH);
  const camY = Math.max(0, Math.min(worldH - h / zoom, px(s.y) - h / zoom / 2));
  const sx = (x: number) => W * 0.3 + (x - px(HOVER_DISC_X)) * zoom;
  const sy = (y: number) => (y - camY) * zoom;
  return { zoom, sx, sy };
}

/** Each pillar's ask: the momentum the run passed it with (vy at the pillar's centre line), split in thirds. */
function asksOf(run: Run): { asks: Ask[]; vyAt: number[] } {
  const pillars = run.states[0].pillars as any[];
  const vyAt: number[] = pillars.map(() => NaN);
  for (const s of run.states) {
    pillars.forEach((p, i) => {
      if (Number.isNaN(vyAt[i]!) && pillarX(p, s.distance) + HOVER_PILLAR_W / 2 <= HOVER_DISC_X) vyAt[i] = s.vy;
    });
  }
  const seen = vyAt.filter((v) => !Number.isNaN(v)).sort((a, b) => a - b);
  const lo = seen[Math.floor(seen.length / 3)] ?? -1;
  const hi = seen[Math.floor((2 * seen.length) / 3)] ?? 1;
  const asks = vyAt.map((v, i): Ask => (Number.isNaN(v) ? (["climb", "level", "fall"] as Ask[])[i % 3]! : v < lo ? "climb" : v > hi ? "fall" : "level"));
  return { asks, vyAt };
}
const classOf = (vy: number, run: { lo: number; hi: number }): Ask => (vy < run.lo ? "climb" : vy > run.hi ? "fall" : "level");

/** Pixel-stepped line (3 px blocks), the Retro look. */
function pixLine(ctx: Ctx, x0: number, y0: number, x1: number, y1: number, size = 4) {
  const n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0) / 3));
  for (let i = 0; i <= n; i++) {
    const x = Math.round((x0 + ((x1 - x0) * i) / n) / 2) * 2;
    const y = Math.round((y0 + ((y1 - y0) * i) / n) / 2) * 2;
    ctx.fillRect(x - size / 2, y - size / 2, size, size);
  }
}
function chevron(ctx: Ctx, x: number, y: number, ask: Ask, alpha: number, s = 6, t = 3) {
  ctx.globalAlpha = alpha;
  if (ask === "level") {
    ctx.fillRect(x - s, y - t - 1, 2 * s, t);
    ctx.fillRect(x - s, y + 1, 2 * s, t);
  } else {
    const d = ask === "climb" ? -1 : 1;
    // a V pointing the way through: up for climb, down for fall
    pixLine(ctx, x - s, y - d * (s / 2), x, y + d * (s / 2), t);
    pixLine(ctx, x, y + d * (s / 2), x + s, y - d * (s / 2), t);
  }
  ctx.globalAlpha = 1;
}

/**
 * The gate's own edges: bold lips (8 px, glowing, dark-outlined so they read over the pillar's neon) that run through
 * the gap tilted the way it asks to be passed, the gap washed in the ask's colour, and one big chevron in its middle.
 */
function drawAsk(ctx: Ctx, ask: Ask, left: number, w: number, top: number, bottom: number, state: "ahead" | "hit" | "miss") {
  const col = state === "miss" ? "#6A6F86" : COL[ask];
  const tilt = ask === "climb" ? -1 : ask === "fall" ? 1 : 0;
  const reach = 24;
  const dy = 14 * tilt;
  ctx.save();
  // the wash: the gap itself in the ask's colour (stronger once passed)
  ctx.fillStyle = col;
  ctx.globalAlpha = state === "hit" ? 0.22 : 0.12;
  ctx.fillRect(left - 2, top, w + 4, bottom - top);
  ctx.globalAlpha = 1;
  // the lips: a dark outline, then the lit lip with a strong glow, then a white-hot core
  for (const y of [top, bottom]) {
    ctx.fillStyle = "#05060C";
    pixLine(ctx, left - reach, y - dy, left + w + reach, y + dy, 12);
  }
  ctx.fillStyle = col;
  glow(ctx, col, state === "hit" ? 26 : 18);
  for (const y of [top, bottom]) pixLine(ctx, left - reach, y - dy, left + w + reach, y + dy, 8);
  noGlow(ctx);
  if (state !== "miss") {
    ctx.fillStyle = "rgba(255,255,255,.85)";
    for (const y of [top, bottom]) pixLine(ctx, left - reach + 4, y - dy * 0.85, left + w + reach - 4, y + dy * 0.85, 2);
  }
  // the chevron: one big one in the gap's middle, glowing, pointing the way through
  const mid = (top + bottom) / 2;
  ctx.fillStyle = col;
  glow(ctx, col, 14);
  chevron(ctx, left + w / 2, mid, ask, state === "miss" ? 0.6 : 1, 15, 6);
  noGlow(ctx);
  ctx.restore();
}

function pixText(ctx: Ctx, text: string, x: number, y: number, col: string, size = 10, align: CanvasTextAlign = "left") {
  ctx.save();
  ctx.font = `${size}px 'Press Start 2P'`;
  ctx.textAlign = align;
  ctx.textBaseline = "middle";
  ctx.fillStyle = "#06080F";
  ctx.fillText(text, x + 2, y + 2);
  ctx.fillStyle = col;
  ctx.fillText(text, x, y);
  ctx.restore();
}

interface Overlay {
  asks: Ask[];
  lohi: { lo: number; hi: number };
  history: any[]; // recent states, oldest first (the craft's momentum trail)
  matched: number;
  chain: number;
  pop?: { text: string; col: string; k: number } | null;
  missIndex?: number;
}

/** Today's right-hand chip (CHAINS) is replaced in place by RIGHT SPEED and the momentum run under way. */
function speedChip(ctx: Ctx, matched: number, run: number) {
  ctx.save();
  ctx.fillStyle = "#05060C";
  ctx.fillRect(214, 2, 176, 36);
  ctx.strokeStyle = "rgba(255,255,255,.35)";
  ctx.lineWidth = 1;
  ctx.strokeRect(220.5, 7.5, 164, 25);
  ctx.restore();
  // 11 px Press Start: at least 10 px on the 375-wide phone (scale 375/390)
  pixText(ctx, "SPEED", 228, 20.5, "#FFFFFF", 11);
  pixText(ctx, `${matched}`, 292, 20.5, "#3DFFE0", 11);
  pixText(ctx, `RUN ${run}`, 378, 20.5, "#EEF2FF", 11, "right");
}

/** Multiplayer: the rival's momentum at a glance: their last eight gates (colour = the gate's ask; filled = passed at the
 * right vertical speed, hollow = passed at the wrong one) and the momentum run under way. */
function rivalMini(ctx: Ctx, h: number) {
  const seq: [Ask, boolean][] = [["climb", true], ["level", true], ["fall", false], ["fall", true], ["climb", true], ["level", true], ["climb", true], ["fall", true]];
  rivalCard(ctx, 10, h - 92, 180, 74, "RIVAL · GHOST · GATE 16", (c, x, y, w) => {
    seq.forEach(([a, ok], i) => {
      const cx = x + 7 + i * 20;
      c.strokeStyle = COL[a];
      c.fillStyle = COL[a];
      c.lineWidth = 2;
      if (ok) c.fillRect(cx - 6, y + 3, 12, 12);
      else c.strokeRect(cx - 5, y + 4, 10, 10);
    });
    cardText(c, "RUN 5 · SPEED 14", x, y + 33, { size: 12, weight: 900 });
    void w;
  });
}

function drawOverlay(ctx: Ctx, h: number, s: any, o: Overlay) {
  const v = view(s, h);
  const w = px(HOVER_PILLAR_W) * v.zoom;
  (s.pillars as any[]).forEach((p, i) => {
    const left = v.sx(px(pillarX(p, s.distance)));
    if (left > W + 30 || left + w < -30) return;
    const top = v.sy(px(hoverGapTop(p, s.tick)));
    const bottom = v.sy(px(hoverGapTop(p, s.tick) + p.gapH));
    const passed = i < s.gates;
    const state = i === o.missIndex ? "miss" : passed ? "hit" : "ahead";
    drawAsk(ctx, o.asks[i]!, left, w, top, bottom, state);
  });
  // the craft's momentum trail: dots behind the saucer in the colour of the way it was moving
  const now = s;
  o.history.forEach((q, k) => {
    if (k % 3) return;
    const x = W * 0.3 - px(now.distance - q.distance) * v.zoom;
    const y = v.sy(px(q.y));
    const a = classOf(q.vy, o.lohi);
    ctx.fillStyle = COL[a];
    ctx.globalAlpha = 0.25 + (0.6 * k) / o.history.length;
    ctx.fillRect(Math.round(x) - 2, Math.round(y) - 2, 4, 4);
  });
  ctx.globalAlpha = 1;
  // the craft's own momentum arrow (small, under the saucer)
  const a = classOf(s.vy, o.lohi);
  ctx.fillStyle = COL[a];
  chevron(ctx, W * 0.3, v.sy(px(s.y)) + 26, a, 1);
  // HUD: today's GOLD and CHAINS chips go; RIGHT SPEED (gates passed at the asked vertical speed) and the run under way
  speedChip(ctx, o.matched, o.chain);
  if (o.pop && o.pop.k > 0 && o.pop.k < 1) {
    const k = o.pop.k;
    ctx.globalAlpha = k < 0.15 ? k / 0.15 : k > 0.7 ? (1 - k) / 0.3 : 1;
    pixText(ctx, o.pop.text, W * 0.3 + 118, v.sy(px(s.y)) - 58 - 16 * k, o.pop.col, 13, "center");
    ctx.globalAlpha = 1;
  }
}

/** What the new stamp shows: today's state with the cut extras removed (stars, chains, centre grades, all but one shield). */
function trim(s: any): any {
  return {
    ...s,
    pillars: (s.pillars as any[]).map(({ starDy: _s, ...p }) => p),
    stars: 0,
    starsTaken: [],
    totalStars: 0,
    chains: [],
    chainHits: [],
    chainsDone: 0,
    pickups: (s.pickups ?? []).slice(1, 2),
    pickupsTaken: (s.pickupsTaken ?? []).filter((k: number) => k === 1).map(() => 0),
    ctrOn: -1,
  };
}

/** Flight arcs (today's star chains, nothing to collect) and the currents: drawn in world space through the view. */
function drawArcsAndCurrents(ctx: Ctx, h: number, s: any) {
  const v = view(s, h);
  (s.chains ?? []).forEach((chain: any) => {
    const pts = chain.stars.map((st: any) => [v.sx(px(st.x0 - s.distance)), v.sy(px(st.y))]);
    if (pts.every(([x]: number[]) => x < -20 || x > W + 20)) return;
    ctx.save();
    ctx.strokeStyle = "rgba(238,242,255,.75)";
    ctx.lineWidth = 2;
    ctx.setLineDash([2, 6]);
    ctx.beginPath();
    pts.forEach(([x, y]: number[], i: number) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    ctx.stroke();
    ctx.setLineDash([]);
    // the arc's end: a small open ring, the run continues if the saucer leaves the arc here
    const [ex, ey] = pts.at(-1)!;
    ctx.strokeStyle = "rgba(238,242,255,.9)";
    ctx.beginPath();
    ctx.arc(ex, ey, 5, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  });
  // currents: every third gap between barriers is a lit column, cyan lifting or magenta sinking, with big arrows
  // riding it the way it pushes (the arrows move with the tick, so the clip shows the flow)
  const pillars = s.pillars as any[];
  const pw = px(HOVER_PILLAR_W) * v.zoom;
  pillars.forEach((p, i) => {
    if (i % 3 !== 1 || !pillars[i + 1]) return;
    const a = v.sx(px(pillarX(p, s.distance))) + pw;
    const b = v.sx(px(pillarX(pillars[i + 1], s.distance)));
    if (b < 0 || a > W) return;
    const up = currentUp(i);
    const col = up ? "61,255,224" : "255,79,216";
    const cx = Math.round((a + b) / 2);
    const half = 28;
    const y0 = 44;
    ctx.save();
    // the column of light: bright edges, a soft lit body
    const g = ctx.createLinearGradient(cx - half, 0, cx + half, 0);
    g.addColorStop(0, `rgba(${col},.30)`);
    g.addColorStop(0.18, `rgba(${col},.12)`);
    g.addColorStop(0.5, `rgba(${col},.20)`);
    g.addColorStop(0.82, `rgba(${col},.12)`);
    g.addColorStop(1, `rgba(${col},.30)`);
    ctx.fillStyle = g;
    ctx.fillRect(cx - half, y0, 2 * half, h - y0);
    ctx.fillStyle = `rgba(${col},.85)`;
    glow(ctx, `rgb(${col})`, 10);
    ctx.fillRect(cx - half, y0, 3, h - y0);
    ctx.fillRect(cx + half - 3, y0, 3, h - y0);
    // the arrows: one every 84 px, moving with the current
    const step = 84;
    const off = (((s.tick * (up ? -3 : 3)) % step) + step) % step;
    ctx.fillStyle = `rgb(${col})`;
    for (let y = y0 - step + off; y < h + step; y += step) {
      if (y < y0 + 10 || y > h - 10) continue;
      chevron(ctx, cx, y, up ? "climb" : "fall", 0.95, 14, 5);
      chevron(ctx, cx, y + (up ? 14 : -14), up ? "climb" : "fall", 0.45, 14, 5);
    }
    noGlow(ctx);
    ctx.restore();
  });
}

/** Which way the current after pillar i pushes (every third gap carries one): alternately up and down. */
const currentUp = (i: number) => (i >> 1) % 2 === 0;

/* ------------------------------------------------------------------ frames */

let cache: { run: Run; weak: Run; elite: Run; draw: (ctx: Ctx, s: unknown, size: { width: number; height: number }) => void } | null = null;
async function runs() {
  if (cache) return cache;
  const run = await botRun("hover", { level: "elite" });
  const weak = await botRun("hover", { level: "near", seedIndex: 0 });
  const elite = await botRun("hover", { level: "elite", seedIndex: 1 });
  const draw = (await artFor("hover", run.rev)).draw;
  cache = { run, weak, elite, draw };
  return cache;
}

/** The state index where the craft is just through pillar `i`'s exit. */
const throughAt = (run: Run, i: number, after = 6) => {
  const p = run.states[0].pillars[i];
  const k = run.states.findIndex((s: any) => pillarX(p, s.distance) + HOVER_PILLAR_W < HOVER_DISC_X - 2816);
  return Math.min(run.states.length - 1, k + after);
};

/** The signature gate: the first gate from the 16th on that asks to be passed climbing. */
const sigGateOf = (run: Run) => asksOf(run).asks.findIndex((a, i) => i >= 15 && a === "climb");

export async function today(): Promise<Canvas[]> {
  const { run, weak, elite, draw } = await runs();
  const paint = (s: any) => (ctx: Ctx, w: number, h: number) => draw(ctx, s, { width: w, height: h });
  const mid = run.states[1500];
  const sig = run.states[throughAt(run, sigGateOf(run), 4)];
  const win = elite.states.at(-1);
  const loss = weak.states.at(-1);
  return [
    phone(NAME, clock(mid.tick), mid.tick / 3600, paint(mid)),
    phone(NAME, clock(sig.tick), sig.tick / 3600, paint(sig)),
    phone(NAME, "0:00", 0, finishArena(paint(win), 1200)),
    phone(NAME, clock(loss.tick), loss.tick / 3600, finishArena(paint(loss), 600)),
  ];
}

function overlayFor(run: Run, idx: number, extra: Partial<Overlay> = {}): Overlay {
  const { asks, vyAt } = asksOf(run);
  const seen = vyAt.filter((v) => !Number.isNaN(v)).sort((a, b) => a - b);
  const lohi = { lo: seen[Math.floor(seen.length / 3)]!, hi: seen[Math.floor((2 * seen.length) / 3)]! };
  const s = run.states[idx];
  const matched = Math.max(0, s.gates - Math.floor(s.gates / 6));
  return { asks, lohi, history: run.states.slice(Math.max(0, idx - 60), idx + 1), matched, chain: Math.min(9, (s.gates % 9) + 1), ...extra };
}

export async function newFrames(): Promise<Canvas[]> {
  const { run, weak, elite, draw } = await runs();
  const frame = (r: Run, idx: number, o: Overlay, finish?: number, extra?: (ctx: Ctx, h: number) => void) => {
    const s = r.states[idx];
    const base = (ctx: Ctx, w: number, h: number) => {
      draw(ctx, trim(s), { width: w, height: h });
      if (!s.endedTick) design(ctx, w, h, (c, dh) => drawArcsAndCurrents(c, dh, s));
    };
    const paintBase = finish === undefined ? base : finishArena(base, finish);
    return phone(NAME, clock(s.tick), s.tick / 3600, (ctx, w, h) => {
      paintBase(ctx, w, h);
      design(ctx, w, h, (c, dh) => {
        if (!s.endedTick || finish === undefined || finish < 900) drawOverlay(c, dh, s, o);
        else {
          // the win's tally under the band: the momentum count joins the barriers
          speedChip(c, o.matched, o.chain);
          // the band's lower edge, measured on both phones (453 at 792 high, 388 at 640 high)
          const band = 453 - ((792 - dh) * 65) / 152;
          pixText(c, `RIGHT SPEED ${o.matched}/${s.totalGates}`, W / 2, band + 40, "#3DFFE0", 12, "center");
          pixText(c, `TIGHT ${s.tight ?? 0} · BEST RUN ${o.chain}`, W / 2, band + 66, "#EEF2FF", 11, "center");
        }
        extra?.(c, dh);
      });
    });
  };
  const sigGate = sigGateOf(run);
  const sigIdx = throughAt(run, sigGate, 4);
  const sigAsk = asksOf(run).asks[sigGate]!;
  const lossRun = weak;
  const lossIdx = lossRun.states.length - 1;
  const crashGate = lossRun.states[lossIdx].gates;
  const lossAsks = overlayFor(lossRun, lossIdx);
  return [
    frame(run, 1500, overlayFor(run, 1500), undefined, (ctx, h) => rivalMini(ctx, h)),
    frame(run, sigIdx, overlayFor(run, sigIdx, { pop: { text: `${sigAsk.toUpperCase()} +1`, col: COL[sigAsk], k: 0.35 } })),
    frame(elite, elite.states.length - 1, overlayFor(elite, elite.states.length - 1), 1200),
    frame(lossRun, lossIdx, { ...lossAsks, missIndex: crashGate, pop: { text: `HIT GATE ${crashGate + 1}`, col: "#FFFFFF", k: 0.4 } }, 600),
  ];
}

export async function clip(fps = 15): Promise<Canvas[]> {
  const { run, draw } = await runs();
  const start = throughAt(run, sigGateOf(run), 4) - 300;
  const frames: Canvas[] = [];
  const { asks } = asksOf(run);
  let lastGates = run.states[start].gates;
  let popAt = -99;
  let popAsk: Ask = "level";
  for (let f = 0; f < 8 * fps; f++) {
    const idx = start + f * (60 / fps);
    const s = run.states[idx];
    if (s.gates > lastGates) {
      popAt = f;
      popAsk = asks[s.gates - 1]!;
      lastGates = s.gates;
    }
    const o = overlayFor(run, idx, { pop: f - popAt < 15 ? { text: `${popAsk.toUpperCase()} +1`, col: COL[popAsk], k: (f - popAt) / 15 } : null });
    frames.push(phone(NAME, clock(s.tick), s.tick / 3600, (ctx, w, h) => {
      draw(ctx, trim(s), { width: w, height: h });
      design(ctx, w, h, (c, dh) => {
        drawArcsAndCurrents(c, dh, s);
        drawOverlay(c, dh, s, o);
      });
    }, 1));
  }
  return frames;
}

/** The state index where the saucer is in the middle of pillar i's gap (half through it). */
const insideAt = (run: Run, i: number) => {
  const p = run.states[0].pillars[i];
  return run.states.findIndex((s: any) => pillarX(p, s.distance) + HOVER_PILLAR_W / 2 <= HOVER_DISC_X);
};

/** Round 2 (Joe, 18 Dec): one frame per ask (the saucer in a climb, a fall and a level gate, passed at the asked
 * speed) and one riding a current, each with a caption naming what the edges say. */
export async function extraRows(): Promise<ExtraRow[]> {
  const { run, draw } = await runs();
  const { asks } = asksOf(run);
  const pick = (a: Ask) => {
    for (let i = 8; i < asks.length; i++) if (asks[i] === a && run.states[insideAt(run, i)]?.gates <= i) return i;
    return asks.indexOf(a);
  };
  const cap = (c: Ctx, dh: number, title: string, line: string, col: string) => {
    c.save();
    c.fillStyle = "rgba(5,6,12,.86)";
    c.fillRect(14, dh - 84, 362, 64);
    c.strokeStyle = col;
    c.lineWidth = 2;
    c.strokeRect(15, dh - 83, 360, 62);
    c.restore();
    pixText(c, title, W / 2, dh - 62, col, 14, "center");
    pixText(c, line, W / 2, dh - 38, "#EEF2FF", 11, "center");
  };
  const askFrame = (a: Ask, title: string, line: string) => {
    const g = pick(a);
    const idx = Math.min(run.states.length - 1, insideAt(run, g) + 3);
    const s = run.states[idx];
    const o = overlayFor(run, idx, { pop: { text: `${a.toUpperCase()} +1`, col: COL[a], k: 0.3 } });
    return phone(NAME, clock(s.tick), s.tick / 3600, (ctx, w, h) => {
      draw(ctx, trim(s), { width: w, height: h });
      design(ctx, w, h, (c, dh) => {
        drawArcsAndCurrents(c, dh, s);
        drawOverlay(c, dh, s, o);
        cap(c, dh, title, line, COL[a]);
      });
    });
  };
  // riding a current: the saucer half-way across the first lifting current after the 8th gate
  const pillars = run.states[0].pillars as any[];
  let ci = 0;
  for (let i = 8; i < pillars.length - 1; i++) if (i % 3 === 1 && currentUp(i)) { ci = i; break; }
  const a0 = pillars[ci], a1 = pillars[ci + 1];
  const cIdx = run.states.findIndex((s: any) => (pillarX(a0, s.distance) + HOVER_PILLAR_W + pillarX(a1, s.distance)) / 2 <= HOVER_DISC_X);
  const cs = run.states[cIdx];
  const co = overlayFor(run, cIdx);
  const current = phone(NAME, clock(cs.tick), cs.tick / 3600, (ctx, w, h) => {
    draw(ctx, trim(cs), { width: w, height: h });
    design(ctx, w, h, (c, dh) => {
      drawArcsAndCurrents(c, dh, cs);
      drawOverlay(c, dh, cs, co);
      cap(c, dh, "CURRENT LIFTS", "ride it into a climb gate", COL.climb);
    });
  });
  return [
    {
      name: "ASKS",
      note: "one frame per ask:\nthe lips' tilt and\nthe chevron say how\nto pass; currents\nare lit columns",
      cols: ["Climb gate", "Fall gate", "Level gate", "Riding a current"],
      frames: [
        askFrame("climb", "CLIMB GATE", "lips tilt up: pass rising"),
        askFrame("fall", "FALL GATE", "lips tilt down: pass sinking"),
        askFrame("level", "LEVEL GATE", "flat lips: pass steady"),
        current,
      ],
    },
  ];
}
