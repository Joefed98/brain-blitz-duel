/** Puck Rush (puckRev 3): a thumb that goes behind the puck, looks for a line and drives the stick through it. */
import { PR_HL, PR_INPUT_STICK, PR_MID, PR_OUT_GOAL, PR_READY, PR_SERVE, PR_U, prBodyOf, prDealOf, prStrikePath, prTryStrike, prWay, type PrState } from "../../../src/lib/arcade/puckrush";
import { icos, isin } from "../../../src/lib/arcade/trig";
import { gauss, live } from "../sports-kit";
import type { Players, Rng } from "../lib";

const TURN = 65536, RAD = TURN / (2 * Math.PI), u = (n: number) => Math.round(n * PR_U);
type Aim = (s: PrState, rng: Rng, strikeIn: number) => number;
/** Which way the keeper is gliding, as anybody can see (puckRev 4; it stands still before that). */
const way = (s: PrState) => (s.stage === undefined ? 1 : prWay(s.seed, s.serve));
const barT = (s: PrState, later: number) => s.tick + later - s.readyTick;
const scores = (s: PrState, a: number, v: number, later: number) => prTryStrike(prDealOf(s), s.x, s.y, barT(s, later), Math.trunc((v * isin(a)) / 16384), Math.trunc((v * icos(a)) / 16384), way(s)).out === PR_OUT_GOAL;
/** Straight at the middle of the goal. */
const middle: Aim = (s) => Math.round(Math.atan2(-s.x, PR_HL - s.y) * RAD);
/** At whichever corner of the goal the keeper is further from, over the open side of anything in the way. */
const corner: Aim = (s) => Math.round(Math.atan2((s.kx > 0 ? -1 : 1) * u(0.27) - s.x, PR_HL - s.y) * RAD);
/** Every line within 48 degrees, straight or off a rail, and the middle of the widest run of them that scores. */
const search = (v: number, deg = 1.5, half = 32): Aim => (s, _r, later) => {
  const step = Math.round(deg * (Math.PI / 180) * RAD), hit = Array.from({ length: 2 * half + 1 }, (_, i) => (i - half) * step).map((a) => [a, scores(s, a, v, later)] as const);
  let best = { n: 0, a: middle(s, _r, later) };
  for (let i = 0; i < hit.length; i++) { let j = i; while (j < hit.length && hit[j]![1]) j++; if (j - i > best.n) best = { n: j - i, a: hit[(i + j - 1) >> 1]![0] }; i = Math.max(i, j); }
  return best.a;
};
interface Hand { speed: number; off: number; think: number; travel: number }
const player = (aim: Aim, h: Hand) => live((_p, rng) => {
  let x = 0, y = 0, seen = false, ready = -1, plan: (readonly [number, number])[] | null = null, at = 0, serve = -1;
  return (t, s: PrState) => {
    if (!seen) { x = s.mx!; y = s.my!; seen = true; }
    const was = [x, y], body = prBodyOf(s);
    const go = (gx: number, gy: number) => { const d = Math.hypot(gx - x, gy - y), k = d > h.travel ? h.travel / d : 1; x = Math.round(x + (gx - x) * k); y = Math.round(y + (gy - y) * k); return d <= h.travel; };
    const still = s.phase === PR_READY && s.y < PR_MID + u(0.005) && Math.hypot(s.vx, s.vy) < u(0.012);
    if (plan) { const p = plan[at++]; if (p) [x, y] = p; else { plan = null; ready = -1; } }
    else if (still) {
      if (ready < 0 || serve !== s.serve) { ready = t + Math.round(h.think * 60 * Math.exp(gauss(rng) * 0.2)); serve = s.serve; }
      let a = aim(s, rng, 5), back = prStrikePath(s.x, s.y, a, h.speed, body)[0]!;
      // By a rail or right on halfway the stick cannot get behind it on that line: from the nearest place it can, through the puck.
      const cx = Math.max(-body.stickX, Math.min(body.stickX, back[0])), cy = Math.max(body.stickLow, Math.min(body.stickHigh, back[1]));
      if (cx !== back[0] || cy !== back[1]) { a = Math.round(Math.atan2(s.x - cx || Math.sign(-s.x), Math.max(u(0.1), s.y - cy)) * RAD); back = [cx, cy]; }
      const set = go(back[0], back[1]);
      if (set && t >= ready) { plan = prStrikePath(s.x, s.y, a + Math.round(gauss(rng) * h.off * (Math.PI / 180) * RAD), h.speed, body); at = 0; }
    } else { ready = -1; go(Math.round(s.x * 0.5), body.stickRest[1]); }
    void PR_SERVE;
    x = Math.max(-body.stickX, Math.min(body.stickX, x)); y = Math.max(body.stickLow, Math.min(body.stickHigh, y));
    return x !== was[0] || y !== was[1] ? { t, k: PR_INPUT_STICK, a: x, b: y, c: 1, d: 0 } : null;
  };
}, (s: PrState) => ({ goals: s.goals, shots: s.shots, saves: s.saves, seconds: Math.round(s.tick / 60) }));
const GOOD: Hand = { speed: u(0.13), off: 3, think: 0.8, travel: u(0.05) };
export default {
  beginner: player(middle, { speed: u(0.095), off: 8, think: 1.4, travel: u(0.03) }),
  good: player(search(u(0.13), 4, 6), GOOD),
  master: player(search(u(0.145)), { speed: u(0.145), off: 1.2, think: 0.5, travel: u(0.07) }),
  rules: {
    "always hit it straight up the table, hard": player(() => 0, GOOD),
    "always at the middle of the goal, hard": player(middle, GOOD),
    "always at the corner the keeper is further from (a master's hands)": player(corner, { speed: u(0.145), off: 1.2, think: 0.5, travel: u(0.07) }),
  },
  about: "Beginner: hits at the middle of the goal, 8 degrees out, 1.4 s to line up, a middling strike. Good: sees the pillar, the bar and the keeper and picks an open direct line, 3 degrees out, 0.8 s. Master: finds the widest open line, rails and the sliding bar included, 1.2 degrees out, 0.5 s, full speed.",
} satisfies Players;
