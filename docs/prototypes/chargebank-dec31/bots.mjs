/*
 * The made-up players, on the prototype's own rules (core.js). `node bots.mjs [beats|spread|catch] [deals]`.
 *
 * A thumb is modelled the way tapping studies describe one: it expects the next beat from the last ones, is thrown by a change of
 * pace, corrects part of each error on the next tap, wobbles by a share of the beat, and runs a steady amount early or late
 * (the hand, the screen and the speaker together: anywhere from 40 ms early to 70 ms late, drawn once a player).
 * The figures for each strength are assumptions, not measurements of anyone.
 */
await import("./core.js");
const CB = globalThis.CB;

export const PLAYERS = {
  beginner: { wobble: 0.085, hand: 18, fix: 0.35, see: 0.35, pace: 0.35, lapse: 0.035, catchSd: 95, misread: 0.12, lateAim: 480, lateSd: 170, react: 520 },
  good: { wobble: 0.05, hand: 12, fix: 0.5, see: 0.5, pace: 0.5, lapse: 0.012, catchSd: 55, misread: 0.04, lateAim: 330, lateSd: 95, react: 380 },
  master: { wobble: 0.028, hand: 8, fix: 0.65, see: 0.6, pace: 0.65, lapse: 0.003, catchSd: 32, misread: 0.01, lateAim: 230, lateSd: 50, react: 280 },
};

/** One made-up player's run. `plan(ctx)` answers each real surge: "early" | "late" | "catch" | "ride". */
export function play(seed, level, beat, who, plan, opt = {}) {
  const p = typeof who === "string" ? PLAYERS[who] : who;
  const r = CB.rng((seed * 2654435761 + 17 + (opt.salt ?? 0) * 977) >>> 0);
  const gauss = () => Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(2 * Math.PI * r());
  const bias = opt.bias ?? -40 + 110 * r();
  const run = new CB.Run(seed, level, beat, opt.rules);
  if (opt.kind) run.kind = opt.kind;
  let expect = run.period;
  let off = 0;
  let last = null;
  let known = null;
  let tapAt = null;
  let seen = -1;
  let act = null;
  while (!run.over) {
    // The next tap: planned when a beat is first known.
    if (run.beat !== known) {
      known = run.beat;
      tapAt = null;
      if (known) {
        const gap = last === null ? expect : known.t - last;
        off = (1 - p.fix) * off - (1 - p.see) * (gap - expect) + gauss() * Math.hypot(p.wobble * run.period, p.hand);
        expect += p.pace * (gap - expect);
        last = known.t;
        tapAt = r() < p.lapse ? null : known.t + bias + off;
      }
    } else if (!known && !run.running(run.t)) {
      // Nothing to follow: the first tap starts the beat, when ready.
      tapAt = tapAt ?? Math.max(run.t, run.stun) + 130 + 120 * r();
      last = null;
      off = 0;
      expect = run.target(run.t);
    }
    const w = run.warnings[run.wi];
    if (w && seen !== run.wi && run.t >= w.lights[0]) {
      seen = run.wi;
      const thinksReal = r() < p.misread ? !w.real : w.real;
      act = null;
      if (thinksReal) {
        const what = w.real ? plan({ run, w, left: run.warnings.length - run.wi - 1 }) : "early";
        if (what === "early") act = { k: "bank", t: w.lights[0] + p.react + 120 * r(), wi: run.wi };
        else if (what === "late") act = { k: "bank", t: Math.max(w.launch + 60, w.meet - p.lateAim + gauss() * p.lateSd), wi: run.wi };
        else act = { k: "catch", t: opt.hits === undefined ? w.meet + bias + gauss() * p.catchSd : w.meet + run.lean + (r() < opt.hits ? 0 : -run.level.catchMs - 30), wi: run.wi, ride: what === "ride" };
      }
    }
    if (act && act.wi !== undefined && act.wi !== run.wi) act = null;
    // A dial that is full, or the clock running out, is banked.
    if (!act && run.held >= run.rules.full && (run.held > run.rules.full || !plan.brave)) act = { k: "bank", t: run.t + p.react };
    if (!act && run.held > 0 && run.t > CB.RUN_MS - 1400 && !run.warnings[run.wi]) act = { k: "bank", t: Math.max(run.t + 60, CB.RUN_MS - 700 + 260 * gauss() * (p.react / 520)) };
    const lightNext = w && run.t < w.lights[0] ? w.lights[0] : Infinity;
    const next = Math.min(tapAt ?? Infinity, act ? act.t : Infinity, lightNext, run.t + 40);
    const now = Math.max(run.t, next);
    run.advance(now);
    if (run.over) break;
    if (act && now >= act.t) {
      const a = act;
      act = null;
      if (a.k === "bank") run.bank(now);
      else {
        const had = run.stats.catches;
        run.charge(now);
        if (run.stats.catches > had && !a.ride) act = { k: "bank", t: now + p.react };
      }
      tapAt = null;
      known = undefined;
    } else if (tapAt !== null && now >= tapAt) {
      tapAt = null;
      if (!run.live(now)) run.charge(now);
      if (!run.beat) known = null;
    }
  }
  return run;
}

export const PLANS = { "banks early": () => "early", "banks late": () => "late", "catches, then banks": () => "catch", "catches, carries on": () => "ride",
  // Little on the dial: go for it. A big dial: bank it as the bolts come in.
  "picks the moment": ({ run }) => (run.held < run.rules.full * 0.3 ? "ride" : run.held > run.rules.full * 0.7 ? "late" : "catch") };
// Who holds a full dial for the next surge instead of banking it.
PLANS["catches, then banks"].brave = PLANS["catches, carries on"].brave = PLANS["picks the moment"].brave = true;
const mid = (a, q = 0.5) => [...a].sort((x, y) => x - y)[Math.min(a.length - 1, Math.floor(a.length * q))];
const mean = (a) => a.reduce((s, v) => s + v, 0) / Math.max(1, a.length);
const bests = new Map();
export function bestOf(seed, level, beat = "follows", rules) {
  const k = `${seed}:${level}:${beat}:${JSON.stringify(rules ?? 0)}`;
  if (!bests.has(k)) bests.set(k, CB.best(seed, level, beat, rules).total);
  return bests.get(k);
}

const mode = process.argv[2];
const N = Number(process.argv[3] ?? 150);
const seeds = Array.from({ length: N }, (_, i) => 1000 + i * 7919);
if (mode === "beats") {
  const K = CB.BEATS;
  const kinds = {
    "tempo jumps a step at a time": { ...K.steady, glide: 1e9, back: 1e9, steps: true },
    "metronome (tempo glides)": K.steady,
    "+ leans 30%": { ...K.steady, follow: 0.3 },
    "+ learns the thumb": { ...K.steady, learn: 70 },
    "follows (both)": K.follows,
    "follows, leans 60%": { ...K.follows, follow: 0.6 },
    "follows, narrower": { ...K.follows, share: [0.17, 0.12] },
    "follows, wider": { ...K.follows, share: [0.23, 0.19] },
    "tight": K.tight,
    "as the game is now": K.today,
  };
  console.log("Beats hit, per cent (at the player's worst steady offset, +70 ms) · dead on · hit at ×5 and ×6\n");
  for (const [name, kind] of Object.entries(kinds)) {
    const row = Object.keys(PLAYERS).map((who) => {
      const at = (bias) => {
        let b = 0, m = 0, d = 0, fast = 0, lost = 0;
        for (const s of seeds) {
          const run = play(s, "normal", "follows", who, PLANS["banks late"], { kind, bias });
          b += run.stats.beats; m += run.stats.missed; d += run.stats.dead;
          let mult = 1;
          for (const e of run.log) if (e.k === "hit" || e.k === "miss") { if (mult >= 5) { fast++; if (e.k === "miss") lost++; } mult = e.mult; }
        }
        return { hit: 100 * (1 - m / b), dead: (100 * d) / b, top: 100 * (1 - lost / Math.max(1, fast)) };
      };
      const a = at(undefined), z = at(70);
      return `${who} ${a.hit.toFixed(0)} (${z.hit.toFixed(0)}) · ${a.dead.toFixed(0)} · ${a.top.toFixed(0)}`;
    });
    console.log(name.padEnd(32), row.map((x) => x.padEnd(34)).join(""));
  }
}
if (mode === "spread") {
  const level = process.argv[4] ?? "normal";
  const rules = process.argv[5] ? JSON.parse(process.argv[5]) : undefined;
  const beat = process.argv[6] ?? "follows";
  console.log(`${level}, ${N} deals: share of the best possible, middle run (lowest tenth to highest tenth), catches made`);
  for (const who of Object.keys(PLAYERS)) for (const [name, plan] of Object.entries(PLANS)) {
    const runs = seeds.map((s) => play(s, level, beat, who, plan, { rules }));
    const pc = runs.map((r, i) => (100 * r.secured) / bestOf(seeds[i], level, beat, rules));
    const lost = runs.reduce((s, r) => s + r.stats.wiped, 0);
    const tries = runs.reduce((s, r) => s + r.stats.tries, 0), got = runs.reduce((s, r) => s + r.stats.catches, 0);
    console.log(who.padEnd(10), name.padEnd(22), `mid ${mid(pc).toFixed(0)}  mean ${mean(pc).toFixed(0)}  (${mid(pc, 0.1).toFixed(0)} to ${mid(pc, 0.9).toFixed(0)})`, tries ? `catches ${((100 * got) / (got + lost)).toFixed(0)}% of ${((got + lost) / N).toFixed(1)}` : "", `top ×${mean(runs.map((r) => r.stats.topMult)).toFixed(1)}`);
  }
}
if (mode === "catch") {
  // How often a catch has to land before it beats a bank, with the catch's own luck set by hand.
  const level = process.argv[4] ?? "normal";
  const plain = { late: 1 };
  console.log(`${level}, ${N} deals: mean share of the best possible as the catch lands more often`);
  for (const who of Object.keys(PLAYERS)) {
    const score = (plan, opt) => mean(seeds.map((s) => (100 * play(s, level, "follows", who, PLANS[plan], opt).secured) / bestOf(s, level)));
    const early = score("banks early", {}), late = score("banks late", {});
    const at = [0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 1].map((h) => [h, score("catches, then banks", { hits: h }), score("catches, carries on", { hits: h })]);
    const even = (line, v) => { for (let i = 1; i < at.length; i++) if (at[i][line] >= v) { const [a, b] = [at[i - 1], at[i]]; return a[line] >= v ? "under 30%" : `${(100 * (a[0] + ((b[0] - a[0]) * (v - a[line])) / (b[line] - a[line]))).toFixed(0)}%`; } return "never"; };
    console.log(who.padEnd(10), `early ${early.toFixed(0)}  late ${late.toFixed(0)} |`, at.map(([h, c, k]) => `${h * 100}%: ${c.toFixed(0)}/${k.toFixed(0)}`).join("  "));
    console.log(" ".repeat(11) + `catch then bank passes an early bank at ${even(1, early)}, a late one at ${even(1, late)}; carrying on passes them at ${even(2, early)} and ${even(2, late)}`);
  }
  let clipped = 0, all = 0;
  for (const s of seeds) for (const e of play(s, level, "follows", "good", PLANS["catches, carries on"]).log) if (e.k === "catch") { all++; if (e.now < e.was * 2) clipped++; }
  console.log(`a good player who carries on: ${((100 * clipped) / all).toFixed(0)}% of catches are cut short by the dial's limit`);
}
