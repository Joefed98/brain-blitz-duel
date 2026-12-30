/**
 * Night Shift's bank (shiftRev 2, the December 2026 looks build; display only; docs/design/signed-dec-2026/nightshift/look).
 * Straight from above, 58 of 390 to a tile, following him, edge to edge with nothing over it. The bank is dark, so light
 * means danger: the only warm floor is the floor the sight rule sees (`nsLitBy`, the sim's own), crates and walls cut the
 * beam, and what a turning light will cover next is hatched. A thin cyan edge keeps the Captain in sight.
 *
 * What never moves (floor, walls, crates, the street behind the last floor) is painted once a floor; a frame draws the
 * gates, the light and the people over it. The finishes (nightshift2End.renderer.ts) use the same picture and camera. It
 * reads the sim's state and the clock it is given, never writes to either, and draws nothing at random.
 *
 * The bounds rule: every wall, crate, gate and lit tile is drawn on its own tile, so what is seen is what blocks and catches.
 */
import { arcadeReducedEffects } from "@/lib/fx/lowEnd";
import { actionFoot, inActionFoot, sceneBottom } from "./actionFoot.renderer";
import { actionCanvas, actionGlow, actionHash, clamp01, mix, ramp } from "./actionArt";
import type { CanvasSize } from "./engine";
import {
  NS_BEAT, NS_COLS, NS_FLOORS, NS_LIVE, NS_QUIET, NS_ROWS, NS_TILES, T_CRATE, T_FLOOR, T_WALL, nsBeat, nsCol, nsDoorOpen, nsGuardAt, nsLitBy, nsMode, nsRow, nsShutterOpen, nsWalkPath,
  type NsFloor, type NsState,
} from "./nightshift";
import { ns2Captain, type Ns2Pose } from "./nightshift2Captain.renderer";
import { ns2Guard, ns2Put, ns2Sack, NS2_GUARD_K } from "./nightshift2Cast.renderer";

type Ctx = CanvasRenderingContext2D;
/** A tile's side, in design px (390 across). */
export const NS2_Q = 58;
const Q = NS2_Q;
const W = 390;
/** Of the outer walls, this much shows beside the floor when the camera is against them. */
const RIM = 21;
const LINE = "#060A18";
/** The street's depth behind the last floor's gate, in tiles. */
const STREET_ROWS = 11;
const TAU = Math.PI * 2;

/* ---------------------------------------------------------------- shapes */

function rr(g: Ctx, x: number, y: number, w: number, h: number, r: number, fill?: string | null, stroke?: string, lw = 1): void {
  g.beginPath();
  g.roundRect(x, y, w, h, r);
  if (fill) {
    g.fillStyle = fill;
    g.fill();
  }
  if (stroke) {
    g.strokeStyle = stroke;
    g.lineWidth = lw;
    g.stroke();
  }
}
function disc(g: Ctx, x: number, y: number, r: number, fill?: string | null, stroke?: string, lw = 1, sy = 1): void {
  g.beginPath();
  g.ellipse(x, y, r, r * sy, 0, 0, TAU);
  if (fill) {
    g.fillStyle = fill;
    g.fill();
  }
  if (stroke) {
    g.strokeStyle = stroke;
    g.lineWidth = lw;
    g.stroke();
  }
}
function shape(g: Ctx, pts: readonly (readonly [number, number])[], fill?: string | CanvasGradient | null, stroke?: string, lw = 1): void {
  g.beginPath();
  pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
  g.closePath();
  if (fill) {
    g.fillStyle = fill;
    g.fill();
  }
  if (stroke) {
    g.strokeStyle = stroke;
    g.lineWidth = lw;
    g.lineJoin = "round";
    g.stroke();
  }
}
const box = (g: Ctx, x: number, y: number, w: number, h: number, fill: string) => {
  g.fillStyle = fill;
  g.fillRect(x, y, w, h);
};

/* ---------------------------------------------------------------- the camera */

export interface Ns2Geo {
  /** Canvas px a design px. */
  z: number;
  /** The view's height in design px (it is always 390 wide). */
  H: number;
}
export const ns2Geo = (size: CanvasSize): Ns2Geo => ({ z: size.width / W, H: (size.height / size.width) * W });

/** A tile's middle, in the floor's design px. */
export const ns2Mid = (t: number): [number, number] => [(nsCol(t) + 0.5) * Q, (nsRow(t) + 0.5) * Q];
/** How far into the beat the slide is (1 two ticks before the next). */
const slide = (s: NsState) => Math.min(1, (s.fTick % NS_BEAT) / (NS_BEAT - 2));

/** Where he is drawn. */
export function ns2Him(s: NsState): [number, number] {
  const k = slide(s);
  const go = (a: number, b: number, t: number): [number, number] => {
    const [ax, ay] = ns2Mid(a);
    const [bx, by] = ns2Mid(b);
    return [mix(ax, bx, t), mix(ay, by, t)];
  };
  // Onto the conveyor, then along it, in the same beat.
  if (s.via !== undefined && s.via >= 0) return k < 0.5 ? go(s.from, s.via, k * 2) : go(s.via, s.pos, k * 2 - 1);
  return go(s.from, s.pos, k);
}

/** Ticks the camera stays where he was seen, and the pan back to the entrance. */
export const NS2_SPOT_TICKS = 48;
const SPOT_HOLD = 14;

/** The camera's top left over a point, kept to the floor (and, on the last floor, the street behind its gate). */
export function ns2CameraAt(g: Ns2Geo, fi: number, x: number, y: number): { x: number; y: number } {
  const top = fi === NS_FLOORS - 1 ? -STREET_ROWS * Q : fi === 1 ? -Q + 6 : 13;
  const bottom = NS_ROWS * Q - 6 - g.H;
  return { x: Math.max(Q - RIM, Math.min(NS_COLS * Q - Q + RIM - W, x - W / 2)), y: Math.max(top, Math.min(Math.max(top, bottom), y - g.H / 2)) };
}
export function ns2Camera(g: Ns2Geo, s: NsState): { x: number; y: number } {
  const fi = Math.min(s.fi, NS_FLOORS - 1);
  let [x, y] = ns2Him(s);
  const since = s.tick - s.lastSeenTick;
  if (!s.ended && s.lastSeenTile >= 0 && since >= 0 && since < NS2_SPOT_TICKS && s.fTick >= since) {
    const k = ramp(SPOT_HOLD, NS2_SPOT_TICKS, since);
    const [a, b] = ns2Mid(s.lastSeenTile);
    x = mix(a, x, k);
    y = mix(b, y, k);
  }
  return ns2CameraAt(g, fi, x, y);
}

/** The tile drawn under a point of the canvas, or null off the floor. */
export function ns2TileAt(s: NsState, size: CanvasSize, px: number, py: number): { col: number; row: number } | null {
  const g = ns2Geo(size);
  const cam = ns2Camera(g, s);
  const col = Math.floor((px / g.z + cam.x) / Q);
  const row = Math.floor((py / g.z + cam.y) / Q);
  return col < 0 || row < 0 || col >= NS_COLS || row >= NS_ROWS ? null : { col, row };
}
export function ns2TileRect(s: NsState, size: CanvasSize, tile: number): { x: number; y: number; w: number; h: number; inView: boolean } {
  const g = ns2Geo(size);
  const cam = ns2Camera(g, s);
  const x = (nsCol(tile) * Q - cam.x) * g.z;
  const y = (nsRow(tile) * Q - cam.y) * g.z;
  const w = Q * g.z;
  return { x, y, w, h: w, inView: x >= 0 && x + w <= size.width && y >= 0 && y + w <= size.height };
}

/* ---------------------------------------------------------------- what never moves */

const isWall = (f: NsFloor, c: number, r: number): boolean => c < 0 || r < 0 || c >= NS_COLS || r >= NS_ROWS || f.grid[r * NS_COLS + c] === T_WALL;
const gateSet = (f: NsFloor): Set<number> => new Set([...(f.doors ?? []).map((d) => d.tile), ...(f.shutters ?? []).map((x) => x.tile)]);

/** What stands on a crate's tile: crates, the clerks' desks, deposit boxes. A block of them is all one kind. */
type Prop = "crate" | "desk" | "boxes";
function propAt(f: NsFloor, fi: number, t: number): Prop {
  let c = nsCol(t);
  let r = nsRow(t);
  while (f.grid[r * NS_COLS + c - 1] === T_CRATE) c--;
  while (f.grid[(r - 1) * NS_COLS + c] === T_CRATE) r--;
  const n = actionHash(c * 31 + r * 7, 40 + fi);
  if (fi === 0) return n < 0.34 ? "desk" : "crate";
  if (fi === 1) return n < 0.42 ? "boxes" : n < 0.58 ? "desk" : "crate";
  return n < 0.55 ? "boxes" : "crate";
}

function paintProp(g: Ctx, kind: Prop, x: number, y: number): void {
  if (kind === "crate") {
    rr(g, x + 3, y + 3, 52, 52, 3, "#4A2D17", LINE, 2);
    rr(g, x + 4, y + 4, 50, 44, 2.5, "#9C6A38");
    for (let i = 1; i < 5; i++) box(g, x + 10, y + 4 + i * 8.8, 38, 1.4, "rgba(70,40,16,0.55)");
    g.save();
    g.beginPath();
    g.rect(x + 10, y + 10, 38, 32);
    g.clip();
    for (const [w, c] of [[9.5, "#5E3A1B"], [6.5, "#B9854B"]] as const) {
      g.strokeStyle = c;
      g.lineWidth = w;
      g.beginPath();
      g.moveTo(x + 6, y + 6);
      g.lineTo(x + 52, y + 46);
      g.stroke();
    }
    g.restore();
    g.strokeStyle = "#5E3A1B";
    g.lineWidth = 1.4;
    g.strokeRect(x + 10, y + 10, 38, 32);
    box(g, x + 6, y + 4, 46, 1.6, "rgba(255,220,160,0.55)");
    for (const a of [7, 51]) for (const b of [7, 45]) disc(g, x + a, y + b, 1.4, "#E8C48C");
  } else if (kind === "desk") {
    rr(g, x + 2, y + 4, 54, 50, 4, "#3A1F14", LINE, 2);
    rr(g, x + 3, y + 5, 52, 42, 3, "#7A4528");
    rr(g, x + 9, y + 10, 40, 31, 2, "#17523F");
    box(g, x + 6, y + 5, 46, 1.5, "rgba(255,214,170,0.45)");
    g.save();
    g.translate(x + 21, y + 26);
    g.rotate(-0.12);
    rr(g, -8, -10, 16, 20, 1, "#D8E2F8");
    for (let i = 0; i < 4; i++) box(g, -5.5, -7 + i * 4, 10 - (i % 2) * 3, 1.3, "#6C7CA8");
    g.restore();
    disc(g, x + 41, y + 22, 9, "#1E8A62", LINE, 1.4, 0.72);
    disc(g, x + 40, y + 20.6, 6, "#6BD8A2", undefined, 1, 0.6);
  } else {
    rr(g, x + 1, y + 2, Q - 2, Q - 4, 3, "#233264", LINE, 2);
    rr(g, x + 2, y + 3, Q - 4, 22, 2.5, "#6078BE");
    box(g, x + 4, y + 3, Q - 8, 1.6, "rgba(214,226,255,0.65)");
    for (let i = 0; i < 4; i++)
      for (let j = 0; j < 3; j++) {
        rr(g, x + 3 + i * 13.2, y + 27 + j * 9.2, 12, 8, 1.4, "#40549A");
        disc(g, x + 11.4 + i * 13.2, y + 31 + j * 9.2, 1.3, "#FFCB4A");
      }
  }
}

/** The carpets the walking guards keep to: the longest straight stretch across of each one's round. */
function carpets(f: NsFloor): { c0: number; c1: number; r: number }[] {
  const out: { c0: number; c1: number; r: number }[] = [];
  for (const q of f.guards) {
    if (q.faces || q.kind) continue;
    let best: { c0: number; c1: number; r: number } | null = null;
    for (const r of new Set(q.route.map(nsRow))) {
      const cs = q.route.filter((t) => nsRow(t) === r).map(nsCol);
      const c0 = Math.min(...cs);
      const c1 = Math.max(...cs);
      if (!best || c1 - c0 > best.c1 - best.c0) best = { c0, c1, r };
    }
    if (!best || best.c1 - best.c0 < 2) continue;
    const { c0, c1, r } = best;
    let clear = !out.some((o) => o.r === r && o.c0 <= c1 && o.c1 >= c0);
    for (let c = c0; c <= c1 && clear; c++) {
      const t = r * NS_COLS + c;
      if (f.grid[t] !== T_FLOOR || t === f.battery || f.belts?.some((b) => b.tile === t) || gateSet(f).has(t)) clear = false;
    }
    if (clear) out.push(best);
  }
  return out;
}

const DARK = { tileA: "#141E3E", tileB: "#101935", seam: "rgba(150,176,240,0.09)", wall: "#2B3C76", rim: "#7E9AE8", foot: "#17224A", carpet: "#1C2C66", shadow: 0.62 };
const LIT = { tileA: "#8194C6", tileB: "#7387BC", seam: "rgba(150,176,240,0.09)", wall: "#8CA2DA", rim: "#DCE6FF", foot: "#4E63A4", carpet: "#3E57B0", shadow: 0.34 };

/** Rows of steel over the top wall: the vault's face on the second floor. */
const above = (fi: number) => (fi === 1 ? 1 : 0);

/** The bank with its lights off or on, in the floor's design px. */
function paintBank(g: Ctx, f: NsFloor, fi: number, on: boolean): void {
  const P = on ? LIT : DARK;
  const gates = gateSet(f);
  const up = above(fi) * Q;
  const cell = (fn: (t: number, c: number, r: number, x: number, y: number) => void) => {
    for (let t = 0; t < NS_TILES; t++) fn(t, nsCol(t), nsRow(t), nsCol(t) * Q, nsRow(t) * Q);
  };
  box(g, 0, -up, NS_COLS * Q, NS_ROWS * Q + up, P.wall);
  cell((t, c, r, x, y) => {
    if (f.grid[t] === T_WALL) return;
    box(g, x, y, Q, Q, (c + r) & 1 ? P.tileA : P.tileB);
    // Cool reflected light on polished tiles, baked into the static bank layer.
    box(g, x + 1, y + 1, Q - 2, 1, "rgba(195,216,255,.055)");
    box(g, x + 1, y + Q - 2, Q - 2, 1, "rgba(4,11,36,.13)");
    box(g, x, y, Q, 1.4, P.seam);
    box(g, x, y, 1.4, Q, P.seam);
  });
  for (const { c0, c1, r } of carpets(f)) {
    const x = c0 * Q + 5;
    const y = r * Q + 9;
    const w = (c1 - c0 + 1) * Q - 10;
    rr(g, x, y, w, Q - 18, 3, P.carpet);
    rr(g, x + 3.5, y + 3.5, w - 7, Q - 25, 2, null, "#8B7440", 1.6);
    const n = Math.floor((w - 20) / 29.2);
    for (let i = 0; i <= n; i++) {
      const mx = x + w / 2 + (i - n / 2) * 29.2;
      shape(g, [[mx, y + 14], [mx + 6, y + 20], [mx, y + 26], [mx - 6, y + 20]], "rgba(98,124,206,0.38)");
    }
  }
  // Hard shadows, all one way: the moon's.
  g.save();
  g.beginPath();
  cell((t, c, r, x, y) => {
    if (f.grid[t] !== T_WALL) g.rect(x, y, Q, Q);
  });
  g.clip();
  cell((t, c, r, x, y) => {
    if (f.grid[t] === T_FLOOR || gates.has(t)) return;
    const i = f.grid[t] === T_CRATE ? 3 : 0;
    shape(g, [[x + i, y + Q - i], [x + i + 11, y + Q - i + 9], [x + Q - i + 11, y + Q - i + 9], [x + Q - i + 11, y + i + 9], [x + Q - i, y + i], [x + i, y + i]], `rgba(3,6,20,${P.shadow})`);
  });
  g.restore();
  // The walls: a bright rim where the floor begins, a dark foot along their near side.
  cell((t, c, r, x, y) => {
    if (f.grid[t] === T_WALL) box(g, x, y, Q + 0.5, Q + 0.5, P.wall);
  });
  cell((t, c, r, x, y) => {
    if (f.grid[t] !== T_WALL) return;
    if (r && !isWall(f, c, r - 1)) box(g, x, y, Q, 2.6, P.rim);
    if (c && !isWall(f, c - 1, r)) box(g, x, y, 2.6, Q, P.rim);
    if (!isWall(f, c, r + 1)) {
      box(g, x, y + Q - 9, Q, 9, P.foot);
      box(g, x, y + Q - 10.6, Q, 1.8, "#4A62AE");
    }
    if (c < NS_COLS - 1 && !isWall(f, c + 1, r)) box(g, x + Q - 2, y, 2, Q, "#4A62AE");
  });
  // Panels on the walls between the rooms.
  if (fi > 0)
    cell((t, c, r, x, y) => {
      if (f.grid[t] === T_WALL && r > 0 && r < NS_ROWS - 1 && c > 0 && c < NS_COLS - 1) rr(g, x + 7, y + 13, Q - 14, 20, 3, null, "rgba(126,154,232,0.32)", 1.4);
    });
  // Steel plates round the vault.
  if (up)
    for (let i = 0; i <= NS_COLS; i++) {
      box(g, i * Q - 1.5, -up, 3, up + Q - 11, "rgba(10,18,48,0.42)");
      box(g, i * Q + 1.5, -up, 1.4, up + Q - 11, "rgba(126,154,232,0.22)");
    }
  // Night outside: windows in the two side walls. They light nothing.
  for (const c of [0, NS_COLS - 1])
    for (let r = 1; r < NS_ROWS - 1; r += 1) {
      if (actionHash(r * 3 + c, 60 + fi) > 0.34 || !isWall(f, c, r) || isWall(f, c ? c - 1 : 1, r) || f.guards.some((q) => q.route[0] === r * NS_COLS + c)) continue;
      const x = c ? c * Q + 1 : Q - 15.5;
      rr(g, x, r * Q + 2, 14.5, Q - 2, 2, "#0B1430");
      for (const d of [5, Q / 2 + 3]) rr(g, x + 3.5, r * Q + d, 7.5, Q / 2 - 8, 1.5, "#D6E6FF");
    }
  cell((t, c, r, x, y) => {
    if (f.grid[t] === T_CRATE) paintProp(g, propAt(f, fi, t), x, y);
  });
  for (const t of gates) box(g, nsCol(t) * Q, nsRow(t) * Q, Q, Q, "#0A1126");
  // The entrance he came in by, under the start.
  {
    const x = nsCol(f.start) * Q;
    const y = (nsRow(f.start) + 1) * Q;
    box(g, x, y, Q, Q, "#1B2A58");
    for (const a of [2, Q / 2 + 1]) {
      rr(g, x + a, y + 2, Q / 2 - 3, Q - 3, 2, "#4FA6D8", LINE, 1.6);
      shape(g, [[x + a + 4, y + Q - 8], [x + a + 17, y + 8], [x + a + 22, y + 8], [x + a + 9, y + Q - 8]], "rgba(224,250,255,0.62)");
    }
  }
  if (fi === NS_FLOORS - 1) box(g, 0, 0, NS_COLS * Q, 2.4, "#7E9AE8");
}

/** The street behind the last floor, in design px up from the bank's back wall (y runs from −STREET_ROWS × Q to 0), the road centred at x. */
function paintStreet(g: Ctx, mid: number): void {
  const far = -STREET_ROWS * Q;
  const L = mid - W / 2;
  box(g, 0, far, NS_COLS * Q, -far, "#263568");
  for (let i = -8; i < 40; i++)
    for (let r = 0; r < STREET_ROWS * 2; r++) {
      const x = L + 1 + i * 30;
      if (x > -30 && x < NS_COLS * Q) box(g, x, far + (r * Q) / 2 + 1, 28.6, Q / 2 - 2, (r + i) & 1 ? "#2F4180" : "#2A3A74");
    }
  box(g, L + 61, far, 268, -far, "#141B36");
  for (let i = 0; i < 60; i++) rr(g, L + 74 + actionHash(i, 71) * 236, far + actionHash(i, 72) * -far, 3 + actionHash(i, 73) * 5, 1.3, 0.6, "rgba(140,164,226,0.20)");
  for (const [edge, dark, white] of [[L + 58, L + 62, L + 72], [L + 328, L + 323, L + 316]] as const) {
    box(g, dark, far, 5, -far, "#0B1026");
    box(g, edge, far, 4, -far, "#8FA7EA");
    box(g, white, far, 2.4, -far, "rgba(214,226,255,0.55)");
  }
  for (let i = 0; i < 8; i++) rr(g, L + 79 + i * 29.6, -7.75 * Q - 62, 19, 62, 1.5, "#B9C6EC");
  for (const [x, r] of [[34, 2.2], [356, 5.3], [34, 7.4]] as const) {
    const d = x < 195 ? 1 : -1;
    const y = -r * Q;
    rr(g, L + (d > 0 ? x - 26 : x - 4), y - 3, 30, 6, 2, "#0F1734", LINE, 1.4);
    rr(g, L + x + d * 4 - 10, y - 5, 20, 10, 4.5, "#F4F9FF", LINE, 1.8);
    actionGlow(g, L + x + d * 4, y, 58, "#BFD8FF", 0.85);
  }
  box(g, 0, -2.4, NS_COLS * Q, 2.4, "#7E9AE8");
}

interface Layer {
  canvas: HTMLCanvasElement;
  scale: number;
}
const layers = new WeakMap<NsFloor, Map<string, Layer | null>>();
/** Draws a still layer, painted once for this floor at this scale; where nothing can be kept (a check) it is painted straight on. */
function still(g: Ctx, f: NsFloor, key: string, scale: number, top: number, height: number, paint: (g: Ctx) => void): void {
  let m = layers.get(f);
  if (!m) layers.set(f, (m = new Map()));
  let made = m.get(key);
  if (made === undefined || (made && made.scale !== scale)) {
    const c = actionCanvas(NS_COLS * Q * scale, height * scale);
    made = c ? { canvas: c.canvas, scale } : null;
    if (c) {
      c.ctx.scale(scale, scale);
      c.ctx.translate(0, -top);
      paint(c.ctx);
    }
    m.set(key, made);
  }
  if (made) g.drawImage(made.canvas, 0, top, made.canvas.width / scale, made.canvas.height / scale);
  else paint(g);
}

/* ---------------------------------------------------------------- the gates */

/** Steel slats, `t` of the way across a doorway, its lamp red (shut to him) or cyan. */
function shutter(g: Ctx, x: number, y: number, t: number, red: boolean): void {
  box(g, x, y, Q, Q, "#1B2A58");
  if (t < 0.98) for (let i = 0; i < 4; i++) box(g, x + 6, y + 14 + i * 11, Q - 12, 1.4, "rgba(150,176,240,0.20)");
  if (t > 0.02) {
    g.save();
    g.beginPath();
    g.rect(x, y, Q, Q * t);
    g.clip();
    const d = Q * (1 - t);
    box(g, x, y, Q, Q, "#0A1126");
    for (let i = 0; i < 7; i++) {
      const sy = y + 7 + i * 7.6 - (d % 7.6);
      rr(g, x - 1, sy, Q + 2, 6.8, 1, "#4E65AC");
      box(g, x, sy, Q, 1.6, "#93ABEE");
    }
    box(g, x, y + Q * t - 5, Q, 5, "#F0A628");
    box(g, x, y + Q * t - 5, Q, 1.4, "#FFE08A");
    g.restore();
    if (t < 0.98) box(g, x, y + Q * t, Q, 6, "rgba(3,6,20,0.45)");
  }
  rr(g, x - 0.5, y - 1, Q + 1, 9, 1, "#5A72BE", LINE, 1.4);
  lamp(g, x, y + 1.4, red);
}
function lamp(g: Ctx, x: number, y: number, red: boolean, a = 1): void {
  const [glow, face] = red ? ["#FF4B3A", "#FF7A66"] : ["#6FF0FF", "#A6F8FF"];
  actionGlow(g, x + Q / 2, y + 2, 26, glow, 0.9 * a);
  rr(g, x + Q / 2 - 8, y, 16, 4, 2, face);
}
/** Glass doors, `open` of the way apart. */
function glass(g: Ctx, x: number, y: number, open: number, red: boolean): void {
  const L = Q * (0.5 - 0.345 * open);
  box(g, x, y, Q, Q, "#1B2A58");
  for (let i = 0; i < 3; i++) box(g, x + 12, y + 14 + i * 14, Q - 24, 1.4, "rgba(150,176,240,0.16)");
  for (const a of [0, Q - L]) {
    rr(g, x + a, y + 1, L, Q - 2, 2, "#66C4F0", LINE, 1.4);
    box(g, x + a + 2.2, y + 5, 1.8, Q - 12, "#D2F6FF");
  }
  lamp(g, x, y + 2, red);
}
/** The vault's round door, centred at x, y, its wheel turned by `turn`. */
function vault(g: Ctx, x: number, y: number, turn: number): void {
  const R = 54;
  disc(g, x + 6, y + 6, R + 1, "rgba(3,6,20,0.55)");
  disc(g, x, y, R, "#5F78BE", LINE, 2);
  disc(g, x, y, R * 0.92, "#3B5096");
  disc(g, x, y, R * 0.7, "#5069B2", "#22326A", 2.4);
  disc(g, x, y, R * 0.6, "#45599E");
  for (let i = 0; i < 16; i++) {
    const a = ((i + 0.5) * TAU) / 16 + turn;
    disc(g, x + Math.cos(a) * R * 0.81, y + Math.sin(a) * R * 0.81, 3.4, "#C89434");
    disc(g, x + Math.cos(a) * R * 0.81 - 0.8, y + Math.sin(a) * R * 0.81 - 0.8, 1.7, "#FFE08A");
  }
  g.lineCap = "round";
  for (const [w, c] of [[8, LINE], [5, "#D89C32"], [1.6, "#FFE08A"]] as const) {
    g.strokeStyle = c;
    g.lineWidth = w;
    g.beginPath();
    for (let i = 0; i < 5; i++) {
      const a = (i * TAU) / 5 - TAU / 4 + turn * 2;
      g.moveTo(x, y);
      g.lineTo(x + Math.cos(a) * 29, y + Math.sin(a) * 29);
    }
    g.moveTo(x + 25, y);
    g.arc(x, y, 25, 0, TAU);
    g.stroke();
  }
  disc(g, x, y, 8.5, "#E9AE3E", LINE, 2);
  disc(g, x - 2, y - 2.4, 3.4, "#FFF0B4");
  g.beginPath();
  g.arc(x, y, R - 3, Math.PI * 1.05, Math.PI * 1.45);
  g.strokeStyle = "rgba(206,222,255,0.85)";
  g.lineWidth = 2.4;
  g.stroke();
}

/** A conveyor's tile, its slats running the way it carries (a slat a beat). */
function belt(g: Ctx, t: number, dir: number, run: number): void {
  const x = nsCol(t) * Q;
  const y = nsRow(t) * Q;
  g.save();
  g.translate(x + Q / 2, y + Q / 2);
  // 1 left, 2 right, 0 up, 3 down: drawn running right.
  g.rotate(dir === 1 ? Math.PI : dir === 0 ? -Math.PI / 2 : dir === 3 ? Math.PI / 2 : 0);
  g.beginPath();
  g.rect(-Q / 2, -Q / 2, Q, Q);
  g.clip();
  box(g, -Q / 2, -21, Q, 42, "#0A1126");
  for (let i = -1; i < 5; i++) box(g, -Q / 2 + (i + run) * 14.5 + 1, -21, 5.4, 42, "#24345F");
  // Which way it runs.
  g.strokeStyle = "rgba(147,169,228,0.85)";
  g.lineWidth = 3;
  g.lineCap = "round";
  g.lineJoin = "round";
  for (let i = -1; i < 2; i++) {
    const cx = -Q / 2 + (i + 0.5) * Q + run * 14.5;
    g.beginPath();
    g.moveTo(cx - 5, -8);
    g.lineTo(cx + 3, 0);
    g.lineTo(cx - 5, 8);
    g.stroke();
  }
  for (const d of [-27, 20]) {
    box(g, -Q / 2, d, Q, 7, "#53689F");
    box(g, -Q / 2, d, Q, 1.6, "#93A9E4");
  }
  g.restore();
}

function pedestal(g: Ctx, t: number, gold: boolean, glow: number): void {
  const [x, y] = ns2Mid(t);
  disc(g, x + 4, y + 4, 27, "rgba(3,6,20,0.55)");
  disc(g, x, y, 27, "#C48A2C", LINE, 2);
  disc(g, x, y, 23.6, gold ? "#FFDB7C" : "#9A7A44");
  disc(g, x, y, 21, "#4A3A2C");
  if (!gold) return;
  actionGlow(g, x, y, 58, "#FFC23C", glow);
  rr(g, x - 19, y - 11, 38, 22, 3, "#C27C12", "#3A2004", 2);
  rr(g, x - 18, y - 10, 36, 17, 2.4, "#FFD250");
  rr(g, x - 12, y - 6.4, 24, 9.4, 1.6, "#F2AE26");
  box(g, x - 15, y - 9, 30, 2, "#FFF9D8");
}

/** A camera, or a security light, on its bracket. */
function eye(g: Ctx, x: number, y: number, rot: number, light: boolean, on: boolean): void {
  const r = light ? 13.5 : 11;
  g.save();
  g.translate(x, y);
  disc(g, 4, 4, r + 1, "rgba(3,6,20,0.5)");
  disc(g, 0, 0, r, "#40538C", LINE, 2);
  g.rotate(rot);
  rr(g, -10, -7.5, light ? 25 : 28, 15, 3.5, on ? "#C8D6F8" : "#8296CC", LINE, 2);
  box(g, -7, -5.4, 18, 2, "rgba(255,255,255,0.75)");
  rr(g, light ? 12 : 15, -8.5, 6, 17, 2, on ? "#FFF3C4" : "#22305C", LINE, 1.8);
  g.restore();
  if (on) actionGlow(g, x + Math.cos(rot) * 21, y + Math.sin(rot) * 21, 40, "#FFE6A4", 1);
}

/* ---------------------------------------------------------------- the light */

// A floor and its patrol routes are immutable. Doors, shutters and sight change on a
// beat or a security transition. Keep just the last mask, including the next sweep,
// so playing back through a pickup or seeking to an earlier beat cannot reuse it.
function patrol(f: NsFloor, lv: NsState["lv"], beat: number, mode: number) {
  const nextBeat = (Math.trunc(beat / lv.guardBeats) + 1) * lv.guardBeats;
  return f.guards.map((q) => {
    const now = nsGuardAt(q, beat, lv.guardBeats);
    const waiting = q.kind === "light" && mode !== NS_LIVE;
    const next = q.faces ? nsGuardAt(q, nextBeat, lv.guardBeats) : now;
    const warning = waiting && q.faces ? nsLitBy(f, lv, q, beat, NS_LIVE)
      : now.dx !== next.dx || now.dy !== next.dy ? nsLitBy(f, lv, q, nextBeat, mode) : null;
    return { q, now, warning, waiting, tiles: waiting ? [] : nsLitBy(f, lv, q, beat, mode) };
  });
}

const sight = new WeakMap<NsFloor, { lv: NsState["lv"]; beat: number; mode: number; eyes: ReturnType<typeof patrol> }>();
function patrolAt(f: NsFloor, lv: NsState["lv"], beat: number, mode: number) {
  const last = sight.get(f);
  if (last && last.lv === lv && last.beat === beat && last.mode === mode) return last.eyes;
  const eyes = patrol(f, lv, beat, mode);
  sight.set(f, { lv, beat, mode, eyes });
  return eyes;
}

// Cache only the fixed tile centres. The first dot follows the walking Captain each frame.
const walks = new WeakMap<NsFloor, { taken: boolean; from: number; target: number; way: [number, number][] }>();
function route(f: NsFloor, taken: boolean, from: number, target: number) {
  const last = walks.get(f);
  if (last && last.taken === taken && last.from === from && last.target === target) return last.way;
  const way = nsWalkPath(f, taken, from, target).map(ns2Mid);
  walks.set(f, { taken, from, target, way });
  return way;
}

function tilesPath(g: Ctx, tiles: readonly number[]): void {
  g.beginPath();
  for (const t of tiles) g.rect(nsCol(t) * Q, nsRow(t) * Q, Q, Q);
}
function outline(g: Ctx, tiles: readonly number[], p: number): void {
  const has = new Set(tiles);
  g.beginPath();
  for (const t of tiles) {
    const x = nsCol(t) * Q;
    const y = nsRow(t) * Q;
    if (!has.has(t - NS_COLS)) {
      g.moveTo(x, y + p);
      g.lineTo(x + Q, y + p);
    }
    if (!has.has(t + NS_COLS)) {
      g.moveTo(x, y + Q - p);
      g.lineTo(x + Q, y + Q - p);
    }
    if (!has.has(t - 1)) {
      g.moveTo(x + p, y);
      g.lineTo(x + p, y + Q);
    }
    if (!has.has(t + 1)) {
      g.moveTo(x + Q - p, y);
      g.lineTo(x + Q - p, y + Q);
    }
  }
}
/** The light he must not stand in: every tile it catches, the cone from its lens inside them, a bright edge. `hot`: it has just caught him. */
function beam(g: Ctx, tiles: readonly number[], src: readonly [number, number], dx: number, dy: number, a: number, hot: number): void {
  if (!tiles.length || a <= 0) return;
  const at = (d: number, o: number): [number, number] => [src[0] + dx * d - dy * o, src[1] + dy * d + dx * o];
  const was = g.globalAlpha;
  g.globalAlpha = was * a;
  g.save();
  tilesPath(g, tiles);
  g.fillStyle = "#6E5B3A";
  g.fill();
  g.clip();
  for (const t of tiles) {
    const x = nsCol(t) * Q;
    const y = nsRow(t) * Q;
    if ((nsCol(t) + nsRow(t)) & 1) box(g, x, y, Q, Q, "rgba(255,226,160,0.07)");
    box(g, x, y, Q, 1.4, "rgba(255,232,180,0.16)");
    box(g, x, y, 1.4, Q, "rgba(255,232,180,0.16)");
  }
  const far = at(300, 0);
  // Cast a pool at the lens inside the live tiles only. Never light a
  // neighbouring safe square or the hatched forecast.
  actionGlow(g, src[0] + dx * 12, src[1] + dy * 12, Q, "#FFE3A0", 0.55);
  const q = g.createLinearGradient(src[0], src[1], far[0], far[1]);
  q.addColorStop(0, "rgba(255,249,212,0.86)");
  q.addColorStop(0.26, "rgba(255,226,152,0.58)");
  q.addColorStop(0.6, "rgba(255,208,110,0.45)");
  q.addColorStop(1, "rgba(255,200,96,0.31)");
  for (const k of [0.62, 0.34]) {
    shape(g, [at(-4, -3), at(470, -470 * k), at(470, 470 * k), at(-4, 3)], q);
  }
  if (hot > 0) box(g, src[0] - 600, src[1] - 600, 1200, 1200, `rgba(255,60,44,${0.5 * hot})`);
  g.restore();
  outline(g, tiles, 1);
  g.strokeStyle = hot > 0.3 ? "#FF8A78" : "#FFE3A0";
  g.lineWidth = 2;
  g.lineCap = "square";
  g.stroke();
  g.globalAlpha = was;
}
/** Where a turning light goes next: hatched, never warm enough to read as lit. */
function soon(g: Ctx, tiles: readonly number[], a: number): void {
  if (!tiles.length) return;
  let x0 = Infinity;
  let y0 = Infinity;
  let x1 = 0;
  let y1 = 0;
  for (const t of tiles) {
    x0 = Math.min(x0, nsCol(t) * Q);
    y0 = Math.min(y0, nsRow(t) * Q);
    x1 = Math.max(x1, nsCol(t) * Q + Q);
    y1 = Math.max(y1, nsRow(t) * Q + Q);
  }
  const was = g.globalAlpha;
  g.globalAlpha = was * a;
  g.save();
  tilesPath(g, tiles);
  g.fillStyle = "rgba(255,210,122,0.08)";
  g.fill();
  g.clip();
  g.strokeStyle = "rgba(226,214,196,0.24)";
  g.lineWidth = 2;
  g.lineCap = "butt";
  g.beginPath();
  const h = y1 - y0;
  for (let k = Math.floor((x0 - h) / 12) * 12; k < x1; k += 12) {
    g.moveTo(k, y0);
    g.lineTo(k + h, y1);
  }
  g.stroke();
  g.restore();
  outline(g, tiles, 1);
  g.setLineDash([7, 5]);
  g.lineCap = "butt";
  g.strokeStyle = "rgba(255,222,150,0.85)";
  g.lineWidth = 1.8;
  g.stroke();
  g.setLineDash([]);
  g.globalAlpha = was;
}

/* ---------------------------------------------------------------- the van */

/** The getaway van from above, its back doors to the bank: `y` is its back bumper, and it points away up the street. */
export function ns2Van(g: Ctx, x: number, y: number, o: { open: number; live: number; bars: number }): void {
  const w = 100;
  const h = 214;
  const L = -w / 2;
  g.save();
  g.translate(x, y);
  g.scale(1, -1);
  rr(g, L + 9, -9, w, h, 14, "rgba(3,6,20,0.60)");
  if (o.live > 0)
    for (const d of [-1, 1]) {
      const q = g.createLinearGradient(0, h - 4, 0, h + 226);
      q.addColorStop(0, `rgba(255,240,190,${0.62 * o.live})`);
      q.addColorStop(1, "rgba(255,240,190,0)");
      shape(g, [[d * 38 - 7, h - 4], [d * 38 + 7, h - 4], [d * 58 + 44, h + 226], [d * 58 - 44, h + 226]], q);
    }
  for (const [a, b] of [[-6, 30], [w - 6, 30], [-6, h - 62], [w - 6, h - 62]] as const) rr(g, L + a, b, 12, 34, 4, "#0A0E1C", LINE, 1.4);
  rr(g, L, 0, w, h, 14, "#1E2C62", LINE, 2.6);
  rr(g, L + 2, 2, w * 0.5, h - 4, 12, "#2C3F86");
  rr(g, L + 5, 8, w - 10, 146, 9, "#263878", "#12193C", 1.6);
  box(g, L + 10, 150, w - 24, 1.7, "#6F8CE0");
  box(g, L + 5.6, 14, 1.7, 132, "#6F8CE0");
  for (let i = 0; i < 6; i++) {
    box(g, L + 16 + i * 13.4, 40, 2.6, 106, "#1A2759");
    box(g, L + 18.6 + i * 13.4, 40, 1.1, 106, "#435BAC");
  }
  rr(g, L + 9, 160, w - 18, 26, 6, o.live > 0.5 ? "#3E8FB8" : "#2B4C6E", LINE, 1.8);
  shape(g, [[L + 16, 162], [L + 32, 184], [L + 46, 184], [L + 30, 162]], "rgba(214,244,255,0.60)");
  box(g, -0.8, 190, 1.6, 20, "#12193C");
  // The bolt on its roof stands the right way up.
  g.save();
  g.translate(0, 94);
  g.scale(1.1, -1.1);
  const bolt = [[6, -30], [-17, 5], [-3, 5], [-7, 31], [17, -7], [3, -7]] as const;
  shape(g, bolt, "#FFC22E", LINE, 3.1);
  shape(g, bolt, "#FFC22E");
  shape(g, bolt.map(([a, b]) => [a * 0.62, b * 0.66] as const), "#FFE78E");
  g.restore();
  if (o.open > 0.02) {
    // Lit inside, the gold already stacked.
    rr(g, L + 7, -3, w - 14, 36, 4, "#FFC35A", LINE, 2.2);
    rr(g, L + 9.5, 18, w - 19, 13, 3, "#FFE7A6");
    for (const [a, b] of [[-26, 5], [0, 5], [26, 5], [-13, 16], [13, 16]] as const) {
      rr(g, a - 11, b - 5, 22, 10, 1.8, "#D98E14", "#4A2A06", 1.4);
      box(g, a - 9.4, b + 0.6, 18.8, 3.4, "#FFE98E");
    }
    for (const d of [-1, 1]) {
      const a = d * (w / 2 - 4);
      const s = 0.25 + 0.75 * o.open;
      shape(g, [[a, 2], [a + d * 27 * s, -26 * o.open], [a + d * 33 * s, -20 * o.open], [a + d * 6, 9]], "#5E78C8", LINE, 2);
      g.beginPath();
      g.moveTo(a + d * 3, 1);
      g.lineTo(a + d * 27 * s, -23 * o.open);
      g.strokeStyle = "#BFD0FF";
      g.lineWidth = 1.5;
      g.lineCap = "round";
      g.stroke();
    }
  } else {
    // Its two back windows: a bar behind each, for each one out.
    box(g, -0.9, 1, 1.8, 13, "#12193C");
    rr(g, L + 14, 10, w - 28, 14, 3, "#1A2652", LINE, 1.6);
    for (let i = 0; i < o.bars; i++) {
      const bx = (i - (o.bars - 1) / 2) * 23;
      shape(g, [[bx - 10, 12.5], [bx - 7, 21.5], [bx + 7, 21.5], [bx + 10, 12.5]], "#FFC23C");
      box(g, bx - 7, 19, 14, 2.4, "#FFF0A8");
    }
  }
  for (const d of [-1, 1]) {
    rr(g, d * 38 - 9.5, -4, 19, 8, 2.5, o.live > 0.5 ? "#FF2E20" : "#5A1A20", LINE, 1.6);
    rr(g, d * 38 - 9.5, h - 8, 19, 8, 3, o.live > 0.5 ? "#FFF7DC" : "#66739A", LINE, 1.6);
    if (o.live > 0.5) box(g, d * 38 - 6, -0.6, 12, 2.2, "#FFD6C8");
  }
  g.restore();
  if (o.open > 0.02) actionGlow(g, x, y - 6, 92, "#FFC861", 0.62 * o.open);
  else if (o.bars > 0) actionGlow(g, x, y - 16, 44, "#FFC24A", 0.4 + 0.3 * o.live);
  for (const d of [-1, 1]) {
    actionGlow(g, x + d * 38, y - 1, 50, "#FF2A1E", 0.95 * o.live);
    actionGlow(g, x + d * 38, y - h + 1, 52, "#FFF0C0", 0.9 * o.live);
  }
}

/* ---------------------------------------------------------------- one frame */

export interface Ns2Man {
  x: number;
  y: number;
  rot: number;
  step: number;
  torch: boolean;
}
/** What a finish changes about the frame; play leaves it all out. */
export interface Ns2Scene {
  cam: { x: number; y: number };
  /** Seconds, for lamps and slow glows. */
  clock: number;
  /** The rooms' lights, 0 to 1, by row. */
  on?: (row: number) => number;
  /** The bank's own dark, 0 to 1 (the win leaves it behind). */
  dim?: number;
  /** The torches, cameras and lights, 1 to 0. */
  beams?: number;
  /** How far every gate has come down, and whether their lamps are red. */
  shut?: number;
  alarm?: boolean;
  /** The exit's gate, 0 open to 1 shut, over what the floor says. */
  exit?: number;
  men?: readonly Ns2Man[];
  him?: { x: number; y: number; rot: number; pose: Ns2Pose; scale?: number; alpha?: number } | null;
  sack?: readonly [number, number];
  van?: { y: number; open: number; live: number; bars: number } | null;
  /** Drawn over the floor and the walls, under the people. */
  under?: (g: Ctx) => void;
  /** Drawn over everyone. */
  over?: (g: Ctx) => void;
}

const quarter = (dx: number, dy: number) => (dx ? (dx > 0 ? Math.PI / 2 : -Math.PI / 2) : dy > 0 ? Math.PI : 0);
/** A guard's drawn middle stands a little behind his tile's, so his torch's lens is on it. */
const lensOf = (x: number, y: number, dx: number, dy: number): [number, number] => [x - 10 * dx + (dx * 43 - dy * 10) * NS2_GUARD_K, y - 10 * dy + (dy * 43 + dx * 10) * NS2_GUARD_K];

/** Where everyone who walks the floor is drawn now, in the floor's own order (a camera or a light: null). */
export function ns2Men(s: NsState): (Ns2Man | null)[] {
  const f = s.floors[Math.min(s.fi, NS_FLOORS - 1)]!;
  const beat = nsBeat(s);
  const k = slide(s);
  return f.guards.map((q) => {
    if (q.kind === "camera" || q.kind === "light") return null;
    const now = nsGuardAt(q, beat, s.lv.guardBeats);
    const was = beat > 0 ? nsGuardAt(q, beat - 1, s.lv.guardBeats) : now;
    const walk = was.tile !== now.tile ? k : 1;
    const [ax, ay] = ns2Mid(was.tile);
    const [bx, by] = ns2Mid(now.tile);
    const foot = q.kind === "sentry" ? 1 : Math.trunc(beat / s.lv.guardBeats) & 1 ? 1 : -1;
    return { x: mix(ax, bx, walk) - 10 * now.dx, y: mix(ay, by, walk) - 10 * now.dy, rot: quarter(now.dx, now.dy), step: walk < 0.45 ? 0 : foot, torch: true };
  });
}

/** What he carries: the bars out with him so far, and this floor's once he has it. */
export const ns2Loot = (s: NsState): number => Math.min(3, Math.min(s.fi, NS_FLOORS) + (s.battery && s.fi < NS_FLOORS ? 1 : 0));
export const NS2_VAN_Y = -0.75 * Q;

let down = 0;
/** Canvas px to a design px in what is kept: the play canvas's own, used for the strip under it too. */
let stillScale = 0;
/** Paints `paint` on the play canvas, then again on the scenery under it, from the one camera. */
export function ns2Down(c: Ctx, size: CanvasSize, paint: (c: Ctx) => void): void {
  down = sceneBottom(c, size.width, size.height);
  paint(c);
  actionFoot(c, size.width, size.height, paint);
  down = 0;
}

/** The dark round the edges of the view: soft, so painted once, small, for the view's height, and drawn stretched. */
const edges = new Map<number, HTMLCanvasElement>();
function vignette(c: Ctx, H: number, a: number): void {
  const paint = (g: Ctx) => {
    const q = g.createRadialGradient(W / 2, H * 0.52, H * 0.36, W / 2, H * 0.52, H * 0.8);
    q.addColorStop(0, "rgba(2,4,16,0)");
    q.addColorStop(1, "rgba(2,4,16,1)");
    g.fillStyle = q;
    g.fillRect(0, 0, W, H);
  };
  let kept = edges.get(H);
  if (!kept) {
    const made = actionCanvas(W / 2, H / 2);
    if (made) {
      made.ctx.scale(0.5, 0.5);
      paint(made.ctx);
      if (edges.size >= 3) edges.clear();
      edges.set(H, (kept = made.canvas));
    }
  }
  const was = c.globalAlpha;
  c.globalAlpha = was * a;
  if (kept) c.drawImage(kept, 0, 0, W, H);
  else paint(c);
  c.globalAlpha = was;
}

/** The whole picture: play when `o` holds only a camera and a clock, a finish's frame otherwise. */
export function ns2Scene(c: Ctx, s: NsState, size: CanvasSize, o: Ns2Scene): void {
  const geo = ns2Geo(size);
  // The picture runs on past the play canvas where the scenery does (`ns2Down`).
  const H = Math.max(geo.H, down / geo.z);
  const fi = Math.min(s.fi, NS_FLOORS - 1);
  const f = s.floors[fi]!;
  const beat = nsBeat(s);
  const over = s.fi >= NS_FLOORS;
  const taken = s.battery === 1 || over;
  const mode = over ? NS_LIVE : nsMode(s);
  const k = slide(s);
  const { cam } = o;
  const beams = o.beams ?? 1;
  const shut = o.shut ?? 0;
  const red = o.alarm === true;
  // One canvas px is one screen px of the still layers, up to two a design px.
  const t0 = c.getTransform?.();
  const px = geo.z * Math.abs(t0?.a ?? 1);
  if (!inActionFoot() || !stillScale) stillScale = Math.min(2, Math.max(0.5, px));
  const scale = stillScale;
  const low = arcadeReducedEffects();

  c.save();
  c.scale(geo.z, geo.z);
  c.beginPath();
  c.rect(0, 0, W, H);
  c.clip();
  // To the whole canvas px: the still layers go on one for one, which is several times quicker.
  c.translate(-Math.round(cam.x * px) / px, -Math.round(cam.y * px) / px);

  const up = above(fi) * Q;
  const tall = NS_ROWS * Q + up;
  const [ex] = ns2Mid(f.exit);
  if (fi === NS_FLOORS - 1 && cam.y < 0) still(c, f, "street", scale, -STREET_ROWS * Q, STREET_ROWS * Q, (g) => paintStreet(g, ex));
  box(c, 0, NS_ROWS * Q - 1, NS_COLS * Q, 60, o.on && o.on(NS_ROWS - 1) > 0.5 ? LIT.wall : DARK.wall);
  still(c, f, "dark", scale, -up, tall, (g) => paintBank(g, f, fi, false));
  if (o.on) {
    for (let r = above(fi) ? -1 : 0; r < NS_ROWS; r++) {
      const a = o.on(r);
      if (a <= 0.004) continue;
      c.save();
      c.globalAlpha = a;
      c.beginPath();
      c.rect(0, r * Q, NS_COLS * Q, Q + (r < NS_ROWS - 1 && o.on(r + 1) === a ? 0.6 : 0));
      c.clip();
      still(c, f, "lit", scale, -up, tall, (g) => paintBank(g, f, fi, true));
      c.restore();
    }
  }
  const view = (t: number, m = 1) => {
    const y = nsRow(t) * Q;
    return y + Q * (1 + m) > cam.y && y - Q * m < cam.y + H;
  };

  for (const b of f.belts ?? []) if (view(b.tile)) belt(c, b.tile, b.dir, s.ended ? 0 : (s.fTick % NS_BEAT) / NS_BEAT);
  for (const d of f.doors ?? []) {
    if (!view(d.tile)) continue;
    const now = nsDoorOpen(d, beat) ? 1 : 0;
    const was = beat > 0 ? (nsDoorOpen(d, beat - 1) ? 1 : 0) : now;
    glass(c, nsCol(d.tile) * Q, nsRow(d.tile) * Q, Math.min(mix(was, now, k), 1 - shut), red || now === 0);
  }
  for (const q of f.shutters ?? []) {
    if (!view(q.tile)) continue;
    const now = nsShutterOpen(q, taken) ? 0 : 1;
    const moved = taken && s.takenBeat === beat ? k : 1;
    shutter(c, nsCol(q.tile) * Q, nsRow(q.tile) * Q, Math.max(shut, mix(1 - now, now, moved)), red || now === 1);
  }
  // The way out, over the exit's tile: the lobby's glass doors, the vault, the dock's gate.
  const gone = taken && s.takenBeat !== undefined && s.takenBeat >= 0 ? (s.fTick - s.takenBeat * NS_BEAT) / 26 : taken ? 1 : 0;
  const exitOpen = o.exit !== undefined ? 1 - o.exit : Math.min(ramp(0, 1, gone), 1 - shut);
  {
    const x = nsCol(f.exit) * Q;
    const y = (nsRow(f.exit) - 1) * Q;
    if (view(f.exit, 2)) {
      if (fi === 0) glass(c, x, y, exitOpen, red || !taken);
      else if (fi === 1) {
        box(c, x, y - 20, Q, Q + 20, "#1B2A58");
        for (let i = 0; i < 4; i++) box(c, x + 9, y - 10 + i * 14, Q - 18, 1.4, "rgba(150,176,240,0.20)");
        lamp(c, x, y + Q - 9, red || !taken);
        if (exitOpen > 0) actionGlow(c, x + Q / 2, y + Q - 4, 46, "#6FF0FF", 0.5 * exitOpen);
        // It rolls aside, towards the middle of the wall.
        const way = nsCol(f.exit) < NS_COLS / 2 ? 1 : -1;
        const roll = exitOpen * 92 * way;
        vault(c, x + Q / 2 + roll, y + 1, roll / 54);
      } else shutter(c, x, y, 1 - exitOpen, red || !taken);
      if (taken && !red && exitOpen > 0.5) {
        // The open door's own cool light on the exit's tile.
        const q = c.createLinearGradient(0, y + Q, 0, y + Q * 2);
        q.addColorStop(0, `rgba(111,240,255,${0.3 * exitOpen})`);
        q.addColorStop(1, "rgba(111,240,255,0)");
        shape(c, [[x + 6, y + Q], [x + Q - 6, y + Q], [x + Q + 2, y + Q * 2], [x - 2, y + Q * 2]], q);
      }
    }
  }
  if (view(f.start, 2)) {
    const x = nsCol(f.start) * Q;
    const y = (nsRow(f.start) + 1) * Q;
    const held = !s.ended && s.lastSeenTile >= 0 && beat < s.frozenUntil;
    actionGlow(c, x + Q / 2, y + 6, 40, held || red ? "#FF4B3A" : "#6FC8FF", 0.7);
  }
  if (view(f.battery)) pedestal(c, f.battery, !taken, 0.62 + 0.1 * Math.sin(o.clock * 2.4));

  // The light he must not stand in, and where a turning light goes next.
  const men = o.men ? null : ns2Men(s);
  const since = s.tick - s.lastSeenTick;
  const spotted = !s.ended && s.lastSeenTile >= 0 && since >= 0 && since < NS2_SPOT_TICKS && s.fTick >= since;
  const eyes = patrolAt(f, s.lv, beat, mode);
  if (beams > 0) {
    if (!s.ended)
      for (const { warning, waiting } of eyes) {
        if (!warning) continue;
        // An unpowered light shows its first sweep, blinking as it warms up.
        soon(c, warning, waiting ? (mode === NS_QUIET ? 0.45 : beat % 2 ? 1 : 0.5) : 1);
      }
    eyes.forEach(({ now, tiles }, i) => {
      if (!tiles.length) return;
      const man = men?.[i];
      const [mx, my] = ns2Mid(now.tile);
      const src = man ? lensOf(man.x + 10 * now.dx, man.y + 10 * now.dy, now.dx, now.dy) : ([mx + now.dx * 18, my + now.dy * 18] as [number, number]);
      const hot = spotted && since < 26 && tiles.includes(s.lastSeenTile) ? 1 - since / 26 : 0;
      beam(c, tiles, src, now.dx, now.dy, beams, hot);
    });
  }
  // Crates and gates stand in the light, never under it: a lit tile is always bare floor, so nothing is covered here.

  if (!s.ended && s.target !== s.pos) {
    // His way: small dots, a ring where he will stop.
    const way = route(f, s.battery === 1, s.pos, s.target);
    let left = 38;
    c.fillStyle = "rgba(230,242,255,0.95)";
    c.beginPath();
    for (let i = 0; i < way.length - 1; i++) {
      const a = i === 0 ? ns2Him(s) : way[i]!;
      const b = way[i + 1]!;
      const d = Math.hypot(b[0] - a[0], b[1] - a[1]);
      const end = i === way.length - 2 ? d - (s.target === f.battery && !taken ? 32 : 14) : d;
      for (; left < end; left += 9.67) {
        const x = mix(a[0], b[0], left / d);
        const y = mix(a[1], b[1], left / d);
        c.moveTo(x + 1.9, y);
        c.arc(x, y, 1.9, 0, TAU);
      }
      left -= d;
    }
    c.fill();
    if (s.target !== f.battery || taken) {
      const [x, y] = ns2Mid(s.target);
      // A dark keyline keeps the tap visible across a patrol beam.
      disc(c, x, y, 9, null, "rgba(12,20,45,0.76)", 4);
      disc(c, x, y, 9, null, "rgba(230,242,255,0.95)", 2);
    }
  }

  if (fi === NS_FLOORS - 1 && o.van !== null && cam.y < NS2_VAN_Y) ns2Van(c, ex, o.van?.y ?? NS2_VAN_Y, o.van ?? { open: 1, live: 1, bars: s.fi });
  o.under?.(c);

  eyes.forEach(({ q, now }) => {
    if (q.kind !== "camera" && q.kind !== "light") return;
    if (!view(now.tile)) return;
    const [x, y] = ns2Mid(now.tile);
    eye(c, x, y, Math.atan2(now.dy, now.dx), q.kind === "light", beams > 0.5 && (q.kind === "camera" || mode === NS_LIVE));
  });
  const shade = o.on ? 0.35 : 0.55;
  (o.men ?? men ?? []).forEach((m) => {
    if (!m || m.y < cam.y - 60 || m.y > cam.y + H + 60) return;
    const torch = m.torch && beams > 0.4;
    ns2Put(c, ns2Guard(m.rot, m.step, true, scale), m.x, m.y, { shadow: shade });
    if (torch) {
      const a = m.rot;
      actionGlow(c, m.x + (10 * Math.cos(a) + 43 * Math.sin(a)) * NS2_GUARD_K, m.y + (10 * Math.sin(a) - 43 * Math.cos(a)) * NS2_GUARD_K, 36, "#FFF0C0", beams);
    }
  });
  if (o.sack) {
    ns2Put(c, ns2Sack(scale), o.sack[0], o.sack[1], { shadow: 0.36 });
    actionGlow(c, o.sack[0], o.sack[1], 40, "#FFC24A", 0.5);
  }

  const loot = ns2Loot(s);
  if (o.him === undefined) {
    if (spotted) {
      // Where he was seen: he fades there while the entrance takes him back.
      const [x, y] = ns2Mid(s.lastSeenTile);
      const a = 1 - ramp(8, 36, since);
      actionGlow(c, x, y, 70, "#FF3A2C", 0.8 * a);
      ns2Put(c, ns2Captain(facing.rot, "walk", 0, 1, scale), x, y, { alpha: 0.75 * a });
    }
    const [x, y] = ns2Him(s);
    const rot = face(s);
    const moving = s.from !== s.pos;
    const foot = nsBeat(s) & 1 ? 1 : -1;
    const alpha = spotted ? ramp(20, 44, since) : 1;
    ns2Put(c, ns2Captain(rot, "walk", loot, moving ? foot : 1, scale), x, y - (rot === 0 ? 4 : 0), { alpha, turn: moving ? foot * 0.05 * Math.sin(k * Math.PI) : 0 });
    if (loot > 1) actionGlow(c, x, y, 40, "#FFC24A", 0.32 * alpha);
  } else if (o.him) {
    const h = o.him;
    ns2Put(c, ns2Captain(h.rot, h.pose, h.pose === "spent" ? 0 : loot, 1, scale), h.x, h.y, { alpha: h.alpha ?? 1, scale: h.scale ?? 1, shadow: shade });
  }
  o.over?.(c);
  c.restore();

  /* ---- over the view, in its own px ---- */
  c.save();
  c.scale(geo.z, geo.z);
  if (o.dim) {
    // The bank goes dark behind him; the street keeps its lamps.
    const edge = -cam.y;
    const q = c.createLinearGradient(0, edge - 6, 0, edge + 90);
    q.addColorStop(0, "rgba(2,4,14,0)");
    q.addColorStop(1, `rgba(2,4,14,${0.62 * o.dim})`);
    c.fillStyle = q;
    c.fillRect(0, Math.max(0, edge - 6), W, H);
  }
  if (!s.ended && s.fi > 0 && s.fTick < 26) box(c, 0, 0, W, H, `rgba(2,4,14,${0.9 * (1 - ramp(0, 26, s.fTick))})`);
  const dark = o.on ? 1 - o.on(Math.floor((cam.y + H / 2) / Q)) : 1;
  if (!low && dark > 0) {
    vignette(c, H, 0.46 * dark);
  }
  // Out of the picture: the gold's own light, then the open exit's, comes in at the edge it lies past.
  if (!s.ended) {
    const [gx, gy] = taken ? [ex, Q * 0.9] : ns2Mid(f.battery);
    const x = gx - cam.x;
    const y = gy - cam.y;
    if (x < -8 || x > W + 8 || y < -8 || y > H + 8) {
      const px = Math.max(0, Math.min(W, x));
      const py = Math.max(0, Math.min(H, y));
      const a = 0.62 + 0.14 * Math.sin(o.clock * 3);
      actionGlow(c, px, py, 44, taken ? "#6FF0FF" : "#FFC23C", a);
      actionGlow(c, px, py, 15, "#FFFFFF", a * 0.7);
    }
  }
  c.restore();
}

/** The way he faces: the step he is taking, else the way he last went. */
const facing = { rot: 0, key: "" };
function face(s: NsState): number {
  const key = `${s.seed}:${s.fi}`;
  if (facing.key !== key || s.fTick === 0) {
    facing.key = key;
    facing.rot = 0;
  }
  const to = s.from !== s.pos ? [s.from, s.via !== undefined && s.via >= 0 && s.via !== s.from ? s.via : s.pos] : null;
  if (to) {
    const dx = Math.sign(nsCol(to[1]!) - nsCol(to[0]!));
    const dy = Math.sign(nsRow(to[1]!) - nsRow(to[0]!));
    facing.rot = quarter(dx, dx ? 0 : dy);
  }
  return facing.rot;
}
export const ns2Facing = (s: NsState): number => face(s);

export function drawNightshift2Play(c: Ctx, s: NsState, size: CanvasSize): void {
  ns2Scene(c, s, size, { cam: ns2Camera(ns2Geo(size), s), clock: s.tick / 60 });
}
/** Is `row` a wall between two rooms (or an outer one)? */
export const ns2WallRow = (f: NsFloor, row: number): boolean => {
  let n = 0;
  for (let c = 0; c < NS_COLS; c++) if (f.grid[row * NS_COLS + c] === T_WALL) n++;
  return n >= 6;
};
