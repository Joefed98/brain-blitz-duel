/**
 * Home Run's 3D layout (homerunRev 7, comebacks build 2; display only, never read by the sim). Pure arithmetic with no
 * three.js import: where the 3D view (homerun3d.ts) stands every piece of the night park for a state, and its camera.
 * three-homerun-check projects these numbers to prove the bounds rule (CLAUDE.md rule 3).
 *
 * Scene units are metres in the signed gallery's frame (docs/mockups/retired-return-dec-2026/source/games/homerun.js):
 * x toward first base, y up, −z toward centre field, the plate at the origin. The sim's field is in feet (x toward
 * first base, z toward centre field) and its pitch in world px through the 2D camera (homerun.renderer.ts HR_CAM): a
 * pitch is placed on the 2D camera's ray through its world px at its distance from the plate (hr7PitchFeet), so at the
 * plate the ball and the strike zone are the sim's own sizes to each other (the ball's edge touching the zone is a
 * strike, as drawn). Fielders, gaps, the fences and the batted ball use the sim's spray (tenths of a degree, + to left
 * field) and feet, so a lit gap is exactly the spray the sim lights.
 */
import {
  HOMERUN_REV_4,
  HOMERUN_SWING_TICKS,
  HOMERUN_WINDUP_TICKS,
  HOMERUN_ZONE_X0,
  HOMERUN_ZONE_X1,
  HOMERUN_ZONE_Y0,
  HOMERUN_ZONE_Y1,
  homerunBallAt,
  type HomerunPitch,
  type HomerunState,
} from "@/lib/arcade/homerun";
import {
  HR5_CHOICE,
  HR5_FOUL,
  HR5_GROUND_Q,
  HR5_HOMER,
  HR5_OUT_CAUGHT,
  HR5_PLAN_PITCHES,
  HR5_SINGLE,
  HR5_WHIFF,
  HR7_BALL_R,
  HR7_BALL_R0,
  HR_LEVEL_SETTINGS,
  hr5BasesBefore,
  hr5Fence,
  hr5Moves,
  homerunInningsPlan,
  type Hr5Hit,
  type Hr5Inn,
  type Hr5Pitch,
} from "@/lib/arcade/homerunInnings";
import { HR_CAM, hr7GapRuns, hr7PitchFeet } from "@/lib/arcade/homerun.renderer";
import { cameraMatrices, type CameraMatrices, type Vec3 } from "@/lib/three/projection";

/** A foot in metres. */
export const FT = 0.3048;
/** Field feet (x toward first base, y up, z toward centre field) → scene metres. */
export const hr3d = (x: number, y: number, z: number): [number, number, number] => [
  x * FT,
  y * FT,
  -z * FT,
];
/** A spray (tenths of a degree, + to left field) and a distance (feet) → scene metres on the ground. */
export function hr3dSpray(spray: number, feet: number, y = 0): [number, number, number] {
  const a = ((spray / 10) * Math.PI) / 180;
  return hr3d(-Math.sin(a) * feet, y, Math.cos(a) * feet);
}

/** The pitch's ball radius in world px at flight share u (the renderer's hr7PitchR). */
const pitchR = (u: number): number => HR7_BALL_R0 + (HR7_BALL_R - HR7_BALL_R0) * u * u;

/** The strike zone on the plate's plane (scene metres): the sim's zone px through the 2D camera at the plate. */
export function hr3dZone(): { x0: number; x1: number; y0: number; y1: number } {
  const a = hr7PitchFeet(HOMERUN_ZONE_X0, HOMERUN_ZONE_Y1, 1);
  const b = hr7PitchFeet(HOMERUN_ZONE_X1, HOMERUN_ZONE_Y0, 1);
  return { x0: a[0] * FT, x1: b[0] * FT, y0: a[1] * FT, y1: b[1] * FT };
}

/** A pitch's ball (scene metres, radius metres) at tick t, or null outside its flight. */
export function hr3dPitchBall(
  p: HomerunPitch,
  t: number,
): { x: number; y: number; z: number; r: number; u: number } | null {
  // Past the plate the 2D ball runs on down its row and grows; in depth it holds where it crossed the zone (the catcher's).
  const raw0 = homerunBallAt(p, t, HOMERUN_REV_4);
  if (!raw0) return null;
  const raw = raw0.u > 1 ? (homerunBallAt(p, p.arrive, HOMERUN_REV_4) ?? raw0) : raw0;
  const f = hr7PitchFeet(raw.x, raw.y, raw.u);
  const d = f[2] + HR_CAM.CAM_BACK;
  const [x, y, z] = hr3d(f[0], f[1], f[2]);
  return { x, y, z, r: ((pitchR(Math.min(1, raw.u)) * d) / HR_CAM.F) * FT, u: raw.u };
}

const v5Pitch = (p: Hr5Pitch, release: number): HomerunPitch => ({
  kind: p.kind,
  release,
  arrive: release + p.flight,
  plateX: p.plateX,
  plateY: p.plateY,
  breakX: p.breakX,
  breakY: p.breakY,
  mph: p.mph,
});

/** A batted ball's flight time (ticks; the 2D renderer's). */
export const hr3dFlightTicks = (hit: Hr5Hit): number =>
  hit.out === HR5_FOUL ? 46 : 40 + Math.round(hit.feet / 9);

/** Where a batted ball comes down (feet): the stands for a home run, the grass otherwise, the foul side for a foul. */
function landingFeet(hit: Hr5Hit): { spray: number; feet: number; y: number } {
  if (hit.out === HR5_FOUL)
    return { spray: hit.spray < 0 ? -560 : 560, feet: Math.max(60, hit.feet), y: 0 };
  if (hit.out === HR5_HOMER) {
    const fence = hr5Fence(hit.spray);
    const feet = Math.max(hit.feet, fence + 22);
    return { spray: hit.spray, feet, y: 10 + (feet - fence) * 0.55 };
  }
  return { spray: hit.spray, feet: Math.max(20, hit.feet), y: 0 };
}

/** A batted ball k ticks after contact (scene metres), from the plate to its landing, its arc by distance. */
export function hr3dBatted(
  hit: Hr5Hit,
  contact: Vec3,
  k: number,
): { x: number; y: number; z: number; u: number } {
  const dur = hr3dFlightTicks(hit);
  const u = Math.min(1, Math.max(0, k / dur));
  const land = landingFeet(hit);
  const end = hr3dSpray(land.spray, land.feet, land.y);
  const ground = hit.q < HR5_GROUND_Q;
  const peak = (ground ? 2 : 22 + Math.min(150, hit.feet * 0.3)) * FT;
  const e = 1 - (1 - u) * (1 - u);
  return {
    x: contact[0] + (end[0] - contact[0]) * e,
    y: contact[1] + (end[1] - contact[1]) * e + peak * Math.sin(Math.PI * u),
    z: contact[2] + (end[2] - contact[2]) * e,
    u,
  };
}

/** Base path points (feet: x toward first, z out): home, first, second, third, home (the 2D renderer's). */
const BASE_FEET: readonly [number, number][] = [
  [0, 0],
  [63.6, 63.6],
  [0, 127.3],
  [-63.6, 63.6],
  [0, 0],
];
export function hr3dBasePath(s: number): [number, number, number] {
  const i = Math.max(0, Math.min(3, Math.floor(s)));
  const t = Math.max(0, Math.min(1, s - i));
  const a = BASE_FEET[i]!;
  const b = BASE_FEET[i + 1]!;
  return hr3d(a[0] + (b[0] - a[0]) * t, 0, a[1] + (b[1] - a[1]) * t);
}

export interface Hr3dLayout {
  inn: Hr5Inn;
  /** The pitch in the air (scene metres, radius) and its wake (the last 8 ticks), its kind. */
  ball: { x: number; y: number; z: number; r: number; u: number } | null;
  wake: { x: number; y: number; z: number; r: number }[];
  kind: number;
  /** Easy's timing ring round the ball (its radius in metres), or 0. */
  ring: number;
  zone: { x0: number; x1: number; y0: number; y1: number; live: boolean };
  /** The fielders (scene metres, facing the plate) and the one making a catch. */
  fielders: { x: number; z: number; catching: boolean; deep: boolean }[];
  /** The lit gaps (spray runs) and the one the last ball went into. */
  gaps: [number, number][];
  hot: number | null;
  /** The bags taken and the runners (scene metres; running or on a bag). */
  bases: number;
  runners: { x: number; z: number; run: boolean }[];
  /** The pitcher's phase: 0 set, 0…1 the wind-up, 1…2 the follow-through. */
  pitcher: number;
  /** The batter's swing: ticks since it started (null: stance), and whether a pitch is on its way (he loads). */
  swing: number | null;
  loaded: boolean;
  /** The batted ball (scene metres), its trail, the contact flash (0…1) and where it came down. */
  batted: { x: number; y: number; z: number } | null;
  trail: [number, number, number][];
  flash: number;
  landing: { x: number; z: number; homer: boolean } | null;
  /** The finish: over, won, a home run in it (fireworks), ticks since. */
  over: boolean;
  win: boolean;
  fireworks: number | null;
  /** How far the camera has gone to follow a hit (0…1), and the ball it follows. */
  follow: number;
  /** The finish's lift to the fireworks over the stands (0…1). */
  lift: number;
}

const ease = (t: number) => t * t * (3 - 2 * t);
const clamp01 = (t: number) => Math.max(0, Math.min(1, t));

export function hr3dLayout(state: Readonly<HomerunState>): Hr3dLayout | null {
  const inn = state.inn;
  if (!inn) return null;
  const plan = homerunInningsPlan(state.seed, inn.level);
  const L = HR_LEVEL_SETTINGS[inn.level];
  const tick = state.tick;
  const last = inn.hits[inn.hits.length - 1];
  const since = last ? tick - last.at : 1e9;
  const over = inn.endAt > 0;
  const idx = Math.min(inn.i, HR5_PLAN_PITCHES - 1);
  const cur = !over ? plan.pitches[inn.i] : undefined;

  // The pitch in the air and its wake.
  let ball: Hr3dLayout["ball"] = null;
  const wake: Hr3dLayout["wake"] = [];
  let ring = 0;
  if (cur) {
    const p = v5Pitch(cur, inn.release);
    ball = hr3dPitchBall(p, tick);
    if (ball) {
      for (let j = 8; j >= 1; j--) {
        const w = hr3dPitchBall(p, Math.max(p.release, tick - j));
        if (w) wake.push({ x: w.x, y: w.y, z: w.z, r: w.r * (1 - j / 10) });
      }
      if (L.ring && ball.u > 0.15)
        ring =
          ball.r + ((4 + 22 * (1 - ball.u)) * (ball.z / -FT + HR_CAM.CAM_BACK) * FT) / HR_CAM.F;
    }
  }
  const zone = { ...hr3dZone(), live: !!cur && tick >= inn.release - 12 };

  // Fielders: last pitch's places while its ball is out, then they shift to this batter's places (the 2D renderer's walk).
  const now = plan.fielders[inn.b ?? idx]!;
  const before = last ? plan.fielders[last.fb ?? last.i]! : now;
  const walk = !last ? 1 : clamp01((since - 70) / 50);
  const catcher =
    last && (last.out === HR5_OUT_CAUGHT || last.out === HR5_CHOICE) && since < 120 ? last.c : -1;
  const fielders = now.map((f, i) => {
    const b = before[i]!;
    let spray = b.spray + (f.spray - b.spray) * walk;
    let feet = b.feet + (f.feet - b.feet) * walk;
    if (i === catcher && last && last.out === HR5_OUT_CAUGHT) {
      const u = Math.min(1, since / (40 + last.feet / 9));
      spray += (last.spray - spray) * u;
      feet += (Math.max(20, last.feet) - feet) * u;
    }
    const [x, , z] = hr3dSpray(spray, feet);
    return { x, z, catching: i === catcher && since > 30, deep: f.feet > 200 };
  });
  const gaps = over ? [] : hr7GapRuns(walk >= 1 ? now : before);
  const hot = last && last.gap && since < 150 ? last.spray : null;

  // The runners: on a decided hit they run from where they were to where it sent them.
  const runT = last ? Math.min(1, since / 70) : 1;
  const prevBases = last ? hr5BasesBefore(inn, inn.hits.length - 1) : 0;
  const runners: Hr3dLayout["runners"] = [];
  if (last && runT < 1 && !over) {
    for (const m of hr5Moves(prevBases, last)) {
      if (m.to >= 4 && runT > 0.95) continue;
      const s = m.from + (m.to - m.from) * (1 - (1 - runT) * (1 - runT));
      const [x, , z] = hr3dBasePath(s);
      runners.push({ x, z, run: true });
    }
  } else {
    for (let b = 0; b < 3; b++)
      if (inn.bases & (1 << b)) {
        const [x, , z] = hr3dBasePath(b + 1);
        runners.push({ x, z, run: false });
      }
  }

  // The pitcher's wind-up and delivery.
  let pitcher = 2;
  if (cur) {
    const rel = inn.release;
    const since0 = tick - (rel - HOMERUN_WINDUP_TICKS);
    pitcher =
      since0 < 0
        ? 0
        : tick < rel
          ? since0 / HOMERUN_WINDUP_TICKS
          : Math.min(2, 1 + (tick - rel) / 40);
  }

  // The batter's swing.
  let swing: number | null = null;
  if (inn.st >= 0 && cur) swing = tick - inn.st;
  else if (last && last.st >= 0 && tick - last.st < 90) swing = tick - last.st;
  const loaded = !!cur && tick >= inn.release - 10;

  // The batted ball: from where the pitch met the plate, out to where it came down.
  let batted: Hr3dLayout["batted"] = null;
  const trail: Hr3dLayout["trail"] = [];
  let flash = 0;
  let landing: Hr3dLayout["landing"] = null;
  let follow = 0;
  if (last && !over && last.st >= 0 && last.out !== HR5_WHIFF) {
    const p = plan.pitches[last.i]!;
    const f = hr7PitchFeet(p.plateX, p.plateY, 1);
    const contact = hr3d(f[0], f[1], f[2]);
    const dur = hr3dFlightTicks(last);
    flash = since < 7 ? (1 - since / 7) * (0.4 + 0.6 * (last.q / 1000)) : 0;
    const b = hr3dBatted(last, contact, since);
    if (b.u < 1) batted = { x: b.x, y: b.y, z: b.z };
    if (since < 150) {
      for (let i = 0; i <= 18; i++) {
        const q = hr3dBatted(last, contact, (Math.min(since, dur) * i) / 18);
        trail.push([q.x, q.y, q.z]);
      }
    }
    if (b.u >= 1 && since < 150 && last.out !== HR5_OUT_CAUGHT) {
      const land = landingFeet(last);
      const [x, , z] = hr3dSpray(land.spray, land.feet);
      landing = { x, z, homer: last.out === HR5_HOMER };
    }
    // The camera follows a fair ball out and comes back for the next pitch.
    if (last.out !== HR5_FOUL && last.out >= HR5_SINGLE)
      follow = ease(clamp01(since / 18)) * (1 - ease(clamp01((since - dur - 34) / 30)));
    else if (last.out === HR5_OUT_CAUGHT || last.out === HR5_CHOICE)
      follow = ease(clamp01(since / 18)) * (1 - ease(clamp01((since - dur - 20) / 30)));
  }

  // The finish.
  const outsMax = L.outs ?? 3;
  const hitLast = !!last && last.out >= HR5_SINGLE && last.out <= HR5_HOMER;
  const win = over && (hitLast || inn.outs < outsMax);
  const homers = inn.hits.some((h) => h.out === HR5_HOMER);
  const fireworks = over && win && homers ? tick - inn.endAt : null;
  const lift = fireworks !== null ? ease(clamp01(fireworks / 40)) : 0;
  return {
    inn,
    ball,
    wake,
    kind: cur?.kind ?? 0,
    ring,
    zone,
    fielders,
    gaps,
    hot,
    bases: inn.bases,
    runners,
    pitcher,
    swing,
    loaded,
    batted,
    trail,
    flash,
    landing,
    over,
    win,
    fireworks,
    follow,
    lift,
  };
}

/** The play camera (the gallery's round 2: behind the plate, 4.3 m up, looking out over the field). */
export const HR3D_CAM = { eye: [0.7, 4.3, 8.2] as Vec3, target: [0, -3.2, -30] as Vec3, fovY: 40 };

/**
 * The camera for a layout in a view `h` world px tall (390 wide): the play camera, raised and pulled back to follow a
 * hit out (the gallery's clip), and lifted to the stands for the fireworks of a home-run win (display only).
 */
export function hr3dCamera(lay: Hr3dLayout | null, h: number): CameraMatrices {
  const k = lay?.follow ?? 0;
  const f = lay?.lift ?? 0;
  const ball = lay?.batted;
  const eye: [number, number, number] = [
    0.7 + k * 1.3 - f * 2,
    4.3 + k * 15.7 + f * 10,
    8.2 + k * 15.8 + f * 6,
  ];
  const target: [number, number, number] = [k * 3, -3.2 + k * 3.2 + f * 12, -30 - k * 22 - f * 30];
  if (ball && k > 0) {
    // Lean toward the ball as it carries (never past half way), so it stays in the frame.
    target[0] += (ball.x - target[0]) * 0.45 * k;
    target[2] += (ball.z - target[2]) * 0.25 * k;
    target[1] += Math.max(0, ball.y - 8) * 0.3 * k;
  }
  return cameraMatrices(
    { eye, target, up: [0, 1, 0], fovY: HR3D_CAM.fovY + k * 8, near: 0.3, far: 900 },
    390,
    h,
  );
}

/** How long a swing lasts (ticks), for the batter's poses. */
export const HR3D_SWING_TICKS = HOMERUN_SWING_TICKS;
