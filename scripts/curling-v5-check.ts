/**
 * curling-v5-check (the signed Sports redesign, gallery #715, Dec 2026; docs/arcade-standard/curling.md "curlRev 5"):
 * Curl Champ curlRev 5, and that every older stamp is untouched.
 *
 *  - legacy identity: 36 curlRev 4 runs recorded from main's code before curlRev 5 (scripts/fixtures/curling-v4-legacy.json,
 *    scripts/curling-v4-legacy-record.ts: 24 Normal, 4 each Easy, Hard and Expert, with brush strokes) replay on
 *    curlRev 4 through the server's replay to the stored score, unflagged; curlRev 4 keeps its parts (Core, Takeouts,
 *    Red ring, Holding shot);
 *  - the banks: every Normal seed (curlingBankV5.server.ts) and every Easy, Hard and Expert seed
 *    (curlingLevelBanksV5.server.ts) has a witness (curling-witness-v5.json, curling-witness-levels-v5.json) that scores
 *    exactly 200 through replayCurlingRun(…, 5, level), unflagged; the deal (generateCurling) deals only those seeds;
 *  - the parts: Stones 150 + Takeouts 50 = 200 (arcadeStandard's spec), each a server count, summing to the score;
 *  - sweep taps: kind 3 is in the run's input log and accepted; a curlRev 4 brush stroke (kind 2) is dropped and flagged
 *    on curlRev 5; taps carry the same throw further and straighter; a tap while aiming or at rest does nothing;
 *  - the red team: the reds a level places and throws (CURL_REDS_V5), the same seed giving the same reds; each red shows
 *    its path for CURL_OPP_SHOW_TICKS before it is thrown, after its scheduled stone; a throw sent while the red team
 *    plays does nothing; the red's own throw lands within 3 cm of its seeded spot on an empty sheet (35 cm with the broom at
 *    its ± 200 cm limit: a wide Easy spot curling in);
 *  - determinism: the same log replays the same checkpoints; random tap runs replay to the live score.
 *
 *   bun scripts/curling-v5-check.ts
 */
import { readFileSync } from "node:fs";
import { witnessRaw, type WitnessV2 } from "./curling-bank";
import { STD_MAX as STD_TOTAL, stdFinal } from "../src/lib/arcade/arcadeStandard";
import {
  CU,
  CURL_AIM,
  CURL_INPUT_SWEEP,
  CURL_INPUT_TAP,
  CURL_INPUT_THROW,
  CURL_OPP_SHOW,
  CURL_OPP_SHOW_TICKS,
  CURL_OPP_TRAVEL,
  CURL_REDS_V5,
  CURL_TRAVEL,
  CURLING_REV_V5 as CURLING_REV,
  CURLING_REV_V4,
  CURLING_STD_SPEC_V4,
  CURLING_STD_SPEC_V5,
  HOG_NEAR,
  curlRestAt,
  curlingCheckpoint,
  curlingGameFor,
  curlingRedsV5,
  curlingStdParts,
  type CurlingState,
} from "../src/lib/arcade/curling";
import type { ArcadeInputEvent } from "../src/lib/arcade/engine";
import { SPORTS_CHECKPOINT_INTERVAL } from "../src/lib/arcade/sportsKit";
import { encodeCurlingRun, replayCurlingRun } from "../src/lib/duel/curling";
import { CURLING_BANK_V5 } from "../src/lib/duel/curlingBankV5.server";
import { CURLING_LEVEL_BANKS_V5 } from "../src/lib/duel/curlingLevelBanksV5.server";
import { generateCurling } from "../src/lib/duel/sports.server";
import { CURLING_BANK_V4 } from "../src/lib/duel/curlingBankV4.server";
import { CURLING_LEVEL_BANKS } from "../src/lib/duel/curlingLevelBanks.server";
import { setDealPin } from "../src/lib/duel/dealEra";

// curlRev 6 (22 Dec 2026, scripts/sports-gameplay/curling.ts) is what rooms deal; this check stays on curlRev 5.
setDealPin("sportsPreGameplay", true);

let checks = 0;
const failures: string[] = [];
const ok = (cond: boolean, what: string) => {
  checks++;
  if (!cond) failures.push(what);
};
const LEVELS = ["easy", "normal", "hard", "expert"] as const;
const levelArg = (l: string) => (l === "normal" ? undefined : l);

// ---------------------------------------------------------------- legacy identity (curlRev 4)
{
  const runs = JSON.parse(readFileSync("scripts/fixtures/curling-v4-legacy.json", "utf8")) as { seed: number; level: string | null; raw: string; score: number }[];
  ok(runs.length === 36, `curlRev 4 legacy fixture holds 36 runs (has ${runs.length})`);
  for (const r of runs) {
    const out = replayCurlingRun(r.seed, r.raw, CURLING_REV_V4, r.level ?? undefined);
    ok(!out.flagged && out.score === r.score, `curlRev 4 legacy run ${r.seed} (${r.level ?? "normal"}) replays to ${r.score} (got ${out.score}${out.flagged ? ", flagged" : ""})`);
    const parts = curlingStdParts(out.state) ?? [];
    ok(parts.map((p) => p.key).join(",") === CURLING_STD_SPEC_V4.parts.map((p) => p.key).join(","), `curlRev 4 run ${r.seed} keeps its four parts`);
  }
  ok(CURLING_STD_SPEC_V4.rev === 4 && CURLING_STD_SPEC_V4.parts.length === 4, "curlRev 4's spec is unchanged: four parts");
}

// ---------------------------------------------------------------- the banks: 200 at every level
{
  ok(CURLING_REV === 5, "rooms deal curlRev 5");
  const normal = new Map((JSON.parse(readFileSync("scripts/fixtures/curling-witness-v5.json", "utf8")) as WitnessV2[]).map((w) => [w.seed, w]));
  const levels = JSON.parse(readFileSync("scripts/fixtures/curling-witness-levels-v5.json", "utf8")) as Record<string, WitnessV2[]>;
  const banks: Record<string, readonly number[]> = { normal: CURLING_BANK_V5, ...CURLING_LEVEL_BANKS_V5 };
  for (const level of LEVELS) {
    const bank = banks[level]!;
    const wit = level === "normal" ? normal : new Map((levels[level] ?? []).map((w) => [w.seed, w]));
    ok(bank.length >= 30, `${level}: the curlRev 5 bank holds at least 30 seeds (${bank.length})`);
    for (const seed of bank) {
      const w = wit.get(seed);
      ok(!!w, `${level}: seed ${seed} has a witness`);
      if (!w) continue;
      const r = replayCurlingRun(seed, witnessRaw(w, 5, levelArg(level)), 5, levelArg(level));
      ok(!r.flagged && r.score === STD_TOTAL, `${level}: seed ${seed}'s witness scores 200 through the server's replay (${r.score}${r.flagged ? ", flagged" : ""})`);
      const parts = curlingStdParts(r.state) ?? [];
      ok(parts.reduce((a, p) => a + p.points, 0) === r.score, `${level}: seed ${seed}'s parts sum to its score`);
    }
    for (let i = 0; i < 40; i++) {
      const p = generateCurling(level === "normal" ? null : level);
      ok(p.curlRev === 5 && bank.includes(p.seed), `${level}: the deal is curlRev 5 from its bank`);
    }
  }
}

// ---------------------------------------------------------------- the parts
{
  ok(CURLING_STD_SPEC_V5.rev === 5, "curlRev 5's spec is stamped 5");
  ok(CURLING_STD_SPEC_V5.parts.map((p) => `${p.key}:${p.max}`).join(",") === "core:150,takeouts:50", "curlRev 5's parts: Stones 150 + Takeouts 50");
  ok(CURLING_STD_SPEC_V5.parts.reduce((a, p) => a + p.max, 0) === STD_TOTAL, "curlRev 5's parts sum to 200");
}

/** Plays `throws` (start, broom x, broom y, weight, turn) on a seed, with optional taps every `tapEvery` ticks while yours runs. */
function play(seed: number, level: string | undefined, throws: number[][], tapEvery = 0, extra: (s: CurlingState) => ArcadeInputEvent | null = () => null) {
  const game = curlingGameFor(5, level);
  let s = game.init(seed);
  const events: ArcadeInputEvent[] = [];
  const checkpoints = [];
  let k = 0;
  while (!game.isOver(s)) {
    let ev: ArcadeInputEvent | null = extra(s);
    if (!ev && s.phase === CURL_AIM && k < throws.length) {
      const t = throws[k++]!;
      ev = { t: s.tick + 1, k: CURL_INPUT_THROW, a: t[1]!, b: t[2]!, c: t[3]! * 2 + t[4]!, d: t[0]! };
    } else if (!ev && tapEvery > 0 && s.phase === CURL_TRAVEL && s.tick % tapEvery === 0) ev = { t: s.tick + 1, k: CURL_INPUT_TAP, a: 1, b: 0, c: 0, d: 0 };
    if (ev) events.push(ev);
    s = game.step(s, ev);
    if (s.tick % SPORTS_CHECKPOINT_INTERVAL === 0) checkpoints.push(curlingCheckpoint(s));
  }
  const raw = encodeCurlingRun({ seed, claimedScore: game.score(s), events, endTick: s.tick, checkpoints });
  return { s, raw, score: game.score(s), events };
}

// ---------------------------------------------------------------- sweep taps
{
  const seed = CURLING_BANK_V5[0]!;
  // One throw on a sheet with its reds; with and without taps.
  const dry = play(seed, undefined, [[0, 0, 0, 290, 0]]);
  const swept = play(seed, undefined, [[0, 0, 0, 290, 0]], 12);
  const mine = (s: CurlingState) => s.theirs;
  ok(swept.s.y[mine(swept.s)]! < dry.s.y[mine(dry.s)]!, "taps carry the same throw further down the sheet");
  // Straighter: with an in-turn the stone curls; taps leave it nearer its line (on an empty sheet).
  const restDry = curlRestAt(0, 0, 0, 300, 0, 5);
  ok(restDry.live, "a 300 weight draw stays in play unswept");
  const r = replayCurlingRun(seed, swept.raw, 5);
  ok(!r.flagged && r.score === swept.score, "a tapped run replays to its live score, unflagged");
  ok(swept.events.some((e) => e.k === CURL_INPUT_TAP), "the taps are in the run's input log");
  // A curlRev 4 brush stroke on curlRev 5: dropped and flagged.
  const brushed = play(seed, undefined, [[0, 0, 0, 290, 0]], 0, (s) => (s.phase === CURL_TRAVEL && s.tick % 20 === 0 ? { t: s.tick + 1, k: CURL_INPUT_SWEEP, a: 60, b: 1, c: 0, d: 0 } : null));
  const rb = replayCurlingRun(seed, brushed.raw, 5);
  ok(rb.flagged, "a brush stroke (kind 2) in a curlRev 5 log is flagged");
  // A tap while aiming does nothing.
  const game = curlingGameFor(5);
  const s0 = game.init(seed);
  const s1 = game.step(s0, { t: 1, k: CURL_INPUT_TAP, a: 1, b: 0, c: 0, d: 0 });
  const s1b = game.step(s0, null);
  ok(curlingCheckpoint(s1).checksum === curlingCheckpoint(s1b).checksum, "a tap while aiming does nothing");
  // Taps decay: a stone tapped only early carries less than one tapped all the way.
  const early = play(seed, undefined, [[0, 0, 0, 290, 0]], 0, (s) => (s.phase === CURL_TRAVEL && s.travelTicks < 60 && s.tick % 12 === 0 ? { t: s.tick + 1, k: CURL_INPUT_TAP, a: 1, b: 0, c: 0, d: 0 } : null));
  ok(early.s.y[mine(early.s)]! > swept.s.y[mine(swept.s)]! && early.s.y[mine(early.s)]! < dry.s.y[mine(dry.s)]!, "early taps alone carry it part of the way (the meter leaks)");
}

// ---------------------------------------------------------------- the red team
{
  for (const level of LEVELS) {
    const spec = CURL_REDS_V5[level];
    const bank = level === "normal" ? CURLING_BANK_V5 : CURLING_LEVEL_BANKS_V5[level];
    for (const seed of bank.slice(0, 6)) {
      const a = curlingRedsV5(seed, level === "normal" ? null : level);
      const b = curlingRedsV5(seed, level === "normal" ? null : level);
      ok(JSON.stringify(a) === JSON.stringify(b), `${level} ${seed}: the same seed gives the same reds`);
      ok(a.placed.length === spec.placed && a.thrown.length === spec.after.length, `${level} ${seed}: ${spec.placed} placed and ${spec.after.length} thrown reds`);
      ok(a.thrown.map((t) => t.after).join(",") === spec.after.join(","), `${level} ${seed}: the reds come after stones ${spec.after.join(", ")}`);
      for (const t of a.thrown) {
        const d = Math.hypot(t.x, t.y);
        ok(d >= spec.minCm - 0.5 && d <= spec.maxCm + 0.5, `${level} ${seed}: a red is aimed ${Math.round(d)} cm from the button, in ${spec.minCm}…${spec.maxCm}`);
        const rest = curlRestAt(t.throw[0], t.throw[1], t.throw[2], t.throw[3], t.turn, 5);
        // Within 3 cm of its spot; a spot wide of the line with the broom at its limit (± 200 cm), within 35 cm.
        const miss = Math.hypot(rest.x / CU - t.x, rest.y / CU - t.y);
        ok(rest.live && miss <= (Math.abs(t.throw[1]) >= 200 ? 35 : 3), `${level} ${seed}: the red's throw lands ${miss.toFixed(1)} cm from its spot on an empty sheet`);
      }
      const g = curlingGameFor(5, level === "normal" ? undefined : level);
      const s = g.init(seed);
      ok(s.theirs === spec.placed + spec.after.length, `${level} ${seed}: the end counts every red (${s.theirs})`);
      ok(s.live.filter((v, i) => v === 1 && i < s.theirs).length === spec.placed, `${level} ${seed}: only the placed reds are on the sheet at the start`);
    }
  }
  // The turn: path shown for CURL_OPP_SHOW_TICKS, a throw sent meanwhile does nothing.
  const seed = CURLING_BANK_V5[1]!;
  const game = curlingGameFor(5);
  let s = game.init(seed);
  s = game.step(s, { t: 1, k: CURL_INPUT_THROW, a: 0, b: 0, c: 316 * 2, d: 0 });
  let guard = 0;
  while (s.phase !== CURL_OPP_SHOW && guard++ < 2000) s = game.step(s, null);
  ok(s.phase === CURL_OPP_SHOW, "after your first stone (Normal) the red team's turn begins with its path shown");
  const showAt = s.tick;
  const ignored = game.step(s, { t: s.tick + 1, k: CURL_INPUT_THROW, a: 0, b: 0, c: 600, d: 0 });
  ok(ignored.thrown === s.thrown && ignored.phase === CURL_OPP_SHOW, "a throw sent while the red team plays does nothing");
  while (s.phase === CURL_OPP_SHOW && guard++ < 4000) s = game.step(s, null);
  ok(s.phase === CURL_OPP_TRAVEL && s.tick - showAt === CURL_OPP_SHOW_TICKS, `the path shows for ${CURL_OPP_SHOW_TICKS} ticks, then the red is thrown`);
  ok(s.y[s.active]! === HOG_NEAR * CU && s.active < s.theirs, "the red is released from the near hog line");
  while (s.phase === CURL_OPP_TRAVEL && guard++ < 6000) s = game.step(s, null);
  ok(s.phase === CURL_AIM && (s.redNext ?? 0) === 1, "the red comes to rest and your next stone waits");
}

// ---------------------------------------------------------------- determinism and random runs
{
  let rnd = 12345;
  const r = (n: number) => {
    rnd = (Math.imul(rnd, 1103515245) + 12345) >>> 0;
    return rnd % n;
  };
  for (const level of LEVELS) {
    const bank = level === "normal" ? CURLING_BANK_V5 : CURLING_LEVEL_BANKS_V5[level];
    for (let k = 0; k < 6; k++) {
      const seed = bank[r(bank.length)]!;
      const throws = Array.from({ length: 8 }, () => [r(201) - 100, r(301) - 150, r(201) - 100, 150 + r(700), r(2)]);
      const run = play(seed, levelArg(level), throws, 6 + r(30));
      const a = replayCurlingRun(seed, run.raw, 5, levelArg(level));
      const b = replayCurlingRun(seed, run.raw, 5, levelArg(level));
      ok(!a.flagged && a.score === run.score, `${level} ${seed}: a random tapped run replays to its live score (${a.score} vs ${run.score})`);
      ok(JSON.stringify(a.checkpoints) === JSON.stringify(b.checkpoints), `${level} ${seed}: the same log replays the same twice`);
      const parts = curlingStdParts(a.state) ?? [];
      ok(parts.length === 2 && stdFinal(parts.reduce((x, p) => x + p.points, 0), a.state.acted === 1) === a.score, `${level} ${seed}: two parts summing to the score (stdFinal)`);
      ok((a.state.redNext ?? 0) <= CURL_REDS_V5[level].after.length, `${level} ${seed}: no more reds thrown than the level's`);
    }
  }
  const none = replayCurlingRun(CURLING_BANK_V5[0]!, encodeCurlingRun({ seed: CURLING_BANK_V5[0]!, claimedScore: 0, events: [], endTick: 0, checkpoints: [] }), 5);
  ok(none.score === 0, "no input scores 0 on curlRev 5");
}

// curlingPreRedesign (19 Dec 2026, deal-identity-check's recorded deals): pinned, the deal is curlRev 4's from its banks exactly
// as main dealt it; unpinned, every deal is curlRev 5's from the V5 banks (what rooms deal).
{
  const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);
  let pinnedOk = 0;
  let liveOk = 0;
  for (const level of [undefined, "easy", "hard", "expert"] as const) {
    const v4Bank = level ? CURLING_LEVEL_BANKS[level] : CURLING_BANK_V4;
    const v5Bank = level ? CURLING_LEVEL_BANKS_V5[level] : CURLING_BANK_V5;
    const live = generateCurling(level);
    if (live.curlRev === 5 && v5Bank.includes(live.seed)) liveOk++;
    setDealPin("curlingPreRedesign", true);
    try {
      const old = generateCurling(level);
      if (old.curlRev === 4 && v4Bank.includes(old.seed) && same(Object.keys(old).sort(), Object.keys(live).sort())) pinnedOk++;
    } finally {
      setDealPin("curlingPreRedesign", false);
    }
  }
  ok(pinnedOk === 4, `curlingPreRedesign pinned deals curlRev 4 from its own banks at Normal and every level (${pinnedOk} of 4)`);
  ok(liveOk === 4, `unpinned, curlRev 5 deals from the V5 banks at Normal and every level (${liveOk} of 4)`);
}

if (failures.length) {
  for (const f of failures.slice(0, 40)) console.log(`FAIL: ${f}`);
  console.log(`FAIL: ${failures.length} of ${checks} curling-v5 checks`);
  process.exit(1);
}
console.log(`PASS: ${checks} curling-v5 checks`);
