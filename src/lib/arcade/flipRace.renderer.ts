/**
 * Roofbound, the lava sprint (flipRev 19): the picture. The cave is painted flat by flipRaceCave.renderer.ts; this lays the dangers, the
 * Captain, the embers and the words over it in 2D, and draws the two finishes. It observes the run and never writes to it.
 */
import { arcadeReducedEffects } from "@/lib/fx/lowEnd";
import { roundEndNow, roundEndProgress } from "@/lib/roundEnd/moment";
import { foldFoot } from "./actionFoot.renderer";
import { actionCanvas, actionImage } from "./actionArt";
import { reducedMotion } from "./art.renderer";
import { dressPicture } from "./cast/castSuit.renderer";
import type { CanvasSize } from "./engine";
import { FR_BAR, FR_BOULDER, FR_CRACKED, FR_M, FR_SHUT, FR_SPIKES, frCourse, type FrCourse, type FrSpan } from "./flipRaceCourse";
import { FR_MS, FR_RUN, FR_RUN_TICKS, frPercent, type FrState } from "./flipRace";
import { paintFrCave } from "./flipRaceCave.renderer";
import { frHappened, type FrHappened } from "./flipRaceFx";
import { FR_DUST, FR_RAISED, frPoint, frScale, frWay, type FrWay } from "./flipRaceView";
import { hudInWorld, noteHud } from "./hudPlacement";

type Ctx = CanvasRenderingContext2D;
const TAU = Math.PI * 2;
export const FR_FONT = "'Archivo', system-ui, sans-serif";
export const FR_GOLD = "#FFD45A";
/** The two finishes, ms. */
export const FR_END_MS = { win: 3400, loss: 3400 } as const;
const clamp = (v: number, a = 0, b = 1): number => Math.min(b, Math.max(a, v)),
  mix = (a: number, b: number, t: number): number => a + (b - a) * t,
  smooth = (a: number, b: number, v: number): number => {
    const t = clamp((v - a) / (b - a));
    return t * t * (3 - 2 * t);
  };
const hash = (n: number, k = 0): number => {
  let x = (Math.imul((n | 0) + 1, 0x9e3779b1) ^ Math.imul(k + 7, 0x85ebca6b)) >>> 0;
  x = Math.imul(x ^ (x >>> 15), 0x2c1b3c6d) >>> 0;
  x = Math.imul(x ^ (x >>> 12), 0x297a2d39) >>> 0;
  return ((x ^ (x >>> 15)) >>> 0) / 4294967296;
};

/* ------------------------------------------------ his pictures */
const CELL = 336,
  COLS = 7;
const NAMES = [...Array.from({ length: 24 }, (_, i) => `run${i}`), "push", "tuck0", "tuck1", "tuck2", "tuck3", "land0", "land1", "tumble0", "tumble1", "tumble2", "tumble3", "skid", "ready", "slide", "duck"];
const POSE = new Map(NAMES.map((n, i) => [n, [(i % COLS) * CELL, Math.floor(i / COLS) * CELL] as const]));
/** His height in the drawing's px, in his cell; where his feet are down the cell. */
const TALL = 204,
  FOOT = 0.796;

/* ------------------------------------------------ painted once: teeth, boulders, the bar, the cracked rock, the lights */
type Sprite = HTMLCanvasElement | null;
const painted = new Map<string, Sprite>();
function paint(key: string, w: number, h: number, draw: (x: Ctx, w: number, h: number) => void): Sprite {
  let c = painted.get(key);
  if (c === undefined) {
    const made = actionCanvas(w, h);
    if (made) draw(made.ctx, w, h);
    painted.set(key, (c = made?.canvas ?? null));
  }
  return c;
}
const LIGHTS = { fire: [255, 120, 24], white: [255, 246, 220], ice: [90, 220, 255], smoke: [190, 120, 90], red: [255, 40, 16], dark: [12, 3, 4], gold: [255, 205, 70] } as const;
type Light = keyof typeof LIGHTS;
const lightOf = (k: Light): Sprite =>
  paint(`light ${k}`, 128, 128, (x) => {
    const q = x.createRadialGradient(64, 64, 0, 64, 64, 64),
      [r, g, b] = LIGHTS[k];
    for (let i = 0; i <= 10; i++) q.addColorStop(i / 10, `rgba(${r},${g},${b},${(1 - i / 10) ** 2})`);
    x.fillStyle = q;
    x.fillRect(0, 0, 128, 128);
  });
/** A light from the edges in, for a hit, a kick and a broken rock. */
const washOf = (k: Light): Sprite =>
  paint(`wash ${k}`, 128, 128, (x) => {
    const q = x.createRadialGradient(64, 64, 20, 64, 64, 90),
      [r, g, b] = LIGHTS[k];
    q.addColorStop(0, `rgba(${r},${g},${b},0)`);
    q.addColorStop(1, `rgba(${r},${g},${b},1)`);
    x.fillStyle = q;
    x.fillRect(0, 0, 128, 128);
  });
function glow(ctx: Ctx, k: Light, x: number, y: number, r: number, a: number, op: GlobalCompositeOperation = "lighter"): void {
  const c = a > 0.004 && r >= 0.5 ? lightOf(k) : null;
  if (!c) return;
  const was = ctx.globalAlpha,
    had = ctx.globalCompositeOperation;
  ctx.globalCompositeOperation = op;
  ctx.globalAlpha = Math.min(1, a) * was;
  ctx.drawImage(c, x - r, y - r, r * 2, r * 2);
  ctx.globalAlpha = was;
  ctx.globalCompositeOperation = had;
}
const line = (x: Ctx, p: readonly (readonly [number, number])[], close = false): void => {
  x.beginPath();
  p.forEach(([a, b], i) => (i ? x.lineTo(a, b) : x.moveTo(a, b)));
  if (close) x.closePath();
};
/** A row of obsidian teeth, black with red-hot edges, right across a surface. */
const teethOf = (v: number): Sprite =>
  paint(`teeth ${v}`, 420, 178, (x, w, h) => {
    const list = Array.from({ length: 6 }, (_, i) => {
      const k = v * 9 + i;
      return { cx: ((i + 0.5 + (hash(k, 1) - 0.5) * 0.35) / 6) * (w - 32) + 16, t: 0.66 + hash(k, 2) * 0.34, b: 37 + hash(k, 3) * 13, lean: (hash(k, 4) - 0.5) * 21 - ((i + 0.5) / 6 - 0.5) * 153 };
    }).sort((a, b) => b.t - a.t);
    for (const { cx, t, b, lean } of list) {
      const top = h - t * (h - 11),
        tip = cx + lean,
        f = tip + (hash(cx | 0) - 0.4) * 10 - b * 0.15;
      x.save();
      x.shadowColor = "#ff4a0a";
      x.shadowBlur = 13;
      x.fillStyle = "#1a0b10";
      line(x, [[cx - b, h], [tip, top], [cx + b, h]]);
      x.fill();
      x.restore();
      x.fillStyle = "#3d2230";
      line(x, [[cx - b, h], [tip, top], [f, h]]);
      x.fill();
      x.fillStyle = "#120609";
      line(x, [[f, h], [tip, top], [cx + b, h]]);
      x.fill();
      const e = x.createLinearGradient(0, h, 0, top);
      e.addColorStop(0, "#ff3a06");
      e.addColorStop(0.6, "#ff7a1a");
      e.addColorStop(1, "#ffe9a8");
      x.strokeStyle = e;
      x.lineJoin = "round";
      x.lineWidth = 4;
      line(x, [[cx - b, h], [tip, top], [cx + b, h]]);
      x.stroke();
      x.lineWidth = 2;
      x.globalAlpha = 0.75;
      line(x, [[f, h], [tip, top]]);
      x.stroke();
      x.globalAlpha = 1;
    }
    const g = x.createLinearGradient(0, h, 0, h - 48);
    g.addColorStop(0, "rgba(255,90,10,.85)");
    g.addColorStop(1, "rgba(255,60,0,0)");
    x.globalCompositeOperation = "source-atop";
    x.fillStyle = g;
    x.fillRect(0, 0, w, h);
  });
/** A lump of the roof, hot where it broke. */
const boulderOf = (v: number): Sprite =>
  paint(`boulder ${v}`, 260, 226, (x, w, h) => {
    const N = 9,
      out = Array.from({ length: N }, (_, i) => {
        const a = (i / N) * TAU + (hash(v * 20 + i, 8) - 0.5) * 0.4;
        return [w / 2 + Math.cos(a) * (87 + hash(v * 20 + i) * 35), h / 2 + 7 + Math.sin(a) * (70 + hash(v * 20 + i, 5) * 29)] as const;
      }),
      mid = Array.from({ length: 4 }, (_, i) => {
        const a = (i / 4) * TAU + 0.5 + hash(v * 20 + i, 9) * 0.8;
        return [w / 2 - 9 + Math.cos(a) * (35 + hash(v * 20 + i, 10) * 22), h / 2 - 7 + Math.sin(a) * (28 + hash(v * 20 + i, 11) * 17)] as const;
      });
    x.save();
    x.shadowColor = "#ff5a10";
    x.shadowBlur = 17;
    x.fillStyle = "#2b1a1e";
    line(x, out, true);
    x.fill();
    x.restore();
    const near = (p: readonly [number, number]): readonly [number, number] => mid.reduce((q, m) => (Math.hypot(m[0] - p[0], m[1] - p[1]) < Math.hypot(q[0] - p[0], q[1] - p[1]) ? m : q)),
      face = (P: readonly (readonly [number, number])[]): void => {
        const cx = P.reduce((q, p) => q + p[0], 0) / P.length - w / 2,
          cy = P.reduce((q, p) => q + p[1], 0) / P.length - h / 2,
          l = clamp(0.52 - cy / 165 - cx / 290 + (hash((cx * 3) | 0, (cy * 3) | 0) - 0.5) * 0.16);
        x.fillStyle = x.strokeStyle = `rgb(${38 + 108 * l},${24 + 74 * l},${28 + 66 * l})`;
        x.lineWidth = 1.5;
        line(x, P, true);
        x.fill();
        x.stroke();
      };
    out.forEach((p, i) => {
      const q = out[(i + 1) % N]!,
        a = near(p),
        b = near(q);
      face([p, q, a]);
      if (a !== b) face([q, b, a]);
    });
    face(mid);
    x.lineCap = x.lineJoin = "round";
    x.strokeStyle = "#ff7a1e";
    x.shadowColor = "#ff4a00";
    x.shadowBlur = 12;
    [[out[1]!, mid[0]!, mid[1]!], [mid[1]!, out[4]!], [mid[2]!, out[6]!], [mid[3]!, mid[0]!]].forEach((P, j) => {
      x.lineWidth = 5.4 - j;
      line(x, P);
      x.stroke();
    });
    x.shadowBlur = 0;
    x.strokeStyle = "#ffd08a";
    x.lineWidth = 1.6;
    line(x, [out[1]!, mid[0]!, mid[1]!]);
    x.stroke();
  });
/** A low bar: an iron beam on two posts with light under it, and arrows pointing down. */
const beam = (): Sprite =>
  paint("beam", 520, 200, (x, w, h) => {
    const y0 = 34,
      y1 = 104,
      under = x.createLinearGradient(0, y1, 0, h);
    under.addColorStop(0, "rgba(255,240,150,0)");
    under.addColorStop(1, "rgba(255,240,150,.62)");
    x.fillStyle = under;
    x.fillRect(26, y1, w - 52, h - y1);
    for (const px of [4, w - 34]) {
      const q = x.createLinearGradient(px, 0, px + 30, 0);
      q.addColorStop(0, "#5a4048");
      q.addColorStop(1, "#1d1015");
      x.fillStyle = q;
      x.fillRect(px, y0 - 14, 30, h - y0 + 14);
    }
    const body = (): void => {
      x.beginPath();
      x.roundRect(6, y0, w - 12, y1 - y0, 10);
    };
    x.save();
    x.shadowColor = "#ffd23a";
    x.shadowBlur = 20;
    const q = x.createLinearGradient(0, y0, 0, y1);
    q.addColorStop(0, "#5c454c");
    q.addColorStop(0.5, "#2b1a20");
    q.addColorStop(1, "#140a0d");
    x.fillStyle = q;
    body();
    x.fill();
    x.restore();
    x.strokeStyle = "#ffd84a";
    x.lineWidth = 7;
    body();
    x.stroke();
    x.fillStyle = "#ffd84a";
    for (let i = 0; i < 5; i++) {
      const cx = 70 + i * 95;
      line(x, [[cx - 25, y0 + 16], [cx, y0 + 38], [cx + 25, y0 + 16], [cx + 25, y0 + 32], [cx, y0 + 56], [cx - 25, y0 + 32]], true);
      x.fill();
    }
  });
/** Rock right across a surface, cracked with crystal: full of light when he can break it. */
const slab = (hot: boolean): Sprite =>
  paint(`slab ${hot}`, 520, 360, (x, w, h) => {
    x.fillStyle = "#23141a";
    x.fillRect(4, 8, w - 8, h - 8);
    const rows = 5,
      rh = (h - 12) / rows;
    for (let j = 0; j < rows; j++)
      for (let i = 0; i <= 4; i++) {
        const off = j % 2 ? -0.5 : 0,
          x0 = Math.max(6, ((i + off + (hash(j * 7 + i, 41) - 0.5) * 0.24) * w) / 4),
          x1 = Math.min(w - 6, ((i + 1 + off + (hash(j * 7 + i + 1, 41) - 0.5) * 0.24) * w) / 4),
          y = 10 + j * rh;
        if (x1 - x0 < 12) continue;
        const l = 58 + hash(j, i + 30) * 34 + (rows - j) * 5,
          q = x.createLinearGradient(0, y, 0, y + rh);
        q.addColorStop(0, `rgb(${l * 1.35},${l * 1.02},${l * 0.98})`);
        q.addColorStop(1, `rgb(${l * 0.72},${l * 0.5},${l * 0.5})`);
        x.fillStyle = q;
        x.beginPath();
        x.roundRect(x0 + 3, y + 3, x1 - x0 - 6, rh - 6, 14);
        x.fill();
        x.fillStyle = "rgba(255,220,190,.16)";
        x.fillRect(x0 + 12, y + 6, x1 - x0 - 24, 5);
      }
    x.strokeStyle = hot ? "#e8fdff" : "#5fd4ff";
    x.shadowColor = "#28b8ff";
    x.shadowBlur = hot ? 46 : 22;
    x.lineWidth = hot ? 17 : 9;
    x.lineJoin = x.lineCap = "round";
    for (const P of [[[260, 178], [206, 120], [214, 66], [160, 18]], [[260, 178], [330, 142], [356, 84], [420, 34]], [[260, 178], [190, 226], [120, 236], [66, 316]], [[260, 178], [312, 244], [390, 258], [448, 334]], [[260, 178], [262, 262], [240, 344]]] as const) {
      line(x, P);
      x.stroke();
      if (hot) x.stroke();
    }
  });
/** Every picture the sprint draws: the Captain, the cave's five, and the daylight at its mouth. */
const SHEETS = ["roofbound/captain", "roofbound/wall", "roofbound/rock", "roofbound/rough", "roofbound/crystal", "roofbound/lava", "flip/day"] as const;
/** Resolves once the sprint's pictures have loaded (at most four seconds), its painted pieces made on the way. */
export async function frArtReady(): Promise<void> {
  if (typeof Image === "undefined") return;
  warmFr();
  for (let n = 0; n < 40 && SHEETS.some((s) => !actionImage(s)); n++) await new Promise((done) => setTimeout(done, 100));
}
/** Everything painted once, asked for before the first frame that needs it. */
export function warmFr(): void {
  for (const s of SHEETS) actionImage(s);
  for (let v = 0; v < 4; v++) teethOf(v);
  for (let v = 0; v < 3; v++) boulderOf(v);
  beam();
  slab(false);
  slab(true);
  for (const k of Object.keys(LIGHTS) as Light[]) lightOf(k);
}

/* ------------------------------------------------ what the picture remembers */
interface Burst { t: number; lane: number; n: number; light: Light; big: boolean; k: number }
interface Shard { t: number; x: number; y: number; dx: number; dy: number; size: number; a: number; spin: number; v: number }
export interface FrView {
  /** A picture that stands still (the intro still, a reveal, a check). */
  still: boolean;
  size: CanvasSize;
  /** Where a finger came down last: px on the canvas, and the picture's own clock. */
  taps: { t: number; x: number; y: number }[];
  /** The surfaces named by key for a player on a keyboard (drawn on them for the first seconds). */
  keys: boolean;
  buf: FrState[];
  /** The tick shown, and the wall clock it was shown at; the picture's own seconds. */
  at: number;
  now: number;
  t: number;
  beat: number;
  punch: number;
  shake: number;
  bursts: Burst[];
  shards: Shard[];
  trail: { t: number; x: number; y: number; ice: boolean }[];
  flash: { t: number; light: Light; a: number; len: number } | null;
  /** `low`: under the middle, while he is on a top surface. */
  word: { t: number; text: string; colour: string; big: boolean; low: boolean } | null;
  seed: number;
  over: number;
}
export const frNewView = (still = false): FrView => ({
  still, size: { width: 390, height: 792 }, taps: [], keys: false, buf: [], at: 0, now: 0, t: 0, beat: 0, punch: 0, shake: 0, bursts: [], shards: [], trail: [], flash: null, word: null, seed: 1, over: 0,
});
const ICE = "#9FEBFF",
  WHITE = "#FFFFFF";
function heard(view: FrView, w: FrWay, s: FrState, e: FrHappened): void {
  const burst = (n: number, light: Light, big = false, lane = e.lane): void => void view.bursts.push({ t: view.t, lane, n, light, big, k: (view.seed += 40) }),
    flash = (light: Light, a: number, len: number): void => void (view.flash = { t: view.t, light, a, len }),
    word = (text: string, colour: string, big = false): void => void (view.word = { t: view.t, text, colour, big, low: [2, 3].includes(s.to >= 0 ? s.to : s.lane) });
  const push = (n: number): void => void (view.punch = Math.max(view.punch, n));
  if (e.what === "land") burst(9, "fire");
  else if (e.what === "late" || e.what === "stride") {
    const top = e.what === "stride";
    burst(top ? 26 : 16, "white", top);
    flash("gold", top ? 0.42 : 0.28, 0.28);
    push(top ? 0.045 : 0.026);
    word(top ? "Last stride" : "Late leap", FR_GOLD);
  } else if (e.what === "full") {
    flash("ice", 0.5, 0.4);
    push(0.025);
    word("Charged", ICE);
  } else if (e.what === "dash") {
    burst(24, "ice", true);
    flash("ice", 0.35, 0.3);
    push(0.05);
  } else if (e.what === "under") {
    burst(12, "white");
    push(0.03);
    word("Clean slide", WHITE);
  } else if (e.what === "hit") {
    burst(24, "fire", true);
    flash("red", 0.6, 0.35);
    view.shake = 1.1;
    word(s.hitKind === FR_BAR ? "Slide under those" : "Stumble", "#FF8A70");
  } else if (e.what === "smash") {
    burst(32, "ice", true);
    flash("ice", 0.75, 0.5);
    push(0.11);
    view.shake = 1;
    word("Smash", ICE, true);
    const l = w.lanes[e.lane]!;
    for (let q = 0; q < 20; q++) {
      const k = view.seed + q,
        up = 20 + hash(k, 1) * 130,
        u = hash(k) - 0.5,
        x = l.mid[0] + l.e[0] * u * l.len - l.n[0] * up,
        y = l.mid[1] + l.e[1] * u * l.len - l.n[1] * up,
        v = 150 + hash(k, 2) * 330,
        r = Math.hypot(x, y) || 1;
      view.shards.push({ t: view.t, x, y, dx: (x / r) * v - l.n[0] * 90, dy: (y / r) * v - l.n[1] * 90, size: 16 + hash(k, 3) * 46, a: q, spin: (hash(k, 4) - 0.5) * 16, v: q % 3 });
    }
    view.seed += 40;
  }
}

/* ------------------------------------------------ one frame */
interface Shown { s: FrState; c: FrCourse; w: FrWay; at: number; z: number; v: number; fast: number; burn: number; over: number; end: number }
/** The moment to draw: an even clock a little behind the newest tick, so how uneven the frames are never reaches the picture. */
function see(view: FrView, state: FrState, size: CanvasSize, now: number): Shown {
  const w = frWay(size),
    buf = view.buf,
    newest = buf.at(-1);
  view.size = size;
  if (!newest || state.tick < newest.tick || state.seed !== newest.seed || state.level !== newest.level || state.tick > newest.tick + 60) {
    const { still, keys } = view;
    Object.assign(view, frNewView(still), { size, keys, at: state.tick, now, t: state.tick / 60, beat: state.tick * 0.045 });
  }
  const dt = clamp(now - view.now, 0, 120) / 1000;
  view.now = now;
  if (!view.still) view.t += dt;
  const prev = view.buf.at(-1) ?? null;
  if (prev !== state) {
    for (const e of frHappened(prev, state)) heard(view, w, state, e);
    view.buf.push(state);
    if (view.buf.length > 8) view.buf.shift();
  }
  if (view.still) view.at = state.tick;
  else {
    view.at += dt * 60;
    const off = state.tick - 0.6 - view.at;
    view.at = clamp(Math.abs(off) > 6 ? state.tick - 0.6 : view.at + off * 0.08, state.tick - 3, state.tick);
  }
  let i = view.buf.length - 1;
  while (i > 0 && view.buf[i]!.tick > view.at) i--;
  const a = view.buf[i]!,
    b = view.buf[Math.min(view.buf.length - 1, i + 1)]!,
    k = b.tick > a.tick ? clamp((view.at - a.tick) / (b.tick - a.tick)) : 0;
  const ended = state.done > 0 || state.tick >= FR_RUN_TICKS,
    s = ended && view.at >= state.tick - 0.7 ? state : k > 0.999 ? b : a,
    v = mix(a.v, b.v, k) / FR_MS;
  let over = 0,
    end = 0;
  if (ended) {
    const m = roundEndNow("flip");
    if (!view.still) view.over += dt;
    const len = (state.done ? FR_END_MS.win : FR_END_MS.loss) / 1000;
    end = m ? (m.still || m.phase !== "finish" ? 1 : roundEndProgress(m, now)) : view.still || reducedMotion() ? 1 : clamp(view.over / len);
    over = end * len;
  }
  let z = mix(a.z, b.z, k) / FR_M;
  // The run is over but he is not still: out of the cave he runs on, out of time he slows to a stop.
  if (ended) z = state.z / FR_M + (state.done ? v * over : v * 0.5 * (1 - Math.exp(-over / 0.5)));
  const beat = state.hold > 0 || ended && !state.done && over > 1 ? 0 : 1.15 + v * 0.055;
  if (!view.still) view.beat += beat * dt;
  return { s, c: frCourse(state.seed, state.level), w, at: view.at, z, v, fast: smooth(15, 36, v) * (1 - smooth(0.1, 0.9, over)), burn: ended ? 0 : smooth(0, 30, s.burn), over, end };
}

/** `turn` is how he stands on his surface; `spin` is how far a tumble has rolled him about his own middle. */
interface Stand { x: number; y: number; turn: number; spin: number; name: string; lift: number; air: boolean; tumbling: boolean; slide: boolean }
/** Where he is, how he is turned and which picture of him it is. */
function him(view: FrView, q: Shown): Stand {
  const { s, w, at } = q,
    L = w.lanes,
    still: Omit<Stand, "x" | "y" | "turn" | "name"> = { spin: 0, lift: 0, air: false, tumbling: false, slide: false };
  const turnTo = (a: number, b: number): number => {
    let d = b - a;
    while (d > Math.PI) d -= TAU;
    while (d < -Math.PI) d += TAU;
    return d;
  };
  const runs = `run${Math.floor((((view.beat % 1) + 1) % 1) * 24)}`;
  if (s.hold > 0) {
    const age = s.holdLen - s.hold + (at - s.tick),
      p = clamp(age / s.holdLen),
      to = L[s.lane]!,
      from = s.thrown >= 0 ? L[s.thrown]! : to,
      over = smooth(0, 0.55, p),
      hop = Math.abs(Math.sin(p * Math.PI * 2.2)) * (1 - p) * 46,
      x = mix(from.mid[0], to.mid[0], over) - to.n[0] * hop,
      y = mix(from.mid[1], to.mid[1], over) - to.n[1] * hop,
      fall = p < 0.62;
    return { ...still, x, y, turn: from.up + turnTo(from.up, to.up) * over, spin: fall ? (p / 0.62) * TAU : 0, name: fall ? `tumble${Math.floor(age / 5) % 4}` : p < 0.84 ? "skid" : "land1", lift: fall ? 40 : 0, tumbling: fall };
  }
  if (s.to >= 0) {
    const a = L[s.lane]!,
      b = L[s.to]!,
      e = clamp((at - s.t0) / (s.t1 - s.t0)),
      d = Math.min((s.to - s.lane + 6) % 6, (s.lane - s.to + 6) % 6),
      p = e < 0.5 ? 1.1 * e * e + e * 0.45 : 1 - (1.1 * (1 - e) * (1 - e) + (1 - e) * 0.45);
    let cx: number, cy: number;
    if (d === 3) {
      // Right across: he swings below or beside the middle, never over it, where the next danger is read.
      const dx = b.mid[0] - a.mid[0],
        dy = b.mid[1] - a.mid[1],
        n = Math.hypot(dx, dy);
      let px = -dy / n,
        py = dx / n;
      if (py < -0.05 || (Math.abs(py) <= 0.05 && px < 0)) {
        px = -px;
        py = -py;
      }
      const o = Math.abs(dy) > Math.abs(dx) ? 250 : 215;
      cx = px * o;
      cy = py * o * w.fy;
    } else {
      const pull = d === 1 ? 0.42 : 0.3;
      cx = (a.mid[0] + b.mid[0]) * pull;
      cy = (a.mid[1] + b.mid[1]) * pull;
    }
    const m = 1 - p;
    return {
      ...still, air: true, lift: 26 * Math.sin(Math.PI * e),
      x: m * m * a.mid[0] + 2 * p * m * cx + p * p * b.mid[0],
      y: m * m * a.mid[1] + 2 * p * m * cy + p * p * b.mid[1],
      turn: a.up + turnTo(a.up, b.up) * smooth(0.05, 0.95, p),
      name: e < 0.16 ? "push" : e > 0.86 ? "land0" : d === 1 ? "tuck0" : `tuck${Math.min(3, Math.floor(((e - 0.16) / 0.7) * 4))}`,
    };
  }
  const l = L[s.lane]!,
    since = at - s.landAt;
  if (s.duck) return { ...still, x: l.mid[0], y: l.mid[1], turn: l.up, name: at - s.duckAt < 3 ? "duck" : "slide", slide: true };
  return { ...still, x: l.mid[0], y: l.mid[1], turn: l.up, name: s.tick < 1 ? "ready" : since < 4 ? "land0" : since < 8 ? "land1" : runs };
}
function captain(ctx: Ctx, w: FrWay, p: Stand, a = 1, s = 1, op?: GlobalCompositeOperation): void {
  const img = actionImage("roofbound/captain"),
    cell = POSE.get(p.name) ?? POSE.get("run0")!,
    k = TALL * Math.min(1, w.fy * 1.08) * s * w.k;
  ctx.save();
  ctx.globalAlpha *= a;
  if (op) ctx.globalCompositeOperation = op;
  ctx.translate(w.cx + p.x * s * w.k, w.cy + p.y * s * w.k);
  ctx.rotate(p.turn);
  if (p.spin) {
    ctx.translate(0, -40 * s * w.k);
    ctx.rotate(p.spin);
    ctx.translate(0, 40 * s * w.k);
  }
  if (!img) {
    // His picture has not arrived: a plain runner in his colours, as tall.
    if (!op) {
      ctx.fillStyle = "#17181F";
      ctx.beginPath();
      ctx.arc(0, -k * 0.5, k * 0.055, 0, TAU);
      ctx.fill();
      ctx.fillRect(-k * 0.05, -k * 0.2, k * 0.03, k * 0.2);
      ctx.fillRect(k * 0.02, -k * 0.2, k * 0.03, k * 0.2);
      ctx.fillStyle = "#FFD23A";
      ctx.fillRect(-k * 0.09, -k * 0.45, k * 0.18, k * 0.3);
    }
    ctx.restore();
    return;
  }
  const sheet = op ? img : dressPicture(img),
    wide = p.slide && p.name === "slide" ? k * 1.12 : k,
    y = p.tumbling || (p.air && p.lift > 12) ? -k * 0.5 - 40 * s * w.k : p.slide && p.name === "slide" ? -k * 0.86 : -k * FOOT;
  ctx.drawImage(sheet, cell[0], cell[1], CELL, CELL, -wide * (p.slide && p.name === "slide" ? 0.5 : 0.5), y, wide, wide);
  ctx.restore();
}

/** Rows of teeth stand on a bed from its first metre to its last: where each is (m), for a span. */
export function frRowsOf(s: FrSpan): number[] {
  const a = s.z0 / FR_M,
    b = s.z1 / FR_M,
    n = Math.max(2, Math.round((b - a) / (s.kind === FR_SHUT ? 2.6 : 1.5)));
  return Array.from({ length: n }, (_, i) => a + (i * (b - a)) / (n - 1));
}

function things(ctx: Ctx, view: FrView, q: Shown, me: Stand | null): void {
  const { s, c, w, z } = q,
    t = view.t,
    lean = arcadeReducedEffects();
  const list: { z: number; kind: number; span: FrSpan | null; i: number }[] = [];
  let shut: FrSpan[] = [];
  for (const k of c.spans) {
    const a = k.z0 / FR_M,
      b = k.z1 / FR_M;
    if (a > z + 112) break;
    if (k.kind < FR_SPIKES || b < z - 5 || s.broken.includes(k.id)) continue;
    if (k.kind === FR_BAR || k.kind === FR_CRACKED) list.push({ z: a, kind: k.kind, span: k, i: 0 });
    else if (k.kind === FR_SPIKES || k.kind === FR_SHUT) {
      if (k.kind === FR_SHUT) shut.push(k);
      frRowsOf(k).forEach((at2, i) => {
        if (at2 > z - 4.4 && at2 < z + 112) list.push({ z: at2, kind: k.kind, span: k, i });
      });
    } else if (k.kind === FR_BOULDER && a - z < FR_DUST) list.push({ z: (a + b) / 2, kind: k.kind, span: k, i: 0 });
  }
  if (me) list.push({ z, kind: -1, span: null, i: 0 });
  list.sort((a, b) => b.z - a.z);
  shut = shut.filter((h) => h.z0 / FR_M < z + 100);
  const ready = s.charge >= FR_RUN.charge || s.armed > 0;
  for (const { z: at2, kind, span, i } of list) {
    if (!span) {
      runner(ctx, view, q, me!);
      continue;
    }
    const dz = at2 - z,
      l = w.lanes[span.lane]!,
      raw = frScale(dz) * (kind === FR_SHUT ? FR_RAISED : 1),
      sc = raw * w.k;
    if (raw < 0.045 || dz < -4.4) continue;
    // What he has passed is gone quickly: a bar or a rock at once, teeth within a few metres.
    const near = dz < 0 ? clamp(1 + dz / (kind === FR_BAR || kind === FR_CRACKED ? 1.1 : 3)) : 1;
    if (near <= 0) continue;
    const x = w.cx + l.mid[0] * sc,
      y = w.cy + l.mid[1] * sc,
      wide = l.len * sc;
    ctx.save();
    if (kind === FR_BAR || kind === FR_CRACKED) {
      const h = (kind === FR_BAR ? 124 : 190) * sc * Math.min(1, w.fy * 1.08);
      ctx.globalAlpha = near * smooth(0.045, 0.08, raw);
      ctx.translate(x, y);
      ctx.rotate(l.up);
      const img = kind === FR_BAR ? beam() : slab(ready);
      if (kind === FR_CRACKED) {
        line(ctx, [[-wide / 2, 2], [wide / 2, 2], [wide / 2 - h * 0.36, -h], [-wide / 2 + h * 0.36, -h]], true);
        ctx.clip();
      }
      if (img) ctx.drawImage(img, -wide / 2, -h, wide, h + 2 * sc);
      ctx.restore();
      if (kind === FR_CRACKED) {
        const on = frPoint(w, span.lane, dz, 0, 80);
        glow(ctx, ready ? "ice" : "red", on.x, on.y, 130 * sc * (ready ? 1 + 0.12 * Math.sin(t * 18) : 1), (ready ? 0.85 : 0.28) * near);
      }
      continue;
    }
    // What stands behind a shut surface's lip is hidden by it.
    let lip = 9;
    for (const h of shut) if (h !== span && h.lane === span.lane && h.z0 / FR_M < at2) lip = Math.min(lip, frScale(Math.min(h.z1 / FR_M, at2) - z) * FR_RAISED);
    if (lip < raw * 0.55) {
      ctx.restore();
      continue;
    }
    if (lip < 9) {
      line(ctx, w.corners.map(([a, b]) => [w.cx + a * lip * w.k, w.cy + b * lip * w.k] as const), true);
      ctx.clip();
    }
    ctx.translate(x, y);
    ctx.rotate(l.up);
    if (kind === FR_BOULDER) {
      const away = span.z0 / FR_M - z,
        fall = clamp((FR_DUST - away) / 13) ** 2,
        size = Math.min(wide * 0.74, 132 * sc),
        up = l.n[1] < -0.3 ? -(1 - fall) * 60 : (1 - fall) * l.h * 1.55,
        img = boulderOf((span.lane + span.id) % 3);
      glow(ctx, "dark", 0, 0, size * 0.7, 0.5 * fall, "source-over");
      ctx.globalAlpha = near;
      if (img) {
        ctx.save();
        ctx.translate(0, -up * sc - size * 0.32);
        ctx.rotate((1 - fall) * 3 * (span.lane % 2 ? 1 : -1));
        ctx.drawImage(img, -size / 2, -size * 0.43, size, size * 0.86);
        ctx.restore();
      }
      const dust = fall >= 1 ? 1 - clamp((FR_DUST - 13 - away) / 9) : 0.5;
      if (!lean) for (let j = 0; j < 4; j++) glow(ctx, "smoke", (hash(j, span.lane) - 0.5) * size * 1.5, -hash(j, 9) * size * 0.4, size * (fall >= 1 ? 0.75 : 0.4), dust * 0.5, "source-over");
    } else {
      const img = teethOf((i + span.lane) % 4),
        h = 84 * sc * (0.86 + 0.14 * hash(i, span.lane));
      ctx.globalAlpha = near * smooth(0.045, 0.09, raw);
      if (i % 2) ctx.scale(-1, 1);
      if (img) ctx.drawImage(img, -wide * 0.485, -h, wide * 0.97, h + 2 * sc);
    }
    ctx.restore();
  }
}

/** The Captain and everything that is his: shadow, trail, charge, sparks. */
function runner(ctx: Ctx, view: FrView, q: Shown, me: Stand): void {
  const { s, w, fast, burn } = q,
    t = view.t,
    lean = arcadeReducedEffects(),
    X = (x: number): number => w.cx + x * w.k,
    Y = (y: number): number => w.cy + y * w.k,
    bx = X(me.x + Math.sin(me.turn) * 46),
    by = Y(me.y - Math.cos(me.turn) * 46),
    ready = s.charge >= FR_RUN.charge,
    lit = s.hold === 0 && (ready || s.armed > 0 || burn > 0);
  for (const p of view.trail) {
    const age = t - p.t;
    if (age < 0 || age > 0.34) continue;
    const out = 1 + age * 1.5;
    glow(ctx, p.ice ? "ice" : "fire", X(p.x * out), Y(p.y * out), (15 * (1 - age / 0.34) + 4) * w.k, 0.55 * (1 - age / 0.34));
  }
  const l = w.lanes[s.lane]!;
  if (!me.air) {
    ctx.save();
    ctx.translate(X(l.mid[0]), Y(l.mid[1]));
    ctx.rotate(l.up);
    ctx.scale(1, 0.34);
    glow(ctx, "dark", 0, 0, 44 * w.k, 0.85, "source-over");
    ctx.restore();
  }
  if (fast > 0.35 && !me.tumbling && !lean) for (let k = 3; k >= 1; k--) captain(ctx, w, me, (fast - 0.35) * 0.2 * (1 - k / 4.5), 1 + k * 0.055 * fast, "lighter");
  glow(ctx, "dark", bx, by, 74 * w.k, 0.42, "source-over");
  if (lit) {
    const beat = 0.8 + 0.2 * Math.sin(t * 22);
    glow(ctx, "ice", bx, by, 104 * beat * w.k, ready || s.armed > 0 ? 0.95 : 0.55 * burn);
    glow(ctx, "ice", bx, by, 58 * w.k, 0.8);
    if (burn > 0 && !lean) for (let k = 3; k >= 1; k--) captain(ctx, w, me, 0.3 * burn * (1 - k / 4.5), 1 + k * 0.1, "lighter");
  }
  // What his feet throw up is behind him.
  if (me.slide)
    for (let j = 0; j < (lean ? 7 : 16); j++) {
      const ph = (t * (3 + hash(j) * 4) + hash(j, 1)) % 1,
        p = frPoint(w, s.lane, -4.2 * ph, (j % 2 ? 1 : -1) * (0.16 + 0.5 * ph * hash(j, 2)), 3 + 46 * Math.sin(ph * 3) * hash(j, 3));
      glow(ctx, j % 3 ? "white" : "fire", p.x, p.y, (7 * (1 - ph) + 2) * w.k, 1 - ph);
    }
  else if (!me.air && s.hold === 0 && q.v > 12)
    for (let j = 0; j < (lean ? 3 : 7); j++) {
      const ph = (t * (4 + hash(j) * 3) + hash(j, 1)) % 1,
        p = frPoint(w, s.lane, -1.8 * ph, (hash(j, 2) - 0.5) * 0.34, 3 + 26 * ph * hash(j, 3));
      glow(ctx, burn > 0 ? "ice" : "fire", p.x, p.y, (3.4 + 2 * fast) * w.k, (1 - ph) * (0.4 + fast * 0.6));
    }
  captain(ctx, w, me, s.hold === 0 && s.safe > 0 && Math.floor(t * 14) % 2 && !view.still ? 0.55 : 1);
  if (s.hold === 0 && s.charge > 3000) {
    // The charge: a ring of crystal light that closes round him.
    const part = s.charge / FR_RUN.charge,
      // Never off the side of a narrow screen.
      r = Math.min(72 * w.k, Math.max(52 * w.k, Math.min(bx, 2 * w.cx - bx) - 5 * w.k));
    ctx.save();
    ctx.lineCap = "round";
    ctx.lineWidth = 7 * w.k;
    ctx.strokeStyle = "rgba(6,24,44,.55)";
    ctx.beginPath();
    ctx.arc(bx, by, r, 0, TAU);
    ctx.stroke();
    ctx.lineWidth = (ready ? 7 : 5) * w.k;
    ctx.strokeStyle = ready ? (Math.floor(t * 8) % 2 ? "#ffffff" : "#7fe9ff") : "#46c8ff";
    ctx.beginPath();
    ctx.arc(bx, by, r, -Math.PI / 2, -Math.PI / 2 + TAU * part);
    ctx.stroke();
    if (!ready) glow(ctx, "white", bx + Math.cos(TAU * part - Math.PI / 2) * r, by + Math.sin(TAU * part - Math.PI / 2) * r, 13 * w.k, 0.9);
    else if (!lean) {
      ctx.strokeStyle = "#dffaff";
      ctx.lineWidth = 2 * w.k;
      ctx.globalAlpha = 0.9;
      ctx.beginPath();
      for (let j = 0; j < 6; j++) {
        const k = Math.floor(t * 12) + j * 31,
          a = hash(k) * TAU,
          r1 = (60 + hash(k, 1) * 26) * w.k;
        ctx.moveTo(bx + Math.cos(a) * r1, by + Math.sin(a) * r1);
        ctx.lineTo(bx + Math.cos(a + 0.14) * (r1 + 13 * w.k), by + Math.sin(a + 0.14) * (r1 + 13 * w.k));
        ctx.lineTo(bx + Math.cos(a + 0.06) * (r1 + 27 * w.k), by + Math.sin(a + 0.06) * (r1 + 27 * w.k));
      }
      ctx.stroke();
    }
    ctx.restore();
  }
  for (const b of view.bursts) {
    const age = t - b.t,
      on = w.lanes[b.lane]!;
    if (age < 0 || age > 0.5) continue;
    for (let j = 0; j < (lean ? b.n >> 1 : b.n); j++) {
      const v = 40 + hash(b.k + j) * 150,
        a = (hash(b.k + j, 1) - 0.5) * 2.4,
        dx = -on.n[0] * Math.cos(a) + on.e[0] * Math.sin(a),
        dy = -on.n[1] * Math.cos(a) + on.e[1] * Math.sin(a),
        r = v * age * (1 - age * 0.6),
        out = 1 + age * 1.1;
      glow(ctx, b.light, X((on.mid[0] + dx * r) * out), Y((on.mid[1] + dy * r) * out), (b.big ? 7 : 4.5) * (1 - age) * w.k, (1 - age / 0.5) * 0.95);
    }
    if (b.big) glow(ctx, b.light === "ice" ? "ice" : "white", X(on.mid[0]), Y(on.mid[1]), 120 * (0.4 + age) * w.k, (1 - age / 0.22) * 0.8);
  }
}

const text = (ctx: Ctx, words: string, x: number, y: number, px: number, colour: string, weight = 900): void => {
  ctx.font = `${weight} ${px}px ${FR_FONT}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.lineJoin = "round";
  ctx.lineWidth = Math.max(3, px * 0.18);
  ctx.strokeStyle = "rgba(36,8,2,0.78)";
  ctx.strokeText(words, x, y);
  ctx.fillStyle = colour;
  ctx.fillText(words, x, y);
};
/** Embers on the air, the rush of it at speed, and the rock he has broken. */
function air(ctx: Ctx, view: FrView, q: Shown, me: Stand): void {
  const { w, v, fast } = q,
    t = view.t,
    lean = arcadeReducedEffects(),
    calm = reducedMotion(),
    tall = TALL * Math.min(1, w.fy * 1.08) * w.k,
    mx = w.cx + me.x * w.k + Math.sin(me.turn) * tall * 0.45,
    my = w.cy + me.y * w.k - Math.cos(me.turn) * tall * 0.45;
  /** Nothing in the air passes in front of him: 0 over him, 1 clear of him. */
  const clear = (x: number, y: number): number => smooth(tall * 0.56, tall * 0.8, Math.hypot(x - mx, y - my));
  for (let i = 0; i < (lean ? 14 : 40); i++) {
    const ph = (hash(i) + t * (0.16 + hash(i, 1) * 0.2 + (calm ? 0 : v * 0.013))) % 1,
      a = hash(i, 2) * TAU + Math.sin(t + i) * 0.1,
      s = frScale(mix(60, -4.5, ph)),
      r = (40 + hash(i, 3) * 190) * s * w.k;
    const x = w.cx + Math.cos(a) * r,
      y = w.cy + Math.sin(a) * r * 1.3 - ph * 6;
    glow(ctx, i % 5 ? "fire" : "white", x, y, (1 + hash(i, 4) * 2.2) * Math.min(2.2, 0.6 + s) * 1.6 * w.k, 0.75 * smooth(0, 0.2, ph) * clear(x, y));
  }
  if (fast > 0.02 && !calm) {
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    ctx.lineCap = "round";
    ctx.strokeStyle = q.burn > 0 ? "rgb(190,240,255)" : "rgb(255,214,150)";
    for (let i = 0; i < (lean ? 14 : 36); i++) {
      const ph = (hash(i, 11) + t * (1.1 + hash(i, 12))) % 1,
        a = hash(i, 13) * TAU,
        r0 = mix(120, 470, ph * ph) * w.k,
        r1 = r0 + (14 + 90 * ph) * fast * w.k;
      const off = Math.min(...[0, 0.5, 1].map((n) => clear(w.cx + Math.cos(a) * mix(r0, r1, n), w.cy + Math.sin(a) * mix(r0, r1, n) * 1.2)));
      if (off <= 0) continue;
      ctx.globalAlpha = 0.34 * fast * off * smooth(0, 0.3, ph) * (1 - smooth(0.85, 1, ph));
      ctx.lineWidth = (0.7 + 1.8 * ph) * w.k;
      ctx.beginPath();
      ctx.moveTo(w.cx + Math.cos(a) * r0, w.cy + Math.sin(a) * r0 * 1.2);
      ctx.lineTo(w.cx + Math.cos(a) * r1, w.cy + Math.sin(a) * r1 * 1.2);
      ctx.stroke();
    }
    ctx.restore();
  }
  for (const h of view.shards) {
    const age = t - h.t;
    if (age < 0 || age > 0.8) continue;
    const e = 1 - (1 - age / 0.8) ** 2,
      x = w.cx + (h.x + h.dx * e) * w.k,
      y = w.cy + (h.y + h.dy * e + 160 * age * age) * w.k,
      k = h.size * (1 + age * 2.4) * w.k,
      img = boulderOf(h.v);
    ctx.save();
    ctx.globalAlpha = 1 - smooth(0.5, 0.8, age);
    ctx.translate(x, y);
    ctx.rotate(h.a + age * h.spin);
    if (img) ctx.drawImage(img, -k / 2, -k * 0.43, k, k * 0.86);
    ctx.restore();
    if (h.v === 0) glow(ctx, "ice", x, y, k * 0.6, 0.7 * (1 - age / 0.8));
  }
}
/** How far through the cave he is: a line with him on it and the flag at its end. In a room the header's strip says it with everyone on it; practice has only this. */
function way(ctx: Ctx, x: number, y: number, k: number, run: number): void {
  const half = 52 * k,
    at = x - half + 2 * half * run;
  ctx.save();
  ctx.lineCap = "round";
  for (const [to, wide, colour] of [
    [x + half, 7, "rgba(36,8,2,0.78)"],
    [x + half, 3, "rgba(255,221,184,0.55)"],
    [at, 3, FR_GOLD],
  ] as const) {
    ctx.strokeStyle = colour;
    ctx.lineWidth = wide * k;
    ctx.beginPath();
    ctx.moveTo(x - half, y);
    ctx.lineTo(to, y);
    ctx.stroke();
  }
  // The flag: a pole and two rows of squares.
  const fx = x + half + 7 * k,
    c = 3 * k;
  ctx.fillStyle = "rgba(36,8,2,0.78)";
  ctx.fillRect(fx - 1.5 * k, y - 8.5 * k, 4 * c + 4 * k, 15 * k);
  ctx.fillStyle = WHITE;
  ctx.fillRect(fx, y - 7 * k, 1.5 * k, 12 * k);
  for (let i = 0; i < 6; i++) if (i % 2 === 0) ctx.fillRect(fx + 1.5 * k + (i % 3) * c, y - 7 * k + Math.floor(i / 3) * c, c, c);
  ctx.fillStyle = FR_GOLD;
  ctx.strokeStyle = "rgba(36,8,2,0.9)";
  ctx.lineWidth = 1.5 * k;
  ctx.beginPath();
  ctx.arc(at, y, 5 * k, 0, TAU);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

/** What the player reads over the cave: his speed, the word of the moment, where the finger came down. */
function over(ctx: Ctx, view: FrView, q: Shown): void {
  const { s, w, size } = { ...q, size: view.size },
    t = view.t;
  noteHud({ label: "Way run", value: `${frPercent(s)}%`, main: true, bar: s.done ? 1 : s.z / q.c.len });
  noteHud({ label: "Speed", value: `${Math.round(q.v)} m/s` });
  noteHud({ label: "Stumbles", value: String(s.hits) });
  if (view.flash) {
    const age = t - view.flash.t,
      img = washOf(view.flash.light),
      a = view.flash.a * clamp(1 - age / view.flash.len);
    if (age >= 0 && a > 0.01 && img) {
      ctx.save();
      ctx.globalAlpha = a * (reducedMotion() ? 0.4 : 1);
      ctx.drawImage(img, 0, 0, size.width, size.height);
      ctx.restore();
    }
  }
  if (hudInWorld() && q.end === 0) {
    const y = 30 * w.k;
    text(ctx, String(Math.round(q.v)), w.cx, y, 30 * w.k, s.burn > 0 ? ICE : q.v > 34 ? FR_GOLD : WHITE);
    text(ctx, "m/s", w.cx, y + 23 * w.k, 13 * w.k, "#FFDDB8", 700);
    way(ctx, w.cx, y + 41 * w.k, w.k, clamp(s.z / q.c.len));
  }
  const word = view.word;
  if (word && q.end === 0) {
    const age = t - word.t,
      len = word.big ? 1.1 : 0.85;
    if (age >= 0 && age < len) {
      ctx.save();
      ctx.globalAlpha = clamp(age / 0.06) * clamp((len - age) / 0.3);
      const pop = 1 + 0.35 * (1 - smooth(0, 0.14, age));
      text(ctx, word.text, w.cx, w.cy + (word.low ? 158 : -158) * w.fy * w.k, (word.big ? 40 : 26) * pop * w.k, word.colour);
      ctx.restore();
    }
  }
  if (view.keys && s.tick < 480 && q.end === 0) {
    ctx.save();
    ctx.globalAlpha = 1 - smooth(400, 480, s.tick);
    "ZAQEDC".split("").forEach((k, i) => {
      const p = frPoint(w, i, 2.5, 0, 30);
      text(ctx, k, p.x, p.y, 20 * w.k, WHITE, 800);
    });
    ctx.restore();
  }
  ctx.save();
  ctx.strokeStyle = "#fff";
  ctx.lineWidth = 2;
  for (const p of view.taps) {
    const age = t - p.t;
    if (age < 0 || age > 0.3) continue;
    ctx.globalAlpha = 0.6 * (1 - age / 0.3);
    ctx.beginPath();
    ctx.arc(p.x, p.y, 22 + age * 90, 0, TAU);
    ctx.stroke();
  }
  ctx.restore();
}

/** Where a finger came down, for the ring of light it leaves. */
export function frTapped(view: FrView, x: number, y: number): void {
  view.taps.push({ t: view.t, x, y });
  if (view.taps.length > 6) view.taps.shift();
}

export function drawFr(ctx: Ctx, state: FrState, size: CanvasSize, view: FrView, now = typeof performance === "undefined" ? 0 : performance.now()): void {
  const q = see(view, state, size, now),
    { s, w } = q,
    calm = reducedMotion(),
    won = state.done > 0,
    dt = view.still ? 0 : 1 / 60;
  view.punch *= Math.pow(0.002, dt);
  view.shake *= Math.pow(0.004, dt);
  const left = q.c.len / FR_M - q.z,
    out = won ? q.over : 0;
  const day = clamp(1 - left / 70),
    dark = q.end > 0 && !won ? smooth(0.1, 1.5, q.over) : 0;
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, size.width, size.height);
  ctx.clip();
  if (!calm && !view.still && (view.punch > 0.002 || view.shake > 0.02)) {
    // Never so far that the picture's edge shows: it is drawn that much larger.
    const k = 1 + view.punch + view.shake * 0.05;
    ctx.translate(w.cx + Math.sin(now * 0.09) * 8 * view.shake, w.cy + Math.cos(now * 0.077) * 8 * view.shake);
    ctx.scale(k, k);
    ctx.translate(-w.cx, -w.cy);
  }
  paintFrCave(ctx, { s, c: q.c, z: q.z, v: q.v, t: calm ? view.t * 0.25 : view.t, fast: q.fast, burn: q.burn, mouth: left < 130 ? left : null, day, dark, still: view.still }, size);
  const me = him(view, q);
  if (s.to >= 0 && !view.still) view.trail.push({ t: view.t, x: me.x + Math.sin(me.turn) * 40, y: me.y - Math.cos(me.turn) * 40, ice: s.dash > 0 || s.burn > 0 });
  for (const list of [view.trail, view.bursts, view.shards] as unknown[][]) if (list.length > 80) list.splice(0, 40);
  things(ctx, view, q, out > 0.12 || dark > 0 ? null : me);
  air(ctx, view, q, q.end > 0 ? finish(ctx, view, q, me, state) : me);
  ctx.restore();
  over(ctx, view, q);
  if (q.end > 0) endWords(ctx, view, q, state);
  foldFoot(ctx, size, undefined, calm);
}

/* ------------------------------------------------ the two finishes */
/** Home: he runs out into the day and it closes round him. Out of time: he stops, spent, and the cave goes dark over the lava. */
function finish(ctx: Ctx, view: FrView, q: Shown, me: Stand, state: FrState): Stand {
  const { w, over: t } = q,
    size = view.size;
  if (state.done) {
    const open = smooth(0.15, 0.75, t),
      img = actionImage("flip/day");
    if (img && open > 0) {
      // The day is a square picture framed by the cave's own mouth: it grows until the frame has gone past.
      const grow = mix(1.02, 1.55, smooth(0.15, 2.6, t)),
        side = Math.max(size.width, size.height) * grow;
      ctx.save();
      ctx.globalAlpha = open;
      ctx.drawImage(img, w.cx - side * 0.5, (size.height - side) * 0.8, side, side);
      ctx.restore();
    }
    glow(ctx, "white", w.cx, w.cy, size.height * (0.5 + t * 0.4), 0.95 * (1 - smooth(0.25, 1.1, t)) * smooth(0, 0.15, t));
    // Off the last surface he lands upright on the path, runs a few strides up it, and turns his stride down to a stop.
    const down = smooth(0, 0.45, t),
      foot = w.lanes[0]!.mid[1] + 44 * w.fy,
      turn = (((me.turn + Math.PI) % TAU) + TAU) % TAU - Math.PI,
      far = smooth(0.35, 2.3, t),
      stand: Stand = { x: mix(me.x, 0, down), y: mix(me.y, foot - (96 * far + 9 * Math.sin(Math.PI * down)) * w.fy, down), turn: mix(turn, 0, down), name: t > 2.35 ? "push" : down < 1 && Math.abs(turn) > 0.4 ? "tuck0" : `run${Math.floor((((view.beat % 1) + 1) % 1) * 24)}`, spin: 0, lift: down < 1 && Math.abs(turn) > 0.4 ? 26 : 0, air: down < 1 && Math.abs(turn) > 0.4, tumbling: false, slide: false },
      k = mix(1, 0.72, far);
    ctx.save();
    ctx.translate(w.cx + stand.x * w.k, w.cy + stand.y * w.k);
    ctx.scale(k, k);
    ctx.translate(-(w.cx + stand.x * w.k), -(w.cy + stand.y * w.k));
    glow(ctx, "dark", w.cx + stand.x * w.k, w.cy + stand.y * w.k, 46 * w.k, 0.5 * down, "source-over");
    captain(ctx, w, stand);
    ctx.restore();
    return stand;
  }
  const on = w.lanes[state.lane]!,
    stand: Stand = { x: on.mid[0], y: on.mid[1], turn: on.up, name: t < 0.7 ? "skid" : "duck", spin: 0, lift: 0, air: false, tumbling: false, slide: false };
  glow(ctx, "fire", w.cx + stand.x * w.k - on.n[0] * 40 * w.k, w.cy + stand.y * w.k - on.n[1] * 40 * w.k, (frPercent(state) >= 90 ? 175 : 120) * w.k, 0.5 * smooth(0.2, 1.4, t));
  captain(ctx, w, stand);
  return stand;
}
export const frEndWords = (s: FrState): { big: string; small: string } =>
  s.done
    ? { big: `Home in ${(Math.floor(s.done / 6) / 10).toFixed(1)} s`, small: `${((FR_RUN_TICKS - Math.floor(s.done / 6) * 6) / 60).toFixed(1)} s to spare` }
    : { big: "Out of time", small: `${frPercent(s)}% of the way out` };
function endWords(ctx: Ctx, view: FrView, q: Shown, state: FrState): void {
  const { w, over: t } = q,
    k = smooth(0.35, 0.75, t),
    say = frEndWords(state);
  ctx.save();
  ctx.globalAlpha = k;
  text(ctx, say.big, w.cx, w.cy - (276 - (1 - k) * 14) * w.fy * w.k, 38 * w.k, state.done ? FR_GOLD : WHITE);
  text(ctx, say.small, w.cx, w.cy - 236 * w.fy * w.k, 18 * w.k, WHITE, 700);
  ctx.restore();
  void view;
}
