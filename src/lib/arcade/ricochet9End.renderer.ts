/**
 * Moon Climb's finishes (ricoRev 9, the December 2026 looks build; display only), on the play screen from where the run ended
 * (docs/design/signed-dec-2026/ricochet/finish).
 *
 *   win    He vaults up out of the shaft on to the red bridge, springs, fist first, across the moon, and lands standing. The
 *          blades draw back into the walls, gold runs up both walls to the bridge and the temple's lanterns rise into the sky.
 *   blade  One last leap ends on the nearest blade: a burst of steel light, he tumbles, catches the wall below, and the
 *          lanterns go out from the top down to him, each with its curl of smoke.
 *   clock  The same without the blade: he slips down the wall he holds and the lanterns go out.
 *
 * It reads the ended state and writes to nothing. Reduced motion, a replay's last frame and a still get the settled frame.
 */
import { ricochetSetback } from "@/lib/roundEnd/setbacks";
import type { RoundOutcome } from "@/lib/roundEnd/types";
import { actionGlow, actionHash, clamp01, mix, ramp } from "./actionArt";
import { actionEndNow, type ActionEnd } from "./actionEnd";
import { celebrate } from "./captain2d/celebrate.data";
import { coil } from "./captain2d/coil.data";
import { crouch } from "./captain2d/crouch.data";
import { hang } from "./captain2d/hang.data";
import { hanglow } from "./captain2d/hanglow.data";
import { victor } from "./captain2d/victor.data";
import type { CanvasSize } from "./engine";
import { moonRaceWon, type MoonRaceState } from "./moonRace";
import { disc, lin, type Ctx } from "./actionFlat.renderer";
import { MC_L, MC_R, MC_W, mcArch, mcLantern } from "./ricochet9Parts.renderer";
import { KATANA_LEN, MODE_CLING, MODE_RIDE, MOON_SKY_R, moonRideHang, NINJA_BODY, type NinjaKatana } from "./ricochetNinja";
import { MC_TALL, MC_Z, mcBurst, mcDraw, mcFlying, mcFoot, mcHanging, mcMoon, mcPlay, mcPose, mcScene, mcStage, mcTall, mcX, type McFrame, type McPose } from "./ricochet9Look.renderer";

export const MOON9_WIN_MS = 3_700;
export const MOON9_LOSS_MS = { clock: 3_200, blade: 3_900 } as const;

/** Won at the summit, the race's own finish line; else lost on the clock, by what last set him back. */
export const moon9Outcome = (s: Readonly<MoonRaceState>): RoundOutcome => (moonRaceWon(s) ? { result: "win" } : { result: "loss", cause: ricochetSetback(s) });
export const moon9FinishMs = (s: Readonly<MoonRaceState>): number => {
  const o = moon9Outcome(s);
  return o.result === "win" ? MOON9_WIN_MS : MOON9_LOSS_MS[o.cause as keyof typeof MOON9_LOSS_MS];
};

/** ricoRev 9, whole: play, then the finish from the frame the run ends on. `live`: on a screen with a clock (the stage). */
export function drawMoon9(c: Ctx, s: MoonRaceState, size: CanvasSize, live: boolean): void {
  if (!s.ended) return mcPlay(c, s, size);
  const outcome = moon9Outcome(s);
  const ms = moon9FinishMs(s);
  const end: ActionEnd = (live ? actionEndNow("ricochet", `${s.tower.katanas.length}:${s.tick}:${s.y}`, outcome, ms) : null) ?? { outcome, p: 1, t: ms / 1000, still: true };
  drawMoon9Finish(c, s, size, end);
}
export function drawMoon9Finish(c: Ctx, s: MoonRaceState, size: CanvasSize, end: ActionEnd): void {
  const t = end.still ? 99 : end.t;
  if (end.outcome.result === "win") win(c, s, size, t);
  else loss(c, s, size, t, end.outcome.cause === "blade");
}

/* ---------------------------------------------------------------- the win */

/** How tall he stands once he has sprung up to the front of the bridge. */
const FRONT = 104;
const VAULT = 0.5;
const SPRING = 1.05;
const APEX = 1.5;
const DOWN = 2.0;
const BRIDGE_X = 196;

/** The lanterns let go: where each comes to rest over the bridge, of the picture's width and the height above the boards. */
const RISE = Array.from({ length: 26 }, (_, i) => {
  const q = (n: number) => actionHash(i, 90 + n);
  const lane = (i * 0.618 + 0.1) % 1;
  return { x: 10 + lane * 370, y: 0.03 + 0.5 * ((i + 0.2 + q(1) * 0.6) / 26), r: 7.5 + 8 * q(2), wait: q(3) * 0.7, sway: q(4) - 0.5 };
});

function win(c: Ctx, s: MoonRaceState, size: CanvasSize, t: number): void {
  const start = mcPose(s);
  mcStage(c, size, (g, f) => {
    const moon = mcMoon(f, s);
    moon.blaze = mix(0.25, 0.85, ramp(0.2, 1.3, t));
    const board = (s.race.top >> 8) - NINJA_BODY.hh - mcArch(BRIDGE_X) / MC_Z;
    let pose: McPose;
    if (t < VAULT) {
      // Up out of the shaft and over the rail towards us.
      const q = t / VAULT;
      const h0 = s.y / 256;
      pose = mcFlying(q < 0.55 ? celebrate : coil, mix(start.x, BRIDGE_X, q), mix(h0, board + 26, q) + 74 * Math.sin(Math.PI * q), start.x > BRIDGE_X, (start.x > BRIDGE_X ? -1 : 1) * 0.25 * q, mix(mcTall(s), FRONT, ramp(0, 1, q)));
    } else if (t < SPRING) pose = { d: crouch, hold: [crouch.at.hip![0]!, 0], x: BRIDGE_X, h: board, tall: FRONT, flip: false, turn: 0 };
    else if (t < DOWN) {
      const q = t < APEX ? Math.sin(((t - SPRING) / (APEX - SPRING)) * (Math.PI / 2)) : 1 - ((t - APEX) / (DOWN - APEX)) ** 2;
      pose = { d: celebrate, hold: [celebrate.at.hip![0]!, 0], x: BRIDGE_X, h: board + 92 * q, tall: FRONT, flip: false, turn: 0 };
    } else pose = { d: victor, hold: [victor.at.hip![0]!, 0], x: BRIDGE_X, h: board, tall: FRONT, flip: false, turn: 0 };
    mcScene(g, s, {
      f,
      foot: mcFoot(f, s) - 0.034 * f.H * ramp(0, 0.7, t),
      moon,
      clock: s.tick / 60 + Math.min(t, 4),
      blades: 1 - ramp(1.05, 1.45, t),
      gold: ramp(0.9, 1.9, t),
      under: (q, sy) => {
        const y = sy(board);
        const land = (from: number, k: number) => {
          const age = t - from;
          if (age < 0) return;
          const a = k * (1 - 0.72 * ramp(0, 1.2, age));
          for (const d of [-1, 1]) for (const [u, v, r, b] of [[34, 5, 9, 0.75], [52, 7, 8, 0.62], [70, 6, 6.4, 0.5], [88, 8, 4.6, 0.36], [44, 14, 5, 0.42], [66, 15, 3.8, 0.3]] as const) disc(q, BRIDGE_X + d * u * mix(0.5, 1, ramp(0, 0.3, age)), y - v * mix(0.6, 1.1, ramp(0, 1, age)), r, `rgba(255,232,200,${(a * b).toFixed(3)})`);
        };
        if (t < DOWN) land(VAULT, 1);
        else land(DOWN, 0.9);
        // The leap leaves its light on the boards.
        const air = ramp(SPRING, SPRING + 0.15, t) * (1 - 0.75 * ramp(DOWN - 0.1, DOWN + 0.6, t));
        if (air > 0) actionGlow(q, BRIDGE_X, y - 10, 74, "#FFC24A", 0.4 * air, 2);
        for (const l of RISE) {
          const go = (t - 0.85 - l.wait) / 1.9;
          if (go <= 0) continue;
          const e = 1 - (1 - clamp01(go)) ** 2.2;
          const x = l.x + l.sway * 26 * (1 - e);
          const to = f.H * l.y;
          const at = mix(f.H + 60, to, e);
          // They keep clear of him.
          const near = Math.hypot((x - BRIDGE_X) / 62, (at - (y - 56)) / 96);
          mcLantern(q, near < 1 ? BRIDGE_X + (x < BRIDGE_X ? -1 : 1) * 62 * Math.sqrt(Math.max(0, 1 - ((at - (y - 56)) / 96) ** 2)) : x, at, l.r, clamp01(go * 5), { sway: l.sway * 0.4 });
        }
      },
      him: (q, sy) => mcDraw(q, sy, moon, pose, { warm: t > SPRING }),
    });
  });
}

/* ---------------------------------------------------------------- the losses */

/** How far down the picture he hangs at the end, and the light he keeps: this many of the sim's px over his head. */
const HANG = 0.7;
const KEPT = 58;
/** How tall he is once he has come forward to us in a loss, as in the signed pictures: nothing can hit him any more. */
const NEAR = 104;

/** The blade his last leap ends on: the nearest in sight, one above him before one below. */
function lastBlade(s: MoonRaceState, f: McFrame): NinjaKatana | null {
  const y = s.y >> 8;
  const room = (0.5 * f.H) / MC_Z;
  let best: NinjaKatana | null = null;
  let cost = 1e9;
  for (const k of s.tower.katanas) {
    const d = k.y - y;
    const c = d > 24 ? d : 320 - d;
    if (d > room || d < -room * 0.5 || c >= cost) continue;
    cost = c;
    best = k;
  }
  return best;
}

function loss(c: Ctx, s: MoonRaceState, size: CanvasSize, t: number, cut: boolean): void {
  const start = mcPose(s);
  const onWall = s.mode === MODE_CLING && s.ledge < 0;
  mcStage(c, size, (g, f) => {
    const blade = cut ? lastBlade(s, f) : null;
    const h0 = s.y / 256;
    // The wall he ends on: across from the blade's hilt he falls to its own wall, else the nearer one.
    const wall = blade ? blade.wall : onWall ? s.wall : s.x < 195 ? 0 : 1;
    const face = wall === 0 ? MC_L : MC_R;
    const inward = wall === 0 ? 1 : -1;
    const tip = blade ? { x: face + inward * (KATANA_LEN * MC_Z - 6), h: blade.y - 16 } : null;
    const HIT = tip ? 0.6 : 0;
    const CATCH = tip ? 1.35 : onWall ? 0 : 0.5;
    const floor = NINJA_BODY.hh * 2 + 6;
    // Where his hands hold when all is still.
    const grip = Math.max(floor + 8, tip ? tip.h - 118 : h0 + (onWall ? 6 : -24));
    const slip = 14 * ramp(CATCH + 0.25, CATCH + 1.3, t);
    const tall = mix(mcTall(s), NEAR, ramp(0.05, 0.9, t));
    const more = tall / MC_TALL;
    let pose: McPose;
    if (tip && t < HIT) {
      const q = t / HIT;
      pose = mcFlying(celebrate, mix(start.x, tip.x, q), mix(h0, tip.h, q) + 34 * Math.sin(Math.PI * q), start.x > tip.x, (start.x > tip.x ? -1 : 1) * 0.2, tall);
    } else if (t < CATCH) {
      const q = (t - HIT) / (CATCH - HIT);
      const from = tip ?? { x: start.x, h: h0 };
      const out = tip ? inward * 46 * Math.sin(Math.PI * q) : 0;
      pose = mcFlying(coil, mix(from.x, face + inward * 16 * more, q) + out, mix(from.h, grip - 24, q * q) + (tip ? 10 * Math.sin(Math.PI * q) : 0), wall === 0, inward * (tip ? Math.PI * 2 : 0.5) * q, tall);
    } else if (!tip && onWall && t < 0.35) pose = start;
    else {
      const low = ramp(CATCH + 0.9, CATCH + 1.2, t);
      const swing = Math.exp(-(t - CATCH) * 2.4) * Math.sin((t - CATCH) * 9);
      // His head goes down once the lights are out.
      pose = { ...mcHanging(low > 0.5 ? hanglow : hang, face, grip - slip - 22 * more, wall === 0, 0.14 * swing * inward), tall };
    }
    const view = ramp(0.1, 1.5, t);
    const foot0 = mcFoot(f, s);
    // He settles seven tenths down the picture, so more of the climb he had left shows over him.
    const foot = Math.max(0.845 * f.H, mix(foot0, HANG * f.H + (grip - slip - 40) * MC_Z, view));
    const moon = mcMoon(f, s);
    moon.y = mix(moon.y, moon.y + (foot - foot0) * 0.12, view);
    const dying = clamp01((t - (CATCH + 0.1)) / 1.5);
    const top = Math.min((s.race.top >> 8) + 40, foot / MC_Z + 30);
    const line = mix(top + 60, grip + KEPT, dying);
    const lit = (y: number) => clamp01((line - y) / 60 + (y <= grip + KEPT ? 1 : 0));
    const over = (s.race.top >> 8) - NINJA_BODY.hh;
    mcScene(g, s, {
      f,
      foot,
      moon,
      clock: s.tick / 60 + Math.min(t, 4),
      lit,
      eave: (x) => clamp01((line - over + 30) / 60 - (Math.abs(x - 195) / 39) * 0.12),
      dark: dying,
      under: (q, sy) => {
        if (s.mode === MODE_RIDE) mcLantern(q, mcX(s.x), sy(h0 + moonRideHang(s.rev)), MOON_SKY_R * MC_Z, lit(h0 + 60));
        // The dark comes down the tower behind him.
        if (dying > 0) {
          const y = sy(grip + KEPT * 0.7);
          q.save();
          q.globalCompositeOperation = "multiply";
          q.fillStyle = lin(q, 0, 0, 0, Math.max(1, y), [[0, `rgba(20,24,58,${(0.62 * dying).toFixed(3)})`], [mix(0.35, 0.72, dying), `rgba(30,36,80,${(0.5 * dying).toFixed(3)})`], [1, "rgba(30,36,80,0)"]]);
          q.fillRect(0, 0, MC_W, Math.max(0, y));
          q.restore();
        }
      },
      him: (q, sy) => {
        mcDraw(q, sy, moon, pose);
        if (tip && t >= HIT && t < HIT + 0.7) mcBurst(q, tip.x + inward * 4, sy(blade!.y), (t - HIT) / 0.7);
      },
    });
  });
}
