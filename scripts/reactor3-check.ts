/**
 * The Reactor, reactorRev 3 (26 Dec 2026; docs/arcade-standard/reactor.md): the gold stripe as a bet, and the calm start.
 * reactor-check and reactor2-check keep proving the stamps before it.
 *
 *  1. reactorRev 2 rounds replay and score exactly as before (runs frozen from the code before this change), its
 *     arcade-standard entry still holds, and the pin deals it;
 *  2. the bet: ×1 in range, ×2 in the gold stripe, ×4 there in Peak Demand with every system in range; over the top the
 *     output cuts out for three seconds from the crossing, back in range or not;
 *  3. the middle of the range all minute, everything else perfect, is worth at most 145; so is a player who never goes gold;
 *  4. Normal's opening: the turbine holds its own speed for eight seconds, Steam still spins it and still costs pressure,
 *     and from the 481st tick it is on its own; no other level has one;
 *  5. each Peak Demand strains one gauge, all three once in a dealt order, on every level but Easy;
 *  6. dealt seeds proved at 200 through the server replay by the player with two thumbs, whose limits are measured here from
 *     the input log alone (a sample a level; every seed with CHECKS_FULL=1 or --full; --part=k/n for a share);
 *  7. the ways to play, by simulated players: the middle is capped, the gold pays a good player, hard against the line loses;
 *  8. the picture reads the state and never writes to it: the cut, the calm ring, the strain and Steam's link.
 *
 *   bun scripts/reactor3-check.ts [--full] [--part=1/4]
 */
import { readFileSync } from "node:fs";
import type { ArcadeInputEvent } from "../src/lib/arcade/engine";
import {
  RC_CENTRE, RC_HEAT, RC_INPUT_HOLD, RC_KEY_RODS, RC_KEY_STEAM, RC_LEVELS_V2, RC_LEVELS_V3, RC_POWER, RC_PRESS, RC_REV_BET, RC_REV_DEALT, RC_RUN_TICKS, RC_STD_SPEC_V3, RC_TUNE_V2, RC_TUNE_V3, RC_TURB,
  rcAllSafe, rcBand, rcBit, rcCalm, rcDeal, rcInBand, rcInit, rcOutFull, rcPeak, rcRate, rcStep, rcStrain, rcStripe, reactorScore, reactorStdParts, type RcState,
} from "../src/lib/arcade/reactor";
import { reactorArtGame } from "../src/lib/arcade/reactor.renderer";
import { generateReactor } from "../src/lib/duel/arcade.server";
import { setDealPin } from "../src/lib/duel/dealEra";
import { replayReactorRun } from "../src/lib/duel/reactor";
import { REACTOR_DEALS_V2 } from "../src/lib/duel/reactor2Deal.server";
import { REACTOR_DEALS_V3 } from "../src/lib/duel/reactor3Deal.server";
import { GAME_LEVELS } from "../src/lib/levels/gameLevels";
import { LEVELS, type Level } from "../src/lib/levels/levels";
import { entryV2 } from "./arcade-standard/reactor";
import { rev1Hash, type Rev1Run } from "./joulz-rev1-lib";
import { reactorHumanRun, type Style } from "./reactor-bots";
import { ACTION_GAP, ALARM_READ, HIDDEN_GAP, proofOf, reactorRaw2, STEP_GAP } from "./reactor2-lib";

const FULL = process.env["CHECKS_FULL"] === "1" || process.argv.includes("--full");
const [PART, PARTS] = (process.argv.find((a) => a.startsWith("--part="))?.slice(7) ?? "1/1").split("/").map(Number) as [number, number];
let checks = 0;
const failures: string[] = [];
function ok(cond: boolean, label: string): void {
  checks++;
  if (!cond) failures.push(label);
}
const K = RC_TUNE_V3;
const ev = (t: number, k: number, a: number): ArcadeInputEvent => ({ t, k, a, b: 0, c: 0, d: 0 });
const fixture = <T>(name: string) => JSON.parse(readFileSync(new URL(`./fixtures/${name}`, import.meta.url), "utf8")) as T;

/* 1. reactorRev 2, as it was. */
{
  const runs = fixture<Rev1Run[]>("reactor-rev2-runs.json");
  ok(runs.length === 16, `reactorRev 2: sixteen frozen runs (got ${runs.length})`);
  for (const run of runs) {
    const r = replayReactorRun(run.seed, run.raw, 2, run.level);
    const parts = (x: { key: string; points: number; max: number }[]) => x.map((p) => `${p.key} ${p.points}/${p.max}`).join();
    ok(!r.flagged && r.score === run.score && parts(r.parts) === parts(run.parts) && rev1Hash(r.state, run.keys) === run.hash, `reactorRev 2, ${run.level} seed ${run.seed} (${run.who}): the same score, parts and final state`);
    ok(r.state.cut === undefined && r.state.steamAt === undefined && r.state.deal.strain === undefined && r.cuts === 0, `reactorRev 2, ${run.level} (${run.who}): none of the new stamp's state`);
  }
  for (const r of await entryV2.perfect()) ok(r.score === 200, `reactorRev 2's entry: ${r.label} scores 200`);
  await entryV2.extra!(ok);
  const was = setDealPin("reactorPreBet", true);
  for (const level of LEVELS) {
    const p = generateReactor(level);
    ok(p.reactorRev === 2 && REACTOR_DEALS_V2[level].includes(p.seed), `rooms: ${level} with reactorPreBet pinned deals reactorRev 2`);
  }
  setDealPin("reactorPreBet", was);
  ok(RC_REV_DEALT === RC_REV_BET && RC_REV_BET === 3, "stamp: new rounds are dealt on reactorRev 3");
}

/** A run at tick `t` − 1 with every system where it should be, no drift and nothing due; power in the middle of the stripe. */
function steady(level: Level, t: number, over: Partial<RcState> = {}): RcState {
  const s = rcInit(REACTOR_DEALS_V3[level][0]!, level, { drift: [], alarms: [], demand: [], trips: [], tries: 0 }, RC_REV_BET);
  const v = [...s.v];
  v[RC_POWER] = rcBand(s, RC_POWER)[1] - rcStripe(s) / 2;
  return { ...s, tick: t - 1, acted: 1, v, ...over };
}
const withV = (s: RcState, gi: number, x: number): RcState => ({ ...s, v: s.v.map((q, i) => (i === gi ? x : q)) });
const made = (s: RcState, e: ArcadeInputEvent | null = null) => rcStep(s, e).out - s.out;

/* 2. The bet. */
for (const level of LEVELS) {
  const s0 = steady(level, 300);
  const [lo, hi] = rcBand(s0, RC_POWER);
  const stripe = rcStripe(s0);
  ok(K.gold === 2 && K.peakGold === 4 && K.cut === 180, "the bet: ×2 all round, ×4 in Peak Demand, three seconds cut out");
  ok(rcAllSafe(rcStep(s0, null)) && made(s0) === 2, `${level}: the gold stripe makes double outside Peak Demand`);
  ok(made(withV(s0, RC_POWER, hi - stripe - 100)) === 1 && made(withV(s0, RC_POWER, lo + 100)) === 1, `${level}: the rest of the range makes the ordinary rate`);
  ok(made(withV(s0, RC_POWER, lo - 200)) === 0, `${level}: under the range makes nothing`);
  ok(RC_CENTRE[RC_POWER] < hi - stripe, `${level}: the middle of the range lies under the stripe`);
  const at = (t: number) => made(steady(level, t));
  ok(at(900) === 2 && at(901) === 4 && at(1500) === 4 && at(1501) === 2 && at(1921) === 4 && at(3001) === 4 && at(3600) === 4, `${level}: four times as much in exactly the three periods`);
  const mid = steady(level, 1000);
  ok(made(withV(mid, RC_HEAT, rcBand(mid, RC_HEAT)[1] + 100)) === 2, `${level}: in Peak Demand with a system out of range, the stripe makes its ordinary double`);
  ok(made(withV(mid, RC_POWER, hi - stripe - 100)) === 1, `${level}: Peak Demand pays nothing extra under the stripe`);

  // Over the top: one crossing, three seconds of nothing, wherever power goes meanwhile.
  let s = withV(steady(level, 300), RC_POWER, hi - 3);
  s = rcStep(s, ev(s.tick + 1, RC_INPUT_HOLD, rcBit(RC_KEY_RODS)));
  ok(s.v[RC_POWER]! > hi && s.cuts === 1 && s.cut === K.cut && s.out === 0, `${level}: power over the top cuts the output`);
  s = rcStep(s, ev(s.tick + 1, RC_INPUT_HOLD, 0));
  s = withV(s, RC_POWER, hi - stripe / 2);
  let dark = 2;
  while (rcStep(withV(s, RC_POWER, hi - stripe / 2), null).out === 0 && dark < 999) {
    s = rcStep(withV(s, RC_POWER, hi - stripe / 2), null);
    dark++;
  }
  ok(dark === K.cut && s.cuts === 1, `${level}: back in the stripe at once, nothing is made for ${K.cut! / 60} s from the crossing (${dark} ticks)`);
  ok(made(withV(s, RC_POWER, hi - stripe / 2)) === 2, `${level}: then it makes electricity again`);
  const again = rcStep(withV({ ...s, cut: 0 }, RC_POWER, hi + 50), null);
  ok(again.cuts === 1 && again.out === s.out, `${level}: staying over the top is one cut-out, and makes nothing`);
}

/* 3. The middle is capped. */
for (const level of LEVELS) {
  const full = rcInit(1, level, undefined, RC_REV_BET);
  const perfect = { ...full, acted: 1, ended: 1, inBand: Array(6).fill(K.sysFull), outcome: full.outcome.map(() => 1) } as RcState;
  const most = reactorScore({ ...perfect, out: RC_RUN_TICKS });
  ok(most >= 130 && most <= 146, `${level}: power in the middle all minute and everything else perfect scores ${most}, not over 146`);
  ok(reactorScore({ ...perfect, out: rcOutFull(full) }) === 200 && reactorScore({ ...perfect, out: rcOutFull(full) - 1 }) === 199, `${level}: the output target is exactly the last point`);
  const pts = reactorStdParts({ ...perfect, out: rcOutFull(full) })!.map((p) => p.points).join();
  ok(pts === "100,60,25,15" && RC_STD_SPEC_V3.parts.map((p) => p.max).join() === "100,60,25,15", `${level}: 100 + 60 + 25 + 15 = 200`);
  // The most there is: gold all minute, ×4 in all three periods.
  ok(rcOutFull(full) < 1800 * 2 + 1800 * 4, `${level}: the target is under the most a minute can make`);
}

/* 4. Normal's opening. */
{
  ok(RC_LEVELS_V3.normal.calm === 480 && LEVELS.every((l) => l === "normal" || !RC_LEVELS_V3[l].calm), "opening: eight seconds, on Normal alone");
  for (const seed of REACTOR_DEALS_V3.normal.slice(0, 12)) {
    let s = rcInit(seed, "normal", undefined, RC_REV_BET);
    let held = true;
    while (s.tick < 480) {
      s = rcStep(s, null);
      if (s.v[RC_TURB] !== s.demand || rcCalm(s) !== 480 - s.tick) held = false;
    }
    ok(held, `opening (${seed}): left alone, the turbine sits on its demand for 480 ticks`);
    const live = rcStep(s, null);
    ok(live.v[RC_TURB]! < s.v[RC_TURB]! && live.deal.demand[0]![0]! > 480, `opening (${seed}): on tick 481 it starts to slow, and the demand has not moved yet`);
  }
  let s = rcInit(REACTOR_DEALS_V3.normal[0]!, "normal", undefined, RC_REV_BET);
  let still = s;
  for (let i = 0; i < 60; i++) {
    s = rcStep(s, i ? null : ev(1, RC_INPUT_HOLD, rcBit(RC_KEY_STEAM)));
    still = rcStep(still, null);
  }
  ok(s.v[RC_TURB]! > still.v[RC_TURB]! && s.v[RC_PRESS]! === still.v[RC_PRESS]! - 60 * K.steamPress, "opening: Steam still spins the turbine and still draws on pressure");
  while (s.tick < 470) s = rcStep(s, null);
  ok(rcInBand(s, RC_TURB), "opening: held all through, Steam can't push the turbine out of its range");
  s = rcStep(s, ev(s.tick + 1, RC_INPUT_HOLD, 0));
  ok(s.steamAt === 1 && still.steamAt === 0, "link: the sim keeps the tick Steam was first held");
}

/* 5. The strain. */
{
  ok(LEVELS.every((l) => (RC_LEVELS_V3[l].strain ?? 0) === (l === "easy" ? 0 : 2)), "strain: two units a tick from Normal, none on Easy");
  const orders = new Set<string>();
  for (const level of LEVELS)
    for (const seed of REACTOR_DEALS_V3[level]) {
      const { strain } = rcDeal(seed, level, RC_REV_BET);
      if (level === "easy") ok(strain === undefined, `strain: ${seed} on Easy has none`);
      else {
        ok(strain!.length === 3 && [...strain!].sort().join() === "0,1,2", `strain (${level} ${seed}): each gauge once`);
        orders.add(strain!.join());
      }
    }
  ok(orders.size === 6, `strain: all six orders are dealt (${orders.size})`);
  const base = steady("normal", 1000);
  const s = { ...base, deal: { ...base.deal, strain: [RC_PRESS, RC_HEAT, RC_POWER] } };
  const push = (t: number, gi: number) => rcStep({ ...s, tick: t - 1 }, null).v[gi]! - rcStep({ ...base, tick: t - 1 }, null).v[gi]!;
  ok(push(900, RC_PRESS) === 0 && push(901, RC_PRESS) === 2 && push(1500, RC_PRESS) === 2 && push(1501, RC_PRESS) === 0, "strain: exactly as long as its Peak Demand");
  ok(push(2000, RC_HEAT) === 2 && push(3100, RC_POWER) === 2 && push(2000, RC_PRESS) === 0, "strain: the gauge the deal names, and only it");
  ok(rcStrain({ ...s, tick: 700 }) === RC_PRESS && rcStrain({ ...s, tick: 500 }) === null, "strain: known from the moment the Peak is announced");
}

/* 6. The deal, played with two thumbs. */
{
  const proofs = fixture<Record<Level, [number, number[]][]>>("reactor3-proofs.json");
  const bits = (m: number) => m.toString(2).replace(/0/g, "").length;
  for (const level of LEVELS) {
    const seeds = REACTOR_DEALS_V3[level];
    ok(seeds.length === 120 && new Set(seeds).size === 120 && proofs[level].map((p) => p[0]).join() === seeds.join(), `deal (${level}): 120 different seeds, each with its proof`);
    const picked = proofs[level].filter((_, i) => FULL || i % 8 === 0).filter((_, i) => i % PARTS === PART - 1);
    const short: number[] = [];
    let hands = true;
    let read = true;
    let fastest = 999;
    for (const [seed, pc] of picked) {
      const p = proofOf(seed, level, pc, RC_REV_BET);
      if (p.result.flagged || p.result.score !== 200) short.push(seed);
      let mask = 0;
      let last = -99;
      let s = rcInit(seed, level, undefined, RC_REV_BET);
      let shown = -1;
      let lastTap = -99;
      let i = 0;
      while (!s.ended) {
        const e = p.events[i]?.t === s.tick + 1 ? p.events[i++]! : null;
        if (e) {
          fastest = Math.min(fastest, e.t - last);
          last = e.t;
          if (e.k === RC_INPUT_HOLD) {
            if (bits(e.a) > 2 || bits(e.a ^ mask) !== 1) hands = false;
            mask = e.a;
          } else {
            if (bits(mask) > 1) hands = false;
            if (e.t - shown < ALARM_READ || (s.done > 0 && e.t - lastTap < (RC_LEVELS_V3[level].hidden ? HIDDEN_GAP : STEP_GAP))) read = false;
            lastTap = e.t;
          }
        }
        const was = s.alarm;
        s = rcStep(s, e);
        if (s.alarm >= 0 && s.alarm !== was) shown = s.tick;
      }
    }
    ok(short.length === 0 && picked.length > 0, `deal (${level}): ${picked.length} seeds proved at 200 through the server replay (short: ${short.join(", ")})`);
    ok(hands, `deal (${level}): two thumbs at most, one moving at a time, and steps tapped only by a free one`);
    ok(fastest >= ACTION_GAP && read, `deal (${level}): actions at least ${ACTION_GAP} ticks apart (${fastest}), alarms read before they are answered`);
    const g = generateReactor(level);
    ok(g.reactorRev === 3 && seeds.includes(g.seed), `rooms: ${level} deals reactorRev 3 from its proved seeds`);
    // The machines themselves are reactorRev 2's.
    const { calm: _c, gold: _g, strain: _s, outFull: _o, ...machine } = RC_LEVELS_V3[level];
    ok(JSON.stringify(machine) === JSON.stringify(RC_LEVELS_V2[level]), `levels (${level}): the machines, alarms, ranges and drift are reactorRev 2's`);
    const card = GAME_LEVELS.reactor?.levels[level as "easy"]?.settings as Record<string, number> | undefined;
    if (card) ok(card["systems"] === machine.sys && card["span"] === machine.span && card["alarms"] === machine.alarms && card["pull"] === machine.pull, `levels (${level}): the card shows the sim's own figures`);
  }
  ok(K.peaks === RC_TUNE_V2.peaks && K.peakTicks === 600 && K.peakWarn === 300, "schedule: Peak Demand comes when it did");
  const run = (events: ArcadeInputEvent[]) => replayReactorRun(REACTOR_DEALS_V3.normal[5]!, reactorRaw2(REACTOR_DEALS_V3.normal[5]!, "normal", events, RC_REV_BET), RC_REV_BET, "normal");
  ok(run([]).score === 0, "score: no input scores 0");
  ok(run([ev(3, RC_INPUT_HOLD, 1), ev(4, RC_INPUT_HOLD, 0)]).score >= 1, "score: a played run scores at least 1");
  const mash = LEVELS.map((level) => {
    const seed = REACTOR_DEALS_V3[level][7]!;
    const events = Array.from({ length: 450 }, (_, i) => ev(1 + i * 8, RC_INPUT_HOLD, (i * 37 + 11) % 64));
    return replayReactorRun(seed, reactorRaw2(seed, level, events, RC_REV_BET), RC_REV_BET, level).score;
  });
  ok(mash.every((x) => x <= 90), `score: mashing the keys stays low (${mash.join(", ")})`);
}

/* 7. The ways to play. */
{
  const med = (level: Level, skill: "average" | "good" | "near", style: Style) => {
    const xs = REACTOR_DEALS_V3[level].slice(0, FULL ? 40 : 21).map((seed) => reactorHumanRun(seed, level, skill, RC_REV_BET, style).score).sort((a, b) => a - b);
    return xs[xs.length >> 1]!;
  };
  for (const level of LEVELS) {
    const middle = med(level, "good", "middle");
    const ride = med(level, "good", "ride");
    const near = med(level, "near", "ride");
    const edge = med(level, "near", "edge");
    ok(middle <= 150, `players (${level}): a good player who stays in the middle scores ${middle}`);
    ok(level === "expert" ? near >= med(level, "near", "middle") + 20 : ride >= middle + 25, `players (${level}): the gold pays who can hold it (good ${ride} against ${middle}, near-perfect ${near})`);
    ok(edge <= middle - 25, `players (${level}): hard against the line loses, even near-perfect (${edge})`);
  }
}

/* 8. The picture. */
{
  const { createCanvas, Path2D } = await import("@napi-rs/canvas");
  Object.assign(globalThis, { Path2D });
  const freeze = <T>(x: T): T => {
    if (x && typeof x === "object" && !Object.isFrozen(x)) {
      Object.freeze(x);
      for (const y of Object.values(x)) freeze(y);
    }
    return x;
  };
  const drawn = (s: RcState): { said: string; px: Uint8ClampedArray } => {
    const said: string[] = [];
    const canvas = createCanvas(390, 660);
    const ctx = canvas.getContext("2d");
    // This canvas has no weight 850 (it draws one glyph across the whole picture); a phone's browser does.
    const own = Object.getOwnPropertyDescriptor(Object.getPrototypeOf(ctx), "font")!;
    Object.defineProperty(ctx, "font", { configurable: true, get: () => own.get!.call(ctx), set: (f: string) => own.set!.call(ctx, f.replace(/^850 /, "800 ")) });
    const fill = ctx.fillText.bind(ctx);
    ctx.fillText = ((t: string, x: number, y: number) => {
      said.push(t);
      fill(t, x, y);
    }) as typeof ctx.fillText;
    reactorArtGame.draw(ctx as unknown as CanvasRenderingContext2D, freeze(s), { width: 390, height: 660 });
    return { said: said.join(" "), px: ctx.getImageData(0, 0, 390, 660).data };
  };
  const now = (level: Level, t: number, over: Partial<RcState> = {}) => ({ ...steady(level, t + 1, over), tick: t });
  const differ = (a: Uint8ClampedArray, b: Uint8ClampedArray, x0: number, y0: number, x1: number, y1: number) => {
    let n = 0;
    for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) if (Math.abs(a[(y * 390 + x) * 4]! - b[(y * 390 + x) * 4]!) + Math.abs(a[(y * 390 + x) * 4 + 1]! - b[(y * 390 + x) * 4 + 1]!) > 24) n++;
    return n;
  };
  ok(/×2/.test(drawn(now("hard", 300)).said) && /×4/.test(drawn(now("hard", 1000)).said), "picture: ×2 in the gold, ×4 there in Peak Demand");
  const cut = now("hard", 300, { cut: 120, cuts: 1 });
  ok(/×0/.test(drawn(cut).said) && /Cut out 2\.0 s/.test(drawn(cut).said) && rcRate(cut) === 0, "picture: a cut output says so and counts back");
  ok(/Steady 5 s/.test(drawn(now("normal", 200)).said) && /Demand 55%/.test(drawn(now("normal", 481)).said) && !/Steady/.test(drawn(now("hard", 200)).said), "picture: the turbine is steady, with the seconds left, then shows its demand");
  // Steam's link runs up the side of the room, then goes.
  const plain = drawn(now("normal", 700));
  const lit = drawn(now("normal", 700, { steamAt: 660 }));
  ok(differ(plain.px, lit.px, 380, 320, 390, 600) > 200, "picture: the first Steam lights its run to Pressure");
  ok(differ(plain.px, drawn(now("normal", 700, { steamAt: 600 })).px, 380, 320, 390, 600) === 0, "picture: a second and a half later it is gone");
  const starved = now("normal", 700, { steamAt: 100, held: rcBit(RC_KEY_STEAM) });
  const low = withV(starved, RC_PRESS, rcBand(starved, RC_PRESS)[0] + 50);
  ok(differ(drawn(starved).px, drawn(low).px, 380, 420, 390, 600) > 100, "picture: it runs again while Steam is held with pressure near its foot");
  // The strained gauge's chevrons: Heat's column changes, Pressure's does not.
  const peak1 = now("normal", 1000);
  const calm = { ...peak1, deal: { ...peak1.deal, strain: [RC_POWER, RC_HEAT, RC_PRESS] } };
  const hot = { ...peak1, deal: { ...peak1.deal, strain: [RC_HEAT, RC_POWER, RC_PRESS] } };
  const a = drawn(calm).px;
  const b = drawn(hot).px;
  ok(rcPeak(hot)!.on && differ(a, b, 12, 330, 126, 400) > 60 && differ(a, b, 264, 180, 378, 430) === 0, "picture: climbing chevrons on the strained gauge alone");
}

if (failures.length) {
  for (const f of failures.slice(0, 40)) console.log(`  - ${f}`);
  console.log(`FAIL reactor3-check: ${failures.length} of ${checks} checks failed`);
  process.exit(1);
}
console.log(`PASS reactor3-check: ${checks} checks${FULL ? " (every dealt seed)" : ""}`);
