/**
 * Charge & Bank's script helpers for bankRev 4 (1 Jan 2027; docs/arcade-standard/chargebank.md): a run played press by
 * press as the phone hands them to the sim, the three made-up players the levels are tuned with, and the lazy ways of
 * playing the rules have to beat.
 *
 * A thumb is modelled the way tapping studies describe one: it expects the next beat from the last ones, is thrown by a
 * change of pace, puts right part of each error on the next tap, wobbles by a share of the beat and runs a steady amount
 * early or late (the hand, the screen and the speaker together: 40 ms early to 70 ms late, drawn once a run). The figures
 * are the prototype's (docs/prototypes/chargebank-dec31/bots.mjs), unchanged: assumptions, not measurements of anyone.
 *
 *   bun scripts/chargebank4-lib.ts                       # the table for every level (docs/arcade-standard/chargebank.md)
 *   bun scripts/chargebank4-lib.ts catch | lazy          # the gamble, and the lazy strategies
 *     [--deals=60] [--level=normal] [--tune='{"…":…}'] [--set='{"…":…}']   # other figures, to try them
 */
import type { ArcadeInputEvent } from "../src/lib/arcade/engine";
import { CB_CHECKPOINT_INTERVAL, CB_INPUT_BANK, CB_INPUT_CHARGE, CB_RUN_TICKS, type CbCycle } from "../src/lib/arcade/chargebank";
import {
  BANK_REV_CATCH, CB4_BACK_MOST, CB4_LEVELS, CB4_TUNE, CB4_UNIT, CB4_CAUGHT, cb4Best, cb4Checkpoint, cb4Dial, cb4Init, cb4InitWith, cb4LiveFrom, cb4PeriodAt, cb4Running, cb4Step, cb4TargetOf, cb4U, chargebank4Score,
  type Cb4Level, type Cb4State, type Cb4Tune,
} from "../src/lib/arcade/chargebank4";
import { encodeChargebankRun, replayChargebankRun, type ChargebankResult } from "../src/lib/duel/chargebank";
import type { Level } from "../src/lib/levels/levels";

/* ------------------------------------------------------------ presses to ticks, as the stage hands them over */

/** Presses at their own times (units from GO), as the log records them: one a tick, each with how long before its tick's end it landed. */
export function eventsOf(presses: readonly (readonly [u: number, k: number])[]): ArcadeInputEvent[] {
  const out: ArcadeInputEvent[] = [];
  let last = 0;
  for (const [u, k] of presses) {
    const t = Math.max(last + 1, Math.ceil(u / CB4_UNIT));
    const a = t * CB4_UNIT - u;
    if (a > CB4_BACK_MOST || t > CB_RUN_TICKS) throw new Error(`a press at ${u} cannot be handed to tick ${t}`);
    out.push({ t, k, a, b: 0, c: 0, d: 0 });
    last = t;
  }
  return out;
}

export interface PhoneRun4 {
  raw: string;
  live: Cb4State;
  score: number;
  result: ChargebankResult;
}
/** Plays `events` on the live sim as the phone does, encodes the run with its checkpoints and replays it through the server's path. */
export function phoneRun4(seed: number, level: Level, events: readonly ArcadeInputEvent[]): PhoneRun4 {
  const byTick = new Map(events.map((e) => [e.t, e]));
  let s = cb4Init(seed, level);
  const checkpoints = [];
  while (!s.ended) {
    s = cb4Step(s, byTick.get(s.tick + 1) ?? null);
    if (s.tick % CB_CHECKPOINT_INTERVAL === 0) checkpoints.push(cb4Checkpoint(s));
  }
  const score = chargebank4Score(s);
  const raw = encodeChargebankRun({ seed, claimedScore: score, events: [...events], endTick: s.tick, checkpoints });
  return { raw, live: s, score, result: replayChargebankRun(seed, raw, level, undefined, BANK_REV_CATCH) };
}

/** The deal's best line, as the phone hands it over: 200 on every dealt seed. */
export function bestRun4(seed: number, level: Level = "normal"): PhoneRun4 & { events: ArcadeInputEvent[] } {
  const events = eventsOf(cb4Best(seed, level).presses);
  return { ...phoneRun4(seed, level, events), events };
}

/* ------------------------------------------------------------ the made-up players */

export interface Thumb {
  /** A tap's spread: a share of the beat, and the hand's own ms. */
  wobble: number;
  hand: number;
  /** How much of the last error, of a change of pace, and of the pace itself the next tap puts right. */
  fix: number;
  see: number;
  pace: number;
  /** The share of beats simply not tapped. */
  lapse: number;
  /** The catch's spread, ms. */
  catchSd: number;
  /** Takes a real warning for a false one, or the other way. */
  misread: number;
  /** A late bank: aimed this long before the bolts meet, give or take; and how quickly anything is answered, ms. */
  lateAim: number;
  lateSd: number;
  react: number;
}
export const THUMBS = {
  beginner: { wobble: 0.085, hand: 18, fix: 0.35, see: 0.35, pace: 0.35, lapse: 0.035, catchSd: 95, misread: 0.12, lateAim: 480, lateSd: 170, react: 520 },
  good: { wobble: 0.05, hand: 12, fix: 0.5, see: 0.5, pace: 0.5, lapse: 0.012, catchSd: 55, misread: 0.04, lateAim: 330, lateSd: 95, react: 380 },
  master: { wobble: 0.028, hand: 8, fix: 0.65, see: 0.6, pace: 0.65, lapse: 0.003, catchSd: 32, misread: 0.01, lateAim: 230, lateSd: 50, react: 280 },
} as const satisfies Record<string, Thumb>;
export type Strength = keyof typeof THUMBS;
export const STRENGTHS = Object.keys(THUMBS) as Strength[];

/** What a player does about a real surge. */
export type Answer = "early" | "late" | "catch" | "ride";
export type Plan = (ctx: { s: Cb4State; cycle: CbCycle; roll: () => number }) => Answer;
export interface Style {
  plan: Plan;
  /** Holds a full dial for the next surge instead of banking it. */
  brave: boolean;
}
export const STYLES: Readonly<Record<string, Style>> = {
  "banks early": { plan: () => "early", brave: false },
  "banks late": { plan: () => "late", brave: false },
  "catches, then banks": { plan: () => "catch", brave: true },
  "catches, carries on": { plan: () => "ride", brave: true },
  // Little on the dial: go for it. A big dial: bank it as the bolts come in.
  "picks the moment": { plan: ({ s }) => (cb4Dial(s) < s.tune.full * 0.3 ? "ride" : cb4Dial(s) > s.tune.full * 0.7 ? "late" : "catch"), brave: true },
};
/** How each strength usually plays: a bit of everything, the better the thumb the more of the catch. */
export const USUAL: Readonly<Record<Strength, Style>> = {
  beginner: { plan: ({ roll }) => { const r = roll(); return r < 0.45 ? "early" : r < 0.85 ? "late" : "catch"; }, brave: false },
  good: { plan: ({ roll }) => { const r = roll(); return r < 0.1 ? "early" : r < 0.6 ? "late" : r < 0.85 ? "catch" : "ride"; }, brave: false },
  master: { plan: ({ roll }) => { const r = roll(); return r < 0.15 ? "late" : r < 0.55 ? "catch" : "ride"; }, brave: true },
};

/** A seeded stream for the players only (never the sim's). */
function stream(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export interface Figures {
  lv: Cb4Level;
  tune: Cb4Tune;
}
export const figuresOf = (level: Level): Figures => ({ lv: CB4_LEVELS[level], tune: CB4_TUNE });
const bests = new Map<string, number>();
export function bestOf(seed: number, level: Level, f: Figures = figuresOf(level)): number {
  const key = `${seed}:${level}:${f.tune === CB4_TUNE && f.lv === CB4_LEVELS[level] ? "" : JSON.stringify(f)}`;
  let v = bests.get(key);
  if (v === undefined) bests.set(key, (v = cb4Best(seed, level, f.lv, f.tune).total));
  return v;
}

export interface BotRun {
  s: Cb4State;
  score: number;
  events: ArcadeInputEvent[];
}

/** One made-up player's run through the real sim, tick by tick. `hits`: the catch's own luck, set by hand instead of the thumb's. */
export function playThumb(seed: number, level: Level, who: Thumb, style: Style, opt: { salt?: number; hits?: number; bias?: number; figures?: Figures } = {}): BotRun {
  const f = opt.figures ?? figuresOf(level);
  const r = stream((Math.imul(seed, 2654435761) + 17 + (opt.salt ?? 0) * 977) >>> 0);
  const gauss = () => Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(2 * Math.PI * r());
  const u = (ms: number) => (ms * CB4_UNIT * 60) / 1000;
  const bias = u(opt.bias ?? -40 + 110 * r());
  const best = bestOf(seed, level, f);
  let s = cb4InitWith(seed, level, f.lv, f.tune, best, cb4TargetOf(best, f.lv));
  const events: ArcadeInputEvent[] = [];
  const queue: { u: number; k: number }[] = [];
  let expect = s.periodU;
  let off = 0;
  let last = -1;
  let known = -2;
  let tapAt = Infinity;
  let seen = -1;
  let act: { k: "bank" | "catch"; u: number; ci: number; ride?: boolean } | null = null;
  while (!s.ended) {
    const now = s.tick * CB4_UNIT;
    if (s.beatU !== known) {
      known = s.beatU;
      tapAt = Infinity;
      if (known >= 0) {
        const gap = last < 0 ? expect : known - last;
        off = (1 - who.fix) * off - (1 - who.see) * (gap - expect) + gauss() * Math.hypot(who.wobble * s.periodU, u(who.hand));
        expect += who.pace * (gap - expect);
        last = known;
        tapAt = r() < who.lapse ? Infinity : known + bias + off;
      }
    }
    if (s.beatU < 0 && s.prevU < 0 && tapAt === Infinity && !cb4Running(s, now)) {
      // Nothing to follow: the first tap starts the beat, when ready.
      tapAt = Math.max(now, s.stunU) + u(130 + 120 * r());
      last = -1;
      off = 0;
      expect = cb4PeriodAt(s, 0);
    }
    const c = s.cycles[s.ci];
    if (c && seen !== s.ci && s.tick >= c.lights[0]!) {
      seen = s.ci;
      act = null;
      if (r() < who.misread ? !c.surge : c.surge) {
        const what = c.surge ? style.plan({ s, cycle: c, roll: r }) : "early";
        const meet = c.end * CB4_UNIT;
        if (what === "early") act = { k: "bank", u: now + u(who.react + 120 * r()), ci: s.ci };
        else if (what === "late") act = { k: "bank", u: Math.max(c.lights[2]! * CB4_UNIT + u(60), meet - u(who.lateAim) + u(gauss() * who.lateSd)), ci: s.ci };
        else act = { k: "catch", u: opt.hits === undefined ? meet + bias + u(gauss() * who.catchSd) : meet + (r() < opt.hits ? s.leanU : -9999), ci: s.ci, ride: what === "ride" };
      }
    }
    if (act && act.ci !== s.ci) act = null;
    // A full dial, or the clock running out, is banked.
    if (!act && cb4Dial(s) >= s.tune.full && (cb4Dial(s) > s.tune.full || !style.brave)) act = { k: "bank", u: now + u(who.react), ci: s.ci };
    if (!act && s.charge > 0 && now > u(58_600) && !s.cycles[s.ci]) act = { k: "bank", u: Math.max(now + u(60), u(59_300 + 260 * gauss() * (who.react / 520))), ci: s.ci };
    const end = now + CB4_UNIT;
    if (act && act.k === "catch" && act.u < 0) act.u = cb4LiveFrom(s, c!) + 1;
    if (act && act.u <= end && act.u !== Infinity) {
      queue.push({ u: Math.max(act.u, now), k: act.k === "bank" ? CB_INPUT_BANK : CB_INPUT_CHARGE });
      act = act.k === "catch" && !act.ride ? { k: "bank", u: Infinity, ci: -1 } : null;
      tapAt = Infinity;
      known = -2;
    } else if (tapAt <= end) {
      const live = cb4Running(s, tapAt);
      if (!(live && s.charge > 0 && tapAt >= cb4LiveFrom(s, live))) queue.push({ u: tapAt, k: CB_INPUT_CHARGE });
      tapAt = Infinity;
    }
    const p = queue.shift();
    const ev = p ? { t: s.tick + 1, k: p.k, a: Math.min(CB4_BACK_MOST, Math.max(0, Math.trunc(end - p.u))), b: 0, c: 0, d: 0 } : null;
    if (ev) events.push(ev);
    const was = s;
    s = cb4Step(s, ev);
    // Caught, and meaning to bank it: as soon as the hand gets there.
    if (act && act.u === Infinity) act = s.catches > was.catches && s.say === CB4_CAUGHT ? { k: "bank", u: end + u(who.react), ci: s.ci } : null;
  }
  return { s, score: chargebank4Score(s), events };
}

/* ------------------------------------------------------------ the lazy ways of playing */

/** Presses by the clock, not by the beat: what each comes to on a deal. `b` banks, `c` charges, at units from GO. */
export function playLazy(seed: number, level: Level, next: (s: Cb4State) => number | null, figures: Figures = figuresOf(level)): BotRun {
  const best = bestOf(seed, level, figures);
  let s = cb4InitWith(seed, level, figures.lv, figures.tune, best, cb4TargetOf(best, figures.lv));
  const events: ArcadeInputEvent[] = [];
  while (!s.ended) {
    const k = next(s);
    const ev = k === null ? null : { t: s.tick + 1, k, a: 0, b: 0, c: 0, d: 0 };
    if (ev) events.push(ev);
    s = cb4Step(s, ev);
  }
  return { s, score: chargebank4Score(s), events };
}
const everyN = (n: number, t: number) => t % n === 0;
/** A bank at every real first light (and near the end), with CHARGE hammered or tapped by the clock between. */
const withBanks = (n: number) => (s: Cb4State): number | null => {
  const c = s.cycles[s.ci];
  if (s.charge > 0 && ((c?.surge && s.tick >= c.lights[2]! + 4) || s.tick > CB_RUN_TICKS - 40)) return CB_INPUT_BANK;
  return everyN(n, s.tick) ? CB_INPUT_CHARGE : null;
};
export const LAZY: Readonly<Record<string, (s: Cb4State) => number | null>> = {
  "hammers, 15 a second": withBanks(4),
  "hammers, 10 a second": withBanks(6),
  "hammers, 6 a second": withBanks(10),
  "hammers, 4 a second": withBanks(15),
  "taps by the clock, every 0.8 s": withBanks(48),
  "taps by the clock, every 0.6 s": withBanks(36),
  "charge and bank in turn, 10 a second": (s) => (everyN(6, s.tick) ? (s.charge > 0 ? CB_INPUT_BANK : CB_INPUT_CHARGE) : null),
  "charge and bank in turn, 3 a second": (s) => (everyN(20, s.tick) ? (s.charge > 0 ? CB_INPUT_BANK : CB_INPUT_CHARGE) : null),
  "one tap, one bank": (s) => (s.deposits > 0 ? null : s.charge > 0 ? CB_INPUT_BANK : CB_INPUT_CHARGE),
};

/* ------------------------------------------------------------ tables */

export const at = (a: readonly number[], q = 0.5): number => [...a].sort((x, y) => x - y)[Math.min(a.length - 1, Math.floor(a.length * q))]!;
export const mean = (a: readonly number[]): number => a.reduce((t, v) => t + v, 0) / Math.max(1, a.length);
export const tuningSeeds = (n: number): number[] => Array.from({ length: n }, (_, i) => 1000 + i * 7919);

if (import.meta.main) {
  const arg = (name: string) => process.argv.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3);
  const mode = process.argv[2]?.startsWith("--") ? "table" : (process.argv[2] ?? "table");
  const N = Number(arg("deals") ?? 60);
  const levels = (arg("level") ?? "easy,normal,hard,expert").split(",") as Level[];
  const fig = (level: Level): Figures => ({ lv: { ...CB4_LEVELS[level], ...JSON.parse(arg("set") ?? "{}") }, tune: { ...CB4_TUNE, ...JSON.parse(arg("tune") ?? "{}") } });
  const seeds = tuningSeeds(N);
  for (const level of levels) {
    const figures = arg("set") || arg("tune") ? fig(level) : figuresOf(level);
    const best = seeds.map((s) => bestOf(s, level, figures));
    console.log(`\n${level}, ${N} deals: best line ${at(best)} (${Math.min(...best)} to ${Math.max(...best)}), target ${figures.lv.targetPct}% of it`);
    if (mode === "table") {
      for (const who of STRENGTHS) for (const [name, style] of [["usual", USUAL[who]] as const, ...Object.entries(STYLES)]) {
        const runs = seeds.map((s) => playThumb(s, level, THUMBS[who], style, { figures }));
        const sc = runs.map((r) => r.score);
        const beats = runs.reduce((t, r) => t + r.s.perfects + r.s.goods + r.s.misses, 0);
        const miss = runs.reduce((t, r) => t + r.s.misses, 0);
        const got = runs.reduce((t, r) => t + r.s.catches, 0), lost = runs.reduce((t, r) => t + r.s.wipes, 0);
        const share = runs.map((r, i) => (100 * r.s.banked) / best[i]!);
        console.log(`${who.padEnd(9)}${name.padEnd(21)}mid ${String(at(sc)).padStart(3)}  mean ${mean(sc).toFixed(0).padStart(3)}  (${at(sc, 0.1)}–${at(sc, 0.9)})  share ${at(share).toFixed(0)}%  beats ${(100 - (100 * miss) / beats).toFixed(0)}%  catches ${((100 * got) / Math.max(1, got + lost)).toFixed(0)}% of ${((got + lost) / N).toFixed(1)}  200s ${sc.filter((v) => v === 200).length}`);
      }
    }
    if (mode === "catch") {
      for (const who of STRENGTHS) {
        const score = (name: string, hits?: number) => mean(seeds.map((s) => playThumb(s, level, THUMBS[who], STYLES[name]!, { figures, ...(hits === undefined ? {} : { hits }) }).score));
        const early = score("banks early"), late = score("banks late");
        const rows = [0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 1].map((h) => [h, score("catches, then banks", h), score("catches, carries on", h)] as const);
        const even = (i: 1 | 2, v: number) => {
          for (let j = 0; j < rows.length; j++) if (rows[j]![i] >= v) {
            if (j === 0) return "under 30%";
            const a = rows[j - 1]!, b = rows[j]!;
            return `${(100 * (a[0] + ((b[0] - a[0]) * (v - a[i])) / (b[i] - a[i]))).toFixed(0)}%`;
          }
          return "never";
        };
        console.log(`${who.padEnd(9)} early ${early.toFixed(0)} late ${late.toFixed(0)} | ${rows.map(([h, c, k]) => `${Math.round(h * 100)}%: ${c.toFixed(0)}/${k.toFixed(0)}`).join("  ")} | then banks passes early at ${even(1, early)}, late at ${even(1, late)}; carries on ${even(2, early)}, ${even(2, late)}`);
      }
    }
    if (mode === "lazy") {
      for (const [name, next] of Object.entries(LAZY)) {
        const sc = seeds.map((s) => playLazy(s, level, next, figures).score);
        console.log(`${name.padEnd(38)} mid ${at(sc)}  most ${Math.max(...sc)}`);
      }
    }
  }
}
