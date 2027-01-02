/**
 * Grappler's finishes (swingRev 21, the December 2026 looks build; display only), on the play screen from where the run
 * ended (docs/design/signed-dec-2026/swing/finish).
 *
 *   win    The last vine lights gold and his way is written in gold through the leaves; he flies on into the daylight, comes
 *          down on the deck and stands up by the flag, the birds going up out of the canopy.
 *   grip   One more leap for the next ring, a hand short of it: he tumbles down into the river and the rings run out.
 *   clock  He hangs still on his vine while the leaves come down over the way on and the light goes off the flag.
 *
 * It reads the ended state and writes to nothing. Reduced motion, a replay's last frame and a still get the settled frame.
 */
import { swingSetback } from "@/lib/roundEnd/setbacks";
import type { RoundOutcome } from "@/lib/roundEnd/types";
import { actionGlow, actionHash, clamp01, mix, ramp } from "./actionArt";
import { actionEndNow, type ActionEnd } from "./actionEnd";
import { lin, path, type Ctx, type Pt } from "./actionFlat.renderer";
import { celebrate } from "./captain2d/celebrate.data";
import { coil } from "./captain2d/coil.data";
import { crouch } from "./captain2d/crouch.data";
import { dangle } from "./captain2d/dangle.data";
import { danglelow } from "./captain2d/danglelow.data";
import { soar } from "./captain2d/soar.data";
import { victor } from "./captain2d/victor.data";
import type { CanvasSize } from "./engine";
import { LEAN, SW_X, swBody, swCame, swChase, swDraw, swHand, swHeld, swLast, swLean, swMemory, swPlay, swPose, swRope, swRound, swScene, swStage, swX, swY, type SwFrame, type SwPose } from "./swing21Look.renderer";
import { SW_W, swFall, swRoof, swSplash, swTrail } from "./swing21Parts.renderer";
import { raceRingAt, SR, swingRaceShare, swingRaceWon, type SwingRaceState } from "./swingRace";

export const SWING21_WIN_MS = 3_600;
export const SWING21_LOSS_MS = { grip: 3_400, clock: 3_300 } as const;

/** Won over the line; else lost on the clock, by what last set him back. */
export const swing21Outcome = (s: Readonly<SwingRaceState>): RoundOutcome => (swingRaceWon(s) ? { result: "win" } : { result: "loss", cause: swingSetback(s) });
export const swing21FinishMs = (s: Readonly<SwingRaceState>): number => {
  const o = swing21Outcome(s);
  return o.result === "win" ? SWING21_WIN_MS : SWING21_LOSS_MS[o.cause as keyof typeof SWING21_LOSS_MS];
};

/** swingRev 21, whole: play, then the finish from the frame the run ends on. `live`: on a screen with a clock (the stage). */
export function drawSwing21(c: Ctx, s: SwingRaceState, size: CanvasSize, live: boolean): void {
  if (!s.ended) return swPlay(c, s, size);
  const outcome = swing21Outcome(s);
  const ms = swing21FinishMs(s);
  const end: ActionEnd = (live ? actionEndNow("swing", `${s.race.finishX}:${s.tick}:${s.y}`, outcome, ms) : null) ?? { outcome, p: 1, t: ms / 1000, still: true };
  drawSwing21Finish(c, s, size, end);
}
export function drawSwing21Finish(c: Ctx, s: SwingRaceState, size: CanvasSize, end: ActionEnd): void {
  const lead = end.outcome.result === "win" ? 0.19 : swingRaceShare(s, 100) >= 90 ? -0.24 : 0;
  const t = end.still ? 99 : end.t + lead * Math.sin(Math.PI * end.p);
  if (end.outcome.result === "win") win(c, s, size, t);
  else if (end.outcome.cause === "grip") grip(c, s, size, t);
  else clock(c, s, size, t);
}

/** How tall he stands once he has come forward to us (design px), as in the signed pictures: the course is over, nothing can hit him. */
const FRONT = 108;
const NEAR = 88;
const tallOf = (r: number, reach: number) => (400 * r) / reach;

/* ---------------------------------------------------------------- the win */

/** Where the deck's near end comes to rest across the view (design px). */
const DECK_X = 252;
const DOWN = 1.0;
const RISE = 1.5;

/** Birds up out of the leaves: where each starts by the deck's left end, and how it goes. */
const BIRDS = Array.from({ length: 9 }, (_, i) => {
  const q = (n: number) => actionHash(i, 60 + n);
  return { x: -70 + 90 * q(1), y: 0.24 + 0.2 * q(2), vx: 52 + 64 * q(3), vy: -34 - 62 * q(4), wait: 0.25 + 0.35 * q(5), beat: q(6), w: 8 + 4 * q(7) };
});

function win(c: Ctx, s: SwingRaceState, size: CanvasSize, t: number): void {
  const m = swMemory(c, s);
  const last = swLast(s);
  // The camera rests as he flies on through the view, with the leaves behind him and the deck and its tree at the right.
  const stop = (last.x - last.half) / 256 - DECK_X / SW_X;
  swStage(c, size, s, mix(s.camX / 256, stop, ramp(0, 1.15, t)), (g, f) => {
    const deck = swX(f, last.x - last.half);
    const top = swY(f, last.top);
    const x0 = swX(f, s.x);
    const y0 = swY(f, s.y);
    const r = swBody(f);
    const to = deck + 68;
    const peak = Math.min(y0, top - 60) - 34;
    // Up and over: the same arc whether he came in high or low.
    const at = (q: number): Pt => {
      const e = clamp01(q);
      const rise = 0.42;
      const y = e < rise ? mix(y0, peak, 1 - (1 - e / rise) ** 2) : mix(peak, top - 46, ((e - rise) / (1 - rise)) ** 2);
      return [mix(x0, to, e), y];
    };
    let pose: SwPose;
    if (t < DOWN) {
      const q = t / DOWN;
      const p = at(q);
      const n = at(q + 0.05);
      const fly = swRound(f, soar, p[0], p[1], r, Math.max(-0.2, Math.min(0.75, swLean(n[0] - p[0], n[1] - p[1]) - 0.1)));
      pose = { ...fly, tall: mix(f.body ? fly.tall : tallOf(r, 246), FRONT, ramp(0, 0.85, q)) };
    } else {
      const d = t < RISE ? crouch : victor;
      pose = { d, hold: [d.at.hip![0]!, 3], x: to, y: top, tall: FRONT, turn: 0 };
    }
    const gold = ramp(0, 0.3, t) * mix(1, 0.32, ramp(1.7, 3, t));
    swScene(g, s, {
      f,
      clock: s.tick / 60 + Math.min(t, 4),
      bright: ramp(0.1, 1.2, t),
      him: (q) => {
        // The last vine he held, gold.
        const ring = m.events.filter((e) => e.kind === "loose").pop()?.ring ?? s.anchors.length - 1;
        const a = raceRingAt(s, ring, s.tick);
        const [rx, ry] = [swX(f, a.x), swY(f, a.y)];
        if (rx > -30) {
          actionGlow(q, rx, ry * 0.45, 90, "#FFE27A", 0.55 * gold);
          const up = swRoof(rx + f.cam * (SW_W / SR.viewW)) - 6;
          for (const [w, col, k] of [[9, "255,196,60", 0.28], [4.4, "255,214,96", 0.8], [1.6, "255,252,224", 0.95]] as const) {
            path(q, [[rx + 1, up], [rx, ry - 17]], false);
            q.strokeStyle = `rgba(${col},${(k * gold).toFixed(3)})`;
            q.lineWidth = w;
            q.lineCap = "round";
            q.stroke();
          }
        }
        // His way in, then his flight, written in gold.
        const came = swCame(f, s, m, true);
        const flown: Pt[] = [];
        const upto = Math.min(1, t / DOWN);
        for (let i = 0; i <= 12; i++) flown.push(at((upto * i) / 12));
        const whole = [...came, ...flown.slice(came.length ? 1 : 0)];
        swTrail(q, whole, 8.5, mix(1, 0.58, ramp(DOWN, 3, t)));
        // The daylight on the deck where he lands.
        if (t >= DOWN) actionGlow(q, to, top - 2, 78, "#FFD98A", 0.75 * mix(1, 0.4, ramp(DOWN, 2.4, t)));
        for (const b of BIRDS) {
          const age = t - b.wait;
          if (age <= 0 || age > 3.2) continue;
          const x = deck + b.x + b.vx * age;
          const y = f.V * b.y + b.vy * age;
          const flap = Math.sin((age * 2.6 + b.beat) * Math.PI * 2);
          const wing = b.w * 0.42 * flap;
          path(q, [[x - b.w, y - wing], [x - b.w * 0.3, y - 1.4], [x, y + 1.4], [x + b.w * 0.3, y - 1.4], [x + b.w, y - wing]], false);
          q.strokeStyle = `rgba(16,52,44,${ramp(0, 0.2, age).toFixed(2)})`;
          q.lineWidth = 2.2;
          q.lineJoin = "round";
          q.stroke();
        }
        swDraw(q, pose);
      },
    });
  });
}

/* ---------------------------------------------------------------- the losses */

/**
 * How far the view slides on once the run is over (the sim's px): he rests towards the left as signed, `left` design px in,
 * so the way he had left shows, and the flag at its own signed place when it is that near.
 */
function slideOn(s: SwingRaceState, left: number): number {
  const cam = s.camX / 256;
  const last = swLast(s);
  const room = Math.max(0, s.x / 256 - cam - left / SW_X);
  const flag = (last.x - last.half) / 256 - cam - 278 / SW_X;
  return Math.max(0, Math.min(room, flag));
}
/** And once he is in the river: on to the flag he did not reach, when it is within a view of him (the sim's px). */
function flagOn(s: SwingRaceState, cam: number): number {
  const last = swLast(s);
  const more = (last.x - last.half) / 256 - cam - 278 / SW_X;
  return more > 0 && more < SR.viewW * 1.1 ? more : 0;
}
/** The ring he goes for, by its number: the nearest one ahead of him in the view, never the one he hangs on. */
function reachFor(s: SwingRaceState, f: SwFrame, x: number, y: number): number {
  let best = -1;
  let cost = 1e9;
  for (let i = 0; i < s.anchors.length; i++) {
    if (i === s.rope) continue;
    const a = raceRingAt(s, i, s.tick);
    const [rx, ry] = [swX(f, a.x), swY(f, a.y)];
    if (rx < x + 46 || rx > SW_W - 26) continue;
    const c = Math.hypot(rx - x, (ry - y) * 0.5);
    if (c < cost) [cost, best] = [c, i];
  }
  return best;
}

const MISS = 0.6;
const WET = 1.2;

function grip(c: Ctx, s: SwingRaceState, size: CanvasSize, t: number): void {
  const m = swMemory(c, s);
  const rest = s.camX / 256 + slideOn(s, 84);
  const on = flagOn(s, rest) * ramp(1.75, 3, t);
  swStage(c, size, s, mix(s.camX / 256, rest, ramp(0, 1.1, t)) + on, (g, f) => {
    const x0 = swX(f, s.x);
    const y0 = swY(f, s.y);
    const r = swBody(f);
    // Chosen in the view as it comes to rest, so it is the same ring all the way.
    const there = { ...f, cam: rest };
    const want = reachFor(s, there, swX(there, s.x), y0);
    const at = want < 0 ? null : raceRingAt(s, want, s.tick);
    const ring: Pt | null = at && [swX(f, at.x), swY(f, at.y)];
    // A hand short of it, a little under.
    const miss: Pt = ring ? [Math.max(x0 + 20, ring[0] - 54), Math.max(ring[1] + 34, y0 - 90)] : [Math.min(SW_W - 90, x0 + 110), y0 - 24];
    // He comes down where the river is open, not on a rock.
    let into = miss[0] + 22;
    for (const b of s.race.blocks) {
      const [a, z] = [swX(f, b.x0) - 26, swX(f, b.x1) + 26];
      if (b.y0 > 0 && into > a && into < z) into = a > 40 ? a : z;
    }
    const big = mix(r, f.body ? (r * NEAR) / swRound(f, soar, 0, 0, r, 0).tall : (NEAR * 217) / 400, ramp(0.05, MISS + 0.15, t));
    let pose: SwPose | null;
    if (t < MISS) {
      const q = t / MISS;
      const p: Pt = [mix(x0, miss[0], q), mix(y0, miss[1], q) - 22 * Math.sin(Math.PI * q)];
      pose = swRound(f, q < 0.12 && s.rope >= 0 ? dangle : soar, p[0], p[1], big, mix(0.05, 0.55, q));
    } else if (t < WET) {
      const q = (t - MISS) / (WET - MISS);
      pose = swRound(f, coil, mix(miss[0], into, q), mix(miss[1], f.ry + 8, q * q), big, 0.6 + 5.4 * q);
    } else pose = null;
    swScene(g, s, {
      f,
      clock: s.tick / 60 + Math.min(t, 4),
      call: 0,
      him: (q) => {
        swChase(q, f, s, s.tick / 60 + Math.min(t, 4), ramp(0.1, 1.6, t));
        const held = swHeld(f, s);
        if (held) {
          // The vine he let go of, swinging to rest.
          const sway = Math.exp(-t * 1.8) * Math.cos(t * 5);
          const L = Math.hypot(x0 - held[0], y0 - held[1]) - r;
          const a = Math.atan2(x0 - held[0], y0 - held[1]) * sway;
          swRope(q, held, [held[0] + Math.sin(a) * L, held[1] + Math.cos(a) * L], -sway);
        }
        if (t < MISS) swTrail(q, [...swCame(f, s, m), ...Array.from({ length: 6 }, (_, i) => [mix(x0, pose!.x, i / 5), mix(y0, pose!.y, i / 5)] as Pt)], 6.5, 0.7 * (1 - t / MISS));
        // Only the spark where his hand closed on nothing.
        if (ring && t > MISS - 0.05 && t < MISS + 0.4) actionGlow(q, ring[0] - 12, ring[1] + 8, 34, "#FFE9A8", 0.8 * (1 - ramp(MISS, MISS + 0.4, t)));
        if (pose) swDraw(q, pose);
        if (t >= WET) {
          swSplash(q, into, f.ry, Math.min(t, 4) - WET, 210);
          if (t < WET + 0.7) actionGlow(q, into, f.ry, 150, "#D8FFF4", 0.5 * (1 - ramp(WET, WET + 0.7, t)), 2);
          // What is left of it when all is settled: three quiet rings.
          const depth = Math.min(40, Math.max(0, f.H - f.ry));
          const still = ramp(WET + 0.5, WET + 1.5, t);
          if (still > 0)
            for (const k of [0.74, 0.86, 1]) {
              q.beginPath();
              q.ellipse(into, f.ry + depth / 2, 190 * k * mix(0.6, 1, still), depth * 0.37 * k * mix(0.6, 1, still), 0, 0, Math.PI * 2);
              q.strokeStyle = `rgba(206,255,244,${(0.62 * still).toFixed(3)})`;
              q.lineWidth = 1.4;
              q.stroke();
            }
        }
      },
    });
  });
}

function clock(c: Ctx, s: SwingRaceState, size: CanvasSize, t: number): void {
  const start = swPlayPose(s);
  const rest = s.camX / 256 + slideOn(s, start === "held" ? 62 : 110);
  swStage(c, size, s, mix(s.camX / 256, rest, ramp(0, 1, t)), (g, f) => {
    // Still to slide (design px): what is chosen by the view is chosen as it comes to rest.
    const off = (rest - f.cam) * SW_X;
    const x0 = swX(f, s.x);
    const y0 = swY(f, s.y);
    const r = swBody(f);
    const held = swHeld(f, s);
    const low = t > 1.9;
    let pose: SwPose = swPose(f, s);
    let rope: [Pt, Pt, number] | null = null;
    if (held) {
      // The swing dies away under him.
      const L = Math.hypot(x0 - held[0], y0 - held[1]);
      const a = Math.atan2(x0 - held[0], y0 - held[1]) * Math.exp(-t * 2.2) * Math.cos(t * 4.2);
      pose = swRound(f, low ? danglelow : dangle, held[0] + Math.sin(a) * L, held[1] + Math.cos(a) * L, r, -a * LEAN);
      rope = [held, swHand(pose), Math.sin(a)];
    } else if (start === "air") {
      // The clock caught him in the air: he takes the nearest vine and hangs there.
      let near: Pt | null = null;
      let cost = 1e9;
      for (let i = 0; i < s.anchors.length; i++) {
        const p = raceRingAt(s, i, s.tick);
        const q: Pt = [swX(f, p.x), swY(f, p.y)];
        const d = Math.hypot(q[0] - x0, q[1] - y0);
        if (d < cost && q[0] - off > 20 && q[0] - off < SW_W - 40) [cost, near] = [d, q];
      }
      if (near) {
        const q = ramp(0, 0.45, t);
        const a = -0.5 * Math.exp(-Math.max(0, t - 0.45) * 2.2) * Math.cos(Math.max(0, t - 0.45) * 4.2) * Math.sign(near[0] - x0 || 1);
        const L = 62;
        const x = mix(x0, near[0] + Math.sin(a) * L, q);
        const y = mix(y0, near[1] + Math.cos(a) * L, q);
        pose = q < 1 ? swRound(f, soar, x, y, r, near[0] < x0 ? -0.3 : 0.3, near[0] < x0) : swRound(f, low ? danglelow : dangle, x, y, r, -a * LEAN);
        if (q >= 1) rope = [near, swHand(pose), Math.sin(a)];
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
    const end = swX(f, swLast(s).x - swLast(s).half) - off;
    const hung = pose.x - off;
    // The way on: from past him to the view's edge, or the gap itself when it is in sight.
    const near = end < SW_W - 40 ? Math.max(hung + 64, end - 34) : Math.min(SW_W - 130, Math.max(hung + 74, 190));
    const n = Math.ceil((SW_W + 10 - near) / 22);
    const from = near + off;
    const shut = (i: number) => ramp(0.45 + 0.07 * ((i * 5) % n), 1.75 + 0.07 * ((i * 5) % n), t);
    const dark = ramp(0.5, 2.3, t);
    swScene(g, s, {
      f,
      clock: s.tick / 60 + Math.min(t, 4),
      call: 0,
      behind: (q) => {
        const tall = f.V * 0.9;
        for (let i = 0; i < n; i++) {
          const k = shut(i);
          if (k > 0) swFall(q, from + 10 + i * 22, mix(20, f.V * (0.8 + 0.045 * actionHash(i, 31)), k * k), i, tall);
        }
      },
      him: (q) => {
        // The light goes off what is past the leaves.
        if (dark > 0) {
          q.fillStyle = lin(q, from - 60, 0, from + 40, 0, [[0, "rgba(4,24,20,0)"], [1, `rgba(4,24,20,${(0.36 * dark).toFixed(3)})`]]);
          q.fillRect(from - 60, 0, SW_W - from + 60, f.H);
        }
        swChase(q, f, s, s.tick / 60 + Math.min(t, 4), ramp(0.2, 1.8, t));
        if (rope) swRope(q, rope[0], rope[1], rope[2]);
        swDraw(q, pose);
      },
    });
  });
}
const swPlayPose = (s: SwingRaceState): "held" | "deck" | "air" => (s.rope >= 0 ? "held" : (s.ledgeOn ?? -1) >= 0 ? "deck" : "air");
