/**
 * Vertigo (vertigoRev 1, Dec 2026; docs/arcade-standard/vertigo.md). Proves:
 *
 *  1. the levels: GAME_LEVELS' plain data mirrors the sim's VG_LEVELS; each level is harder than the one before it
 *     (quicker, narrower, sharper turns, more weak tiles);
 *  2. every dealt deal reaches 200: the oracle's proved run through the server's own replay scores exactly 200 at
 *     every level on the tuning seeds (0–39) and fresh seeds (10000–10039; CHECKS_FULL=1: 0–199 and 10000–10199),
 *     taking every gem and reaching the gate under the plain pace;
 *  3. the stop rule: no lazy line (holding the centre and hopping every gap and platform on time, or the same with
 *     every boost spent at once) reaches 200 on any deal, and its median stays under half, so the player must read
 *     each course's turns, tiles and platforms;
 *  4. the run and the replay: deterministic (the same log the same checkpoints), tamper-proof (a changed claim or
 *     checkpoint is flagged), a hop in the air and a boost with no cells are refused, the launch only steers, no
 *     input scores 0 and a played run at least 1, the run's limit at 45 s, the gate's win;
 *  5. the sim keeps the engine's rules: no Math.random, Date or performance in the sim, no floats in its state;
 *  6. rooms deal vertigoRev 1 on any seed, the deal stamping the level; the name, the help, the intro line, the level notes.
 *
 *   bun scripts/vertigo-check.ts   (CHECKS_FULL=1 for full depth)
 */
import { readFileSync } from "node:fs";
import {
  VERTIGO_REV, VG_AIR, VG_FINISH, VG_GAP, VG_INPUT, VG_LAUNCH, VG_LAUNCH_TICKS, VG_LEVELS, VG_LEVEL_ORDER, VG_MOVER,
  VG_RUN, VG_RUN_TICKS, VG_U, vertigoGameFor, vertigoScore, vgDeal, vgInit, vgSpeedAt, vgStep, type VgLevel, type VgState,
} from "../src/lib/arcade/vertigo";
import { decodeVertigoRun, encodeVertigoRun, replayVertigoRun } from "../src/lib/duel/vertigo";
import { generateVertigo, pinVertigoPreRace } from "../src/lib/duel/arcade.server";
import { generatePuzzle } from "../src/lib/duel/generate.server";
import { GAME_LEVELS } from "../src/lib/levels/gameLevels";
import { LEVEL_NOTES } from "../src/lib/levels/levelNotes";
import { PUZZLE_INSTRUCTIONS } from "../src/lib/duel/instructions";
import { gameDisplayName } from "../src/lib/duel/gameNames";
import { INTRO_SCORE } from "../src/lib/duel/introScore";
import { vertigoOracleRun } from "./vertigo-oracle";
import { vgSummaryCollector } from "../src/lib/arcade/vertigoSummary";

const FULL = process.env["CHECKS_FULL"] === "1" || process.argv.includes("--full");
const failures: string[] = [];
let passes = 0;
function ok(cond: boolean, label: string): void {
  if (cond) passes++;
  else failures.push(label);
}

/* 1. The levels. */
const cu = (v: number) => Math.round((v / VG_U) * 100) / 100;
for (const level of ["easy", "hard", "expert"] as const) {
  const plain = GAME_LEVELS.vertigo?.levels[level]?.settings as Record<string, unknown> | undefined;
  const r = VG_LEVELS[level];
  ok(
    !!plain &&
      plain["speed"] === Math.round(((r.v * 60) / VG_U) * 100) / 100 &&
      plain["deck"] === cu(r.hw) &&
      plain["glass"] === cu(r.bw) &&
      plain["curve"] === r.k / 1000 &&
      plain["weak"] === r.weak &&
      plain["swing"] === r.swing &&
      plain["platforms"] === r.need.filter(([c]) => c === "M").length,
    `levels: GAME_LEVELS.vertigo.${level} mirrors VG_LEVELS.${level}`,
  );
}
for (let i = 1; i < VG_LEVEL_ORDER.length; i++) {
  const a = VG_LEVELS[VG_LEVEL_ORDER[i - 1]!];
  const b = VG_LEVELS[VG_LEVEL_ORDER[i]!];
  ok(b.v > a.v && b.hw < a.hw && b.bw < a.bw && b.k > a.k && b.drift > a.drift && b.weak > a.weak, `levels: ${VG_LEVEL_ORDER[i]} is harder than ${VG_LEVEL_ORDER[i - 1]}`);
}

/* 2. Every dealt deal reaches 200 through the server's replay. */
const seeds = [...Array.from({ length: FULL ? 200 : 40 }, (_, i) => i), ...Array.from({ length: FULL ? 200 : 40 }, (_, i) => 10000 + i)];
for (const level of VG_LEVEL_ORDER) {
  let all = true;
  let worst = "";
  for (const seed of seeds) {
    const { result } = vertigoOracleRun(seed, level);
    const deal = vgDeal(seed, level);
    if (result.score !== 200 || result.flagged || !result.finished || result.gems !== result.gemsTotal || result.state.endTick >= deal.plain) {
      all = false;
      worst ||= `seed ${seed}: ${result.score}`;
    }
  }
  ok(all, `200: every ${level} deal (${seeds.length} seeds) scores exactly 200 through the server replay, every gem taken under the plain pace${worst ? ` (${worst})` : ""}`);
}

/* 3. The stop rule. */
function lazyRun(seed: number, level: VgLevel, boostAll: boolean): number {
  const d = vgDeal(seed, level);
  const g = vertigoGameFor(level);
  let s = g.init(seed);
  while (!g.isOver(s)) {
    const t = s.tick + 1;
    const p = d.pieces[s.pi]!;
    const nx = d.pieces[s.pi + 1];
    const a = -s.tu;
    let b = 0;
    let c = 0;
    const D = VG_AIR * vgSpeedAt(d, s.s);
    if (s.phase === VG_RUN && s.air === 0 && nx && (nx.kind === VG_GAP || nx.kind === VG_MOVER) && nx.s1 - s.s < (D - (nx.s2 - nx.s1)) / 2 + 60) b = 1;
    if (s.phase === VG_RUN && s.boost === 0 && s.cells > 0 && (boostAll || p.kind === VG_FINISH || nx?.kind === VG_FINISH)) c = 1;
    s = g.step(s, a || b || c ? { t, k: VG_INPUT, a, b, c, d: 0 } : null);
  }
  return vertigoScore(s);
}
for (const level of VG_LEVEL_ORDER) {
  for (const boostAll of [false, true]) {
    const scores = seeds.slice(0, FULL ? 120 : 30).map((seed) => lazyRun(seed, level, boostAll)).sort((x, y) => x - y);
    const med = scores[scores.length >> 1]!;
    const top = scores[scores.length - 1]!;
    ok(top < 200 && med < 100, `stop rule: at ${level} the lazy centre line${boostAll ? " boosting at once" : ""} never reaches 200 (best ${top}, median ${med} of ${scores.length})`);
  }
}

/* 4. The run and the replay. */
{
  const level: VgLevel = "normal";
  const { raw, result } = vertigoOracleRun(77, level);
  const again = vertigoOracleRun(77, level);
  ok(raw === again.raw && result.score === again.result.score, "replay: the same log, the same run and score");
  const decoded = decodeVertigoRun(raw);
  const tampered = encodeVertigoRun({ ...decoded, claimedScore: 150 });
  ok(replayVertigoRun(77, tampered, 1).flagged, "replay: a changed claimed score is flagged");
  const cps = decoded.checkpoints.map((c, i) => (i === 0 ? { ...c, checksum: (c.checksum ^ 1) >>> 0 } : c));
  ok(cps.length > 0 && replayVertigoRun(77, encodeVertigoRun({ ...decoded, checkpoints: cps }), 1).flagged, "replay: a changed checkpoint is flagged");
  ok(result.state.ended === 1 && result.finished && result.coursePct === 100, "run: through the gate ends the run with a win");
  const g = vertigoGameFor(level);
  let s: VgState = g.init(3);
  s = vgStep(s, { t: 1, k: VG_INPUT, a: 0, b: 1, c: 1 });
  ok(s.phase === VG_LAUNCH && s.hops === 0 && s.boosts === 0 && s.rejects === 2, "input: the launch only steers (a hop or a boost there is refused)");
  while (s.tick < VG_LAUNCH_TICKS) s = vgStep(s, null);
  s = vgStep(s, { t: s.tick + 1, k: VG_INPUT, a: 0, b: 1, c: 0 });
  const hops = s.hops;
  s = vgStep(s, { t: s.tick + 1, k: VG_INPUT, a: 0, b: 1, c: 0 });
  ok(hops === 1 && s.hops === 1 && s.rejects === 3, "input: a second hop in the air is refused");
  s = vgStep(s, { t: s.tick + 1, k: VG_INPUT, a: 0, b: 0, c: 1 });
  const boosts = s.boosts;
  s = vgStep(s, { t: s.tick + 1, k: VG_INPUT, a: 0, b: 0, c: 1 });
  ok(boosts === 1 && s.boosts === 1 && s.cells === 0, "input: a boost spends a cell; none left, none fires");
  const idle = (() => {
    let x = g.init(9);
    while (!g.isOver(x)) x = vgStep(x, null);
    return x;
  })();
  ok(vertigoScore(idle) === 0 && idle.ended !== 1, "run: no input scores 0");
  ok(vertigoScore({ ...idle, acted: 1 }) >= 1, "run: a played run scores at least 1");
  ok(g.runTicks === VG_RUN_TICKS && VG_RUN_TICKS === 2700, "run: the run's limit is 45 s");
  const range = g.inputRanges?.[0];
  ok(!!range && range.k === VG_INPUT, "input: one input kind with declared ranges");
}

/* 5. The engine's rules in the sim's source. */
{
  const src = readFileSync(new URL("../src/lib/arcade/vertigo.ts", import.meta.url), "utf8").replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, "");
  ok(!/Math\.random|Date\.|performance\.|Math\.(sin|cos|sqrt|atan|hypot|pow)\b/.test(src), "engine: no Math.random, clock or float trig in the sim");
  let s = vgInit(4, "expert");
  const ints = (o: VgState) => Object.values(o).every((v) => (Array.isArray(v) ? v.every(Number.isInteger) : typeof v !== "number" || Number.isInteger(v)));
  let all = ints(s);
  const proof = vgDeal(4, "expert").proof;
  let i = 0;
  while (!s.ended) {
    const e = proof[i] && proof[i]!.t === s.tick + 1 ? proof[i++]! : null;
    s = vgStep(s, e);
    all &&= ints(s);
  }
  ok(all, "engine: every number in the state is an integer, every tick of a run");
}

/* 6. Rooms, names and words. */
{
  // vertigoRev 2 (the race) is dealt since 22 Dec 2026 (vertigo-race-check); this section deals the era before it.
  pinVertigoPreRace(true);
  const dealt = generateVertigo();
  ok(dealt.type === "vertigo" && dealt.vertigoRev === VERTIGO_REV && Number.isInteger(dealt.seed), "deal: rooms deal vertigoRev 1 on a seed");
  const hard = generatePuzzle("vertigo", { level: "hard" }) as { level?: string; vertigoRev?: number };
  const normal = generatePuzzle("vertigo", {}) as { level?: string };
  pinVertigoPreRace(false);
  ok(hard.level === "hard" && hard.vertigoRev === 1 && normal.level === undefined, "deal: the deal stamps a level other than Normal, and none at Normal");
  ok(gameDisplayName("vertigo") === "Vertigo", "name: Vertigo");
  ok(!!PUZZLE_INSTRUCTIONS.vertigo && /hop/i.test(JSON.stringify(PUZZLE_INSTRUCTIONS.vertigo)) && /boost/i.test(JSON.stringify(PUZZLE_INSTRUCTIONS.vertigo)), "help: says how to steer, hop and boost");
  ok(/Up to 200\./.test(INTRO_SCORE.vertigo ?? ""), "intro: the score line, up to 200");
  ok(["easy", "hard", "expert"].every((l) => !!LEVEL_NOTES.vertigo?.[l as "easy"]), "levels: a note for every level beyond Normal");
}

/* 7. The reveal's run summary (display only) is the server's own replay watched: its counts equal the replay's. */
{
  let same = true;
  for (const level of ["normal", "expert"] as const) {
    for (const [seed, cut] of [[11, Infinity], [12, 700]] as const) {
      const run = vertigoOracleRun(seed, level);
      const raw = cut === Infinity ? run.raw : encodeVertigoRun({ seed, claimedScore: 0, events: run.events.filter((e) => e.t <= cut), endTick: 0, checkpoints: [] } as never);
      const c = vgSummaryCollector();
      const r = replayVertigoRun(seed, raw, 1, level === "normal" ? undefined : level, c.observe);
      const sum = c.finish(r.state);
      const got = sum.got.filter(Boolean).length;
      if (sum.gems !== r.gems || got !== r.gems || sum.got.length !== r.gemsTotal || sum.boosts !== r.boosts || (sum.ended === 1) !== r.finished || sum.line.length < 10) same = false;
    }
  }
  ok(same, "reveal: the run summary's gems, boosts and finish equal the server replay's (a finished run and a fall, Normal and Expert)");
}

if (failures.length) {
  console.log(failures.map((f) => `  - ${f}`).join("\n"));
  console.log(`FAIL vertigo-check: ${failures.length} of ${passes + failures.length} checks failed`);
  process.exit(1);
}
console.log(`PASS vertigo-check: ${passes} checks — every deal at every level reaches 200 through the server replay (${seeds.length} seeds a level${FULL ? ", full depth" : ""}), the stop rule holds, the replay is tamper-proof`);
