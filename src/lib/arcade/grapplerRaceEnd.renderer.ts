/**
 * Grappler's race, whole (swingRev 24; display only): play, then one of the signed finishes (swing21End.renderer.ts;
 * docs/design/signed-dec-2026/swing/finish) from the frame the run ended on, with this forest's own things.
 *
 *   win    The last vine lights gold and his way is written in gold; he flies on into the daylight, comes down on the deck and
 *          stands up by the flag, the birds going up out of the canopy.
 *   grip   He had been in the river: one more leap for the next ring, a hand short of it, and down into the water.
 *   clock  He hangs still on his vine while the leaves come down over the way on.
 *
 * It reads the ended state and writes to nothing. Reduced motion, a replay's last frame and a still get the settled frame.
 */
import type { RoundOutcome } from "@/lib/roundEnd/types";
import { actionGlow, actionHash, clamp01, mix, ramp } from "./actionArt";
import { actionEndNow, type ActionEnd } from "./actionEnd";
import { lin, path, rgba, type Ctx, type Pt } from "./actionFlat.renderer";
import { coil } from "./captain2d/coil.data";
import { crouch } from "./captain2d/crouch.data";
import { dangle } from "./captain2d/dangle.data";
import { danglelow } from "./captain2d/danglelow.data";
import { soar } from "./captain2d/soar.data";
import { victor } from "./captain2d/victor.data";
import type { CaptainDrawing } from "./captain2d.renderer";
import type { CanvasSize } from "./engine";
import { GR_FP, GR_SLIDE, grCourse } from "./grapplerCourse";
import { GR_AIR, GR_ROPE, grRingX, type GrState } from "./grapplerRace";
import { drawGrPlay, GR_DECK, GR_MID_OF, GR_TALL, grBird, grCame, grFrame, grHim, grMemory, grPose, grRope, grScene, grStage, grWet, grX, grY, type GrFrame } from "./grapplerRace.renderer";
import { swDraw, swHand, swLean, type SwPose } from "./swing21Look.renderer";
import { SWING21_LOSS_MS, SWING21_WIN_MS } from "./swing21End.renderer";
import { SW_W, swFall, swSplash, swTrail } from "./swing21Parts.renderer";

/** Won over the line; else lost on the clock, by what last set him back: the river, or the time. */
export const grOutcome = (s: Readonly<GrState>): RoundOutcome => (s.done ? { result: "win" } : { result: "loss", cause: s.falls > 0 ? "grip" : "clock" });
export const grFinishMs = (s: Readonly<GrState>): number => {
  const o = grOutcome(s);
  return o.result === "win" ? SWING21_WIN_MS : SWING21_LOSS_MS[o.cause as keyof typeof SWING21_LOSS_MS];
};
const over = (s: GrState): boolean => s.done > 0 || s.tick >= 5400;

/** `live`: on a screen with a clock (the stage). A number holds the finish that many seconds in, for a picture of it. */
export function drawGrapplerRace(c: Ctx, s: GrState, size: CanvasSize, live: boolean | number): void {
  if (!over(s)) return drawGrPlay(c, s, size);
  const outcome = grOutcome(s), ms = grFinishMs(s);
  const end: ActionEnd =
    typeof live === "number"
      ? { outcome, p: Math.min(1, (live * 1000) / ms), t: live, still: false }
      : (live ? actionEndNow("swing", `${s.seed}:${s.level}:${s.tick}:${s.x}`, outcome, ms) : null) ?? { outcome, p: 1, t: ms / 1000, still: true };
  // Hold the reach just short of the deck. A successful swing carries its speed onto it.
  const lead = outcome.result === "win" ? 0.15 : s.x >= grCourse(s.seed, s.level).finish * 0.9 ? -0.22 : 0;
  const t = end.still ? 99 : end.t + lead * Math.sin(Math.PI * end.p);
  if (outcome.result === "win") win(c, s, size, t);
  else if (outcome.cause === "grip") grip(c, s, size, t);
  else clock(c, s, size, t);
}

/** How tall he stands once he has come forward to us (design px), as in the signed pictures. */
const FRONT = 108, NEAR = 88;
const held = (d: CaptainDrawing, x: number, y: number, tall: number, turn: number, flip = false): SwPose => ({ d, hold: GR_MID_OF.get(d) ?? GR_MID_OF.get(dangle)!, x, y, tall, turn, flip });
const DECK_X = 236, DOWN = 1.0, RISE = 1.5;

/** Birds up out of the leaves: where each starts by the deck's left end, and how it goes. */
const BIRDS = Array.from({ length: 9 }, (_, i) => {
  const q = (n: number) => actionHash(i, 60 + n);
  return { x: -70 + 90 * q(1), y: 0.24 + 0.2 * q(2), vx: 52 + 64 * q(3), vy: -34 - 62 * q(4), wait: 0.25 + 0.35 * q(5), beat: q(6), w: 8 + 4 * q(7) };
});
/** The camera for the view's left edge to lie at `stop` with the frame's own share of a wider view taken off again. */
const camFor = (c: Ctx, size: CanvasSize, stop: number): number => stop - grFrame(c, size, 0).cam;

function win(c: Ctx, s: GrState, size: CanvasSize, t: number): void {
  const m = grMemory(c, s), course = grCourse(s.seed, s.level), line = course.finish / GR_FP;
  const u = grFrame(c, size, 0).u, stop = camFor(c, size, line + GR_DECK.x0 - DECK_X / u);
  grStage(c, size, mix(s.camX / GR_FP, stop, ramp(0, 1.15, t)), (g, f) => {
    const deck = grX(f, (line + GR_DECK.x0) * GR_FP), top = grY(f, GR_DECK.y * GR_FP), x0 = grX(f, s.x), y0 = grY(f, s.y), to = deck + 62;
    const peak = Math.min(y0, top - 60) - 30;
    // Up and over: the same arc whether he came in high or low.
    const at = (q: number): Pt => {
      const e = clamp01(q), rise = 0.42;
      return [mix(x0, to, e), e < rise ? mix(y0, peak, 1 - (1 - e / rise) ** 2) : mix(peak, top - 46, ((e - rise) / (1 - rise)) ** 2)];
    };
    let pose: SwPose;
    if (t < DOWN) {
      const q = t / DOWN, p = at(q), n = at(q + 0.05);
      pose = held(soar, p[0], p[1], mix(GR_TALL * f.u, FRONT, ramp(0, 0.85, q)), Math.max(-0.2, Math.min(0.75, swLean(n[0] - p[0], n[1] - p[1]) - 0.1)));
    } else {
      const d = t < RISE ? crouch : victor;
      pose = { d, hold: [d.at.hip![0]!, 3], x: to, y: top, tall: FRONT, turn: 0 };
    }
    const gold = ramp(0, 0.3, t) * mix(1, 0.32, ramp(1.7, 3, t));
    grScene(g, s, m, {
      f,
      clock: s.tick / 60 + Math.min(t, 4),
      bright: ramp(0.1, 1.2, t),
      call: false,
      him: (q) => {
        // The last vine he held, gold.
        const ring = course.rings[m.events.filter((e) => e.kind === "loose").pop()?.n ?? -1];
        const rx = ring ? grX(f, ring.kind === GR_SLIDE ? grRingX(s, ring) : ring.x) : -99;
        if (ring && rx > -30) {
          const ry = grY(f, ring.y);
          actionGlow(q, rx, ry - 40, 80, "#FFE27A", 0.55 * gold);
          for (const [w, col, k] of [[9, "#FFC43C", 0.28], [4.4, "#FFD660", 0.8], [1.6, "#FFFCE0", 0.95]] as const) {
            path(q, [[rx + 1, Math.max(grY(f, 0), ry - 120)], [rx, ry - 11]], false);
            q.strokeStyle = rgba(col, k * gold);
            q.lineWidth = w;
            q.lineCap = "round";
            q.stroke();
          }
        }
        // His way in, then his flight, written in gold.
        const came = grCame(f, m), flown: Pt[] = [], upto = Math.min(1, t / DOWN);
        for (let i = 0; i <= 12; i++) flown.push(at((upto * i) / 12));
        swTrail(q, [...came, ...flown.slice(came.length ? 1 : 0)], 8.5, mix(1, 0.58, ramp(DOWN, 3, t)));
        // The daylight on the deck where he lands.
        if (t >= DOWN) actionGlow(q, to, top - 2, 78, "#FFD98A", 0.75 * mix(1, 0.4, ramp(DOWN, 2.4, t)));
        for (const b of BIRDS) {
          const age = t - b.wait;
          if (age <= 0 || age > 3.2) continue;
          const x = deck + b.x + b.vx * age, y = f.V * b.y + b.vy * age, wing = b.w * 0.42 * Math.sin((age * 2.6 + b.beat) * Math.PI * 2);
          path(q, [[x - b.w, y - wing], [x - b.w * 0.3, y - 1.4], [x, y + 1.4], [x + b.w * 0.3, y - 1.4], [x + b.w, y - wing]], false);
          q.strokeStyle = rgba("#10342C", ramp(0, 0.2, age));
          q.lineWidth = 2.2;
          q.lineJoin = "round";
          q.stroke();
        }
        swDraw(q, pose);
      },
    });
  });
}

/** How far the view slides on once the run is over (units): he rests towards the left as signed, so the way he had left shows. */
const slideOn = (c: Ctx, size: CanvasSize, s: GrState, left: number): number => {
  const f = grFrame(c, size, s.camX / GR_FP);
  return Math.max(0, (grX(f, s.x) - left) / f.u);
};
/** The ring he goes for: the nearest ahead of him in the view, never the one he hangs on. */
function reachFor(s: GrState, f: GrFrame, x: number, y: number): Pt | null {
  let best: Pt | null = null, cost = 1e9;
  for (const q of grCourse(s.seed, s.level).rings) {
    if (s.mode === GR_ROPE && q.i === s.ring) continue;
    const rx = grX(f, grRingX(s, q)), ry = grY(f, q.y), d = Math.hypot(rx - x, (ry - y) * 0.5);
    if (rx > x + 46 && rx < SW_W - 26 && d < cost) [cost, best] = [d, [rx, ry]];
  }
  return best;
}
const MISS = 0.6, WET = 1.2;

function grip(c: Ctx, s: GrState, size: CanvasSize, t: number): void {
  const m = grMemory(c, s), cam = s.camX / GR_FP, rest = cam + slideOn(c, size, s, 84), on = s.mode === GR_ROPE;
  grStage(c, size, mix(cam, rest, ramp(0, 1.1, t)), (g, f) => {
    const there = grFrame(c, size, rest), off = (there.cam - f.cam) * f.u, x0 = grX(f, s.x), y0 = grY(f, s.y);
    // Chosen in the view as it comes to rest, so it is the same ring all the way.
    const want = reachFor(s, there, grX(there, s.x), y0), ring: Pt | null = want && [want[0] + off, want[1]];
    const miss: Pt = ring ? [Math.max(x0 + 20, ring[0] - 50), Math.max(ring[1] + 34, y0 - 90)] : [Math.min(SW_W - 90, x0 + 110), y0 - 24];
    // He comes down where the river is open.
    let into = miss[0] + 30, near = 1e9;
    const plats = grCourse(s.seed, s.level).plats.filter((p) => p.floor).sort((a, b) => a.x0 - b.x0);
    for (let i = 1; i < plats.length; i++) {
      const mid = grX(f, (plats[i - 1]!.x1 + plats[i]!.x0) / 2), d = Math.abs(mid - miss[0] - 30);
      if (mid > x0 - 60 && d < near) [near, into] = [d, mid];
    }
    const tall = mix(GR_TALL * f.u, NEAR, ramp(0.05, MISS + 0.15, t));
    let pose: SwPose | null = null;
    if (t < MISS) {
      const q = t / MISS;
      pose = held(q < 0.12 && on ? dangle : soar, mix(x0, miss[0], q), mix(y0, miss[1], q) - 22 * Math.sin(Math.PI * q), tall, mix(0.05, 0.55, q));
    } else if (t < WET) {
      const q = (t - MISS) / (WET - MISS);
      pose = held(coil, mix(miss[0], into, q), mix(miss[1], f.ry + 8, q * q), tall, 0.6 + 5.4 * q);
    }
    grScene(g, s, m, {
      f,
      clock: s.tick / 60 + Math.min(t, 4),
      call: false,
      him: (q) => {
        grBird(q, f, s, s.tick / 60 + Math.min(t, 4), ramp(0.1, 1.6, t));
        if (on) {
          // The rope he let go of, swinging to rest.
          const at: Pt = [grX(f, s.ax), grY(f, s.ay)], sway = Math.exp(-t * 1.8) * Math.cos(t * 5), L = Math.min(150, Math.hypot(x0 - at[0], y0 - at[1]) - 20), a = Math.atan2(x0 - at[0], y0 - at[1]) * sway;
          if (L > 10) grRope(q, at, [at[0] + Math.sin(a) * L, at[1] + Math.cos(a) * L], -sway, 0);
        }
        if (pose && t < MISS) swTrail(q, [...grCame(f, m), ...Array.from({ length: 6 }, (_, i) => [mix(x0, pose!.x, i / 5), mix(y0, pose!.y, i / 5)] as Pt)], 6.5, 0.7 * (1 - t / MISS));
        // Only the spark where his hand closed on nothing.
        if (ring && t > MISS - 0.05 && t < MISS + 0.4) actionGlow(q, ring[0] - 12, ring[1] + 8, 34, "#FFE9A8", 0.8 * (1 - ramp(MISS, MISS + 0.4, t)));
        if (pose) swDraw(q, pose);
        if (t >= WET) grWet(q, f, s, into, () => {
          swSplash(q, into, f.ry, Math.min(t, 4) - WET, 130);
          if (t < WET + 0.7) actionGlow(q, into, f.ry, 130, "#D8FFF4", 0.5 * (1 - ramp(WET, WET + 0.7, t)), 2);
          // What is left of it when all is settled: three quiet rings.
          const still = ramp(WET + 0.5, WET + 1.5, t);
          if (still > 0)
            for (const k of [0.6, 0.8, 1]) {
              q.beginPath();
              q.ellipse(into, f.ry + 15, 44 * k * mix(0.6, 1, still), 9 * k * mix(0.6, 1, still), 0, 0, Math.PI * 2);
              q.strokeStyle = rgba("#CEFFF4", 0.7 * still);
              q.lineWidth = 1.4;
              q.stroke();
            }
        });
      },
    });
  });
}

function clock(c: Ctx, s: GrState, size: CanvasSize, t: number): void {
  const m = grMemory(c, s), cam = s.camX / GR_FP, rest = cam + slideOn(c, size, s, s.mode === GR_ROPE ? 74 : 104);
  grStage(c, size, mix(cam, rest, ramp(0, 1, t)), (g, f) => {
    const there = grFrame(c, size, rest), off = (there.cam - f.cam) * f.u, x0 = grX(f, s.x), y0 = grY(f, s.y), low = t > 1.9 ? danglelow : dangle;
    let pose = grPose(f, s, m), rope: [Pt, Pt, number] | null = null, feet = true;
    const hang = (at: Pt, L: number, a: number) => {
      pose = held(low, at[0] + Math.sin(a) * L, at[1] + Math.cos(a) * L, pose.tall, -a * 0.7);
      rope = [at, swHand(pose), Math.sin(a)];
      feet = false;
    };
    if (s.mode === GR_ROPE) {
      // The swing dies away under him.
      const at: Pt = [grX(f, s.ax), grY(f, s.ay)], lean = Math.atan2(x0 - at[0], y0 - at[1]);
      hang(at, Math.hypot(x0 - at[0], y0 - at[1]), lean * Math.exp(-t * 2.2) * Math.cos(t * 4.2));
    } else if (s.mode === GR_AIR) {
      // The clock caught him in the air: he takes the nearest vine and hangs there.
      let near: Pt | null = null, cost = 1e9;
      for (const q of grCourse(s.seed, s.level).rings) {
        const p: Pt = [grX(f, grRingX(s, q)), grY(f, q.y)], d = Math.hypot(p[0] - x0, p[1] + 50 - y0);
        if (d < cost && p[0] - off > 20 && p[0] - off < SW_W - 40) [cost, near] = [d, p];
      }
      if (near) {
        const q = ramp(0, 0.45, t), a = -0.5 * Math.exp(-Math.max(0, t - 0.45) * 2.2) * Math.cos(Math.max(0, t - 0.45) * 4.2) * Math.sign(near[0] - x0 || 1), L = 58;
        if (q < 1) pose = held(soar, mix(x0, near[0] + Math.sin(a) * L, q), mix(y0, near[1] + Math.cos(a) * L, q), pose.tall, near[0] < x0 ? -0.3 : 0.3, near[0] < x0);
        else hang(near, L, a);
        feet = false;
      }
    }
    // He comes forward to us, his hand where it was on the vine.
    const hand = swHand(pose);
    pose = { ...pose, tall: mix(pose.tall, NEAR, ramp(0.05, 0.95, t)) };
    if (rope) {
      const now = swHand(pose);
      pose = { ...pose, x: pose.x + hand[0] - now[0], y: pose.y + hand[1] - now[1] };
      rope = [rope[0], hand, rope[2]];
    }
    // The way on, from past him to the view's edge.
    const near = Math.min(SW_W - 130, Math.max(pose.x - off + 74, 190)), n = Math.ceil((SW_W + 10 - near) / 22), from = near + off;
    const shut = (i: number) => ramp(0.45 + 0.07 * ((i * 5) % n), 1.75 + 0.07 * ((i * 5) % n), t), dark = ramp(0.5, 2.3, t), roofY = grY(f, 0);
    grScene(g, s, m, {
      f,
      clock: s.tick / 60 + Math.min(t, 4),
      call: false,
      him: (q) => {
        const tall = f.V * 0.9;
        for (let i = 0; i < n; i++) {
          const k = shut(i);
          if (k > 0) swFall(q, from + 10 + i * 22, mix(roofY, f.V * (0.72 + 0.045 * actionHash(i, 31)), k * k), i, tall);
        }
        // The light goes off what is past the leaves.
        if (dark > 0) {
          q.fillStyle = lin(q, from - 60, 0, from + 40, 0, [[0, "rgba(4,24,20,0)"], [1, `rgba(4,24,20,${(0.36 * dark).toFixed(3)})`]]);
          q.fillRect(from - 60, 0, SW_W - from + 60, f.H);
        }
        grBird(q, f, s, s.tick / 60 + Math.min(t, 4), ramp(0.2, 1.8, t));
        if (rope) grRope(q, rope[0], rope[1], rope[2], 0);
        if (feet) grHim(q, f, { ...s, vx: 0 }, m, pose);
        else swDraw(q, pose);
      },
    });
  });
}
