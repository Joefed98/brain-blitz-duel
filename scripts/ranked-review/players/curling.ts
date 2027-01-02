/** Curl Champ (curlRev 9): where the ghost is put, how near the mark the push stops, and how the broom is held through the frost. */
import { curlCall, curlGhostStart, curlGoal, curlSpot, curlOnFrost, curlRunOutlook, curlThrowOutlook, curlDist, CU, CURL_AIM, CURL_INPUT_TAP, CURL_INPUT_THROW, CURL_TRAVEL, cm, curlStonePointsFor, type CurlingState } from "../../../src/lib/arcade/curling";
import { push9Weight } from "../../../src/lib/arcade/curlingGuide";
import { gauss, live } from "../sports-kit";
import type { Players, Rng } from "../lib";

interface Shot { x: number; y: number; turn: number; push?: number }
/** What the sheet would pay if the round ended with this throw swept right. */
function worth(s: CurlingState, x: number, y: number, turn: number): number {
  const c = curlCall(0, x, y, turn), o = curlThrowOutlook(s, 0, c.broomX, 0, c.weight, turn);
  const at = s.x.map((v, i) => ({ x: v, y: s.y[i]!, live: !!s.live[i] }));
  for (const m of o.moved) at[m.i] = { x: cm(m.x), y: cm(m.y), live: m.live };
  at.push({ x: cm(o.x), y: cm(o.y), live: o.live });
  let red = cm(183 + 14), mine = 0;
  for (let i = 0; i < s.theirs; i++) if (at[i]!.live) red = Math.min(red, curlDist(at[i]!.x, at[i]!.y));
  for (let i = s.theirs; i < at.length; i++) if (at[i]!.live && curlDist(at[i]!.x, at[i]!.y) < red) mine++;
  return (o.live ? curlStonePointsFor(9, cm(o.x), cm(o.y)) : 0) + 20 * mine;
}
const button = (): Shot => ({ x: 0, y: 0, turn: 0 });
/** Where the ghost waits before it is touched: the button up to curlRev 9, out to one side on curlRev 10. */
const untouched = (s: CurlingState): Shot => ({ ...curlGhostStart(s), turn: 0 });
/** curlRev 10's green ring, thrown at whatever else is on the ice. */
const ring = (s: CurlingState): Shot => ({ ...curlSpot(s), turn: 0 });
/** The red the game rings when it sits on the button, else the button: what the line at the top asks for. */
const asTold = (s: CurlingState): Shot => { const g = curlGoal(s); return g.kind === "hit" && g.red >= 0 ? { x: s.x[g.red]! / CU, y: s.y[g.red]! / CU, turn: 0, push: 215 } : button(); };
function best(s: CurlingState): Shot {
  let top = -1, pick = button();
  for (const turn of [0, 1]) for (let x = -60; x <= 60; x += 12) for (let y = -60; y <= 60; y += 12) {
    const w = worth(s, x, y, turn) - Math.hypot(x, y) * 0.01;
    if (w > top) { top = w; pick = { x, y, turn }; }
  }
  return pick;
}
interface Hand { aim: number; push: number; react: number; miss: number; think: number; sweep: "frost" | "none" | "all" | "ring"; /** Ticks (sd) the broom is off the frost's edge, which is in plain sight and can be met. */ edge: number }
function player(choose: (s: CurlingState) => Shot, h: Hand) {
  return live((_p, rng: Rng) => {
    let at = -1, thrown = -1, down = false, onSince = -1, offSince = -1, skip = false, late = 0, seen: [number, boolean][] = [], shot: Shot = button();
    return (t, s: CurlingState) => {
      if (s.phase === CURL_AIM) {
        down = false; seen = [];
        if (thrown !== s.thrown) { thrown = s.thrown; at = t + Math.round(h.think * 60 * Math.exp(gauss(rng) * 0.2)); shot = choose(s); skip = false; }
        if (t < at) return null;
        at = Infinity;
        const x = Math.round(shot.x + gauss(rng) * h.aim), y = Math.round(shot.y + gauss(rng) * h.aim), c = curlCall(0, x, y, shot.turn);
        const w = push9Weight((shot.push ?? 150) + gauss(rng) * h.push, c.weight) ?? c.weight;
        return { t, k: CURL_INPUT_THROW, a: Math.max(-320, Math.min(320, c.broomX)), b: 0, c: w * 2 + shot.turn, d: 0 };
      }
      if (s.phase !== CURL_TRAVEL || !s.live[s.active]) return null;
      const on = curlOnFrost(s, s.active - s.theirs, s.y[s.active]!);
      if (on) { if (onSince < 0) { onSince = t; skip = rng.chance(h.miss); late = Math.max(0, Math.round(h.edge * Math.abs(gauss(rng)))); } offSince = -1; } else { if (offSince < 0) offSince = t; onSince = -1; }
      if (h.sweep === "ring") {
        // Down while the ring on the ice sits short of the mark, up when it gets there; seen a reaction late.
        if (t % 6 === 0) { const r = curlRunOutlook(s); seen.push([t, r.y - shot.y > 6]); }
        while (seen.length > 1 && seen[1]![0] <= t - h.react) seen.shift();
        const on = seen.length > 0 && seen[0]![0] <= t - h.react && seen[0]![1];
        if (on === down) return null;
        down = on;
        return { t, k: CURL_INPUT_TAP, a: on ? 1 : 0, b: 0, c: 0, d: 0 };
      }
      const want = h.sweep === "all" ? true : h.sweep === "none" ? false : on ? !skip && t - onSince >= late : down && t - offSince < late;
      if (want === down) return null;
      down = want;
      return { t, k: CURL_INPUT_TAP, a: want ? 1 : 0, b: 0, c: 0, d: 0 };
    };
  }, (s: CurlingState) => ({ stonePts: s.pts.reduce((a: number, b: number) => a + b, 0), closer: (() => { let red = Infinity; for (let i = 0; i < s.theirs; i++) if (s.live[i]) red = Math.min(red, curlDist(s.x[i]!, s.y[i]!)); let n = 0; for (let i = s.theirs; i < s.x.length; i++) if (s.live[i] && curlDist(s.x[i]!, s.y[i]!) < red) n++; return n; })(), seconds: Math.round(s.tick / 60) }));
}
const PERFECT: Hand = { aim: 0, push: 0, react: 1, miss: 0, think: 1, sweep: "frost", edge: 0 };
const GOODHAND: Hand = { aim: 5, push: 4, react: 15, miss: 0.05, think: 6, sweep: "frost", edge: 7 };
export default {
  beginner: player(asTold, { aim: 12, push: 9, react: 24, miss: 0.2, think: 8, sweep: "frost", edge: 16 }),
  good: player((s) => (s.thrown < 2 ? asTold(s) : best(s)), GOODHAND),
  master: player(best, { aim: 2, push: 2, react: 10, miss: 0, think: 8, sweep: "frost", edge: 2 }),
  rules: {
    "never aim: push to the mark, hold in the frost (a good hand)": player(untouched, GOODHAND),
    "never aim: push, then hold until the ring reaches the button (a good hand)": player(untouched, { ...GOODHAND, sweep: "ring" }),
    "never aim, and never sweep": player(untouched, { ...GOODHAND, sweep: "none" }),
    "never aim, hold the broom down the whole way": player(untouched, { ...GOODHAND, sweep: "all" }),
    "always aim at the button, hold until the ring reaches it (a good hand)": player(button, { ...GOODHAND, sweep: "ring" }),
    "always aim at the green ring (a good hand)": player(ring, GOODHAND),
    "the good player, sweeping by the ring instead of the frost (not a rule: for comparison)": player((s) => (s.thrown < 2 ? asTold(s) : best(s)), { ...GOODHAND, sweep: "ring" }),
    "a perfect hand that only ever aims at the button": player(button, PERFECT),
    "do what the line at the top says (a good hand)": player(asTold, GOODHAND),
  },
  about: "Beginner: does what the line at the top says, aim out by 12 cm, push out by 9 px, broom about 0.2 s out and forgotten in one frost in five. Good: 5 cm, 4 px, broom about 0.1 s out, plans the last two stones. Master: 2 cm, 2 px, broom 0.03 s out, plans every stone for the final house.",
} satisfies Players;
