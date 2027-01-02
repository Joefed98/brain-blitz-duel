/**
 * High Rise's made-up players on skylineRev 16 (the thrown floor, 1 Jan 2027; docs/arcade-standard/skyline.md "skylineRev
 * 16"): three strengths, and the same master without one skill at a time. A tool, not a check.
 *
 *   bun scripts/skyline-throw-players.ts [--deals=40] [--level=normal] [--only=master/good] [--why] [--any] [--rule=miss:200]
 *
 * A player sees what a person does: where the roof and the hook are and how they are moving, the sock and the next floor.
 * `see` shares say how much of the wind and the sway they allow for; `shake` is the spread of their timing in ticks.
 */
import { skylineGameFor, type SkylineState } from "../src/lib/arcade/skyline";
import { SKYLINE_REV_THROW, THR, throwGust, THROW_RULES, throwHookX, throwRoof, throwRulesOf, throwSway, throwSwing, throwWeight, throwWidth, type SkylineThrow } from "../src/lib/arcade/skylineThrow";

const PX = 256;
export interface Hands {
  /** Timing error, ticks (one standard deviation). */
  shake: number;
  /** How much of the wind and of the sway they allow for, 0–1, and how well they judge either (spread, 0–1). */
  wind: number;
  sway: number;
  judge: number;
  /** The first pass of the hook they trust themselves on. */
  pass: number;
  /** How sure they want to be: spreads of room either side. */
  room: number;
  /** Overhangs on purpose while the roof is narrower than this (px; 0 never). */
  lean: number;
  /** The furthest overhang they will risk, px. */
  reach: number;
  /** How often a lean is put right, and ticks before they have read the new floor. */
  answer: number;
  react: number;
  /** Ticks after which any throw that lands will do. */
  wait: number;
  /** The proof run only: the gust as it will be, not as it is. */
  exact?: boolean;
  /** Throws for the near side of a wide roof, not its middle. */
  near: boolean;
}
export const HANDS: Readonly<Record<"master" | "good" | "beginner", Hands>> = {
  master: { shake: 1.3, wind: 0.95, sway: 0.95, judge: 0.08, pass: 0, room: 1.1, lean: 300, reach: 50, answer: 1, react: 5, wait: 60, near: true },
  good: { shake: 2.3, wind: 0.6, sway: 0.6, judge: 0.2, pass: 0, room: 1.2, lean: 0, reach: 40, answer: 0.75, react: 12, wait: 132, near: true },
  beginner: { shake: 5.1, wind: 0.15, sway: 0.15, judge: 0.3, pass: 2, room: 0.9, lean: 0, reach: 40, answer: 0.4, react: 21, wait: 204, near: false },
};

/** Where a floor let go `k` ticks from now stops (tower's frame, its middle), for each k up to `most`. */
export function landings(s: SkylineState, most: number, see: { wind: number; sway: number }, exactWind = false): { at: number; pass: number; v: number }[] {
  const t = s.thr!;
  const r = throwRulesOf(t);
  const roof = throwRoof(t);
  const k = throwWeight(t.plan, t.i);
  const hook = { side: t.side, ph: t.ph, rate: t.rate, reach: t.reach, pass: t.pass, mid: t.mid };
  const out: { at: number; pass: number; v: number }[] = [];
  const now = throwGust(t, s.placed, s.tick + 12);
  let last = throwHookX(hook);
  let hang = t.hang;
  for (let n = 1; n <= most; n++) {
    hang += 1;
    if (hang > 0) throwSwing(hook, roof, r, s.placed);
    const x = throwHookX(hook);
    let v = x - last;
    last = x;
    let at = x;
    const push = (now * see.wind * THR.wind[k]!) / 256;
    for (let q = 1; q <= THR.fall; q++) {
      v += exactWind ? Math.trunc((throwGust(t, s.placed, s.tick + n + q) * THR.wind[k]!) / 256) : push;
      at += v;
    }
    const sway = throwSway(t, s.placed, n + THR.fall);
    at -= sway * see.sway;
    v -= (sway - throwSway(t, s.placed, n + THR.fall - 1)) * see.sway;
    const stop = THR.stop[k]!;
    at += Math.sign(v) * ((v * v) / (2 * stop) + Math.abs(v) / 2);
    out.push({ at: hang >= THR.lower ? at : Number.NaN, pass: hook.pass, v });
  }
  return out;
}

interface Plan { from: number; to: number; best: number; what: string }

/** What this player wants of the floor on the hook: the stretch its middle may stop in. */
function wants(s: SkylineState, h: Hands, roll: number): Plan[] {
  const t = s.thr!;
  const r = throwRulesOf(t);
  const roof = throwRoof(t);
  const w = throwWidth(t.plan, t.i);
  const k = throwWeight(t.plan, t.i);
  const wide = roof.r - roof.l;
  const mid = (roof.l + roof.r) / 2;
  const slip = THR.line - 1;
  const strict = (a: readonly [number, number]) => (a[0] + ((a[1] - a[0]) * Math.min(30, Math.max(0, s.placed + 1 - THR.warm))) / 30) / 1000;
  const inside: Plan = wide >= w
    ? { from: roof.l + w / 2 - slip, to: roof.r - w / 2 + slip, best: mid, what: "in" }
    : { from: mid - ((w - wide) / 2) * strict(r.both) * 0.5, to: mid + ((w - wide) / 2) * strict(r.both) * 0.5, best: mid, what: "both" };
  if (t.lean && roll < h.answer) {
    const L = t.lean;
    const pull = Math.abs(L.pull);
    const give = strict(r.level);
    const e = (q: number) => (q * PX) / THR.tip[k]!;
    const lo = e(pull * (1 - give * 0.9));
    const hi = e(pull * (1 + give * 0.9));
    const hi2 = Math.min(hi, w * 0.45);
    if (lo < w * 0.42) {
      const a = L.side > 0 ? roof.l - hi2 + w / 2 : roof.r + lo - w / 2;
      const b = L.side > 0 ? roof.l - lo + w / 2 : roof.r + hi2 - w / 2;
      return [{ from: a, to: b, best: (a + b) / 2, what: "answer" }];
    }
  }
  if (!t.lean && h.lean > 0 && wide < h.lean * PX && !t.plan.sets.some((at, q) => q % 3 === 0 && (at === s.placed + 1 || at === s.placed + 2))) {
    // As far out as the next floor can answer, and no further than will hold until it does.
    const next = throwWeight(t.plan, t.i + 1);
    const most = Math.min(w * 0.4, (throwWidth(t.plan, t.i + 1) * 0.36 * THR.tip[next]!) / THR.tip[k]!, h.reach * PX);
    // And far enough that the answer has room for their hands: a slim overhang is as hard to answer as a hair is to split.
    const least = Math.max(10 * PX, (((h.exact ? 1.6 : h.room * h.shake) * 7.5 * PX) / strict(r.level) / 0.9) * (THR.tip[next]! / THR.tip[k]!));
    if (least > most - 16 * PX) return [inside];
    const lean = (side: number): Plan => {
      const a = side > 0 ? roof.r + least - w / 2 : roof.l - most + w / 2;
      const b = side > 0 ? roof.r + most - w / 2 : roof.l - least + w / 2;
      return { from: a, to: b, best: (a + b) / 2, what: "lean" };
    };
    // Whichever comes soonest: the near side first.
    return [lean(t.side > 0 ? -1 : 1), lean(t.side > 0 ? 1 : -1), inside];
  }
  return [inside];
}

/** A player at the crane: asks each tick whether to tap. */
export function thrower(h: Hands, seed: number, note?: (what: string, hang: number) => void): (s: SkylineState) => boolean {
  let a = (seed * 2_654_435_761) >>> 0;
  const rnd = () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let q = a;
    q = Math.imul(q ^ (q >>> 15), q | 1);
    q ^= q + Math.imul(q ^ (q >>> 7), q | 61);
    return ((q ^ (q >>> 14)) >>> 0) / 4294967296;
  };
  const gauss = () => Math.sqrt(-2 * Math.log(1 - rnd())) * Math.cos(6.2832 * rnd());
  let due = 0;
  let forI = -1;
  let look = 0;
  let plans: Plan[] = [];
  let what = "";
  let see = { wind: h.wind, sway: h.sway };
  let roll = 0;
  let held = false;
  return (s) => {
    const t = s.thr!;
    if (t.mode !== 0 || t.hang < 0) return false;
    if (due) {
      if (s.tick + 1 < due) return false;
      due = 0;
      note?.(what, t.hang);
      return true;
    }
    if (forI !== t.i * 64 + s.livesLost!) {
      forI = t.i * 64 + s.livesLost!;
      look = Math.max(s.tick, s.tick - t.hang + h.react);
      roll = rnd();
      held = Boolean(t.lean);
      see = { wind: Math.max(0, h.wind + gauss() * h.judge), sway: Math.max(0, h.sway + gauss() * h.judge) };
      plans = wants(s, h, roll);
    }
    if (held !== Boolean(t.lean)) {
      // It snapped, or a lean began: think again.
      held = Boolean(t.lean);
      plans = wants(s, h, roll);
    }
    if (s.tick < look) return false;
    look = s.tick + 3;
    const L = landings(s, 200, see, h.exact);
    let go = -1;
    const over = t.hang > h.wait;
    // The first moment any of them comes off with room to spare; once they have waited long enough, the first that comes off at all.
    for (const [q, sure] of over ? [[h.room, true], [0, false]] as const : [[h.room, true]] as const) {
      for (let n = 1; n < L.length - 1 && go < 0; n++) {
        const at = L[n]!.at;
        if (Number.isNaN(at) || Number.isNaN(L[n - 1]!.at) || (L[n]!.pass < h.pass && !over)) continue;
        const rate = Math.abs(L[n + 1]!.at - L[n - 1]!.at) / 2;
        for (const plan of plans) {
          if (at < plan.from || at > plan.to) continue;
          const room = Math.min(at - plan.from, plan.to - at);
          const middle = (at - plan.best) * (L[n + 1]!.at - plan.best) <= 0;
          if (sure && h.near ? room < q * h.shake * rate : !middle || room < q * h.shake * rate) continue;
          go = n;
          what = plan.what;
          break;
        }
      }
      if (go >= 0) break;
    }
    if (go < 0 && t.hang > h.wait + 180) go = 1;
    if (go > 0 && go <= 8) due = Math.max(s.tick + 1, s.tick + 1 + go + Math.round(gauss() * h.shake));
    return false;
  };
}

export function playThrow(seed: number, level: string, h: Hands, hand = 1): { s: SkylineState; taps: number[]; what: string[] } {
  const game = skylineGameFor(SKYLINE_REV_THROW, level);
  let s = game.init(seed);
  const taps: number[] = [];
  const what: string[] = [];
  const tap = thrower(h, (seed ^ (hand * 7919)) >>> 0, (w, hang) => what.push(`${w}:${hang}:${s.placed}`));
  while (!game.isOver(s)) {
    const go = tap(s);
    if (go) taps.push(s.tick + 1);
    s = game.step(s, go);
  }
  return { s, taps, what };
}

if (import.meta.main) {
  const arg = (k: string) => process.argv.find((q) => q.startsWith(`--${k}=`))?.slice(k.length + 3);
  const N = Number(arg("deals") ?? 40);
  const levels = arg("level")?.split(",") ?? ["easy", "normal", "hard", "expert"];
  const SETS: [string, Hands][] = [
    ["master", HANDS.master],
    ["good", HANDS.good],
    ["beginner", HANDS.beginner],
    ["master, never leans", { ...HANDS.master, lean: 0 }],
    ["master, ignores the wind", { ...HANDS.master, wind: 0 }],
    ["master, ignores the sway", { ...HANDS.master, sway: 0 }],
    ["good, leans too", { ...HANDS.good, lean: 300 }],
  ];
  const only = arg("only")?.split("/");
  const avg = (a: number[]) => a.reduce((x, y) => x + y, 0) / a.length;
  // Trial rules while tuning: --rule=gust:30/60,level:600/400,setFirst:8/2
  for (const q of arg("rule")?.split(",") ?? []) { const [k, v] = q.split(":"); const n = v!.split("/").map(Number); for (const l of levels) (THROW_RULES[l as "easy"] as unknown as Record<string, unknown>)[k!] = n.length > 1 ? n : n[0]; }
  for (const level of levels) {
    const game = skylineGameFor(SKYLINE_REV_THROW, level);
    // The seeds rooms deal (--any: any seeds, while tuning).
    const seeds = process.argv.includes("--any") ? Array.from({ length: N }, (_, n) => 200 + n * 7) : (await import("../src/lib/duel/skylineDealV16.server")).SKYLINE_V16_DEAL[level as "easy"].slice(0, N);
    for (const [name, h] of SETS) {
      if (only && !only.includes(name)) continue;
      const P = Array.from({ length: N }, (_, n) => playThrow(seeds[n]!, level, h));
      const R = P.map((q) => q.s);
      const u = R.map((s) => s.placed).sort((a, b) => a - b);
      const f = (g: (s: SkylineState) => number, d = 1) => avg(R.map(g)).toFixed(d);
      const roof = (t: SkylineThrow) => (throwRoof(t).r - throwRoof(t).l) / PX;
      console.log(level.padEnd(7), name.padEnd(26), "floors", String(u[0]).padStart(2), String(u[Math.floor(N / 2)]).padStart(3), String(u.at(-1)).padStart(3), "mean", f((s) => s.placed), "| score", f((s) => game.score(s), 0).padStart(3), "| out", String(R.filter((s) => s.missed).length).padStart(2), "missed", f((s) => s.livesLost!), "flush", f((s) => s.thr!.flush), "both", f((s) => s.thr!.both), "pairs", f((s) => s.thr!.pairs), "snaps", f((s) => s.thr!.snaps), "roof", f((s) => roof(s.thr!), 0));
      if (process.argv.includes("--why")) {
        const by = new Map<string, number[]>();
        for (const q of P) for (const w of q.what) { const [a, b, c] = w.split(":"); const k = `${a}${Number(c) >= 15 ? " high" : ""}`; by.set(k, [...(by.get(k) ?? []), Number(b)]); }
        console.log("        ", [...by].sort().map(([k, v]) => `${k} ×${(v.length / N).toFixed(1)} at ${avg(v).toFixed(0)}`).join(" · "));
      }
    }
  }
}
