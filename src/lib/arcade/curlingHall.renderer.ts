/**
 * Curl Champ's signed arena (curlRev 7, December 2026; display only): the long blue hall, the hero who slides out with
 * the stone and sweeps ahead of it, the hanging house screen, and the finish. The hall, the hero and the stones' bodies
 * are the signed mockup's own 3D scene rendered to pictures (scripts/three-art/curling/); the ice, the lines, the
 * boards and the stones' handles are drawn here through the game's cameras, so every stone sits exactly where the sim
 * has it. Nothing here is read by the sim. curlRev 6 and older keep the pictures they were played with.
 */
import { reducedMotion } from "./art.renderer";
import {
  BACK_FAR,
  BUTTON_R,
  CU,
  CURL_AIM,
  CURL_OPP_SHOW,
  CURL_SLIDE,
  CURL_START_MAX,
  CURL_TRAVEL,
  CURL7_RUNUP,
  CURL7_SWING_TICKS,
  CURLING_H_V5,
  curlStonesFor,
  CURLING_W,
  EIGHT_FOOT_R,
  FOUR_FOOT_R,
  HOG_FAR,
  HOG_NEAR,
  HOUSE_R,
  SHEET_HALF_W,
  STONE_R,
  TEAM_MINE,
  curlHeldAt,
  curlRedIntent,
  curlRedPath,
  type CurlingState,
} from "./curling";
import { paintFrost, paintGuideIce } from "./curlingGuide.renderer";
import { CURL_HALL_PLACE } from "./curlingHall.data";
import {
  CURL9_CAM_RED,
  CURL_CAM_AIM,
  CURL_CAM_EASE,
  CURL_CAM_HOUSE,
  CURL_CAM_RELEASE,
  CURL_CAM_SWEEP,
  CURL_RAIL_Z,
  curlAimShown,
  curlBack,
  curlGround,
  curlPose,
  curlShot,
  curlSlideK,
  type CurlPose,
} from "./curlingView";
import { CURL_INSET_V7, CURL_VIEW_V5, curlMeterY, curlProject, type CurlAim, type CurlView } from "./curling.renderer";
import type { RoundEndMoment } from "@/lib/roundEnd/moment";
import { sportsSprite } from "./sportsSprites";

const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
const smooth = (a: number, b: number, v: number) => {
  const k = clamp01((v - a) / (b - a));
  return k * k * (3 - 2 * k);
};
const TAU = Math.PI * 2;

/** The pictures, asked for before play (the intro still, the stage's mount). */
export const CURL_HALL_PICTURES = ["aim", "house", "hall0", "hall1", "hall2", "hall3", "hall4", "hall5", "hall6", "slide", "release", "sweepR", "stone-g16", "stone-g27", "stone-g51", "stone-r16", "stone-r27", "stone-r51"] as const;
const pic = (name: (typeof CURL_HALL_PICTURES)[number]) => sportsSprite("curling-hall", name);

/** The finish's length by outcome (ms; the registration's). */
export const CURL_FINISH_MS = { win: 3400, loss: { clock: 3000, outdrawn: 3000 } };
/** The clock's loss: how long the camera takes to come down behind the hero (ms). */
const LOWER_MS = 700;

/** What the hall adds to a camera: how far it has swung from the aim, how far it has eased to the sweep, and the stone it follows (m). */
export interface CurlHallCam {
  swing: number;
  ease: number;
  z: number;
  /** The camera itself (the 3D view looks through the same one). */
  pose: CurlPose;
}

/* ---------------------------------- cameras ---------------------------------- */

const viewOf = (pose: CurlPose, shot: "aim" | "throw" | "house", hall: Omit<CurlHallCam, "pose">): CurlView => ({ ...CURL_VIEW_V5, ...curlGround(pose, CURLING_W, CURLING_H_V5), shot, hall: { ...hall, pose } });
let fixed: { aim: CurlView; house: CurlView } | null = null;
export function curlHallFixed(): { aim: CurlView; house: CurlView } {
  return (fixed ??= {
    aim: viewOf(CURL_CAM_AIM, "aim", { swing: 0, ease: 0, z: 0 }),
    house: viewOf(CURL_CAM_HOUSE, "house", { swing: 0, ease: 0, z: 0 }),
  });
}

const behind = (pose: CurlPose, x: number, z: number): CurlPose => ({ eye: { x: x + pose.eye.x, h: pose.eye.h, z: z + pose.eye.z }, at: { x: x + pose.at.x, h: pose.at.h, z: z + pose.at.z }, fovY: pose.fovY });
const mix = (a: CurlPose, b: CurlPose, k: number): CurlPose => ({
  eye: { x: lerp(a.eye.x, b.eye.x, k), h: lerp(a.eye.h, b.eye.h, k), z: lerp(a.eye.z, b.eye.z, k) },
  at: { x: lerp(a.at.x, b.at.x, k), h: lerp(a.at.h, b.at.h, k), z: lerp(a.at.z, b.at.z, k) },
  fovY: lerp(a.fovY, b.fovY, k),
});

/** The last stone thrown. */
const lastOf = (s: CurlingState) => s.theirs + s.thrown - 1;

/** Which picture an ended run is held on: the last stone's own camera, the aim it ran out of time in, or the house. */
export function curlEndView(s: CurlingState): "throw" | "aim" | "house" {
  if (s.restTick !== s.tick) return "aim";
  const red = s.redPlan?.[(s.redNext ?? 0) - 1];
  if (red && red[1] === s.thrown) return "house";
  return s.thrown > 0 && s.live[lastOf(s)] ? "throw" : "house";
}

// Lift the sightline for the finish so the house stays below the crowd
// and the red line crosses behind the broom on both portrait layouts.
const finishCam: CurlPose = { ...CURL_CAM_SWEEP, at: { ...CURL_CAM_SWEEP.at, h: 0.72 } };
const finishY = HOG_FAR + 65;

/** Ease back to the far hog line once a throw has finished. Only the
 * sweeper and the lens come back. The stones and their trails stay put. */
export function curlFinishSweep(run: { x: number; y: number }, endMs: number) {
  const k = smooth(0, LOWER_MS, endMs);
  return { x: lerp(run.x, 0, k), y: lerp(run.y, finishY, k) };
}

/**
 * The camera a state is seen through; `endMs` is how long ago the run ended. A lost run keeps the camera it stopped in
 * (Joe, 30 Dec 2026): the hall goes dark round the stones where they lie, and nothing draws back.
 */
export function curlHallView(s: CurlingState, aim: CurlAim | null, endMs: number, lost = false): CurlView {
  const f = curlHallFixed();
  let t = s;
  if (s.over) {
    const on = curlEndView(s);
    if (on === "house") return f.house;
    if (on === "aim" && lost) return f.aim;
    if (on === "aim") {
      // The camera eases down behind the stone he never threw, as it does when he pushes off.
      const k = smooth(0, LOWER_MS, endMs);
      return viewOf(mix(CURL_CAM_AIM, behind(finishCam, (aim?.startX ?? 0) / 100, CURL_RAIL_Z), k), "throw", { swing: k, ease: 1, z: CURL_RAIL_Z });
    }
    t = { ...s, over: 0, phase: CURL_TRAVEL, active: lastOf(s) };
  }
  const shot = curlShot(t);
  if (shot !== "throw") return f[shot];
  let pose = curlPose(t.rev >= 9 && reducedMotion() ? { ...t, hits: 0 } : t);
  if (s.rev >= 9 && !s.over && t.phase !== CURL_TRAVEL) {
    // On its way between two cameras: how much of the hall behind the stone shows goes with it.
    const swing = t.phase === CURL_SLIDE ? curlSlideK(t) : t.phase === CURL_AIM ? 1 - curlBack(t) : 1 - smooth(0, CURL9_CAM_RED, t.redShow ?? 0);
    return viewOf(pose, "throw", { swing, ease: t.phase === CURL_SLIDE ? 0 : 1, z: pose.eye.z - (t.phase === CURL_SLIDE ? CURL_CAM_RELEASE : CURL_CAM_SWEEP).eye.z });
  }
  if (s.over) {
    const z = (HOG_NEAR - finishY) / 100;
    if (!lost) pose = mix(pose, behind(finishCam, 0, z), smooth(0, LOWER_MS, endMs));
  }
  if (t.phase !== CURL_TRAVEL) return viewOf(pose, "throw", { swing: smooth(0, 1, (t.swing ?? 0) / CURL7_SWING_TICKS), ease: 0, z: pose.eye.z - CURL_CAM_RELEASE.eye.z });
  const ease = smooth(CURL_CAM_EASE[0], CURL_CAM_EASE[1], t.travelTicks / 60);
  return viewOf(pose, "throw", { swing: 1, ease, z: pose.eye.z - lerp(CURL_CAM_RELEASE.eye.z, CURL_CAM_SWEEP.eye.z, ease) });
}

/* ------------------------------------ hall ------------------------------------ */

/** The far wall of the hall (cm, past the far tee): what the hall's pictures are lined up on. */
const WALL_Y = -670;
/** The boards round the sheet: the far end's face, their height and thickness (cm), and the posts' spacing. */
const END_Y = -420;
const BOARD_H = 26;
const POST_GAP = 290;
/** The stone each blurred hall was rendered behind (m from the near hog line). */
const HALL_Z = [1, 7, 13, 18, 22, 26] as const;
const HALLS = ["hall1", "hall2", "hall3", "hall4", "hall5", "hall6"] as const;
let refs: CurlView[] | null = null;
const refOf = (i: number): CurlView =>
  (refs ??= [viewOf(behind(CURL_CAM_RELEASE, 0, -1.5), "throw", { swing: 1, ease: 0, z: 0 }), ...HALL_Z.map((z) => viewOf(behind(CURL_CAM_SWEEP, 0, z), "throw", { swing: 1, ease: 1, z }))])[i]!;

function plate(ctx: CanvasRenderingContext2D, img: HTMLImageElement, at: readonly [number, number, number, number], alpha = 1): void {
  if (alpha <= 0.004) return;
  ctx.globalAlpha = alpha;
  ctx.drawImage(img, at[0], at[1], at[2], at[3]);
  ctx.globalAlpha = 1;
}

/** One of the hall's pictures, moved and sized so its far wall stands where this camera sees it. */
function hallAt(ctx: CanvasRenderingContext2D, v: CurlView, i: number, alpha: number): void {
  const img = pic(i === 0 ? "hall0" : HALLS[i - 1]!);
  if (!img || alpha <= 0.004) return;
  const p = curlProject(0, WALL_Y, v);
  const q = curlProject(0, WALL_Y, refOf(i));
  const k = p.k / q.k;
  const [x, y, w, h] = CURL_HALL_PLACE[i === 0 ? "hall0" : HALLS[i - 1]!];
  // A wider box than the picture carries on in its edges' own colours.
  const at = [p.sx + (x - q.sx) * k, p.sy + (y - q.sy) * k, w * k, h * k] as const;
  if (at[0] > -400) {
    ctx.globalAlpha = alpha;
    ctx.drawImage(img, 0, 0, 2, img.height, -400, at[1], at[0] + 401, at[3]);
    ctx.drawImage(img, img.width - 2, 0, 2, img.height, at[0] + at[2] - 1, at[1], CURLING_W + 400 - at[0] - at[2], at[3]);
  }
  plate(ctx, img, at, alpha);
}

/** The hall behind the sheet, for the moving camera. */
function hall(ctx: CanvasRenderingContext2D, v: CurlView): void {
  const wall = curlProject(0, WALL_Y, v).sy;
  const g = ctx.createLinearGradient(0, wall - 200, 0, CURLING_H_V5);
  g.addColorStop(0, "#1b3570"); // design-lint-ignore: game art (the hall)
  g.addColorStop(0.28, "#33487f"); // design-lint-ignore: game art (the hall)
  g.addColorStop(1, "#2b3a74"); // design-lint-ignore: game art (the hall)
  ctx.fillStyle = g;
  ctx.fillRect(-400, -400, CURLING_W + 800, v.h + 800);
  const { ease, z } = v.hall!;
  if (ease < 1) hallAt(ctx, v, 0, 1);
  if (ease <= 0) return;
  let i = 0;
  while (i < HALL_Z.length - 2 && z > HALL_Z[i + 1]!) i++;
  const t = clamp01((z - HALL_Z[i]!) / (HALL_Z[i + 1]! - HALL_Z[i]!));
  hallAt(ctx, v, i + 1, ease);
  hallAt(ctx, v, i + 2, ease * t);
}

/* ------------------------------------ sheet ------------------------------------ */

/** The nearest ice this camera can draw (cm along the sheet). */
const nearOf = (v: CurlView) => v.camY! - Math.max(70, (v.hf! / (v.h + 420 - v.horizon)) * 1);
/** How flat a circle on the ice looks (its height over its width). */
const flatAt = (y: number, v: CurlView) => v.hf! / v.focal! / Math.max(60, v.camY! - y);
/** A point `h` cm over the ice. */
const up = (x: number, y: number, h: number, v: CurlView) => {
  const p = curlProject(x, y, v);
  return { x: p.sx, y: p.sy - h * p.k * v.tilt! };
};
const quad = (ctx: CanvasRenderingContext2D, pts: readonly { x: number; y: number }[]) => {
  ctx.beginPath();
  pts.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
  ctx.closePath();
};
/** A circle on the ice. */
function disc(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, v: CurlView, a0 = 0, a1 = TAU): void {
  const near = nearOf(v);
  for (let i = 0; i <= 48; i++) {
    const a = a0 + ((a1 - a0) * i) / 48;
    const p = curlProject(x + Math.cos(a) * r, Math.min(near, y + Math.sin(a) * r), v);
    if (i) ctx.lineTo(p.sx, p.sy);
    else ctx.moveTo(p.sx, p.sy);
  }
}
const mark = (n: number) => {
  let h = Math.imul(n + 1, 0x9e3779b1);
  h = Math.imul(h ^ (h >>> 15), 0x85ebca6b);
  return ((h ^ (h >>> 13)) >>> 0) / 4294967296;
};

function sheet(ctx: CanvasRenderingContext2D, v: CurlView): void {
  const near = nearOf(v);
  const X = SHEET_HALF_W;
  const at = (x: number, y: number) => up(x, y, 0, v);
  const far = at(0, END_Y).y;
  const span = CURLING_H_V5 - far;
  ctx.save();
  quad(ctx, [at(-X, END_Y), at(X, END_Y), at(X, near), at(-X, near)]);
  const ice = ctx.createLinearGradient(0, far, 0, far + span);
  ice.addColorStop(0, "#9fc2ee"); // design-lint-ignore: game art (the ice)
  ice.addColorStop(0.3, "#a7c7ef"); // design-lint-ignore: game art (the ice)
  ice.addColorStop(0.7, "#b0cdf2"); // design-lint-ignore: game art (the ice)
  ice.addColorStop(1, "#b7d1f4"); // design-lint-ignore: game art (the ice)
  ctx.fillStyle = ice;
  ctx.fill();
  ctx.clip();
  // The floods' long shine down the middle.
  const c = at(-20, (END_Y + near) / 2);
  const shine = ctx.createLinearGradient(c.x - 190, 0, c.x + 190, 0);
  shine.addColorStop(0, "rgba(225,240,255,0)");
  shine.addColorStop(0.5, "rgba(225,240,255,0.26)");
  shine.addColorStop(1, "rgba(225,240,255,0)");
  ctx.fillStyle = shine;
  ctx.fillRect(-400, far, CURLING_W + 800, v.h + 400);
  // The house, its colours under the ice.
  for (const [r, fill] of [
    [HOUSE_R, "#0d55d4"], // design-lint-ignore: game art (the house)
    [EIGHT_FOOT_R, "#c3d8f2"], // design-lint-ignore: game art (the house)
    [FOUR_FOOT_R, "#cf2142"], // design-lint-ignore: game art (the house)
    [BUTTON_R, "#dbe8f8"], // design-lint-ignore: game art (the house)
  ] as const) {
    if (near < -r) continue;
    ctx.fillStyle = fill;
    ctx.beginPath();
    disc(ctx, 0, 0, r, v);
    ctx.fill();
  }
  // Marks worked into the ice by the stones before: they run past as the camera follows.
  for (let i = 0; i < 110; i++) {
    const x = (mark(i * 5) - 0.5) * 2 * X;
    const y0 = END_Y + mark(i * 5 + 1) * (HOG_NEAR + 900 - END_Y);
    const y1 = y0 + 90 + mark(i * 5 + 2) * 330;
    if (y0 > near) continue;
    const p = at(x, y0);
    const q = at(x + (mark(i * 5 + 3) - 0.5) * 26, Math.min(near, y1));
    const w = curlProject(x, Math.min(near, (y0 + y1) / 2), v).k;
    ctx.strokeStyle = i % 3 ? `rgba(236,246,255,${(0.05 + 0.13 * mark(i * 5 + 4)).toFixed(3)})` : `rgba(96,142,204,${(0.05 + 0.08 * mark(i * 5 + 4)).toFixed(3)})`;
    ctx.lineWidth = Math.min(2.2, 0.5 + w * (0.5 + mark(i * 5 + 4)));
    ctx.beginPath();
    ctx.moveTo(p.x, p.y);
    ctx.lineTo(q.x, q.y);
    ctx.stroke();
  }
  // The lines: navy down the middle and across the tee, red at the hogs.
  const along = (x: number, half: number, fill: string) => {
    quad(ctx, [at(x - half, END_Y), at(x + half, END_Y), at(x + half, near), at(x - half, near)]);
    ctx.fillStyle = fill;
    ctx.fill();
  };
  const across = (y: number, half: number, fill: string) => {
    if (y - half > near) return;
    quad(ctx, [at(-X, y - half), at(X, y - half), at(X, Math.min(near, y + half)), at(-X, Math.min(near, y + half))]);
    ctx.fillStyle = fill;
    ctx.fill();
  };
  along(0, 1.5, "rgba(28,46,84,0.86)");
  across(0, 1.2, "rgba(28,46,84,0.6)");
  across(BACK_FAR, 1, "rgba(28,46,84,0.4)");
  across(HOG_FAR, 5.5, "#c01a3c"); // design-lint-ignore: game art (the hog line)
  across(HOG_NEAR, 5.5, "#c01a3c"); // design-lint-ignore: game art (the hog line)
  // Under the boards the ice darkens.
  for (const side of [-1, 1]) {
    quad(ctx, [at(side * X, END_Y), at(side * (X - 12), END_Y), at(side * (X - 12), near), at(side * X, near)]);
    ctx.fillStyle = "rgba(24,58,122,0.24)";
    ctx.fill();
  }
  ctx.restore();
  boards(ctx, v, near);
}

const NAVY = "#0a2668"; // design-lint-ignore: game art (the boards)
const LIP = "#f2d3a8"; // design-lint-ignore: game art (the boards)
const EDGE = "#7fc6ee"; // design-lint-ignore: game art (the boards)

function boards(ctx: CanvasRenderingContext2D, v: CurlView, near: number): void {
  const X = SHEET_HALF_W;
  const fill = (c: string) => {
    ctx.fillStyle = c;
    ctx.fill();
  };
  const run = (x: number, y0: number, y1: number, h0: number, h1: number) => quad(ctx, [up(x, y0, h0, v), up(x, y1, h0, v), up(x, y1, h1, v), up(x, y0, h1, v)]);
  // The far end.
  quad(ctx, [up(-X, END_Y, 0, v), up(X, END_Y, 0, v), up(X, END_Y, BOARD_H, v), up(-X, END_Y, BOARD_H, v)]);
  fill("#062366"); // design-lint-ignore: game art (the boards)
  quad(ctx, [up(-X, END_Y, 4.5, v), up(X, END_Y, 4.5, v), up(X, END_Y, 6.8, v), up(-X, END_Y, 6.8, v)]);
  fill(EDGE);
  quad(ctx, [up(-X, END_Y, BOARD_H, v), up(X, END_Y, BOARD_H, v), up(X + 8, END_Y - 16, BOARD_H, v), up(-X - 8, END_Y - 16, BOARD_H, v)]);
  fill("#24458f"); // design-lint-ignore: game art (the boards)
  quad(ctx, [up(-X, END_Y - 5.5, BOARD_H + 1, v), up(X, END_Y - 5.5, BOARD_H + 1, v), up(X, END_Y - 10.5, BOARD_H + 1, v), up(-X, END_Y - 10.5, BOARD_H + 1, v)]);
  fill(LIP);
  for (const s of [-1, 1]) {
    const x = s * X;
    run(x, END_Y, near, 0, BOARD_H);
    fill(NAVY);
    run(x, END_Y, near, 4.5, 6.8);
    fill(EDGE);
    quad(ctx, [up(x, END_Y, BOARD_H, v), up(x, near, BOARD_H, v), up(x + s * 16, near, BOARD_H, v), up(x + s * 16, END_Y, BOARD_H, v)]);
    fill("#2c4a92"); // design-lint-ignore: game art (the boards)
    quad(ctx, [up(x + s * 5.5, END_Y, BOARD_H + 1, v), up(x + s * 5.5, near, BOARD_H + 1, v), up(x + s * 10.5, near, BOARD_H + 1, v), up(x + s * 10.5, END_Y, BOARD_H + 1, v)]);
    fill(LIP);
    // The posts, far to near.
    for (let y = END_Y + POST_GAP; y < near - 20; y += POST_GAP) {
      const y1 = Math.min(near, y + 8);
      const y0 = y - 8;
      quad(ctx, [up(x, y1, 0, v), up(x + s * 24, y1, 0, v), up(x + s * 24, y1, 36, v), up(x, y1, 36, v)]);
      fill("#0a2262"); // design-lint-ignore: game art (the boards)
      quad(ctx, [up(x, y1, 0, v), up(x, y0, 0, v), up(x, y0, 36, v), up(x, y1, 36, v)]);
      fill("#133382"); // design-lint-ignore: game art (the boards)
      quad(ctx, [up(x, y1, 36, v), up(x + s * 24, y1, 36, v), up(x + s * 24, y0, 36, v), up(x, y0, 36, v)]);
      fill(LIP);
    }
  }
}

/** Everything that stands still: the hall, the sheet and its boards (the fixed cameras are one rendered picture each). */
export function paintCurlHall(ctx: CanvasRenderingContext2D, v: CurlView): void {
  if (v.shot === "aim" || v.shot === "house") {
    const img = pic(v.shot);
    if (img) {
      const at = CURL_HALL_PLACE[v.shot];
      if (at[0] > -400) {
        // Past the picture's sides (a computer's wide stage): its own edges carried on.
        ctx.drawImage(img, 0, 0, 2, img.height, -400, at[1], at[0] + 401, at[3]);
        ctx.drawImage(img, img.width - 2, 0, 2, img.height, at[0] + at[2] - 1, at[1], CURLING_W + 401 - at[0] - at[2], at[3]);
        ctx.drawImage(img, 0, img.height - 2, img.width, 2, at[0], at[1] + at[3] - 1, at[2], 400);
      }
      return plate(ctx, img, at);
    }
  }
  hall(ctx, v);
  sheet(ctx, v);
  // Leaving the aim, its picture melts into the moving one.
  const k = v.hall!.swing;
  const img = v.shot === "throw" && k < 0.3 ? pic("aim") : null;
  if (img) plate(ctx, img, CURL_HALL_PLACE.aim, 1 - k / 0.3);
}

/* ------------------------------------ stones ------------------------------------ */

/** The mockup's handle: a bent tube over the body (stone radii: along, up, along the other way). */
const GRIP = [
  [-0.3, 0.88],
  [-0.3, 1.02],
  [-0.22, 1.15],
  [-0.02, 1.185],
  [0.24, 1.18],
  [0.4, 1.2],
] as const;
const BODY = { size: 256, r: 100 } as const;

function bodyOf(red: boolean, el: number): readonly [HTMLImageElement | null, HTMLImageElement | null, number] {
  const set = red ? (["stone-r16", "stone-r27", "stone-r51"] as const) : (["stone-g16", "stone-g27", "stone-g51"] as const);
  if (el <= 27) return [pic(set[0]), pic(set[1]), smooth(18, 25, el)];
  return [pic(set[1]), pic(set[2]), smooth(31, 45, el)];
}

/** A stone where the sim has it: its rendered body, exactly the sim's radius, and the handle turned as it curls. */
function stone(ctx: CanvasRenderingContext2D, x: number, y: number, red: boolean, turn: number, v: CurlView, ghost = 0): void {
  if (y > nearOf(v)) return;
  const p = curlProject(x, y, v);
  const r = STONE_R * p.k;
  const flat = Math.min(0.98, flatAt(y, v));
  const el = (Math.asin(flat) * 180) / Math.PI;
  const rise = Math.cos((el * Math.PI) / 180);
  ctx.save();
  if (ghost) ctx.globalAlpha = ghost;
  else {
    const g = ctx.createRadialGradient(0, 0, r * 0.4, 0, 0, r * 1.7);
    g.addColorStop(0, "rgba(16,44,104,0.6)");
    g.addColorStop(0.6, "rgba(16,44,104,0.26)");
    g.addColorStop(1, "rgba(16,44,104,0)");
    ctx.save();
    ctx.translate(p.sx + r * 0.1, p.sy + r * 0.1);
    ctx.scale(1, flat);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, r * 1.7, 0, TAU);
    ctx.fill();
    ctx.restore();
  }
  const [a, b, k] = bodyOf(red, el);
  const w = (r / BODY.r) * BODY.size;
  if (a || b) {
    if (a && (k < 1 || !b)) ctx.drawImage(a, p.sx - w / 2, p.sy - w / 2, w, w);
    if (b && k > 0) {
      ctx.globalAlpha = (ghost || 1) * (a ? k : 1);
      ctx.drawImage(b, p.sx - w / 2, p.sy - w / 2, w, w);
      ctx.globalAlpha = ghost || 1;
    }
  } else {
    // Until the pictures arrive: the same stone, plainly.
    ctx.fillStyle = "#8b93a1"; // design-lint-ignore: game art (the stone)
    ctx.beginPath();
    ctx.ellipse(p.sx, p.sy, r, r * flat, 0, 0, Math.PI);
    ctx.ellipse(p.sx, p.sy - r * 0.8 * rise, r, r * flat, 0, Math.PI, TAU);
    ctx.fill();
    ctx.fillStyle = red ? "#e0243a" : "#ffb21c"; // design-lint-ignore: game art (the stone)
    ctx.beginPath();
    ctx.ellipse(p.sx, p.sy - r * 0.88 * rise, r * 0.5, r * 0.5 * flat, 0, 0, TAU);
    ctx.fill();
  }
  // The handle.
  const c = Math.cos(turn);
  const d = Math.sin(turn);
  const pts = GRIP.map(([l, h]) => ({ x: p.sx + l * c * r, y: p.sy - h * r * rise + l * d * r * flat }));
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  for (const [wide, colour, off] of red
    ? ([[0.2, "#8e0f22", 0.02], [0.16, "#ee2039", 0], [0.05, "#ff9aa2", -0.04]] as const) // design-lint-ignore: game art (the handle)
    : ([[0.2, "#9a5f08", 0.02], [0.16, "#ffb21c", 0], [0.05, "#ffe7a6", -0.04]] as const)) { // design-lint-ignore: game art (the handle)
    ctx.strokeStyle = colour;
    ctx.lineWidth = Math.max(0.5, wide * r);
    ctx.beginPath();
    pts.forEach((q, i) => (i ? ctx.lineTo(q.x, q.y + off * r) : ctx.moveTo(q.x, q.y + off * r)));
    ctx.stroke();
  }
  ctx.restore();
}

/* How a stone's handle stands says which way it will curl, as a real one's does: seen from above it turns clockwise for a
 * stone that will come round to the right, anticlockwise for one to the left (Joe, 24 Dec 2026: no mark beside it). */

/** The handle as he lets go: straight up the ice. */
const STRAIGHT = -Math.PI / 2;
/** Turned back this far before he lets go, so it comes round into the turn as he slides. */
const COCK = 0.75;
/** A turn of the waiting stone (ms). */
const WAIT_TURN_MS = 5200;
/** 1 for a stone that curls to the right (the sim's In), −1 to the left. */
const wayOf = (turn: number) => (turn === 0 ? 1 : -1);

/** How far he has slid towards the hog line (0 to 1) with the stone at `y`. */
export const curlSlid = (y: number) => clamp01(1 - (y - HOG_NEAR) / CURL7_RUNUP);

/** A thrown stone's handle: it turns the way it curls as it runs, and rests where it stopped. */
export function curlStoneTurn(s: CurlingState, i: number): number {
  const gone = (HOG_NEAR - s.y[i]! / CU) * (0.0045 + (i % 3) * 0.0006);
  const mine = s.team[i] === TEAM_MINE;
  return (mine ? STRAIGHT : i * 1.3 + 0.4) + gone * (seen.ways[i] ?? (mine || i % 2 ? 1 : -1));
}

/** The next stone's handle: turning on its start ring while the throw is aimed; `slid` (0 to 1) once he has hold of it. */
export function curlNextTurn(s: CurlingState, aim: CurlAim | null, now: number, slid: number | null): number {
  const to = wayOf(s.held ? s.held[2]! & 1 : (aim?.turn ?? 0));
  // A hook that changes the turn brings the handle across, never in one frame.
  const dt = Math.min(60, Math.max(0, now - seen.turnedAt));
  seen.lean = reducedMotion() ? to : seen.lean + (to - seen.lean) * (1 - Math.exp(-dt / 70));
  seen.spun = (seen.spun + (dt / WAIT_TURN_MS) * TAU * to) % TAU;
  seen.turnedAt = now;
  if (slid !== null) return STRAIGHT - seen.lean * COCK * (1 - smooth(0.35, 1, slid));
  // With reduced motion it lies still, leaning the way it will go.
  return reducedMotion() ? STRAIGHT + to * COCK : STRAIGHT + seen.spun;
}

/* ------------------------------------ light on the ice ------------------------------------ */

/** A ribbon of light lying on the ice along `path`, solid at `solid` and fading in from its near end. */
function ribbon(ctx: CanvasRenderingContext2D, path: readonly { x: number; y: number }[], half: number, rgb: string, alpha: number, v: CurlView, fadeY: readonly [number, number]): void {
  const near = nearOf(v);
  const pts = path.filter((p) => p.y <= near);
  if (pts.length < 2) return;
  const g = ctx.createLinearGradient(0, fadeY[0], 0, fadeY[1]);
  g.addColorStop(0, `rgba(${rgb},0)`);
  g.addColorStop(1, `rgba(${rgb},${alpha.toFixed(3)})`);
  ctx.fillStyle = g;
  for (const [w, a] of [[1.55, 0.4], [1, 1]] as const) {
    ctx.globalAlpha = a;
    const side = (e: number) => pts.map((p, i) => {
      const q = pts[Math.min(pts.length - 1, i + 1)]!;
      const o = pts[Math.max(0, i - 1)]!;
      const l = Math.hypot(q.x - o.x, q.y - o.y) || 1;
      return up(p.x - ((q.y - o.y) / l) * half * w * e, p.y + ((q.x - o.x) / l) * half * w * e, 0, v);
    });
    quad(ctx, [...side(1), ...side(-1).reverse()]);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

/** The red team's next stone: a red ribbon up the ice to a red ghost of it where it would stop. */
function redRibbon(ctx: CanvasRenderingContext2D, path: readonly { x: number; y: number }[] | null, v: CurlView, alpha: number, drawn = 1): void {
  if (!path || path.length < 2 || alpha <= 0.01) return;
  const n = Math.max(2, Math.round(path.length * drawn));
  const part = path.slice(0, n);
  const far = curlProject(0, part.at(-1)!.y, v).sy;
  ribbon(ctx, part, 6.5, "255,35,56", 0.85 * alpha, v, v.shot === "throw" ? [far + 150, far + 40] : [CURLING_H_V5 + 400, CURLING_H_V5 + 80]);
  const end = part.at(-1)!;
  if (drawn >= 1) {
    ctx.fillStyle = `rgba(255,35,56,${(0.3 * alpha).toFixed(3)})`;
    ctx.beginPath();
    disc(ctx, end.x, end.y, STONE_R * 1.25, v);
    ctx.fill();
    stone(ctx, end.x, end.y, true, 0.3, v, 0.55 * alpha);
  }
}

/** The line of blue light the start is set on, the stone's place burning on it (the stone itself is drawn with the others). */
function rail(ctx: CanvasRenderingContext2D, x: number, v: CurlView): void {
  const y = HOG_NEAR - CURL_RAIL_Z * 100;
  const a = curlProject(-CURL_START_MAX, y, v);
  const b = curlProject(CURL_START_MAX, y, v);
  const p = curlProject(x, y, v);
  ctx.save();
  ctx.strokeStyle = ctx.fillStyle = "#1fa8ff"; // design-lint-ignore: game art (the start light)
  ctx.shadowColor = "#1fa8ff"; // design-lint-ignore: game art (the start light)
  ctx.shadowBlur = 7;
  ctx.lineWidth = 4.4;
  ctx.beginPath();
  ctx.moveTo(a.sx, a.sy);
  ctx.lineTo(b.sx, b.sy);
  ctx.stroke();
  for (const q of [a, b]) {
    ctx.beginPath();
    ctx.ellipse(q.sx, q.sy, 6.5 * q.k, 5.6 * q.k, 0, 0, TAU);
    ctx.fill();
  }
  ctx.restore();
  const r = STONE_R * p.k;
  const g = ctx.createRadialGradient(p.sx, p.sy, 0, p.sx, p.sy, r * 2.3);
  g.addColorStop(0, "rgba(255,255,255,0.95)");
  g.addColorStop(0.3, "rgba(190,232,255,0.75)");
  g.addColorStop(1, "rgba(60,180,255,0)");
  ctx.fillStyle = g;
  ctx.fillRect(p.sx - r * 2.4, p.sy - r * 2.4, r * 4.8, r * 4.8);
  ctx.strokeStyle = "#ffffff";
  ctx.lineWidth = 3.6;
  ctx.beginPath();
  ctx.ellipse(p.sx, p.sy, r * 1.24, r * 1.14, 0, 0, TAU);
  ctx.stroke();
}

/** The same light on the near hog line, where he lets go. */
function hogLight(ctx: CanvasRenderingContext2D, v: CurlView): void {
  const a = curlProject(-CURL_START_MAX, HOG_NEAR, v);
  const b = curlProject(CURL_START_MAX, HOG_NEAR, v);
  if (a.sy > CURLING_H_V5 + 100) return;
  ctx.strokeStyle = ctx.fillStyle = "#1fa8ff"; // design-lint-ignore: game art (the start light)
  ctx.lineWidth = 7 * a.k * flatAt(HOG_NEAR, v) + 1;
  ctx.beginPath();
  ctx.moveTo(a.sx, a.sy);
  ctx.lineTo(b.sx, b.sy);
  ctx.stroke();
  for (const q of [a, b]) {
    ctx.beginPath();
    ctx.ellipse(q.sx, q.sy, 8 * q.k, 8 * q.k * flatAt(HOG_NEAR, v) + 1, 0, 0, TAU);
    ctx.fill();
  }
}

/** Where the throw is aimed: a gold ring on the ice. */
function target(ctx: CanvasRenderingContext2D, x: number, y: number, v: CurlView, alpha = 1): void {
  ctx.save();
  ctx.globalAlpha = alpha;
  for (const [r, w, c] of [[17.5, 8, "rgba(120,70,0,0.35)"], [17.5, 5.5, "#ffbe32"]] as const) { // design-lint-ignore: game art (the target)
    ctx.strokeStyle = c;
    ctx.lineWidth = Math.max(1.6, w * curlProject(x, y, v).k);
    ctx.beginPath();
    disc(ctx, x, y, r, v);
    ctx.stroke();
  }
  ctx.fillStyle = "#ffbe32"; // design-lint-ignore: game art (the target)
  ctx.beginPath();
  disc(ctx, x, y, 4, v);
  ctx.fill();
  ctx.restore();
}

/** The level's share of your own stone's path: small points of light, thinning out. */
function ownPath(ctx: CanvasRenderingContext2D, path: readonly { x: number; y: number }[], v: CurlView): void {
  let run = 0;
  let next = 0;
  for (let i = 1; i < path.length; i++) {
    run += Math.hypot(path[i]!.x - path[i - 1]!.x, path[i]!.y - path[i - 1]!.y);
    if (run < next) continue;
    next = run + 34;
    const a = 0.95 * (1 - (0.75 * i) / path.length);
    const p = curlProject(path[i]!.x, path[i]!.y, v);
    ctx.fillStyle = `rgba(20,92,168,${(0.55 * a).toFixed(3)})`;
    ctx.beginPath();
    ctx.ellipse(p.sx, p.sy, 4.6 * p.k, 4.6 * p.k * flatAt(path[i]!.y, v) + 0.6, 0, 0, TAU);
    ctx.fill();
    ctx.fillStyle = `rgba(255,255,255,${a.toFixed(3)})`;
    ctx.beginPath();
    ctx.ellipse(p.sx, p.sy, 3 * p.k, 3 * p.k * flatAt(path[i]!.y, v) + 0.4, 0, 0, TAU);
    ctx.fill();
  }
}

/* ------------------------------------ the run just seen ------------------------------------ */

/** The way the running stone has come and how hard the ice was brushed there, and where the broom is (display only). */
const seen: { seed: number; thrown: number; tick: number; way: { x: number; y: number; w: number }[]; broom: number; drawnAt: number; endAt: number; ways: (number | undefined)[]; lean: number; spun: number; turnedAt: number } = { seed: -1, thrown: -1, tick: -1, way: [], broom: 0, drawnAt: 0, endAt: 0, ways: [], lean: 1, spun: 0, turnedAt: 0 };

function note(s: CurlingState, aim: CurlAim | null, v: CurlView, now: number): void {
  if (s.seed !== seen.seed || s.tick < seen.tick) Object.assign(seen, { seed: s.seed, thrown: -1, way: [], broom: 0, ways: [] });
  seen.tick = s.tick;
  // Which way each stone was turned: the sim forgets it as the stone stops, and its handle must not.
  s.curl.forEach((c, i) => c && (seen.ways[i] = c));
  if (s.phase !== CURL_TRAVEL || s.active < 0) return;
  if (seen.thrown !== s.thrown) Object.assign(seen, { thrown: s.thrown, way: [], broom: 0 });
  const x = s.x[s.active]! / CU;
  const y = s.y[s.active]! / CU;
  const last = seen.way.at(-1);
  if (!last || last.y - y > 14) seen.way.push({ x, y, w: clamp01(s.sweep / 100) });
  // The broom goes across with the finger, and eases back when it lifts.
  const b = aim?.brush && now - aim.brush.at < 160 ? aim.brush : null;
  const p = curlProject(x, y - 56, v);
  const to = s.rev >= 9 ? (s.sweep > 0 && !reducedMotion() ? Math.sin(now / 52) * 20 : 0) : b ? Math.max(-26, Math.min(26, (b.x - p.sx) / p.k)) : 0;
  const dt = Math.min(60, Math.max(0, now - seen.drawnAt));
  seen.broom = reducedMotion() ? to : seen.broom + (to - seen.broom) * (1 - Math.exp(-dt / 45));
  seen.drawnAt = now;
}

/** The ice behind the stone, polished white where it was brushed. */
function polish(ctx: CanvasRenderingContext2D, x: number, y: number, v: CurlView, warm: number, waiting = 0): void {
  const near = nearOf(v);
  // The stone he never threw: the ice swept ready for it.
  const way = waiting ? [] : seen.way.filter((p) => p.y > y);
  const pts = [...(way[0] && way[0].y > near - 200 ? [] : [{ x: way[0]?.x ?? x, y: near, w: 0.5 }]), ...way.map((p) => ({ ...p, y: Math.min(near, p.y) })), { x, y, w: way.at(-1)?.w ?? 0.5 }];
  if (pts.length < 2) return;
  const top = curlProject(x, y, v).sy;
  const bottom = CURLING_H_V5 + 60;
  if (bottom - top < 4) return;
  const warmth = `${Math.round(lerp(238, 255, warm))},${Math.round(lerp(250, 240, warm))},${Math.round(lerp(255, 196, warm))}`;
  for (const [half, a] of [[21, 0.08], [19, 0.1], [17, 0.13], [15, 0.16], [13, 0.2], [11, 0.24], [8.5, 0.28], [6, 0.28]] as const) {
    const g = ctx.createLinearGradient(0, top, 0, bottom);
    const n = 8;
    for (let i = 0; i <= n; i++) {
      const sy = lerp(top, bottom, i / n);
      const at = v.camY! - v.hf! / Math.max(1, sy - v.horizon);
      let w = 0.4;
      for (const p of pts) if (p.y >= at) w = p.w;
      g.addColorStop(i / n, `rgba(${warmth},${(a * (0.42 + 0.58 * w) * (waiting || 1)).toFixed(3)})`);
    }
    ctx.fillStyle = g;
    quad(ctx, [...pts.map((p) => up(p.x - half, p.y, 0, v)), ...[...pts].reverse().map((p) => up(p.x + half, p.y, 0, v))]);
    ctx.fill();
  }
}

/* ------------------------------------ the hero ------------------------------------ */

/** One of the hero's pictures, its stone's place put at a point on the ice. `ref` is the camera it was rendered by. */
function heroAt(ctx: CanvasRenderingContext2D, name: "slide" | "release" | "sweepR", x: number, y: number, v: CurlView, alpha = 1): void {
  const img = pic(name);
  if (!img || alpha <= 0.01 || y > nearOf(v) + 200) return;
  const pose = name === "sweepR" ? CURL_CAM_SWEEP : CURL_CAM_RELEASE;
  const ref = (heroRefs[name] ??= curlProject(0, HOG_NEAR, viewOf(pose, "throw", { swing: 1, ease: 0, z: 0 })));
  const p = curlProject(x, y, v);
  const k = p.k / ref.k;
  const [px, py, w, h] = CURL_HALL_PLACE[name];
  plate(ctx, img, [p.sx + (px - ref.sx) * k, p.sy + (py - ref.sy) * k, w * k, h * k], alpha);
}
const heroRefs: Partial<Record<string, { sx: number; sy: number; k: number }>> = {};
/** When the sweeper steps in beside the stone, and when the thrower has fallen away behind it (ticks after the release). */
const SWEEPER = [10, 54] as const;
const THROWER = [6, 40] as const;

/* ------------------------------------ the frame ------------------------------------ */

export interface CurlHallFrame {
  s: CurlingState;
  aim: CurlAim | null;
  end: RoundEndMoment | null;
  /** How long ago the run ended (ms). */
  endMs: number;
  v: CurlView;
  /** The way the running stone has come (and how hard it was brushed), and where the broom is across it (cm). */
  way: readonly { x: number; y: number; w: number }[];
  broom: number;
  now: number;
}
/** What the frame is painted with: the hall and its sheet (the Neon Rink has its own), and a skinned stone (null: the hall's own). */
export interface CurlHallPaint {
  world: (ctx: CanvasRenderingContext2D, v: CurlView) => void;
  body: ((ctx: CanvasRenderingContext2D, x: number, y: number, mine: boolean, i: number, v: CurlView) => void) | null;
}

/** Once a drawn frame, before it is painted: its camera and how far the finish has run. */
export function curlHallFrame(s: CurlingState, aim: CurlAim | null, now: number, end: RoundEndMoment | null): CurlHallFrame {
  if (!s.over || s.seed !== seen.seed || s.tick < seen.tick) seen.endAt = 0;
  else if (!seen.endAt) seen.endAt = now;
  const endMs = !s.over ? 0 : end?.still || reducedMotion() ? 1e6 : now - seen.endAt;
  const v = curlHallView(s, aim, endMs, end?.outcome.result === "loss");
  note(s, aim, v, now);
  return { s, aim, end, endMs, v, way: seen.way, broom: seen.broom, now };
}

/** The stone in the hero's hands, or null with none there or with him still behind the camera (curlRev 9's flight back to him). */
export function curlHeldSeen(s: CurlingState, aim: CurlAim | null, v: CurlView): { x: number; y: number } | null {
  if (s.over || !aim || v.shot !== "throw" || (s.phase !== CURL_SLIDE && (s.phase !== CURL_AIM || s.rev >= 9))) return null;
  const at = curlHeldAt(s, aim);
  return s.rev >= 9 && v.camY! - at.y < 170 ? null : at;
}
/** The level's share of the way your stone would go, as far as the aim shows it (curlRev 9). */
export function curlGuideWay(s: CurlingState, aim: CurlAim): readonly { x: number; y: number }[] | null {
  const look = aim.guide?.look;
  const way = look && s.phase === CURL_AIM ? curlAimShown(look.path, aim.aids9!.path) : null;
  if (!way?.length || s.rev < 10) return way;
  // curlRev 10: the waiting stone is drawn on the rail, past where the throw's bend begins, so the way is led out of it: all the
  // way over at the rail and nothing by halfway up the sheet, long before any stone it could meet.
  const from = way[0]!;
  const off = (aim.startX ?? 0) - from.x;
  return way.map((p) => {
    const t = Math.max(0, 1 - (from.y - p.y) / (from.y / 2));
    return { x: p.x + off * t * t, y: p.y };
  });
}

/** One frame of the world (2D), from the aim to the settled finish. */
export function paintCurlHallFrame(ctx: CanvasRenderingContext2D, frame: CurlHallFrame, paint: CurlHallPaint): void {
  const { s, aim, end, endMs, v, now } = frame;
  const { body } = paint;
  paint.world(ctx, v);
  const startX = aim?.startX ?? 0;
  const on = s.over ? curlEndView(s) : null;
  const loss = end?.outcome.result === "loss";
  const dusk = loss ? smooth(0, 900, endMs) : 0;
  // What the ice carries.
  const nine = s.rev >= 9;
  if (nine && !s.over && (s.phase === CURL_AIM || s.phase === CURL_SLIDE || s.phase === CURL_TRAVEL)) paintFrost(ctx, s, Math.min(curlStonesFor(s.rev) - 1, s.thrown - (s.phase === CURL_TRAVEL ? 1 : 0)), v);
  // curlRev 9: the red's plan shows in its own turn alone, so the one line on the ice while you aim is yours.
  if (nine) {
    if (aim?.guide && aim.aids9 && !s.over && (s.phase === CURL_AIM || s.phase === CURL_TRAVEL)) paintGuideIce(ctx, s, aim.guide, curlGuideWay(s, aim), v, now);
  } else if (s.phase === CURL_AIM || s.phase === CURL_SLIDE) redRibbon(ctx, curlRedIntent(s), v, 1);
  else if (s.phase === CURL_TRAVEL && s.travelTicks < 40) redRibbon(ctx, curlRedIntent(s), v, 1 - s.travelTicks / 40);
  if (s.phase === CURL_OPP_SHOW) redRibbon(ctx, curlRedPath(s), v, 1, Math.min(1, ((s.redShow ?? 0) + 1) / 30));
  if (aim && s.phase === CURL_AIM) {
    if (!nine && aim.path && v.shot === "aim") ownPath(ctx, aim.path, v);
    if (!nine) target(ctx, aim.broomX, aim.broomY, v);
    if (v.shot === "aim") rail(ctx, startX, v);
  }
  const running = s.phase === CURL_TRAVEL && s.active >= 0 && s.team[s.active] === TEAM_MINE && s.live[s.active] ? s.active : on === "throw" ? lastOf(s) : -1;
  const held = curlHeldSeen(s, aim, v);
  const wait = on === "aim" ? { x: startX, y: HOG_NEAR - CURL_RAIL_Z * 100 } : null;
  const t = running >= 0 && !s.over ? s.travelTicks : 1e6;
  const run = running >= 0 ? { x: s.x[running]! / CU, y: s.y[running]! / CU } : null;
  if (held || (run && s.travelTicks < 60 && !s.over)) hogLight(ctx, v);
  if (run) polish(ctx, run.x, run.y, v, dusk);
  if (wait && v.shot === "throw") {
    polish(ctx, wait.x, wait.y, v, dusk, smooth(200, LOWER_MS, endMs));
    const p = curlProject(wait.x, wait.y - 56, v);
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 46 * p.k);
    g.addColorStop(0, "rgba(240,250,255,0.75)");
    g.addColorStop(1, "rgba(240,250,255,0)");
    ctx.save();
    ctx.globalAlpha = smooth(200, LOWER_MS, endMs);
    ctx.translate(p.sx, p.sy);
    ctx.scale(1, flatAt(wait.y, v));
    ctx.fillStyle = g;
    ctx.fillRect(-46 * p.k, -46 * p.k, 92 * p.k, 92 * p.k);
    ctx.restore();
  }
  if (end?.outcome.result === "win") winIce(ctx, v, endMs, run);
  // The stones and the hero, far to near.
  const items: { y: number; draw: () => void }[] = [];
  const put = (x: number, y: number, mine: boolean, turn: number, i: number) => items.push({ y, draw: () => (body ? body(ctx, x, y, mine, i, v) : stone(ctx, x, y, !mine, turn, v)) });
  for (let i = 0; i < s.x.length; i++) if (s.live[i]) put(s.x[i]! / CU, s.y[i]! / CU, s.team[i] === TEAM_MINE, curlStoneTurn(s, i), i);
  const next = s.theirs + s.thrown;
  if (aim && s.phase === CURL_AIM && v.shot === "aim" && !s.over) put(startX, HOG_NEAR - CURL_RAIL_Z * 100, true, curlNextTurn(s, aim, now, null), next);
  // curlRev 9: the ghost of your next stone, where it is asked to stop.
  if (nine && aim?.guide && s.phase === CURL_AIM && !s.over) items.push({ y: aim.guide.ghost.y, draw: () => stone(ctx, aim.guide!.ghost.x, aim.guide!.ghost.y, false, STRAIGHT, v, 0.72) });
  if (held) {
    // Held out in front of him: his far hand is on it, so he is drawn over it.
    put(held.x, held.y, true, curlNextTurn(s, aim, now, curlSlid(held.y)), next);
    items.push({ y: held.y + 1, draw: () => heroAt(ctx, "slide", held.x, held.y, v) });
  }
  if (wait) {
    put(wait.x, wait.y, true, curlNextTurn(s, aim, now, 0), next);
    if (v.shot === "throw") items.push({ y: wait.y - 40, draw: () => heroAt(ctx, "sweepR", wait.x, wait.y, v, smooth(120, LOWER_MS, endMs)) });
  }
  if (run && v.shot === "throw") {
    if (t < THROWER[1]) items.push({ y: run.y + 1, draw: () => heroAt(ctx, "release", run.x, run.y + t * t * 0.11, v, 1 - smooth(THROWER[0], THROWER[1], t)) });
    if (t > SWEEPER[0]) {
      const come = 1 - smooth(SWEEPER[0], SWEEPER[1], t);
      const sweep = s.over && !loss ? curlFinishSweep(run, endMs) : run;
      const x = sweep.x + 250 * come + (come > 0 ? 0 : seen.broom);
      items.push({ y: sweep.y - 40, draw: () => {
        const b = curlProject(x, sweep.y - 56, v);
        const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 52 * b.k);
        const a = (1 - come) * (0.42 + 0.5 * clamp01(s.sweep / 100));
        g.addColorStop(0, `rgba(242,251,255,${a.toFixed(3)})`);
        g.addColorStop(1, "rgba(242,251,255,0)");
        ctx.save();
        ctx.translate(curlProject(sweep.x, sweep.y - 56, v).sx, b.sy);
        ctx.scale(1, flatAt(sweep.y - 56, v));
        ctx.fillStyle = g;
        ctx.fillRect(-52 * b.k, -52 * b.k, 104 * b.k, 104 * b.k);
        ctx.restore();
        heroAt(ctx, "sweepR", x, sweep.y, v);
      } });
    }
  }
  items.sort((a, b) => a.y - b.y);
  for (const it of items) it.draw();
  if (end?.outcome.result === "win") winLight(ctx, v, endMs);
  if (dusk > 0) duskOver(ctx, v, dusk, wait ?? run);
}

/* ------------------------------------ the finish ------------------------------------ */

/** The win on the ice: rings of light run out over the house from the button. */
function winIce(ctx: CanvasRenderingContext2D, v: CurlView, t: number, run: { x: number; y: number } | null): void {
  const on = smooth(80, 420, t);
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  const c = curlProject(0, 0, v);
  const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 230 * c.k);
  const a = on * lerp(0.55, 0.26, smooth(1100, 2600, t));
  g.addColorStop(0, `rgba(255,226,160,${a.toFixed(3)})`);
  g.addColorStop(0.45, `rgba(150,220,255,${(a * 0.45).toFixed(3)})`);
  g.addColorStop(1, "rgba(120,210,255,0)");
  ctx.save();
  ctx.translate(c.sx, c.sy);
  ctx.scale(1, flatAt(0, v));
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(0, 0, 230 * c.k, 0, TAU);
  ctx.fill();
  ctx.restore();
  for (const [late, soft] of [[0, 1], [320, 0.45]] as const) {
    const k = clamp01((t - 200 - late) / 1900);
    if (k <= 0 || k >= 1) continue;
    const r = 40 + 330 * (1 - (1 - k) ** 2);
    const f = soft * (1 - k) ** 1.2;
    for (const [w, al] of [[13, 0.16], [5, 0.32], [1.6, 0.6]] as const) {
      ctx.strokeStyle = `rgba(92,214,255,${(al * f).toFixed(3)})`;
      ctx.lineWidth = Math.max(0.8, w * c.k);
      ctx.beginPath();
      disc(ctx, 0, 0, r, v);
      ctx.stroke();
    }
  }
  ctx.restore();
  // The way the last stone came, three threads of white light.
  if (run) {
    const way = [...seen.way.filter((p) => p.y > run.y), run];
    const al = smooth(150, 500, t) * lerp(0.95, 0.4, smooth(1200, 2600, t));
    ctx.save();
    ctx.lineWidth = 1.5;
    for (const e of [-7, 0, 7]) {
      ctx.strokeStyle = `rgba(255,255,255,${(al * (e ? 0.75 : 1)).toFixed(3)})`;
      ctx.beginPath();
      way.forEach((p, i) => {
        const q = up(p.x + e * Math.min(1, (p.y - run.y) / 120), Math.min(nearOf(v), p.y), 0, v);
        if (i) ctx.lineTo(q.x, q.y);
        else ctx.moveTo(q.x, q.y);
      });
      ctx.stroke();
    }
    ctx.restore();
  }
}

/** The floods over the crowd, all turned on the button. */
const LAMPS = [
  [0.28, 0],
  [0.38, 1],
  [0.47, 1],
  [0.58, 0],
  [0.69, 0],
  [0.87, 0],
] as const;

function winLight(ctx: CanvasRenderingContext2D, v: CurlView, t: number): void {
  const a = smooth(0, 260, t) * lerp(1, 0.14, smooth(900, 2300, t));
  const c = curlProject(0, 0, v);
  const far = curlProject(0, END_Y, v).sy;
  // Hung over the crowd, wherever this camera has it.
  const y = Math.max(30, Math.min(78, far - 200));
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  for (const [k, cool] of LAMPS) {
    const x = k * CURLING_W;
    const rgb = cool ? "96,204,255" : "255,206,120";
    const foot = c.sx + (x - c.sx) * 0.34;
    const deep = c.sy - 4;
    const g = ctx.createLinearGradient(0, y, 0, deep);
    g.addColorStop(0, `rgba(${rgb},${(0.36 * a).toFixed(3)})`);
    g.addColorStop(0.6, `rgba(${rgb},${(0.17 * a).toFixed(3)})`);
    g.addColorStop(1, `rgba(${rgb},0)`);
    ctx.fillStyle = g;
    quad(ctx, [{ x: x - 6, y }, { x: x + 6, y }, { x: foot + 30, y: deep }, { x: foot - 30, y: deep }]);
    ctx.fill();
    const h = ctx.createRadialGradient(x, y, 0, x, y, 46);
    h.addColorStop(0, `rgba(255,250,232,${a.toFixed(3)})`);
    h.addColorStop(0.16, `rgba(${rgb},${(0.6 * a).toFixed(3)})`);
    h.addColorStop(1, `rgba(${rgb},0)`);
    ctx.fillStyle = h;
    ctx.fillRect(x - 46, y - 46, 92, 92);
    ctx.fillStyle = `rgba(255,248,226,${(0.85 * a).toFixed(3)})`;
    ctx.beginPath();
    ctx.ellipse(x, y, 22, 1.2, -0.08, 0, TAU);
    ctx.fill();
  }
  // The boards catch it.
  ctx.strokeStyle = `rgba(226,244,255,${(0.75 * a).toFixed(3)})`;
  ctx.lineWidth = 1.6;
  for (const s of [-1, 1]) {
    const p = up(s * SHEET_HALF_W, END_Y, BOARD_H, v);
    const q = up(s * SHEET_HALF_W, Math.min(nearOf(v), HOUSE_R), BOARD_H, v);
    ctx.beginPath();
    ctx.moveTo(p.x, p.y);
    ctx.lineTo(q.x, q.y);
    ctx.stroke();
  }
  ctx.restore();
}

/** A loss: the hall's lights go down round the hero, one soft pool left on the ice where he stands. */
function duskOver(ctx: CanvasRenderingContext2D, v: CurlView, k: number, at: { x: number; y: number } | null): void {
  const p = at ? curlProject(at.x + 24, at.y, v) : curlProject(0, 0, v);
  const x = p.sx;
  const y = at ? Math.max(p.sy, 330) : p.sy;
  const g = ctx.createRadialGradient(x, y, 60, x, y, 330);
  g.addColorStop(0, "rgba(14,20,48,0)");
  g.addColorStop(0.42, `rgba(14,20,48,${(0.3 * k).toFixed(3)})`);
  g.addColorStop(1, `rgba(14,20,48,${(0.68 * k).toFixed(3)})`);
  ctx.fillStyle = g;
  ctx.fillRect(-400, -400, CURLING_W + 800, v.h + 800);
}

/* ------------------------------------ the hanging screen ------------------------------------ */

/** The push's power, live while he pushes and as he slides out: the signed bar, upright at the picture's edge. */
export const CURL_METER_V7 = { x: 360, y: 232, w: 13, h: 330 };
export function drawCurlPower(ctx: CanvasRenderingContext2D, weight: number, zone: { lo: number; hi: number; tee: number } | null): void {
  const m = CURL_METER_V7;
  const at = (w: number) => curlMeterY(w, m);
  ctx.save();
  ctx.fillStyle = "#101b40"; // design-lint-ignore: game art (the power bar)
  ctx.strokeStyle = "rgba(190,212,250,0.55)";
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.roundRect(m.x - 3, m.y - 3, m.w + 6, m.h + 6, m.w / 2 + 3);
  ctx.fill();
  ctx.stroke();
  if (zone) {
    // The pushes that stop in the house, a small house at the tee's own.
    const top = at(zone.hi);
    ctx.fillStyle = "rgba(127,198,238,0.5)";
    ctx.fillRect(m.x, top, m.w, Math.max(5, at(zone.lo) - top));
  }
  const y = at(weight);
  const g = ctx.createLinearGradient(m.x, 0, m.x + m.w, 0);
  g.addColorStop(0, "#f39a10"); // design-lint-ignore: game art (the power bar)
  g.addColorStop(0.45, "#ffd566"); // design-lint-ignore: game art (the power bar)
  g.addColorStop(1, "#ee9408"); // design-lint-ignore: game art (the power bar)
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(m.x, m.y, m.w, m.h, m.w / 2);
  ctx.clip();
  ctx.fillStyle = g;
  ctx.fillRect(m.x, y, m.w, m.y + m.h - y);
  ctx.restore();
  if (zone) {
    const tee = at(zone.tee);
    for (const [r, c] of [[9.5, "#1d5fd6"], [6.4, "#f4fafe"], [3.6, "#e0243a"]] as const) { // design-lint-ignore: game art (the house)
      ctx.fillStyle = c;
      ctx.beginPath();
      ctx.arc(m.x - 15, tee, r, 0, TAU);
      ctx.fill();
    }
  }
  ctx.fillStyle = "#ffffff";
  ctx.beginPath();
  ctx.roundRect(m.x - 3, y - 2, m.w + 6, 4, 2);
  ctx.fill();
  ctx.restore();
}

/** The house from above on the arena's own screen, the red due drawn on it, and the end's stones in order along its foot. */
export function drawCurlScreen(ctx: CanvasRenderingContext2D, s: CurlingState, aim: CurlAim | null, end: RoundEndMoment | null, endMs: number): void {
  const i = CURL_INSET_V7;
  const cx = i.x + i.w / 2;
  const cy = i.y + i.h / 2;
  const X = (x: number) => cx + x * i.scale;
  const Y = (y: number) => cy + y * i.scale;
  ctx.save();
  ctx.strokeStyle = "#5d6f9c"; // design-lint-ignore: game art (the screen)
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  for (const x of [i.x + 8, i.x + i.w - 8]) {
    ctx.moveTo(x, -20);
    ctx.lineTo(x, i.y);
  }
  ctx.stroke();
  ctx.fillStyle = "#ffc24a"; // design-lint-ignore: game art (the screen)
  ctx.fillRect(i.x - 2, i.y - 1, i.w + 6, i.h + 6);
  ctx.fillStyle = "#18244c"; // design-lint-ignore: game art (the screen)
  ctx.fillRect(i.x - 4, i.y - 4, i.w + 7, i.h + 7);
  ctx.beginPath();
  ctx.rect(i.x, i.y, i.w, i.h);
  ctx.clip();
  ctx.fillStyle = "#e6f2fb"; // design-lint-ignore: game art (the screen)
  ctx.fillRect(i.x, i.y, i.w, i.h);
  for (const [r, c] of [
    [HOUSE_R, "#1d5fd6"], // design-lint-ignore: game art (the house)
    [EIGHT_FOOT_R, "#f4fafe"], // design-lint-ignore: game art (the house)
    [FOUR_FOOT_R, "#e0243a"], // design-lint-ignore: game art (the house)
    [BUTTON_R, "#f4fafe"], // design-lint-ignore: game art (the house)
  ] as const) {
    ctx.fillStyle = c;
    ctx.beginPath();
    ctx.arc(cx, cy, r * i.scale, 0, TAU);
    ctx.fill();
  }
  ctx.strokeStyle = "rgba(20,40,80,.5)";
  ctx.lineWidth = 0.6;
  ctx.beginPath();
  ctx.moveTo(i.x, cy);
  ctx.lineTo(i.x + i.w, cy);
  ctx.moveTo(cx, i.y);
  ctx.lineTo(cx, i.y + i.h);
  ctx.stroke();
  const red = s.over ? null : s.phase === CURL_OPP_SHOW ? curlRedPath(s) : s.phase === CURL_AIM || s.phase === CURL_SLIDE ? curlRedIntent(s) : null;
  if (red && red.length > 1) {
    ctx.strokeStyle = "#ff2338"; // design-lint-ignore: game art (the screen)
    ctx.lineCap = "round";
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    red.forEach((p, k) => (k ? ctx.lineTo(X(p.x), Y(p.y)) : ctx.moveTo(X(p.x), Y(p.y))));
    ctx.stroke();
    const e = red.at(-1)!;
    ctx.fillStyle = "rgba(255,255,255,0.6)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(X(e.x), Y(e.y), 4.6, 0, TAU);
    ctx.fill();
    ctx.stroke();
  }
  const last = lastOf(s);
  const lit = end?.outcome.result === "loss" && s.thrown > 0 && curlEndView(s) === "throw";
  for (let k = 0; k < s.x.length; k++) {
    if (!s.live[k]) continue;
    const x = X(s.x[k]! / CU);
    const y = Y(s.y[k]! / CU);
    if (y > i.y + i.h + 6) continue;
    ctx.fillStyle = "#3a4150"; // design-lint-ignore: game art (the screen)
    ctx.beginPath();
    ctx.arc(x, y, 4.6, 0, TAU);
    ctx.fill();
    ctx.fillStyle = s.team[k] === TEAM_MINE ? "#ffb21c" : "#f0203a"; // design-lint-ignore: game art (the screen)
    ctx.beginPath();
    ctx.arc(x, y, 3.4, 0, TAU);
    ctx.fill();
  }
  if (aim && !s.over && s.phase === CURL_AIM) {
    ctx.strokeStyle = "#ffbe32"; // design-lint-ignore: game art (the target)
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(X(aim.guide?.ghost.x ?? aim.broomX), Y(aim.guide?.ghost.y ?? aim.broomY), 5.4, 0, TAU);
    ctx.stroke();
  }
  const dusk = end?.outcome.result === "loss" ? smooth(0, 900, endMs) : 0;
  if (dusk > 0) {
    ctx.fillStyle = `rgba(14,20,48,${(0.5 * dusk).toFixed(3)})`;
    ctx.fillRect(i.x, i.y, i.w, i.h);
    if (lit && s.live[last]) {
      // Where the last one stopped.
      ctx.globalAlpha = dusk;
      ctx.fillStyle = "#ffd21c"; // design-lint-ignore: game art (the screen)
      ctx.beginPath();
      ctx.arc(X(s.x[last]! / CU), Math.min(i.y + i.h - 5, Y(s.y[last]! / CU)), 4.8, 0, TAU);
      ctx.fill();
    }
  }
  ctx.restore();
  // The end's stones in the order they are thrown: yours gold, the red team's where they come in; a thrown one is dark.
  const plan = s.redPlan ?? [];
  const row: { mine: boolean; done: boolean }[] = [];
  let r = 0;
  for (let k = 1; k <= curlStonesFor(s.rev); k++) {
    row.push({ mine: true, done: s.thrown >= k });
    while (r < plan.length && plan[r]![1] === k) {
      row.push({ mine: false, done: (s.redNext ?? 0) > r });
      r++;
    }
  }
  const step = i.w / row.length;
  row.forEach((q, k) => {
    const x = i.x + step * (k + 0.5);
    const y = i.y + i.h + 13;
    ctx.fillStyle = "rgba(8,16,44,0.85)";
    ctx.beginPath();
    ctx.arc(x, y, 3.7, 0, TAU);
    ctx.fill();
    ctx.fillStyle = q.done ? "#47557c" : q.mine ? "#ffb21c" : "#f0203a"; // design-lint-ignore: game art (the screen)
    ctx.beginPath();
    ctx.arc(x, y, q.done ? 1.7 : 2.7, 0, TAU);
    ctx.fill();
  });
}

