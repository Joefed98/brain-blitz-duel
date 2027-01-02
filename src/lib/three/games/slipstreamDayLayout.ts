/**
 * Where things stand in Slipstream's signed look (slipstreamRev 2; looks build, December 2026; display only, never read
 * by the sim). Pure arithmetic with no three.js import: the track is the sim's own (slipstreamView.ts, through
 * slipstream3dLayout.ts), and the signed lower camera rides on it: 4.2 m behind him, 3.6 m off the boards, looking down
 * the inside line, so he fills the lower right and the pack climbs away up the picture. The view and the flat renderer
 * both use it.
 */
import { bankAt, SV_IN_E, SV_LS } from "@/lib/arcade/slipstreamView";
import { cameraMatrices, project, type CameraPose } from "../projection";
import { ss3dFrame, ss3dP } from "./slipstream3dLayout";

export type P3 = [number, number, number];

/** The boards' width up the banking (m), as the sim's fence stands. */
export const DAY_W = 7;
/** The painted lines up the banking: the black line, the red sprinters' line, the blue stayers' line. */
export const DAY_LINES = [0.2, 0.9, 2.4] as const;
/** The bell's stand and its judge: metres past the line and inside the track. */
export const DAY_BELL = { s: 28.5, d: -3.3 } as const;
export const DAY_JUDGE = { s: 30.2, d: -1.95 } as const;

interface Station { o: P3; flat: ReturnType<typeof ss3dFrame>; bank: ReturnType<typeof ss3dFrame> }
const stations = new Map<number, Station>();
/** The track's inner edge at `s` and its two frames, kept: a frame of the race asks for the same few hundred over and over. */
function station(s: number): Station {
  let q = stations.get(s);
  if (!q) {
    if (stations.size > 4000) stations.clear();
    stations.set(s, (q = { o: ss3dP(s, 0), flat: ss3dFrame(s, 0), bank: ss3dFrame(s, 1) }));
  }
  return q;
}
/** A point `u` metres up the boards at `s`, `h` metres off them (square to the banking): ss3dP, which is straight up the boards. */
export function dayOn(s: number, u: number, h = 0): P3 {
  const q = station(s), { across: a, normal: n } = u > 0 ? q.bank : q.flat, o = q.o;
  return [o[0] + a[0] * u + n[0] * h, o[1] + a[1] * u + n[1] * h, o[2] + a[2] * u + n[2] * h];
}
/** A point level with the ground: `d` metres outside the track's inner edge, `y` up. */
export function dayFlat(s: number, d: number, y = 0): P3 {
  const q = station(s), o = q.flat.out;
  return [q.o[0] + o[0] * d, y, q.o[2] + o[2] * d];
}

/** The hall: rows of seats, and its ribs: this far outside the track, springing from `spring` up and meeting at `ridge` (m). */
export const DAY_HALL = { rows: 11, out: 20.5, spring: 11.5, ridge: 25 } as const;
/** A rib's (or a hoop's) point: `t` 0 at the wall's top to 1 at the ridge. */
export function dayArch(s: number, t: number): P3 {
  const { out, spring, ridge } = DAY_HALL, b = dayFlat(s, out, spring), end = SV_LS / 2 + 2, z = Math.max(-end, Math.min(end, b[2])), a = (t * Math.PI) / 2, k = 1 - Math.cos(a);
  return [b[0] * (1 - k), spring + Math.sin(a) * (ridge - spring), b[2] + (z - b[2]) * k];
}
/** The seats' first row: metres outside the track's inner edge, metres up. */
export function daySeat(s: number): { d: number; y: number } {
  return { d: Math.cos(ss3dFrame(s, 1).bank) * DAY_W + 0.6, y: dayOn(s, DAY_W)[1] + 0.25 };
}

/** The widest picture (width over height) his place is a share of: every phone's play area is narrower. */
const DAY_WIDEST = 0.75;
export const DAY_CAM = {
  back: 4.2, up: 3.6, ahead: 9, fov: 62, short: 0.9, near: 0.1, far: 900,
  /** Signed with him 2.75 m up the banking; the camera follows a climb, and most of a lane change. */
  at: 2.75, follow: 0.78, look: 0.45, curve: 0.35, x0: 0.68, x1: 0.73, xEnd: 0.73,
  /** In the finish the camera swings this far up the banking and looks this much higher (m): the bell and the open track lie beside him, the roof over them. */
  out: 1.25, raise: 0.75,
} as const;

/** What the lens does with his effort (0…1 each, eased by the view): opens a touch as he sprints and as he swoops. */
/** The finish line across the boards, in both views: [from, to (m along the track), white | black | red], the black one on the sim's own line. */
export const DAY_FINISH = [[-0.15, 0.15, 0], [-0.02, 0.02, 1], [-0.24, -0.19, 2], [0.19, 0.24, 2]] as const;

export interface DayEase { sprint: number; swoop: number; tow: number; /** The finish drawing him in from the edge. */ end?: number }

/**
 * The signed camera behind a rider at race metres `s`, `e` up the banking, for a picture `aspect` wide. It hangs on his
 * own heading, so he holds his place in the lower right through the bends, and looks a little way round them.
 */
export function dayPose(s: number, e: number, aspect: number, ease: DayEase = { sprint: 0, swoop: 0, tow: 0 }): CameraPose {
  const c = DAY_CAM, a = c.at + (e - c.at) * (e > c.at ? 1 : c.follow), tall = aspect < 1 / 1.8, bend = Math.min(1, Math.max(0, (bankAt(s) - 0.23) / 0.5));
  const o = ss3dP(s, a), f = ss3dFrame(s, a), way = dayOn(s + c.ahead, Math.max(0.05, a + c.look - c.at), 0);
  const at = (x: number, u: number, h: number): P3 => [0, 1, 2].map((i) => o[i]! + f.fwd[i]! * x + f.across[i]! * u + f.normal[i]! * h) as P3;
  const straight = at(c.ahead, c.look - c.at, 0), k = c.curve * bend, target = straight.map((v, i) => v + (way[i]! - v) * k) as P3;
  target[1] -= tall ? 0.9 - 0.08 * bend : 1.4 - 0.02 * bend;
  // Turning in to keep the rear tyre on screen also lowers it in the frame.
  // Follow the banking down so the tyre clears the energy bar.
  target[1] -= 0.55 * bend;
  target[1] += c.raise * (tall ? 1 : 1.5) * (ease.end ?? 0);
  const r = 0.1 + 0.1 * bend, n = f.normal;
  const pose: CameraPose = { eye: at(-c.back + ease.tow * 0.25, 0.05 + c.out * (ease.end ?? 0), c.up), target, up: [n[0] * r, 1 - r + n[1] * r, n[2] * r], fovY: c.fov * (tall ? 1 : c.short) + 3.5 * ease.sprint + 4 * ease.swoop, near: c.near, far: c.far };
  // He holds his place across the picture: the look turns until he does. On a picture wider than any phone's (the computer
  // layout) that place is measured in a phone's width about the middle, clear of the panels at its sides.
  const inner = Math.min(1, DAY_WIDEST / aspect), place = c.x0 + (c.x1 - c.x0) * Math.min(1, Math.max(0, (e - SV_IN_E) / (c.at - SV_IN_E))), rides = 0.5 + (place - 0.5) * inner, want = rides + (0.5 + (Math.min(place, c.xEnd) - 0.5) * inner - rides) * (ease.end ?? 0), me = dayOn(s, e, 0.9);
  for (let i = 0; i < 3; i++) {
    const miss = project(cameraMatrices(pose, 1000 * aspect, 1000), me).x / (1000 * aspect) - want, turn = miss * 2 * Math.tan((pose.fovY * Math.PI) / 360) * aspect * 13.2;
    for (let j = 0; j < 3; j++) target[j]! += f.across[j]! * turn;
  }
  return pose;
}
