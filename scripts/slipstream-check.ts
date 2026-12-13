/**
 * slipstream-check (Slipstream, slipstreamRev 1, Sports, Dec 2026; docs/arcade-standard/slipstream.md):
 *
 *  1. the sim is integer-only and pure: no Math.random, Math.sin/cos/atan2/sqrt/hypot/round, Date or performance in
 *     src/lib/arcade/slipstream.ts; a step never changes the state it is given; the same seed and log give the same
 *     states and checksums, run twice;
 *  2. the same rivals for every player: their whole race comes from the seed and the level alone and never moves for
 *     anything the player does; they start in a line ahead of you, never sit inside each other in a lane, and all
 *     finish inside the clock on the dealt seeds;
 *  3. the rules, on built states: cruise and sprint speeds, energy spent sprinting (a third in a slipstream) and
 *     recovered cruising in one, no sprint on an empty tank; a lane change takes 16 ticks and the outside lane is the
 *     longer way round; you can't ride through a rival in your lane; the slipstream reaches exactly the level's gap;
 *     a slingshot is a pass within 2 s of riding in that rival's slipstream, once a rival; finishing beats the rivals
 *     still out, the buzzer beats only those behind you;
 *  4. the score: the parts sum to 200, rivals beaten 20 each, slipstream a straight line full at 20 s, slingshots 6
 *     each, speed only on a finished race, full at the fastest rival's time, none 8 s later; no input 0, any played run
 *     at least 1;
 *  5. the server path: bot and oracle logs, encoded as the phone encodes them, replay to the phone's own score with no
 *     flag; a tampered score is flagged; a run replayed at the wrong level is flagged; out-of-range and garbage logs are
 *     repaired, never a crash;
 *  6. the deal: four lists of SLIPSTREAM_DEAL_SIZE distinct seeds; a sample re-proved at exactly 200 through the server
 *     replay (CHECKS_FULL=1: every seed, and the file rebuilt byte for byte); generateSlipstream stores the level only
 *     off Normal; slipstreamDealOf reads only a Slipstream puzzle;
 *  7. the levels: plain data, distinct, each a step harder than the one before, and on every level your sprint in the
 *     outside lane is faster than any rival's kick (a pass is always possible);
 *  8. the arcade-standard entry (scripts/arcade-standard/new-dec-2026/slipstream.ts): arcade-standard-check's parts 1,
 *     3, 4, 5 (on the stage's own help) and the core's straight line, and the entry's own assertions.
 *
 *   bun scripts/slipstream-check.ts [--full]
 */
import { readFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import type { ArcadeInputEvent } from "../src/lib/arcade/engine";
import { hashInts } from "../src/lib/arcade/cards/cards";
import { STD_MAX, stdSpecMax } from "../src/lib/arcade/arcadeStandard";
import {
  rivalAt, slipstreamChecksum, slipstreamDraftOf, slipstreamGameFor, slipstreamInit, slipstreamRivals, slipstreamStdParts, slipstreamStep, SLIPSTREAM_LEVELS,
  SLIPSTREAM_STD_SPEC, SS_DIST, SS_E_MAX, SS_INPUT_RIDE, SS_LAT_STEP, SS_M, SS_RIVALS, SS_RUN_TICKS, SS_SLING_TICKS, SS_START_GAP, SS_WHEEL,
  type SlipstreamRivals, type SlipstreamState,
} from "../src/lib/arcade/slipstream";
import { decodeSlipstreamRun, encodeSlipstreamRun, replaySlipstreamRun, slipstreamDealOf } from "../src/lib/duel/slipstream";
import { SLIPSTREAM_DEALS } from "../src/lib/duel/slipstreamDeal.server";
import { generateSlipstream } from "../src/lib/duel/slipstream.server";
import { slipstreamBotEvents } from "./slipstream-bots";
import { slipstreamEncodeAndReplay, slipstreamOracleRun } from "./slipstream-oracle";
import { SLIPSTREAM_DEAL_LEVELS, SLIPSTREAM_DEAL_SIZE } from "./slipstream-deal";
import { entry, SLIPSTREAM_ENTRY_SEEDS } from "./arcade-standard/new-dec-2026/slipstream";
import type { Level } from "../src/lib/levels/levels";

console.error = () => {};
console.warn = () => {};
const FULL = process.env["CHECKS_FULL"] === "1" || process.argv.includes("--full");
let checks = 0;
const failures: string[] = [];
function ok(cond: boolean, label: string): void {
  checks++;
  if (!cond) failures.push(label);
}
const ev = (t: number, sprint: number, lane: number): ArcadeInputEvent => ({ t, k: SS_INPUT_RIDE, a: sprint, b: lane, c: 0, d: 0 });
const T1 = SS_RUN_TICKS + 1;
const rivalsHash = (r: SlipstreamRivals) => hashInts([...r.pos, ...r.pos.map((p) => p >> 16), ...r.lat, ...r.v, ...r.finish, r.par]);
/** A state's own fields (its rivals hashed), for comparing states cheaply. */
const sig = (s: SlipstreamState) => JSON.stringify({ ...s, rivals: rivalsHash(s.rivals) });

/** Runs a log on the live sim, returning a checksum a second and the final state. */
function play(seed: number, events: readonly ArcadeInputEvent[], level: Level = "normal"): { sums: number[]; state: SlipstreamState } {
  const game = slipstreamGameFor(level);
  const at = new Map(events.map((e) => [e.t, e]));
  let s = game.init(seed);
  const sums: number[] = [];
  while (!game.isOver(s)) {
    s = game.step(s, at.get(s.tick + 1) ?? null);
    if (s.tick % 60 === 0) sums.push(slipstreamChecksum(s));
  }
  return { sums, state: s };
}

/** Built rivals: each given a function of the tick → [pos, lat, v]; finished when pos reaches the line. */
function builtRivals(f: (i: number, t: number) => [number, number, number]): SlipstreamRivals {
  const pos = new Int32Array(SS_RIVALS * T1);
  const lat = new Int16Array(SS_RIVALS * T1);
  const v = new Int16Array(SS_RIVALS * T1);
  const finish = new Array<number>(SS_RIVALS).fill(0);
  for (let i = 0; i < SS_RIVALS; i++)
    for (let t = 0; t <= SS_RUN_TICKS; t++) {
      const [p, l, sp] = f(i, t);
      pos[i * T1 + t] = p;
      lat[i * T1 + t] = l;
      v[i * T1 + t] = sp;
      if (!finish[i] && p >= SS_DIST && t > 0) finish[i] = t;
    }
  const done = finish.filter((x) => x > 0);
  const first = done.length ? Math.min(...done) : SS_RUN_TICKS;
  return { pos, lat, v, finish, first, par: first, strength: [0, 0, 0, 0, 0], rng: 1 };
}
/** Riders 2–5 far behind in the inside lane (never near you). */
const away = (i: number, t: number): [number, number, number] => [-(200 + i * 20) * SS_M + t * 40, 0, 40];

/* 1. Integer-only, pure, deterministic. */
{
  const src = readFileSync(new URL("../src/lib/arcade/slipstream.ts", import.meta.url), "utf8").replace(/\/\*[\s\S]*?\*\//g, "").replace(/\/\/.*$/gm, "");
  for (const bad of ["Math.random", "Math.sin", "Math.cos", "Math.atan2", "Math.sqrt", "Math.hypot", "Math.pow", "Math.round", "Math.floor", "Date", "performance"]) ok(!src.includes(bad), `sim: no ${bad} in slipstream.ts`);
  ok(!/\d\.\d/.test(src), "sim: no decimal literal in slipstream.ts");
  const bot = slipstreamBotEvents(77, "normal", "good").events;
  const a = play(77, bot);
  const b = play(77, bot);
  ok(a.sums.length > 10 && JSON.stringify(a.sums) === JSON.stringify(b.sums) && slipstreamChecksum(a.state) === slipstreamChecksum(b.state), "sim: the same seed and log give the same states, twice");
  const game = slipstreamGameFor("normal");
  let s = game.init(9);
  let pure = true;
  for (let t = 1; t <= 1500 && !game.isOver(s); t++) {
    const before = sig(s);
    const next = game.step(s, t % 23 === 0 ? ev(t, (t >> 5) & 1, (t >> 6) & 1) : null);
    if (sig(s) !== before) pure = false;
    s = next;
  }
  ok(pure, "sim: a step never changes the state it is given");
}

/* 2. The same rivals for everyone. */
{
  const r1 = slipstreamRivals(4242, "hard");
  const h1 = rivalsHash(r1);
  ok(h1 === rivalsHash(slipstreamRivals(4242, "hard")), "rivals: the race is the seed's and the level's alone");
  ok(h1 !== rivalsHash(slipstreamRivals(4243, "hard")) && h1 !== rivalsHash(slipstreamRivals(4242, "normal")), "rivals: another seed or level, another race");
  const before = rivalsHash(slipstreamRivals(31, "normal"));
  const idle = play(31, []).state;
  const busy = play(31, slipstreamBotEvents(31, "normal", "elite").events).state;
  ok(rivalsHash(idle.rivals) === before && rivalsHash(busy.rivals) === before, "rivals: two players who ride differently meet the identical rivals, untouched by either");
  for (let i = 0; i < SS_RIVALS; i++) ok(r1.pos[i * T1] === (i + 1) * SS_START_GAP && r1.lat[i * T1] === 0, `rivals: rider ${i + 1} starts ${(i + 1) * 2} m ahead in the inside lane`);
  for (const level of SLIPSTREAM_DEAL_LEVELS) {
    let apart = true;
    let finished = true;
    for (const seed of SLIPSTREAM_DEALS[level].slice(0, FULL ? 120 : 6)) {
      const r = slipstreamRivals(seed, level);
      if (r.finish.some((f) => f === 0 || f > SS_RUN_TICKS)) finished = false;
      for (let t = 1; t <= SS_RUN_TICKS && apart; t++)
        for (let i = 0; i < SS_RIVALS; i++)
          for (let j = i + 1; j < SS_RIVALS; j++) {
            const a = rivalAt(r, i, t);
            const b = rivalAt(r, j, t);
            // Only riders settled in one lane (not mid-change) and both still racing.
            if (a.pos >= SS_DIST || b.pos >= SS_DIST || a.lat % 256 || b.lat % 256 || a.lat !== b.lat) continue;
            if (Math.abs(a.pos - b.pos) < SS_WHEEL) apart = false;
          }
    }
    ok(finished, `rivals: ${level}: every rival finishes inside the clock on the dealt seeds`);
    ok(apart, `rivals: ${level}: two rivals settled in a lane are never inside each other's wheel`);
  }
}

/* 3. The rules, on built states. */
{
  const lv = SLIPSTREAM_LEVELS.normal;
  const base = slipstreamInit(1);
  const withRivals = (r: SlipstreamRivals, extra: Partial<SlipstreamState> = {}): SlipstreamState => ({ ...base, rivals: r, acted: 1, ...extra });
  const run = (s: SlipstreamState, until: number, input: (t: number) => ArcadeInputEvent | null = () => null) => {
    let st = s;
    while (st.tick < until && !st.ended) st = slipstreamStep(st, input(st.tick + 1));
    return st;
  };
  // Alone on the track (every rival far behind).
  const alone = builtRivals(away);
  const cruise = run(withRivals(alone), 200);
  ok(cruise.v === lv.cruise && cruise.energy === lv.eStart, "speed: cruising alone settles at the cruise speed and spends nothing");
  const spr = run(withRivals(alone), 100, (t) => (t === 1 ? ev(1, 1, 0) : null));
  ok(spr.v === Math.min(lv.sprint, 40 + 100) && spr.energy === lv.eStart - 100 * lv.sprintCost, "energy: sprinting in the open costs the level's sprint cost a tick");
  const empty = run(withRivals(alone, { energy: 10 }), 60, (t) => (t === 1 ? ev(1, 1, 0) : null));
  ok(empty.energy === 0 && empty.v <= lv.cruise + 2, "energy: an empty tank can't sprint (back to cruising)");
  // Lane change: 16 ticks across; the outside lane is the longer way round.
  const out = run(withRivals(alone, { v: lv.cruise }), 20, (t) => (t === 1 ? ev(1, 0, 1) : null));
  ok(out.lat === 256 && 256 / SS_LAT_STEP === 16, "lane: a lane change takes 16 ticks");
  const inside = run(withRivals(alone, { v: lv.cruise }), 200);
  const outside = run(withRivals(alone, { v: lv.cruise, lat: 256, lane: 1 }), 200);
  ok(outside.pos === Math.trunc((200 * ((lv.cruise * lv.outer) >> 8))) && outside.pos < inside.pos, "lane: the outside lane covers the level's share of the distance");
  // A rival ahead in your lane at 50, 3 m ahead: you sit on their wheel, in their slipstream, recovering.
  const wheelR = builtRivals((i, t) => (i === 0 ? [3 * SS_M + t * 50, 0, 50] : away(i, t)));
  const held = run(withRivals(wheelR, { v: lv.cruise, energy: 500 }), 300, (t) => (t === 1 ? ev(1, 1, 0) : null));
  ok(rivalAt(wheelR, 0, 300).pos - held.pos >= SS_WHEEL && held.v === 50, "wheel: you can't ride through a rival in your lane (held at their speed, a wheel behind)");
  ok(held.draft === 0 && held.draftTicks > 250, "slipstream: on a rival's wheel you are in their slipstream");
  const rec = run(withRivals(wheelR, { v: 50, energy: 500, pos: 2 * SS_M, draft: 0 }), 100);
  ok(rec.energy === 500 + 100 * lv.regen, "energy: cruising in a slipstream recovers the level's regen a tick");
  const inDraft = run(withRivals(wheelR, { v: 50, energy: 500, pos: 2 * SS_M, draft: 0 }), 100, (t) => (t === 1 ? ev(1, 1, 0) : null));
  ok(inDraft.draft === 0 && inDraft.energy === 500 - 100 * lv.draftCost, "energy: sprinting in a slipstream costs the level's draft cost a tick");
  // The reach: exactly the level's gap.
  const gapR = (g: number) => builtRivals((i, t) => (i === 0 ? [g + t * 50, 0, 50] : away(i, t)));
  ok(slipstreamDraftOf(gapR(lv.draftGap), lv, 0, 0, 0) === 0 && slipstreamDraftOf(gapR(lv.draftGap + 1), lv, 0, 0, 0) === -1, "slipstream: reaches exactly the level's gap behind a rider");
  ok(slipstreamDraftOf(gapR(SS_M), lv, 0, 256, 0) === -1, "slipstream: only in the rider's own lane");
  // Slingshot: jump out of the wheel and pass.
  const sling = run(withRivals(wheelR, { v: 50, energy: 900, pos: 2 * SS_M }), 400, (t) => (t === 100 ? ev(100, 1, 1) : null));
  ok(sling.slings === 1 && (sling.sling & 1) === 1 && sling.passes === 1, "slingshot: a pass out of the rival's slipstream is a slingshot");
  // A rival at 60 (faster than your cruise): swing out cruising and you drop back out of the slipstream; sprint 3 s later.
  const fastR = builtRivals((i, t) => (i === 0 ? [3 * SS_M + t * 60, 0, 60] : away(i, t)));
  const late = run(withRivals(fastR, { v: 60, energy: 900, pos: 2 * SS_M, draft: 0 }), 900, (t) => (t === 100 ? ev(100, 0, 1) : t === 100 + SS_SLING_TICKS + 60 ? ev(t, 1, 1) : null));
  ok(late.passes === 1 && late.slings === 0 && late.lastDraft[0]! < 120, "slingshot: a pass made more than 2 s after leaving the slipstream is not one");
  const twice = run(withRivals(wheelR, { v: 50, energy: 900, pos: 2 * SS_M }), 900, (t) => (t === 100 ? ev(100, 1, 1) : t === 200 ? ev(200, 0, 0) : t === 600 ? ev(600, 1, 1) : null));
  ok(twice.slings <= 1, "slingshot: once a rival");
  // The end.
  const fin = builtRivals((i, t) => (i === 0 ? [SS_DIST - 10 * SS_M + t * 50, 0, 50] : i === 1 ? [SS_DIST - 40 * SS_M + t * 40, 0, 40] : away(i, t)));
  const atLine = run(withRivals(fin, { pos: SS_DIST - 20 * SS_M, v: lv.sprint, lat: 256, lane: 1, energy: SS_E_MAX, sprint: 1 }), 2000);
  ok(atLine.ended === 1 && (atLine.beaten & 1) === 0 && (atLine.beaten & 2) === 2 && (atLine.beaten & 28) === 28, "end: crossing the line beats every rival still out, not those already home");
  const buzz = run(withRivals(builtRivals((i, t) => (i === 0 ? [t * 20, 0, 20] : [-SS_M * 50, 0, 0])), { pos: 0, v: 10 }), SS_RUN_TICKS);
  ok(buzz.ended === 2, "end: the buzzer ends a race not finished");
}

/* 4. The score. */
{
  ok(stdSpecMax(SLIPSTREAM_STD_SPEC) === STD_MAX && SLIPSTREAM_STD_SPEC.parts[0]!.key === "core", "score: the parts sum to 200, the core first");
  const s = slipstreamInit(3);
  const g = slipstreamGameFor("normal");
  ok(g.score(s) === 0, "score: no input scores 0");
  ok(g.score({ ...s, acted: 1, tick: SS_RUN_TICKS, ended: 2, endTick: SS_RUN_TICKS }) === 1, "score: a played run scores at least 1");
  const full = { ...s, acted: 1, tick: s.rivals.par, ended: 1, endTick: s.rivals.par, beaten: 31, draftTicks: 1200, slings: 5, sling: 31 };
  ok(g.score(full) === 200, "score: all five beaten, 20 s in a slipstream, five slingshots and the fastest rival's time is 200");
  ok(g.score({ ...full, beaten: 15 }) === 180, "score: one rival not beaten costs 20");
  ok(g.score({ ...full, ended: 2, endTick: SS_RUN_TICKS, tick: SS_RUN_TICKS }) === 170, "score: no finish, no speed points");
}

/* 5. The server path. */
{
  for (const [seed, skill] of [[101, "weak"], [102, "average"], [103, "great"], [104, "elite"]] as const) {
    const { events, state } = slipstreamBotEvents(seed, "normal", skill);
    const { result } = slipstreamEncodeAndReplay(seed, events, "normal");
    ok(!result.flagged && result.score === slipstreamGameFor("normal").score(state), `replay: ${skill} bot on seed ${seed} replays to its own score (${result.score}) unflagged`);
  }
  const hardBot = slipstreamBotEvents(105, "hard", "good");
  const hr = slipstreamEncodeAndReplay(105, hardBot.events, "hard");
  ok(!hr.result.flagged && hr.result.score === slipstreamGameFor("hard").score(hardBot.state), "replay: a Hard run replays at its level");
  ok(replaySlipstreamRun(105, hr.raw, "normal").flagged, "replay: replayed at the wrong level it is flagged");
  const events = slipstreamBotEvents(106, "normal", "good").events;
  const { raw } = slipstreamEncodeAndReplay(106, events, "normal");
  const decoded = decodeSlipstreamRun(raw);
  ok(decoded.seed === 106 && JSON.stringify(decoded.events) === JSON.stringify(events), "replay: encode → decode keeps the log");
  const tampered = encodeSlipstreamRun({ ...decoded, claimedScore: decoded.claimedScore + 7 });
  ok(replaySlipstreamRun(106, tampered).flagged, "replay: a tampered score is flagged");
  const wild = encodeSlipstreamRun({ ...decoded, events: [ev(5, 9, 9), ev(5, 1, 0), ev(-3, 1, 1), { t: 9, k: 3, a: 0, b: 0, c: 0, d: 0 }] });
  const wr = replaySlipstreamRun(106, wild);
  ok(wr.flagged && wr.inputDiag.clamped + wr.inputDiag.dropped > 0, "replay: out-of-range, out-of-order and unknown inputs are repaired and flagged");
  let crashed = false;
  for (const junk of ["", "|||", "abc", "1|2|x:y|0|", "106|0|1:10:5:5:0:0,1:10:5:5:0:0|4500|"]) {
    try {
      replaySlipstreamRun(106, junk);
    } catch {
      crashed = true;
    }
  }
  ok(!crashed, "replay: garbage never crashes the replay");
  ok(replaySlipstreamRun(106, "").score === 0, "replay: an empty answer scores 0");
}

/* 6. The deal. */
{
  const all = new Set<number>();
  for (const level of SLIPSTREAM_DEAL_LEVELS) {
    const list = SLIPSTREAM_DEALS[level];
    ok(list.length === SLIPSTREAM_DEAL_SIZE && new Set(list).size === list.length, `deal: ${level} holds ${SLIPSTREAM_DEAL_SIZE} distinct seeds`);
    for (const s of list) all.add(s);
    const sample = FULL ? list.map((_, i) => i) : level === "normal" ? [] : [Math.floor(list.length / 2)];
    for (const i of sample) {
      const r = slipstreamOracleRun(list[i]!, level).result;
      ok(r.score === 200 && !r.flagged, `deal: ${level} seed ${list[i]} scores 200 through the server replay (got ${r.score})`);
    }
  }
  ok(all.size === SLIPSTREAM_DEAL_LEVELS.length * SLIPSTREAM_DEAL_SIZE, "deal: no seed in two levels' lists");
  const n = generateSlipstream(12345);
  const h = generateSlipstream(12345, "hard");
  ok(n.slipstreamRev === 1 && !("level" in n) && SLIPSTREAM_DEALS.normal.includes(n.seed), "deal: Normal stores no level and a seed from its list");
  ok(h.level === "hard" && SLIPSTREAM_DEALS.hard.includes(h.seed), "deal: Hard stores its level and a seed from its list");
  ok(
    slipstreamDealOf(n) === n && slipstreamDealOf(h) === h && slipstreamDealOf({ ...n, type: "downhill" }) === null && slipstreamDealOf({ ...n, slipstreamRev: 2 }) === null && slipstreamDealOf({ ...n, level: "silly" }) === null && slipstreamDealOf(null) === null,
    "deal: slipstreamDealOf reads only a Slipstream puzzle",
  );
  if (FULL) {
    let same = true;
    try {
      execFileSync("bun", [new URL("./slipstream-deal.ts", import.meta.url).pathname, "--check"], { stdio: "pipe" });
    } catch {
      same = false;
    }
    ok(same, "deal: the file is what slipstream-deal.ts builds");
  }
}

/* 7. The levels. */
{
  const order = ["easy", "normal", "hard", "expert"] as const;
  const L = order.map((l) => SLIPSTREAM_LEVELS[l]);
  ok(new Set(L.map((l) => JSON.stringify(l))).size === 4, "levels: four distinct levels");
  const down = (f: (l: (typeof L)[number]) => number) => L.every((l, i) => i === 0 || f(l) <= f(L[i - 1]!));
  const up = (f: (l: (typeof L)[number]) => number) => L.every((l, i) => i === 0 || f(l) >= f(L[i - 1]!));
  ok(down((l) => l.eStart) && down((l) => l.draftBonus) && down((l) => l.draftGap) && down((l) => l.regen) && down((l) => l.sprint), "levels: less energy, a weaker and shorter slipstream, step by step");
  ok(up((l) => l.rCruise[0]) && up((l) => l.rCruise[1]) && up((l) => l.rKick[1]) && up((l) => l.rAttack16) && up((l) => l.rKickM[1]), "levels: faster rivals who attack more and kick from further out, step by step");
  for (const [name, l] of order.map((o) => [o, SLIPSTREAM_LEVELS[o]] as const)) {
    ok(((l.sprint * l.outer) >> 8) > l.rKick[1] + l.rStrength[1], `levels: ${name}: your outside-lane sprint (${(l.sprint * l.outer) >> 8}) beats any rival's kick (${l.rKick[1] + l.rStrength[1]})`);
  }
}

/* 8. The arcade-standard entry (arcade-standard-check's parts 1, 3, 4, 5 and 6). */
{
  const t = entry.type;
  ok(stdSpecMax(entry.parts) === STD_MAX && entry.parts[0]?.key === "core" && entry.parts.every((p) => Number.isInteger(p.max) && p.max > 0) && new Set(entry.parts.map((p) => p.key)).size === entry.parts.length, `${t}: parts sum to 200, the core first, whole and unique`);
  ok(entry.parts.every((p) => p.of !== undefined && p.of > 0), `${t}: every part has a positive item count`);
  ok(entry.spec === SLIPSTREAM_STD_SPEC && entry.spec.field === entry.field && entry.spec.rev === entry.rev, `${t}: the sim's spec is the entry's`);
  ok(SLIPSTREAM_ENTRY_SEEDS.length > 0, `${t}: at least one perfect run`);
  for (const r of await entry.perfect()) {
    ok(r.score === STD_MAX, `${t}: perfect run (${r.label}) scores 200 (got ${r.score})`);
    ok(JSON.stringify(Object.keys(r.parts ?? {})) === JSON.stringify(entry.parts.map((p) => p.key)), `${t}: perfect run's parts are the spec's, in order`);
    for (const p of entry.parts) ok(r.parts?.[p.key] === p.max && r.partMaxes?.[p.key] === p.max, `${t}: perfect run (${r.label})'s ${p.key} is its maximum ${p.max} (got ${r.parts?.[p.key]})`);
  }
  for (const r of (await entry.played?.()) ?? []) ok(r.want !== undefined ? r.score === r.want : r.score >= 1, `${t}: ${r.label} scores ${r.want ?? "at least 1"} (got ${r.score})`);
  for (const r of (await entry.idle?.()) ?? []) ok(r.score === 0, `${t}: ${r.label} scores 0 (got ${r.score})`);
  const { slipstreamPuzzleParts } = await import("../src/puzzles/slipstream");
  const help = slipstreamPuzzleParts.instructions.score;
  ok(help.endsWith("Total 200."), `${t}: the help ends "Total 200."`);
  for (const p of entry.parts) ok(help.includes(String(p.max)), `${t}: the help states ${p.label}'s maximum ${p.max}`);
  for (const p of entry.parts.slice(1)) ok(help.includes(p.label), `${t}: the help names ${p.label}`);
  for (const term of entry.help?.terms ?? []) ok(help.includes(term), `${t}: the help says "${term}"`);
  if (entry.core) {
    const coreMax = entry.parts[0]!.max;
    const { fullAt, at, parts: partsOf } = entry.core;
    let lineOk = true;
    for (let v = 0; v <= fullAt; v++) {
      const parts = partsOf(at(v));
      const core = parts?.find((p) => p.key === "core");
      const want = Math.floor((coreMax * Math.min(v, fullAt)) / fullAt);
      const features = (parts ?? []).filter((p) => p.key !== "core").reduce((a, p) => a + p.points, 0);
      if (!core || core.points !== want || features !== 0) {
        lineOk = false;
        failures.push(`${t}: core at ${v} is ${core?.points}, want ${want}, features ${features}`);
        break;
      }
    }
    ok(lineOk, `${t}: the core is a straight line to ${coreMax} at ${fullAt}`);
  }
  if (entry.older) ok(entry.older(), `${t}: a state on no slipstreamRev has no standard parts`);
  await entry.extra?.(ok);
}

if (failures.length) {
  for (const f of failures) console.log(`  - ${f}`);
  console.log(`FAIL slipstream-check: ${failures.length} of ${checks} checks failed`);
  process.exit(1);
}
console.log(`PASS slipstream-check: ${checks} checks (${FULL ? "full" : "quick"} depth)`);
