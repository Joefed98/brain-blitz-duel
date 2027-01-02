/**
 * Night Shift's finishes (shiftRev 2, the December 2026 looks build; display only), on the play screen from where the run
 * ended (docs/design/signed-dec-2026/nightshift/finish).
 *
 *   win    He comes out of the last gate into the van's lit back. Its doors close, the gate comes down behind him, the bank
 *          goes dark and the van pulls away up the street, leaving its smoke under the lamps.
 *   clock  The alarm goes: every gate comes down, the lights come on room by room, the guards walk in on him and he sits
 *          down beside his sack. The van gives up waiting; the bars already out show in its back windows.
 *   beam   The same, caught first: the alarm lamps' red swings round and meets on him, and the room stays red.
 *
 * It reads the ended state and writes to nothing. Reduced motion, a replay's last frame and a still get the settled frame.
 */
import { nightshiftSetback } from "@/lib/roundEnd/setbacks";
import type { RoundOutcome } from "@/lib/roundEnd/types";
import { actionCanvas, actionGlow, actionHash, clamp01, mix, ramp } from "./actionArt";
import { actionEndNow, type ActionEnd } from "./actionEnd";
import type { CanvasSize } from "./engine";
import { NS_COLS, NS_FLOORS, NS_ROWS, T_FLOOR, nsCol, nsDistances, nsNeighbours, nsRow, type NsFloor, type NsState } from "./nightshift";
import {
  drawNightshift2Play, ns2Camera, ns2CameraAt, ns2Down, ns2Facing, ns2Geo, ns2Him, ns2Men, ns2Mid, ns2Scene, ns2WallRow, NS2_Q, NS2_VAN_Y, type Ns2Man,
} from "./nightshift2Look.renderer";

type Ctx = CanvasRenderingContext2D;
const Q = NS2_Q;
export const NIGHTSHIFT_WIN_MS = 3_600;
export const NIGHTSHIFT_LOSS_MS = { clock: 3_400, beam: 3_600 } as const;

/** Won when the van is reached with all three bars, which is the run's own end; else lost on the clock, by what last set him back. */
export const nightshiftOutcome = (s: Readonly<NsState>): RoundOutcome => (s.fi >= NS_FLOORS ? { result: "win" } : { result: "loss", cause: nightshiftSetback(s) });
export const nightshiftFinishMs = (s: Readonly<NsState>): number => {
  const o = nightshiftOutcome(s);
  return o.result === "win" ? NIGHTSHIFT_WIN_MS : NIGHTSHIFT_LOSS_MS[o.cause as keyof typeof NIGHTSHIFT_LOSS_MS];
};

/** shiftRev 2, whole: play, then the finish from the frame the run ends on. `live`: on a screen with a clock (the stage). */
export function drawNightshift2(c: Ctx, s: NsState, size: CanvasSize, live: boolean): void {
  if (!s.ended) return ns2Down(c, size, (q) => drawNightshift2Play(q, s, size));
  const ms = nightshiftFinishMs(s);
  const outcome = nightshiftOutcome(s);
  const end = live ? actionEndNow("nightshift", `${s.seed}:${s.tick}:${s.fi}`, outcome, ms) : null;
  ns2Down(c, size, (q) => drawNightshiftFinish(q, s, size, end ?? { outcome, p: 1, t: ms / 1000, still: true }));
}

export function drawNightshiftFinish(c: Ctx, s: NsState, size: CanvasSize, end: ActionEnd): void {
  const lead = end.outcome.result === "win" ? 0.18 : s.fi === NS_FLOORS - 1 ? -0.25 : 0;
  const t = end.still ? 99 : end.t + lead * Math.sin(Math.PI * end.p);
  if (end.outcome.result === "win") win(c, s, size, t);
  else loss(c, s, size, t, end.outcome.cause === "beam");
}

/* ---------------------------------------------------------------- the win */

let puffMade: HTMLCanvasElement | null | undefined;
/** One ragged puff of tyre smoke, painted once. */
function puffSprite(): HTMLCanvasElement | null {
  if (puffMade !== undefined) return puffMade;
  const made = actionCanvas(96, 96);
  if (made) {
    for (let i = 0; i < 54; i++) {
      const a = actionHash(i, 81) * Math.PI * 2;
      const d = Math.sqrt(actionHash(i, 82)) * 32;
      const r = 5 + actionHash(i, 83) * 12;
      const x = 48 + Math.cos(a) * d;
      const y = 48 + Math.sin(a) * d;
      const v = 150 + Math.floor(actionHash(i, 84) * 90);
      const q = made.ctx.createRadialGradient(x, y, 0, x, y, r);
      q.addColorStop(0, `rgba(${v},${v},${v + 14},${0.34 * (1 - d / 42)})`);
      q.addColorStop(1, `rgba(${v},${v},${v + 14},0)`);
      made.ctx.fillStyle = q;
      made.ctx.fillRect(x - r, y - r, r * 2, r * 2);
    }
  }
  return (puffMade = made?.canvas ?? null);
}

function win(c: Ctx, s: NsState, size: CanvasSize, t: number): void {
  const g = ns2Geo(size);
  const f = s.floors[NS_FLOORS - 1]!;
  const [ex, ey] = ns2Mid(f.exit);
  const from = ns2Camera(g, s);
  // The camera eases up until the van's nose is in the picture.
  const goal = ns2CameraAt(g, NS_FLOORS - 1, ex, Math.min(ey, g.H / 2 - 276));
  const k = ramp(0, 1.1, t);
  const cam = { x: mix(from.x, goal.x, k), y: mix(from.y, goal.y, k) };
  // Out through the gate and up into the light.
  const run = clamp01(t / 0.62);
  const y = mix(ey, NS2_VAN_Y - 12, run);
  const inside = ramp(0.56, 0.8, t);
  const go = Math.max(0, t - 1.2);
  const van = NS2_VAN_Y - 12 * ramp(1.05, 1.3, t) - 300 * go * go;
  const smoke = (q: Ctx) => {
    if (t <= 1.15) return;
    // Its rear lights drawn out behind it as it goes, back towards the gate.
    const gone = NS2_VAN_Y - van;
    if (gone > 14 && t < 6) {
      const back = van + Math.min(150, gone * 0.9);
      for (const x of [ex - 38, ex + 38]) {
        const g2 = q.createLinearGradient(0, van, 0, back);
        g2.addColorStop(0, "rgba(255,40,48,1)");
        g2.addColorStop(0.45, "rgba(255,56,40,0.72)");
        g2.addColorStop(1, "rgba(255,40,48,0)");
        for (const [w, a] of [[7, 0.34], [3, 1]] as const) {
          q.globalAlpha = a;
          q.fillStyle = g2;
          q.beginPath();
          q.moveTo(x - w, van);
          q.lineTo(x + w, van);
          q.lineTo(x, back);
          q.fill();
        }
        q.globalAlpha = 1;
      }
    }
    // Two plumes where its wheels spun, thinning but still there at the end.
    const puff = puffSprite();
    if (!puff) return;
    const was = q.globalAlpha;
    for (let i = 0; i < 44; i++) {
      const side = i % 2 ? 1 : -1;
      const up = i / 44;
      const age = t - 1.15 - up * 0.6;
      if (age <= 0) continue;
      const n = Math.min(1, age / 1.7);
      const wide = mix(31, 14, up);
      const x = ex + side * (46 + (actionHash(i, 3) - 0.5) * wide * (0.6 + n) + 6 * n);
      const py = NS2_VAN_Y - 18 - up * 116 + n * 10 - actionHash(i, 5) * 14;
      const r = (mix(27, 12, up) * (0.45 + 0.55 * n) + actionHash(i, 6) * 8) * 1.15;
      q.globalAlpha = was * 0.42 * Math.min(1, age / 0.2) * (1 - 0.55 * n);
      q.save();
      q.translate(x, py);
      q.rotate(actionHash(i, 7) * 6.3 + n * 0.7 * side);
      q.drawImage(puff, -r, -r, r * 2, r * 2);
      q.restore();
    }
    q.globalAlpha = was;
  };
  ns2Scene(c, s, size, {
    cam,
    clock: s.tick / 60 + Math.min(t, 9),
    exit: ramp(0.72, 1.2, t),
    dim: ramp(0.95, 1.5, t),
    beams: 1,
    van: van > cam.y - 330 ? { y: van, open: 1 - ramp(0.8, 1.05, t), live: 1, bars: 3 } : null,
    him: t >= 0.8 ? null : { x: ex, y, rot: 0, pose: "walk", scale: 1 - 0.22 * inside, alpha: 1 - ramp(0.64, 0.8, t) },
    under: smoke,
  });
}

/* ---------------------------------------------------------------- the losses */

/** The way a guard walks to him: up to six tiles, stopping a tile short, never two on one tile. */
interface Close {
  path: number[];
}
const closings = new WeakMap<NsFloor, { key: string; of: Close[] }>();
function closeIn(s: NsState): Close[] {
  const f = s.floors[s.fi]!;
  const key = `${s.seed}:${s.tick}:${s.pos}`;
  const known = closings.get(f);
  if (known?.key === key) return known.of;
  const d = nsDistances(f.grid, s.pos);
  const used = new Set<number>([s.pos, s.pos + 1]);
  const of = ns2Men(s).map((m, i): Close => {
    if (!m) return { path: [] };
    const q = f.guards[i]!;
    // His own tile now (he is drawn a little behind it).
    const at = Math.round((m.y + 10 * -Math.cos(m.rot)) / Q - 0.5) * NS_COLS + Math.round((m.x + 10 * Math.sin(m.rot)) / Q - 0.5);
    const path = [f.grid[at] === T_FLOOR ? at : q.route[0]!];
    for (let n = 0; n < 6; n++) {
      const here = path[path.length - 1]!;
      const next = nsNeighbours(f.grid, here).filter((t) => d[t]! >= 0 && d[t]! < d[here]! && !used.has(t)).sort((a, b) => d[a]! - d[b]!)[0];
      if (next === undefined || d[next]! < 2) break;
      path.push(next);
    }
    used.add(path[path.length - 1]!);
    return { path };
  });
  closings.set(f, { key, of });
  return of;
}

/** The alarm lamps, six as signed: on the walls above and below his room, either side of him, then on the next wall on. */
function lampsFor(s: NsState): [number, number][] {
  const f = s.floors[s.fi]!;
  const row = nsRow(s.pos);
  const col = Math.max(3, Math.min(NS_COLS - 4, nsCol(s.pos)));
  let up = row;
  while (up > 0 && !ns2WallRow(f, up)) up--;
  let down = row;
  while (down < NS_ROWS - 1 && !ns2WallRow(f, down)) down++;
  // The next wall beyond, on the side with more of the bank: the lamps there sweep on.
  let far = row > NS_ROWS / 2 ? up - 1 : down + 1;
  while (far > 0 && far < NS_ROWS - 1 && !ns2WallRow(f, far)) far += row > NS_ROWS / 2 ? -1 : 1;
  const out: [number, number][] = [];
  for (const [r, reach] of [[up, 3], [down, 2], [Math.max(0, Math.min(NS_ROWS - 1, far)), 3]] as const)
    for (const d of [-reach, reach]) {
      // On the wall itself, never in a gate.
      let c = col + d;
      while (c > 0 && c < NS_COLS - 1 && f.grid[r * NS_COLS + c] === T_FLOOR) c += Math.sign(d);
      out.push([(Math.max(0, Math.min(NS_COLS - 1, c)) + 0.5) * Q, (r + 0.5) * Q]);
    }
  return out;
}

function alarmBeam(g: Ctx, x: number, y: number, a: number, half: number, reach: number, alpha: number): void {
  if (alpha <= 0.004) return;
  const q = g.createRadialGradient(x, y, 0, x, y, reach);
  q.addColorStop(0, `rgba(255,52,40,${Math.min(1, alpha)})`);
  q.addColorStop(1, "rgba(255,52,40,0)");
  g.fillStyle = q;
  g.beginPath();
  g.moveTo(x, y);
  g.lineTo(x + Math.cos(a - half) * reach, y + Math.sin(a - half) * reach);
  g.lineTo(x + Math.cos(a + half) * reach, y + Math.sin(a + half) * reach);
  g.closePath();
  g.fill();
}

function loss(c: Ctx, s: NsState, size: CanvasSize, t: number, caught: boolean): void {
  const g = ns2Geo(size);
  const f = s.floors[s.fi]!;
  const cam = ns2Camera(g, s);
  const [hx, hy] = ns2Him(s);
  const row = nsRow(s.pos);
  // The rooms' lights: the others first, then his.
  let top = row;
  while (top > 0 && !ns2WallRow(f, top)) top--;
  let foot = row;
  while (foot < NS_ROWS - 1 && !ns2WallRow(f, foot)) foot++;
  const others = ramp(0.35, 0.5, t);
  const his = ramp(caught ? 0.55 : 0.8, caught ? 0.72 : 0.95, t);
  const on = (r: number) => (r > top && r < foot ? his : others);
  const spin = Math.min(t, 3.6);
  const sits = t >= 1.7;
  const slump = sits ? 1 + 0.12 * Math.exp(-(t - 1.7) * 9) * Math.cos((t - 1.7) * 22) : 1;
  const rot = ns2Facing(s);
  const lamps = lampsFor(s);
  const paths = closeIn(s);
  const men = ns2Men(s).map((m, i): Ns2Man | null => {
    if (!m) return null;
    const { path } = paths[i]!;
    if (t < 0.6 || !path.length) return { ...m, torch: t < 0.6 };
    // Four tiles a second, each from where he stood.
    const at = Math.min(path.length - 1, (t - 0.6) * 4);
    const n = Math.min(path.length - 1, Math.floor(at));
    const [ax, ay] = ns2Mid(path[n]!);
    const [bx, by] = ns2Mid(path[Math.min(path.length - 1, n + 1)]!);
    const k = at - n;
    const x = mix(ax, bx, k);
    const y = mix(ay, by, k);
    const walking = n < path.length - 1;
    // Standing over him, or on his way: always facing the way he goes, then him.
    const [tx, ty] = walking ? [bx - ax, by - ay] : [hx - x, hy - y];
    const face = Math.round(Math.atan2(tx, -ty) / (Math.PI / 4)) * (Math.PI / 4);
    return { x, y, rot: face, step: walking ? (k < 0.3 ? 0 : n & 1 ? 1 : -1) : 1, torch: false };
  });
  const alarm = Math.min(1, t / 0.12);
  // Caught: the red wash of his room, strongest as the lamps meet on him.
  const wash = caught ? ramp(0.3, 0.7, t) * mix(1, 0.72, ramp(2.2, 3.2, t)) : 0;
  const has = s.battery === 1 || s.fi > 0;
  // His sack lands on the side that is clear.
  const side = f.grid[s.pos + 1] === T_FLOOR || f.grid[s.pos - 1] !== T_FLOOR ? 1 : -1;
  const drop = ramp(1.6, 1.9, t);
  ns2Scene(c, s, size, {
    cam,
    clock: s.tick / 60 + spin,
    on,
    beams: 1 - ramp(0.5, 0.75, t),
    shut: ramp(0.1, 1.1, t) ** 1.6,
    alarm: true,
    men: men.filter((m): m is Ns2Man => m !== null),
    him: { x: hx, y: hy, rot: sits ? 0 : rot, pose: sits ? "spent" : "walk", scale: slump },
    ...(has && sits ? { sack: [hx + side * mix(24, 50, drop * (2 - drop)), hy + drop * (32 * drop - 16)] as const } : {}),
    van: { y: NS2_VAN_Y, open: 1 - ramp(1.5, 1.8, t), live: 1 - ramp(1.7, 2, t), bars: s.fi },
    under: (q) => {
      if (wash > 0) {
        // Over his room and its walls only.
        const y0 = Math.max(cam.y, top * Q + 6);
        const y1 = Math.min(cam.y + g.H + 40, (foot + 1) * Q);
        const grad = q.createLinearGradient(0, y0, 0, y1);
        grad.addColorStop(0, "rgba(96,18,30,0)");
        grad.addColorStop(0.14, `rgba(96,18,30,${0.78 * wash})`);
        grad.addColorStop(0.86, `rgba(96,18,30,${0.78 * wash})`);
        grad.addColorStop(1, "rgba(96,18,30,0)");
        q.fillStyle = grad;
        q.fillRect(cam.x, y0, 390, Math.max(0, y1 - y0));
      }
      lamps.forEach(([x, y], i) => {
        const free = 0.5 + i * 0.9 + spin * 1.5;
        if (caught && i < 4) {
          // Each lamp's beam swings to him and stays.
          const to = Math.atan2(hy - y, hx - x);
          const lock = ramp(0.25, 0.85, t);
          const turn = Math.atan2(Math.sin(to - free), Math.cos(to - free));
          const reach = Math.hypot(hx - x, hy - y) + 26;
          const a = mix(1, 0.74, ramp(2, 3, t));
          alarmBeam(q, x, y, free + turn * lock, 0.3, mix(230, reach + 40, lock), 0.34 * a);
          alarmBeam(q, x, y, free + turn * lock, 0.16, mix(230, reach + 40, lock), 0.72 * a);
          return;
        }
        for (const back of [0, Math.PI]) {
          alarmBeam(q, x, y, free + back, 0.3, 230, 0.48 * alarm);
          alarmBeam(q, x, y, free + back, 0.17, 230, 0.6 * alarm);
        }
      });
      for (const [x, y] of lamps) {
        actionGlow(q, x, y, 60, "#FF3A2C", 0.9 * alarm);
        for (const [dx, dy, r, col] of [[0, 0, 11.3, "#060A18"], [0, 0, 8.6, "#F0281E"], [-2.4, -2.8, 3.2, "#FFD0C4"]] as const) {
          q.fillStyle = col;
          q.globalAlpha = alarm;
          q.beginPath();
          q.arc(x + dx, y + dy, r, 0, Math.PI * 2);
          q.fill();
          q.globalAlpha = 1;
        }
      }
    },
  });
}
