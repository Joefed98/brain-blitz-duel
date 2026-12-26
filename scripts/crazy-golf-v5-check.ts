/**
 * crazy-golf-v5-check (the signed Sports redesign, gallery #715, Dec 2026; docs/arcade-standard/minigolf.md "golfRev 5"):
 * Crazy Golf golfRev 5, and that every older stamp is untouched.
 *
 *  - legacy identity: 40 golfRev 4 runs recorded from main's code before golfRev 5 (scripts/fixtures/minigolf-v4-legacy.json,
 *    scripts/minigolf-v4-legacy-record.ts: 10 a level, witnesses, realistic elite runs and seeded putts and chips) replay
 *    on golfRev 4 through the server's replay to the stored score, unflagged; golfRev 4's holes have no pads;
 *  - the deal: rooms deal golfRev 5 at every level from golfRev 5's bank (each slot's ids, the bank's par at the level,
 *    the level stamped off Normal); with minigolfPreSig pinned they deal golfRev 4 exactly as before;
 *  - every hole of golfRev 5's bank at every level: its witness, played inside a course on the real game and replayed
 *    by the server, holes in its proven strokes (never above par) within its bank time `t`;
 *  - every dealt course reaches 200: 120 seeded deals a level (pickMinigolfHolesV5) and each level's fallback course,
 *    their witnesses through the server's replay score exactly 200, unflagged; the deal's two conditions (the witnesses'
 *    time within the level's Speed time, under par on at least its Under par count) hold on every one;
 *  - the parts: Holes 120 + Par 40 + Under par 20 + Speed 20 = 200 (arcadeStandard's spec), each a server count summing
 *    to the score; par from the realistic elite (never below the best route, at most 6);
 *  - the pads: a chip landing on a rubber pad stops dead, on a spring hops on (MG_SPRING_T ticks, over walls: only the
 *    fence meets it), on a gold plate is kicked along its arrow; a putt rolls over every pad unchanged; the witnesses
 *    land on pads (the signature is played);
 *  - the cuts: every template V5_CUTS names loses exactly those obstacles; nothing else moves;
 *  - determinism: the same log replays the same checkpoints; random putts and chips replay to the live score.
 *
 *   bun scripts/crazy-golf-v5-check.ts
 */
import { readFileSync } from "node:fs";
import { STD_MAX, stdFinal } from "../src/lib/arcade/arcadeStandard";
import { fp, recordInput, type ArcadeInputEvent } from "../src/lib/arcade/engine";
import {
  MG_AIM,
  MG_INPUT_CHIP,
  MG_INPUT_PUTT,
  MG_LEVEL_NAMES,
  MG_PAD_ABSORB,
  MG_PAD_DEFLECT,
  MG_PAD_SPRING,
  MG_SPRING_T,
  MG_V5_FIGURES,
  MINIGOLF_REV_D6,
  MINIGOLF_REV_SIG,
  MINIGOLF_STD_SPEC_V5,
  mgHoleV5,
  mgRollTickV3,
  minigolfCheckpoint,
  minigolfGameFor,
  minigolfStdParts,
  type MgLevel,
  type MinigolfState,
} from "../src/lib/arcade/minigolf";
import { buildHoleV3, holeIdsForSlot } from "../src/lib/arcade/minigolfHolesV3";
import { V5_CUTS } from "../src/lib/arcade/minigolfHolesV5";
import { encodeSportsRun, SPORTS_CHECKPOINT_INTERVAL, type SportsCheckpoint } from "../src/lib/arcade/sportsKit";
import { setDealPin } from "../src/lib/duel/dealEra";
import { replayMinigolfPuzzle, replayMinigolfRun } from "../src/lib/duel/minigolf";
import { MINIGOLF_HOLES_BANK } from "../src/lib/duel/minigolfHolesBank.server";
import { MINIGOLF_HOLES_BANK_V5 } from "../src/lib/duel/minigolfHolesBankV5.server";
import { generateMinigolf, pickMinigolfHolesV5 } from "../src/lib/duel/sports.server";
import type { MinigolfPuzzleData } from "../src/lib/duel/types";
import { playCourseV5, WITNESS_FILE_V5, ELITE_FILE_V5, PAR_MAX } from "./minigolf-holes-bank-v5";
import { witnessKey, type WitnessFile } from "./minigolf-holes-bank";

let checks = 0;
const failures: string[] = [];
const ok = (cond: boolean, what: string) => {
  checks++;
  if (!cond) failures.push(what);
};

const W = JSON.parse(readFileSync(WITNESS_FILE_V5, "utf8")) as WitnessFile;
const ELITE = JSON.parse(readFileSync(ELITE_FILE_V5, "utf8")) as Record<string, number[]>;
const at = (lv: MgLevel) => MG_LEVEL_NAMES.indexOf(lv);
const levelOf = (lv: MgLevel) => (lv === "normal" ? {} : { level: lv as "easy" | "hard" | "expert" });

function seeded(seed: number): () => number {
  let x = seed >>> 0 || 1;
  return () => {
    x = (Math.imul(x, 1103515245) + 12345) >>> 0;
    return ((Math.imul(x ^ (x >>> 15), 0x2c1b3c6d) >>> 0) ^ (x >>> 7)) >>> 0;
  };
}

/** A course's witnesses on the real game, replayed by the server. */
function proveCourse(holes: readonly number[], pars: readonly number[], lv: MgLevel) {
  const { events, state, checkpoints } = playCourseV5(holes, pars, lv, W);
  const g = minigolfGameFor(pars, MINIGOLF_REV_SIG, { holes, level: lv });
  const raw = encodeSportsRun({ seed: 11, claimedScore: g.score(state), events, endTick: state.tick, checkpoints });
  const puzzle: MinigolfPuzzleData = { type: "minigolf", seed: 11, golfRev: MINIGOLF_REV_SIG, holes: [...holes], pars: [...pars], ...levelOf(lv) };
  return { live: state, run: replayMinigolfPuzzle(puzzle, raw) };
}

// ---------------------------------------------------------------- legacy identity
{
  const legacy = JSON.parse(readFileSync(new URL("./fixtures/minigolf-v4-legacy.json", import.meta.url), "utf8")) as { puzzle: MinigolfPuzzleData; how: string; raw: string; score: number }[];
  ok(legacy.length === 40, `the golfRev 4 legacy fixture holds 40 runs (${legacy.length})`);
  for (const [lv, n] of MG_LEVEL_NAMES.map((lv) => [lv, legacy.filter((r) => (r.puzzle.level ?? "normal") === lv).length] as const)) ok(n === 10, `the legacy fixture has 10 ${lv} runs (${n})`);
  for (const r of legacy) {
    const run = replayMinigolfPuzzle(r.puzzle, r.raw);
    ok(r.puzzle.golfRev === MINIGOLF_REV_D6, `legacy ${r.puzzle.seed}: a golfRev 4 puzzle`);
    ok(!run.flagged && run.score === r.score, `legacy ${r.puzzle.seed} (${r.puzzle.level ?? "normal"}, ${r.how}): replays on golfRev 4 to ${r.score} (got ${run.score}${run.flagged ? ", flagged" : ""})`);
    ok(run.state.course.every((h) => !h.pads && !h.fence), `legacy ${r.puzzle.seed}: golfRev 4's holes have no pads`);
  }
  ok(legacy.some((r) => r.score === 200) && legacy.some((r) => r.score < 100), "the legacy runs span perfect and poor play");
}

// golfRev 6 is what rooms deal since 22 Dec 2026 (minigolf-v6-check): this check reads golfRev 5's deals.
setDealPin("minigolfPreAgreed", true);

// ---------------------------------------------------------------- the deal
{
  for (const lv of MG_LEVEL_NAMES) {
    for (let n = 0; n < 30; n++) {
      const p = generateMinigolf(lv) as MinigolfPuzzleData;
      const okSlots = (p.holes ?? []).every((id, i) => MINIGOLF_HOLES_BANK_V5[i]!.some((e) => e.id === id));
      const parsOk = (p.holes ?? []).every((id, i) => MINIGOLF_HOLES_BANK_V5[i]!.find((e) => e.id === id)?.pars[at(lv)] === p.pars[i]);
      ok(p.golfRev === MINIGOLF_REV_SIG && okSlots && parsOk && (p.level ?? "normal") === lv, `${lv} deal ${n}: golfRev 5, one bank hole a slot, the bank's par, the level stamped`);
    }
    const was = setDealPin("minigolfPreSig", true);
    const p4 = generateMinigolf(lv) as MinigolfPuzzleData;
    setDealPin("minigolfPreSig", was);
    const v3ok = (p4.holes ?? []).every((id, i) => MINIGOLF_HOLES_BANK[i]!.some((e) => e.id === id && e.pars[at(lv)] === p4.pars[i]));
    ok(p4.golfRev === MINIGOLF_REV_D6 && v3ok, `${lv}: with minigolfPreSig pinned the deal is golfRev 4's, from golfRev 3's bank`);
  }
}

// ---------------------------------------------------------------- the bank, hole by hole
let padLandings = 0;
let springs = 0;
{
  for (let slot = 0; slot < 5; slot++) {
    const ids = holeIdsForSlot(slot);
    const kept = MINIGOLF_HOLES_BANK_V5[slot]!;
    ok(kept.length >= 40, `slot ${slot + 1}: at least 40 holes in golfRev 5's bank (${kept.length})`);
    ok(kept.every((e) => ids.includes(e.id)), `slot ${slot + 1}: every bank hole is the slot's own`);
  }
  for (const lv of MG_LEVEL_NAMES) {
    const len = Math.max(...MINIGOLF_HOLES_BANK_V5.map((s) => s.length));
    for (let k = 0; k < len; k++) {
      const picks = MINIGOLF_HOLES_BANK_V5.map((s) => s[k % s.length]!);
      const holes = picks.map((e) => e.id);
      const pars = picks.map((e) => e.pars[at(lv)]!);
      const { live, run } = proveCourse(holes, pars, lv);
      ok(!run.flagged && run.state.holed.every((v) => v === 1), `${lv} course ${holes.join("-")}: every witness holes (server replay)`);
      padLandings += run.state.pads ?? 0;
      for (let i = 0; i < 5; i++) {
        const e = picks[i]!;
        ok(run.state.taken[i] === e.best[at(lv)], `${lv} hole ${e.id}: holed in its proven ${e.best[at(lv)]} (got ${run.state.taken[i]})`);
        ok(e.best[at(lv)]! <= e.pars[at(lv)]! && e.pars[at(lv)]! <= PAR_MAX, `${lv} hole ${e.id}: best ≤ par ≤ ${PAR_MAX}`);
        const runs = ELITE[witnessKey(e.id, lv)] ?? [];
        const med = [...runs].sort((a, b) => a - b)[Math.floor(runs.length / 2)];
        ok(runs.length === 5 && e.pars[at(lv)] === Math.min(PAR_MAX, Math.max(e.best[at(lv)]!, med ?? 99)), `${lv} hole ${e.id}: par is the elite's median of five (never below best, at most ${PAR_MAX})`);
      }
      ok(live.finishTick > 0 && live.finishTick <= picks.reduce((a, e) => a + e.t[at(lv)]!, 0), `${lv} course ${holes.join("-")}: finished within the bank's summed time`);
    }
  }
  // Springs among the witnesses: count the spring landings (one hole at a time is enough for a census).
  for (const lv of MG_LEVEL_NAMES)
    for (const slot of MINIGOLF_HOLES_BANK_V5)
      for (const e of slot) {
        const wit = W[witnessKey(e.id, lv)];
        if (!wit) continue;
        const h = mgHoleV5(e.id, 0, lv);
        if (!(h.pads ?? []).some((p) => p.kind === MG_PAD_SPRING)) continue;
        if (wit.shots.some(([k]) => k === MG_INPUT_CHIP)) springs++;
      }
  ok(padLandings > 0, `the witnesses land on pads (${padLandings} landings)`);
  ok(springs > 0, `some witness routes chip on holes with a spring (${springs})`);
}

// ---------------------------------------------------------------- every dealt course reaches 200
{
  for (const lv of MG_LEVEL_NAMES) {
    const budget = MG_V5_FIGURES[lv].fullByS * 60;
    let lowest = 200;
    const courses: { picks: ReturnType<typeof pickMinigolfHolesV5>; label: string }[] = [];
    const r = seeded(97 + at(lv) * 1009);
    for (let n = 0; n < 120; n++) courses.push({ picks: pickMinigolfHolesV5(lv, r), label: `deal ${n}` });
    courses.push({ picks: pickMinigolfHolesV5(lv, () => 0), label: "a draw of zeros" });
    // The fallback: a draw that never fits (its picks are each slot's quickest under-par hole).
    const fallback = MINIGOLF_HOLES_BANK_V5.map((slot) =>
      slot.reduce((a, e) => {
        const ua = a.best[at(lv)]! < a.pars[at(lv)]! ? 0 : 1;
        const ue = e.best[at(lv)]! < e.pars[at(lv)]! ? 0 : 1;
        return ue < ua || (ue === ua && e.t[at(lv)]! < a.t[at(lv)]!) ? e : a;
      }),
    );
    courses.push({ picks: fallback, label: "the fallback" });
    for (const c of courses) {
      const sum = c.picks.reduce((a, e) => a + e.t[at(lv)]!, 0);
      const unders = c.picks.filter((e) => e.best[at(lv)]! < e.pars[at(lv)]!).length;
      ok(sum <= budget && unders >= MG_V5_FIGURES[lv].underFull, `${lv} ${c.label}: witnesses within ${MG_V5_FIGURES[lv].fullByS} s (${sum} ticks) and under par on ${unders} ≥ ${MG_V5_FIGURES[lv].underFull}`);
      const { run } = proveCourse(c.picks.map((e) => e.id), c.picks.map((e) => e.pars[at(lv)]!), lv);
      lowest = Math.min(lowest, run.flagged ? -1 : run.score);
      ok(!run.flagged && run.score === 200, `${lv} ${c.label} (${c.picks.map((e) => e.id).join("-")}): the witness scores 200 through the server's replay (got ${run.score})`);
      const parts = minigolfStdParts(run.state) ?? [];
      ok(parts.map((p) => p.points).join(" ") === "120 40 20 20", `${lv} ${c.label}: Holes 120, Par 40, Under par 20, Speed 20 (got ${parts.map((p) => p.points).join(" ")})`);
    }
    ok(lowest === 200, `${lv}: every dealt course tried reaches 200 (lowest ${lowest})`);
  }
}

// ---------------------------------------------------------------- the parts
{
  ok(MINIGOLF_STD_SPEC_V5.rev === MINIGOLF_REV_SIG, "golfRev 5's spec is its own");
  ok(MINIGOLF_STD_SPEC_V5.parts.map((p) => `${p.key}:${p.max}`).join(" ") === "core:120 par:40 under:20 speed:20", "golfRev 5's parts: Holes 120, Par 40, Under par 20, Speed 20");
  ok(MINIGOLF_STD_SPEC_V5.parts.reduce((a, p) => a + p.max, 0) === STD_MAX, "golfRev 5's parts sum to 200");
}

// ---------------------------------------------------------------- the pads
{
  const byKind = new Map<number, { id: number; lv: MgLevel }>();
  for (const lv of MG_LEVEL_NAMES)
    for (const slot of MINIGOLF_HOLES_BANK_V5)
      for (const e of slot)
        for (const p of mgHoleV5(e.id, 0, lv).pads ?? []) if (!byKind.has(p.kind)) byKind.set(p.kind, { id: e.id, lv });
  ok(byKind.size === 3, `the bank's holes carry all three pads (${[...byKind.keys()].join(",")})`);
  for (const [kind, { id, lv }] of byKind) {
    const h = mgHoleV5(id, 0, lv);
    const p = h.pads!.find((q) => q.kind === kind)!;
    // A chip landing on the pad's centre this tick (coming from 2 px back), heading +x.
    const ball = { x: p.x - fp(2), y: p.y, vx: fp(2), vy: 0, air: 1, hop: 0 };
    const r = mgRollTickV3(h, ball, 30, 600);
    ok(r.pad === kind, `pad ${kind} on hole ${id}: a landing on it reports it`);
    if (kind === MG_PAD_ABSORB) ok(ball.vx === 0 && ball.vy === 0 && ball.air === 0, `rubber pad on hole ${id}: the ball stops dead`);
    if (kind === MG_PAD_SPRING) ok(ball.air === MG_SPRING_T && (ball.hop ?? 0) > 0 && ball.vx > 0, `spring on hole ${id}: the ball hops on for ${MG_SPRING_T} ticks (air ${ball.air}, hop ${ball.hop})`);
    if (kind === MG_PAD_DEFLECT) {
      const dot = ball.vx * p.dx + ball.vy * p.dy;
      const cross = Math.abs(ball.vx * p.dy - ball.vy * p.dx);
      ok(dot > 0 && cross <= Math.abs(dot) / 40 + 4096, `gold plate on hole ${id}: the ball is kicked along its arrow`);
    }
    // A putt rolling over the same spot is not touched by the pad.
    const roll = { x: p.x - fp(3), y: p.y, vx: fp(3), vy: 0, air: 0, hop: 0 };
    const rr = mgRollTickV3(h, roll, 30, 600);
    ok(rr.pad === undefined && roll.air === 0 && roll.vx > 0, `pad ${kind} on hole ${id}: a putt rolls over it`);
  }
}

// ---------------------------------------------------------------- the cuts
{
  let cutTemplates = 0;
  for (const [tpl, cut] of Object.entries(V5_CUTS)) {
    const id = Number(tpl) * 100;
    const h3 = buildHoleV3(id, 0, "normal");
    const h5 = mgHoleV5(id, 0, "normal");
    const lost = (cut.rocks?.length ?? 0);
    ok(h5.rocks.length === h3.rocks.length - lost, `template ${tpl}: golfRev 5 cuts ${lost} boulder(s) (${h3.rocks.length} → ${h5.rocks.length})`);
    ok((h5.hills?.length ?? 0) === (h3.hills?.length ?? 0) - (cut.hills?.length ?? 0), `template ${tpl}: golfRev 5 cuts its named hill(s)`);
    ok((h5.gates?.length ?? 0) === (h3.gates?.length ?? 0) && (h5.windmills?.length ?? 0) === (h3.windmills?.length ?? 0) && (h5.tunnels?.length ?? 0) === (h3.tunnels?.length ?? 0), `template ${tpl}: the classics stay (gates, windmills, tunnels)`);
    ok(h5.poly.join(",") === h3.poly.join(",") && h5.cup.x === h3.cup.x && h5.cup.y === h3.cup.y && h5.tee.x === h3.tee.x, `template ${tpl}: the outline, tee and cup are golfRev 3's`);
    cutTemplates++;
  }
  ok(cutTemplates === 10, `ten templates lose a redundant obstacle (${cutTemplates})`);
}

// ---------------------------------------------------------------- determinism and random play
{
  const r = seeded(4242);
  for (const lv of MG_LEVEL_NAMES)
    for (let n = 0; n < 6; n++) {
      const picks = pickMinigolfHolesV5(lv, r);
      const holes = picks.map((e) => e.id);
      const pars = picks.map((e) => e.pars[at(lv)]!);
      const g = minigolfGameFor(pars, MINIGOLF_REV_SIG, { holes, level: lv });
      let s: MinigolfState = g.init(5);
      const events: ArcadeInputEvent[] = [];
      const byTick = new Map<number, ArcadeInputEvent>();
      const cps: SportsCheckpoint[] = [];
      while (!g.isOver(s)) {
        const t = s.tick + 1;
        if (s.phase === MG_AIM && r() % 40 === 0) {
          const chip = r() % 3 === 0;
          const ang = ((r() % 3600) / 3600) * Math.PI * 2;
          recordInput(events, { t, k: chip ? MG_INPUT_CHIP : MG_INPUT_PUTT, a: Math.round(Math.cos(ang) * 4000), b: Math.round(Math.sin(ang) * 4000), c: 50 + (r() % 950), d: 0 }, g.inputRanges);
          byTick.set(t, events[events.length - 1]!);
        }
        s = g.step(s, byTick.get(t) ?? null);
        if (s.tick % SPORTS_CHECKPOINT_INTERVAL === 0) cps.push(minigolfCheckpoint(s));
      }
      const raw = encodeSportsRun({ seed: 5, claimedScore: g.score(s), events, endTick: s.tick, checkpoints: cps });
      const a = replayMinigolfRun(5, raw, pars, MINIGOLF_REV_SIG, { holes, level: lv });
      const b = replayMinigolfRun(5, raw, pars, MINIGOLF_REV_SIG, { holes, level: lv });
      ok(!a.flagged && a.score === g.score(s), `${lv} random run ${n}: replays to its live score (${a.score} vs ${g.score(s)})`);
      ok(JSON.stringify(a.checkpoints) === JSON.stringify(b.checkpoints), `${lv} random run ${n}: the same log replays the same twice`);
      const parts = minigolfStdParts(a.state) ?? [];
      ok(parts.length === 4 && stdFinal(parts.reduce((x, p) => x + p.points, 0), a.state.acted === 1) === a.score, `${lv} random run ${n}: four parts summing to the score`);
    }
  const g = minigolfGameFor(MINIGOLF_HOLES_BANK_V5.map((s) => s[0]!.pars[1]!), MINIGOLF_REV_SIG, { holes: MINIGOLF_HOLES_BANK_V5.map((s) => s[0]!.id) });
  let s = g.init(1);
  while (!g.isOver(s)) s = g.step(s, null);
  ok(g.score(s) === 0, "no input scores 0 on golfRev 5");
}

if (failures.length) {
  for (const f of failures.slice(0, 40)) console.log(`FAIL: ${f}`);
  console.log(`FAIL: ${failures.length} of ${checks} crazy-golf-v5 checks`);
  process.exit(1);
}
console.log(`PASS: ${checks} crazy-golf-v5 checks (${padLandings} pad landings in the bank's witnesses; ${springs} chip routes on spring holes)`);
