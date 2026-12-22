/**
 * speed-redesign-check (14 Dec 2026): the Speed redesign's new stamps (src/lib/duel/speedRedesign.ts, Joe's gallery #718).
 *   1. Every older stamp grades exactly as before: each entry of scripts/fixtures/speed-redesign-legacy.json.gz (dealt and
 *      graded on #729's head f2d73cc2 by scripts/speed-redesign-record.ts) regrades to the same score, verdict and extra.
 *   2. With the redesign's pin on, every game deals the stamps it dealt before (the legacy fixture's stamps).
 *   3. Each game's new stamp: its rules (below, per game).
 */
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";

import { generatePuzzle } from "../src/lib/duel/generate.server";
import { gradeAnswer } from "../src/lib/duel/gradeAnswer.server";
import { withSeededRandom } from "../src/lib/duel/random";
import { pinSpeedPreAgreed } from "../src/lib/duel/speedGameplay";
import { encodeTapTimes, replayFlash } from "../src/lib/duel/tapLog";
import { ASCEND_LAYOUT_REV, ASCEND_V1_REF, FLASH_V9_GOLD_LIKE, FLASH_V9_NORMAL, FLASH_V9_PLAIN, TAP_REV_FLASH_GALLERY, ascendLayoutClear, ascendMinPx, ascendRefDistance, pinSpeedPreRedesign } from "../src/lib/duel/speedRedesign";
import { encodeNumberTaps } from "../src/lib/duel/tapLog";
import { ASCEND_DISC_MIN, ascendDiscSize, ascendDrawSize } from "../src/puzzles/numberHunt";
import type { NumberHuntPuzzleData, ReactionPuzzleData } from "../src/lib/duel/types";
import { ascendTaps, flashTaps, type LegacyEntry } from "./speed-redesign-lib";
import { TD_CHECKPOINT_INTERVAL, TD_INPUT_TAP, TD_INPUT_TAP_TILE, TD_TILE_ID_MAX, TEN_DROP_LANE_REV, TEN_DROP_REACH_REV, TD_CONFIG, tenDropCheckpoint, tenDropGame, tenDropInit, type TenDropState } from "../src/lib/arcade/tenDrop";
import { inputAt, recordInput, type ArcadeInputEvent } from "../src/lib/arcade/engine";
import { appendClientCounters, arcadeCounters } from "../src/lib/arcade/diagnostics";
import { decodeTenDropRun, encodeTenDropRun } from "../src/lib/duel/tenDrop";
import { WHACK_INPUT_TAP, WHACK_REV_LAWN, WHACK_REV_OC, WHACK_V7_LAWNS, whackGameFor, whackHolesOf, whackRowsOf, whackColsOf } from "../src/lib/arcade/whack";
import { WHACK_LAWN_DEALS } from "../src/lib/duel/whackLawnDeals.server";
import { buildLawnDeals, WHACK_LAWN_DEALS_FILE } from "./whack-lawn-deal";
import { lawnHoleAt, lawnLayout } from "../src/lib/arcade/whackLawn.renderer";
import {
  CLAY_INPUT_RELOAD,
  CLAY_INPUT_SHOT,
  CLAY_RELOAD_TICKS,
  CLAY_REV_BARREL,
  CLAY_SHELLS,
  CLAY_TALL_H,
  CLAY_V13_GROUP_TICKS,
  CLAY_V13_THIRD_GAP_TICKS,
  CLAY_W,
  clayBarrelOf,
  clayGameFor,
  clayWorldHFor,
  type ClayState,
} from "../src/lib/arcade/clayShoot";
import { oraclePull, proofScore } from "./d3-speed-oracles";
import { ocActive, ocWindow, OC_TICKS } from "../src/lib/arcade/overcharge";
import { clayCheckpoint, clayDepthScore, clayOcUnits, CLAY_CHECKPOINT_INTERVAL } from "../src/lib/arcade/clayShoot";
import { whackCheckpoint, whackDepthScore, WHACK_CHECKPOINT_INTERVAL } from "../src/lib/arcade/whack";
import { decodeClayRun, encodeClayRun, replayClayRun } from "../src/lib/duel/clayShoot";
import { decodeWhackRun, encodeWhackRun, replayWhackRun } from "../src/lib/duel/whack";
import { KITS_ENGINE } from "./puzzle-fairness/kits-engine";
import { SKILLS, hashText, makeRng } from "./puzzle-fairness/kit";
import { playBonk } from "./d3-speed-players";
import type { PuzzleData } from "../src/lib/duel/types";
import { clayCamera, clayScreenAt } from "../src/lib/three/games/clayshoot3d";

// This check proves the Speed redesign's stamps (14 Dec 2026); the agreed gameplay's (22 Dec 2026) have their own checks.
pinSpeedPreAgreed(true);
let checks = 0;
const failures: string[] = [];
function ok(cond: unknown, label: string) {
  checks++;
  if (!cond) {
    failures.push(label);
    console.log(`FAIL ${label}`);
  }
}
// The stored extra, less the replay's own timing (`replayMs`, how long this machine took; deal-identity leaves it out too).
const stable = (v: unknown) => JSON.stringify(v, (k, x) => (k === "replayMs" ? undefined : x));

const fixture = JSON.parse(gunzipSync(readFileSync(new URL("./fixtures/speed-redesign-legacy.json.gz", import.meta.url))).toString()) as { entries: LegacyEntry[] };
const LEVELS = ["easy", "normal", "hard", "expert"] as const;
const games = [...new Set(fixture.entries.map((e) => e.game))];

// 1. The legacy fixture regrades exactly.
for (const game of games) {
  const entries = fixture.entries.filter((e) => e.game === game);
  let same = 0;
  for (const e of entries) {
    const g = gradeAnswer(e.puzzle as never, e.answer, e.msRemaining);
    if (g.score === e.score && g.isCorrect === e.isCorrect && stable(g.extra ?? null) === stable(e.extra)) same++;
    else console.log(`  ${game} ${e.level} seed ${e.seed}: ${e.score} → ${g.score}`);
  }
  ok(entries.length > 0 && same === entries.length, `${game}: ${same} of ${entries.length} recorded grades identical`);
}

// 2. The pin deals the stamps before.
const stampKeys = (p: unknown) =>
  Object.entries(p as Record<string, unknown>)
    .filter(([k]) => /Rev$|Version$|^speedPar$|^level$/.test(k))
    .map(([k, v]) => `${k}=${String(v)}`)
    .sort()
    .join(" ");
const was = pinSpeedPreRedesign(true);
try {
  for (const game of games)
    for (const level of LEVELS) {
      const e = fixture.entries.find((x) => x.game === game && x.level === level);
      if (!e) continue;
      const p = withSeededRandom(e.seed * 101 + 3, () => generatePuzzle(game as never, level === "normal" ? {} : { level }));
      ok(stampKeys(p) === stampKeys(e.puzzle), `${game} ${level}: the pin deals the recorded stamps (${stampKeys(p)})`);
    }
} finally {
  pinSpeedPreRedesign(was);
}

// 3a. Flash tapRev 9.
{
  const deals = Array.from({ length: 60 }, (_, i) => withSeededRandom(i * 7 + 1, () => generatePuzzle("reaction", {})) as ReactionPuzzleData);
  ok(deals.every((p) => p.tapRev === TAP_REV_FLASH_GALLERY), "Flash Normal deals tapRev 9");
  const kinds = new Set(deals.flatMap((p) => p.decoys.map((d) => d.color)));
  const allowed = new Set([...FLASH_V9_PLAIN, ...FLASH_V9_GOLD_LIKE]);
  ok([...kinds].every((k) => allowed.has(k)), `Flash tapRev 9 deals only plain colours, amber and the word GOLD (${[...kinds].join(", ")})`);
  ok(kinds.has("amber") && kinds.has("word"), "Flash tapRev 9 deals both gold-like kinds");
  ok(deals.every((p) => p.decoys.length === 0 || FLASH_V9_PLAIN.includes(p.decoys[0]!.color)), "Flash tapRev 9's first trap is a plain colour");
  ok(deals.every((p) => p.trapMs === FLASH_V9_NORMAL.trapMs), `Flash tapRev 9 Normal traps stay up ${FLASH_V9_NORMAL.trapMs} ms`);
  const perGold = deals.reduce((a, p) => a + p.decoys.length / p.flashes.length, 0) / deals.length;
  ok(perGold >= FLASH_V9_NORMAL.decoys[0] && perGold <= FLASH_V9_NORMAL.decoys[1], `Flash tapRev 9 Normal deals ${perGold.toFixed(2)} traps a gold`);
  const old = fixture.entries.filter((e) => e.game === "reaction" && e.level === "normal").map((e) => e.puzzle as ReactionPuzzleData);
  const oldPerGold = old.reduce((a, p) => a + p.decoys.length / p.flashes.length, 0) / Math.max(1, old.length);
  ok(perGold > oldPerGold, `Flash tapRev 9 deals more traps a gold than tapRev 8 (${perGold.toFixed(2)} > ${oldPerGold.toFixed(2)})`);
  // Traps never overlap a gold, and each gold's window is clear of its traps.
  ok(deals.every((p) => p.decoys.every((d) => p.flashes.every((f) => d.at + (p.trapMs ?? 600) <= f || d.at >= f + 1_500))), "Flash tapRev 9: no trap overlaps a gold");
  for (const level of ["easy", "hard", "expert"] as const) {
    const lv = Array.from({ length: 20 }, (_, i) => withSeededRandom(i * 11 + 5, () => generatePuzzle("reaction", { level })) as ReactionPuzzleData);
    ok(lv.every((p) => p.tapRev === TAP_REV_FLASH_GALLERY && p.decoys.every((d) => allowed.has(d.color))), `Flash ${level} deals tapRev 9 with tapRev 9's trap kinds`);
    if (level === "easy") ok(lv.every((p) => p.decoys.every((d) => FLASH_V9_PLAIN.includes(d.color))), "Flash Easy deals plain colour traps only");
  }
  // Scoring is tapRev 8's: the same run on the same schedule scores the same on both stamps.
  let same = 0;
  for (const [i, p] of deals.entries()) {
    const answer = encodeTapTimes(flashTaps(p, i + 1));
    const a = gradeAnswer(p, answer, 0);
    const b = gradeAnswer({ ...p, tapRev: 8 }, answer, 0);
    if (a.score === b.score) same++;
  }
  ok(same === deals.length, `Flash tapRev 9 scores as tapRev 8 on the same runs (${same} of ${deals.length})`);
  // A perfect run (every gold at 200 ms, no false start) reaches 200.
  const p = deals[0]!;
  const perfect = gradeAnswer(p, encodeTapTimes(p.flashes.map((f) => f + 200)), 0);
  ok(perfect.score === 200, `Flash tapRev 9: a clean 200 ms run scores 200 (${perfect.score})`);
  ok(replayFlash(p, p.decoys.map((d) => d.at + 50)).falseStarts > 0, "Flash tapRev 9: a tap on a trap is a false start");
}

// 3b. Ascend layoutRev 1.
{
  // The old layouts did overlap on the smallest board (why the stamp exists).
  const old = fixture.entries.filter((e) => e.game === "numhunt").map((e) => e.puzzle as NumberHuntPuzzleData);
  const oldOverlaps = old.filter((p) => p.layouts.some((l) => !ascendLayoutClear(l))).length;
  ok(oldOverlaps > 0, `Ascend: the stamp before let discs crowd on the smallest board (${oldOverlaps} of ${old.length} recorded deals)`);
  for (const level of LEVELS) {
    const deals = Array.from({ length: level === "normal" ? 120 : 40 }, (_, i) => withSeededRandom(i * 13 + 2, () => generatePuzzle("numhunt", level === "normal" ? {} : { level })) as NumberHuntPuzzleData);
    ok(deals.every((p) => p.layoutRev === ASCEND_LAYOUT_REV), `Ascend ${level} deals layoutRev 1`);
    ok(deals.every((p) => p.layouts.every((l) => ascendLayoutClear(l))), `Ascend ${level}: every layout is proved clear (${deals.length} deals)`);
    // Each pair of centres on the smallest board leaves room for the drawn discs (never touching), at every board size
    // from the smallest up.
    let worst = Infinity;
    for (const p of deals)
      for (const l of p.layouts)
        for (let i = 0; i < l.length; i++) for (let j = i + 1; j < l.length; j++) worst = Math.min(worst, ascendRefDistance(l[i]!, l[j]!));
    const min = ascendMinPx(deals[0]!.spots.length);
    ok(worst >= min, `Ascend ${level}: the closest pair is ${worst.toFixed(1)} px apart on ${ASCEND_V1_REF.w}×${ASCEND_V1_REF.h} (≥ ${min})`);
    for (const [w, h] of [[ASCEND_V1_REF.w, ASCEND_V1_REF.h], [343, 470], [358, 600]] as const) {
      const closest = (l: readonly { x: number; y: number }[]) => {
        let c = Infinity;
        for (let i = 0; i < l.length; i++) for (let j = i + 1; j < l.length; j++) c = Math.min(c, Math.hypot(((l[i]!.x - l[j]!.x) / 100) * w, ((l[i]!.y - l[j]!.y) / 100) * h));
        return c;
      };
      const drawnOk = deals.every((p) => p.layouts.every((l) => ascendDrawSize(l, w, h) >= 38 && ascendDrawSize(l, w, h) <= closest(l) - 2));
      ok(drawnOk, `Ascend ${level}: discs drawn at least 38 px on a ${w}×${h} board, never wider than their gap`);
    }
    if (level === "normal") ok(deals.every((p) => p.layouts.every((l) => ascendDiscSize(l, ASCEND_V1_REF.w, ASCEND_V1_REF.h) >= ASCEND_DISC_MIN)), "Ascend Normal: the 44 px tap areas never overlap on the smallest board");
    // The values, counts and reshuffles are the stamp before's: same numbers and as many layouts as before.
    const was = pinSpeedPreRedesign(true);
    const before = Array.from({ length: 10 }, (_, i) => withSeededRandom(i * 13 + 2, () => generatePuzzle("numhunt", level === "normal" ? {} : { level })) as NumberHuntPuzzleData);
    pinSpeedPreRedesign(was);
    ok(before.every((b, i) => b.layouts.length === deals[i]!.layouts.length && b.spots.map((x) => x.n).join() === deals[i]!.spots.map((x) => x.n).join()), `Ascend ${level}: the same numbers and reshuffles as the stamp before`);
    // Scoring unchanged: the same run scores the same with or without the stamp.
    let same = 0;
    for (const [i, p] of deals.slice(0, 20).entries()) {
      const taps = ascendTaps(p, i + 1);
      const answer = encodeNumberTaps(taps);
      const ms = Math.max(0, 60_000 - (taps[taps.length - 1]?.t ?? 0));
      const { layoutRev: _drop, ...plain } = p;
      if (gradeAnswer(p, answer, ms).score === gradeAnswer(plain as never, answer, ms).score) same++;
    }
    ok(same === 20, `Ascend ${level}: layoutRev 1 scores as before (${same} of 20 runs)`);
  }
}

// 3c. Tenfall tenRev 8: tenRev 7's play, with taps that name their tile (the lanes drawn down to the controls).
{
  for (const level of LEVELS) {
    const revs = Array.from({ length: 6 }, (_, i) => (withSeededRandom(i * 13 + 2, () => generatePuzzle("tendrop", level === "normal" ? {} : { level })) as { tenRev?: number }).tenRev);
    ok(revs.every((r) => r === TEN_DROP_LANE_REV), `Tenfall ${level}: rooms deal tenRev 8 (${revs.join(", ")})`);
  }
  type TdPuzzle = { seed: number; tenRev?: number; tenLevel?: { stages: never[] } };
  const recorded = fixture.entries.filter((e) => e.game === "tendrop" && (e.puzzle as TdPuzzle).tenRev === TEN_DROP_REACH_REV);
  ok(recorded.length >= 32, `Tenfall: ${recorded.length} recorded tenRev 7 runs to play on tenRev 8`);
  // The same taps by height on tenRev 8 play and score exactly as on tenRev 7.
  let sameY = 0;
  let sameId = 0;
  let idTaps = 0;
  for (const e of recorded) {
    const p7 = e.puzzle as TdPuzzle;
    const p8 = { ...p7, tenRev: TEN_DROP_LANE_REV };
    if (gradeAnswer(p8 as never, e.answer, e.msRemaining).score === e.score) sameY++;
    // Each tap by height turned into a tap naming the tile it hit (or no tile): the run the tenRev 8 phone sends.
    const events = decodeTenDropRun(e.answer).events;
    let state: TenDropState = tenDropInit(p8.seed, p8.tenRev, p8.tenLevel?.stages ?? null);
    const byTile: ArcadeInputEvent[] = [];
    const cps: ReturnType<typeof tenDropCheckpoint>[] = [];
    const at = new Map(events.map((ev) => [ev.t, ev]));
    while (!tenDropGame.isOver(state) && state.tick < (decodeTenDropRun(e.answer).endTick || Infinity)) {
      const ev = at.get(state.tick + 1) ?? null;
      let cand: ArcadeInputEvent | null = null;
      if (ev && ev.k === TD_INPUT_TAP) {
        // The tile the tap by height lands on, as the sim judges it after the tick's fall (none: an empty tap).
        const fallen = tenDropGame.step(state, null);
        const ty = Math.max(0, Math.min(TD_CONFIG.worldH, ev.b)) * 256;
        const slack = TD_CONFIG.tapSlack * 256;
        let hit: { id: number; y: number } | null = null;
        for (const t of fallen.tiles) if (t.col === ev.a && ty >= t.y - slack && ty <= t.y + TD_CONFIG.tileH * 256 + slack && (!hit || t.y > hit.y)) hit = t;
        // A tile that spawns on this very tick is in the sim's list before the tap: the step's own order decides.
        cand = { t: state.tick + 1, k: TD_INPUT_TAP_TILE, a: ev.a, b: hit ? hit.id : TD_TILE_ID_MAX, c: 0, d: 0 };
        idTaps++;
      } else if (ev) cand = ev;
      recordInput(byTile, cand, tenDropGame.inputRanges);
      state = tenDropGame.step(state, inputAt(byTile, state.tick + 1));
      if (state.tick % TD_CHECKPOINT_INTERVAL === 0) cps.push(tenDropCheckpoint(state));
    }
    const answer = appendClientCounters(
      encodeTenDropRun({ seed: p8.seed, claimedScore: tenDropGame.score(state), events: byTile, endTick: state.tick, checkpoints: cps }),
      arcadeCounters("tendrop", state, tenDropGame.score(state)),
    );
    if (gradeAnswer(p8 as never, answer, e.msRemaining).score === e.score) sameId++;
  }
  ok(sameY === recorded.length, `Tenfall tenRev 8: taps by height play as on tenRev 7 (${sameY} of ${recorded.length} identical)`);
  ok(idTaps > 0 && sameId === recorded.length, `Tenfall tenRev 8: the same runs with each tap naming its tile score the same (${sameId} of ${recorded.length}, ${idTaps} taps)`);
  // A tap naming a tile is nothing on tenRev 7 (no client before tenRev 8 sends one).
  const seven = tenDropInit(5, TEN_DROP_REACH_REV, null);
  let a = seven;
  let b = seven;
  for (let t = 0; t < 300; t++) {
    const tile = a.tiles[0];
    a = tenDropGame.step(a, tile ? { t: t + 1, k: TD_INPUT_TAP_TILE, a: tile.col, b: tile.id, c: 0, d: 0 } : null);
    b = tenDropGame.step(b, null);
  }
  ok(JSON.stringify(a) === JSON.stringify(b), "Tenfall tenRev 7: a tap naming a tile changes nothing");
  // On tenRev 8 it takes the named tile; a tile that isn't there is an empty tap.
  let s8 = tenDropInit(5, TEN_DROP_LANE_REV, null);
  // A digit (a ×2, ÷ or − on an empty total can be refused and stay).
  while (!s8.tiles.some((t) => t.y > 0 && t.tile >> 4 === 0)) s8 = tenDropGame.step(s8, null);
  const tile = s8.tiles.find((t) => t.y > 0 && t.tile >> 4 === 0)!;
  const took = tenDropGame.step(s8, { t: s8.tick + 1, k: TD_INPUT_TAP_TILE, a: tile.col, b: tile.id, c: 0, d: 0 });
  ok(!took.tiles.some((t) => t.id === tile.id) && took.taps === s8.taps + 1, "Tenfall tenRev 8: a tap naming a tile takes that tile");
  const missed = tenDropGame.step(s8, { t: s8.tick + 1, k: TD_INPUT_TAP_TILE, a: (tile.col + 1) % 4, b: tile.id, c: 0, d: 0 });
  ok(missed.tiles.some((t) => t.id === tile.id) && missed.total === s8.total, "Tenfall tenRev 8: the same id in another lane takes nothing");
}

// 3d. Bonk whackRev 7: whackRev 6 on the gallery's portrait lawns (3 × 3, 3 × 4, 4 × 5, 5 × 6), from proved deals.
{
  const want: Record<string, [number, number]> = { easy: [3, 3], normal: [3, 4], hard: [4, 5], expert: [5, 6] };
  for (const level of LEVELS) {
    const ps = Array.from({ length: 6 }, (_, i) => withSeededRandom(i * 13 + 2, () => generatePuzzle("whack", level === "normal" ? {} : { level })) as { seed: number; whackRev?: number; bonkLevel?: never });
    ok(ps.every((p) => p.whackRev === WHACK_REV_LAWN), `Bonk ${level}: rooms deal whackRev 7 (${ps.map((p) => p.whackRev).join(", ")})`);
    const st = whackGameFor(ps[0]!.whackRev, ps[0]!.bonkLevel ?? null).init(ps[0]!.seed);
    const [c, r] = want[level]!;
    ok(whackColsOf(st) === c && whackRowsOf(st) === r && whackHolesOf(st) === c * r, `Bonk ${level}: a ${c} × ${r} lawn (${whackColsOf(st)} × ${whackRowsOf(st)})`);
    ok(Math.max(...st.schedule.hole) < c * r && Math.max(...st.schedule.hole) >= c * r - c, `Bonk ${level}: targets rise in every row of the lawn, never past it`);
    if (level !== "normal") ok(ps.every((p) => (WHACK_LAWN_DEALS as Record<string, readonly number[]>)[level]!.includes(p.seed)), `Bonk ${level}: every level deal plays a proved seed`);
  }
  ok(Object.keys(WHACK_V7_LAWNS).length === 4, "Bonk whackRev 7: four lawns");
  ok(readFileSync(WHACK_LAWN_DEALS_FILE, "utf8") === buildLawnDeals(160), "whackLawnDeals.server.ts rebuilds byte for byte (every listed seed proved at 200)");
  // A tap past the lawn's last burrow is out of range (never recorded); whackRev 6 keeps its 16.
  const n7 = whackGameFor(WHACK_REV_LAWN, null), n6 = whackGameFor(WHACK_REV_OC, null);
  const range = (g: typeof n7) => g.inputRanges.find((x) => x.k === WHACK_INPUT_TAP);
  ok(JSON.stringify(range(n7)) !== JSON.stringify(range(n6)) && (range(n7) as { a?: number[] } | undefined)?.a?.[1] === 11, `Bonk whackRev 7: Normal's taps name burrows 0–11 (${JSON.stringify(range(n7))})`);
  // The drawn lawn: every burrow's centre names itself, and every point of the lawn names one burrow, at both review sizes.
  for (const [lvl, [c, r]] of Object.entries(want))
    for (const [w, h] of [[375, 476], [390, 640]]) {
      const lay = lawnLayout(w, h, c, r);
      ok(lay.holes.every((hl, i) => lawnHoleAt(lay, hl.x, hl.y) === i), `Bonk ${lvl} ${w}×${h}: every burrow's centre names itself`);
      let good = true;
      for (let y = 0; y < h; y += 7) for (let x = 0; x < w; x += 7) { const k = lawnHoleAt(lay, x, y); if (!(k >= 0 && k < c * r)) good = false; }
      ok(good, `Bonk ${lvl} ${w}×${h}: every point names one of the ${c * r} burrows`);
      // A risen gopher (to 1.34 × its burrow's half width above the mouth) stays inside its row's band.
      ok(lay.holes.every((hl) => hl.y - hl.u * 1.34 >= hl.top - 0.5), `Bonk ${lvl} ${w}×${h}: a risen gopher stays in its own row`);
    }
}

// 3e. Pull! clayRev 13: the double barrel (two shells, a reload, no empty-shot cost), dealt at every level.
{
  for (const level of ["easy", "normal", "hard", "expert"] as const) {
    const ps = Array.from({ length: 6 }, (_, i) => withSeededRandom(i * 17 + 4, () => generatePuzzle("clayshoot", level === "normal" ? {} : { level })) as { seed: number; clayRev?: number; pullLevel?: never });
    ok(ps.every((p) => p.clayRev === CLAY_REV_BARREL), `Pull! ${level}: rooms deal clayRev 13 (${ps.map((p) => p.clayRev).join(", ")})`);
    const was = pinSpeedPreRedesign(true);
    try {
      const old = withSeededRandom(4, () => generatePuzzle("clayshoot", level === "normal" ? {} : { level })) as { clayRev?: number };
      ok(old.clayRev === 12, `Pull! ${level}: with speedPreRedesign pinned, clayRev 12 (${old.clayRev})`);
    } finally {
      pinSpeedPreRedesign(was);
    }
    // A flawless player (the D3 oracle, reloading in the lulls) reaches 200 through the server's grading.
    let full = 0;
    for (const p of ps) {
      const r = proofScore({ ...(p as object), type: "clayshoot" } as never);
      if (r.score === 200 && !r.flagged) full++;
    }
    ok(full === ps.length, `Pull! ${level}: the oracle scores 200 on ${full} of ${ps.length} deals`);
  }
  ok(clayWorldHFor(CLAY_REV_BARREL) === CLAY_TALL_H, `Pull! clayRev 13: the arena is the sim's tall sky (${clayWorldHFor(CLAY_REV_BARREL)} = ${CLAY_TALL_H})`);
  const game = clayGameFor(CLAY_REV_BARREL, null);
  const seed = 9_101;
  const s0 = game.init(seed) as ClayState;
  ok(clayBarrelOf(s0)?.sh === CLAY_SHELLS && CLAY_SHELLS === 2, "Pull! clayRev 13: a run starts with both barrels loaded");
  // Three clays launching within the group window: the third waits at least CLAY_V13_THIRD_GAP_TICKS after the second.
  const at = [...s0.schedule.launch].sort((a, b) => a - b);
  let spaced = true;
  for (let i = 2; i < at.length; i++) if (at[i]! - at[i - 2]! < CLAY_V13_GROUP_TICKS && at[i]! - at[i - 1]! < CLAY_V13_THIRD_GAP_TICKS) spaced = false;
  ok(spaced, "Pull! clayRev 13: a third clay in the air together waits for a second shell's worth of time");
  // Shots: two fire, the third clicks dry (dropped, counted), a reload takes CLAY_RELOAD_TICKS, then two more fire.
  const step = (s: ClayState, k: number | null) => game.step(s, k === null ? null : { t: s.tick + 1, k, a: k === CLAY_INPUT_SHOT ? 10 : 0, b: k === CLAY_INPUT_SHOT ? 10 : 0, c: 0, d: 0 }) as ClayState;
  let s = s0;
  s = step(s, CLAY_INPUT_SHOT);
  s = step(s, CLAY_INPUT_SHOT);
  const shotsAfterTwo = s.shots;
  s = step(s, CLAY_INPUT_SHOT);
  ok(clayBarrelOf(s)?.sh === 0 && clayBarrelOf(s)?.dry === 1 && s.shots === shotsAfterTwo, `Pull! clayRev 13: a third shot without reloading is dry (shells ${clayBarrelOf(s)?.sh}, dry ${clayBarrelOf(s)?.dry}, shots ${s.shots})`);
  s = step(s, CLAY_INPUT_RELOAD);
  const startedAt = s.tick;
  ok((clayBarrelOf(s)?.rl ?? -1) > 0, "Pull! clayRev 13: the swipe down starts a reload");
  s = step(s, CLAY_INPUT_SHOT);
  ok(clayBarrelOf(s)?.sh === 0 && clayBarrelOf(s)?.dry === 2, "Pull! clayRev 13: a shot while reloading is dry");
  while ((clayBarrelOf(s)?.rl ?? -1) >= 0 && s.tick < startedAt + 200) s = step(s, null);
  ok(clayBarrelOf(s)?.sh === 2 && s.tick - startedAt <= CLAY_RELOAD_TICKS && s.tick - startedAt >= CLAY_RELOAD_TICKS - 1, `Pull! clayRev 13: the reload loads both barrels in ${s.tick - startedAt} ticks (${CLAY_RELOAD_TICKS})`);
  // No empty-shot cost: a run of misses scores what the same run with no shots scores.
  let quiet = s0;
  let spray = s0;
  for (let t = 0; t < 600; t++) {
    quiet = step(quiet, null);
    const b = clayBarrelOf(spray)!;
    spray = step(spray, t % 30 === 0 ? (b.sh > 0 ? CLAY_INPUT_SHOT : b.rl < 0 ? CLAY_INPUT_RELOAD : null) : null);
  }
  ok(game.score(spray) === game.score(quiet), `Pull! clayRev 13: missed shots cost nothing (${game.score(spray)} = ${game.score(quiet)})`);
  // The 3D view: its camera puts the clays' plane exactly on the world box, so a clay is drawn where the 2D draws it.
  for (const [w, h] of [[375, 708], [390, 737]] as const) {
    const size = { width: w, height: h };
    clayCamera(CLAY_TALL_H, w, h);
    let worst = 0;
    for (const [x, y] of [[0, 0], [CLAY_W, 0], [0, CLAY_TALL_H], [CLAY_W, CLAY_TALL_H], [123, 456], [300, 80]] as const) {
      const p = clayScreenAt(CLAY_TALL_H, size, x, y);
      worst = Math.max(worst, Math.abs(p.x - (x * w) / CLAY_W), Math.abs(p.y - (y * h) / CLAY_TALL_H));
    }
    ok(worst < 0.01, `Pull! 3D ${w}×${h}: a point on the clays' plane lands where the 2D draws it (within ${worst.toFixed(4)} px)`);
  }
}

// 3f. Overcharge on the redesign's stamps (Pull! clayRev 13, Bonk whackRev 7), as overcharge-o4-check proves it on the
// stamps before: one seeded 8 s window a run (inside 25 %-65 % of the run), exactly the core's units won inside it
// counted again, the core never above its own cap, the server's replay scoring the sim's score, and the grader storing
// the window's extra as extra.depth.ocExtra.
{
  const quiet = <T,>(f: () => T): T => {
    const log = console.log;
    console.log = () => undefined;
    try {
      return f();
    } finally {
      console.log = log;
    }
  };
  const clayKit = KITS_ENGINE.find((k) => k.type === "clayshoot")!;
  const skills = { weak: SKILLS.average, good: SKILLS.good, elite: SKILLS.near } as const;
  const cases = [
    {
      name: "Pull! clayRev 13",
      type: "clayshoot" as const,
      rev: CLAY_REV_BARREL,
      game: (p: Record<string, unknown>) => clayGameFor(CLAY_REV_BARREL, (p.pullLevel as never) ?? null),
      units: (st: object) => clayOcUnits(st as never),
      core: (st: object) => clayDepthScore(st as never).base,
      checkpoint: (st: object) => clayCheckpoint(st as never) as unknown,
      interval: CLAY_CHECKPOINT_INTERVAL,
      play: (p: Record<string, unknown>, skill: keyof typeof skills) => {
        const played = quiet(() => clayKit.play(p as unknown as PuzzleData, makeRng(hashText(`redesign-oc:clay:${p.seed}:${skill}`)), skills[skill], 60_000));
        return decodeClayRun(played.steps[played.steps.length - 1]!.answer, CLAY_REV_BARREL).events;
      },
      encode: (p: Record<string, unknown>, r: never) => encodeClayRun(r, CLAY_REV_BARREL),
      replay: (p: Record<string, unknown>, raw: string) => replayClayRun(p.seed as number, raw, CLAY_REV_BARREL, (p.pullLevel as never) ?? null),
    },
    {
      name: "Bonk whackRev 7",
      type: "whack" as const,
      rev: WHACK_REV_LAWN,
      game: (p: Record<string, unknown>) => whackGameFor(WHACK_REV_LAWN, (p.bonkLevel as never) ?? null),
      units: (st: object) => (st as { hits: number }).hits,
      core: (st: object) => whackDepthScore(st as never).base,
      checkpoint: (st: object) => whackCheckpoint(st as never) as unknown,
      interval: WHACK_CHECKPOINT_INTERVAL,
      play: (p: Record<string, unknown>, skill: keyof typeof skills) => {
        const played = quiet(() => playBonk(p as unknown as PuzzleData, makeRng(hashText(`redesign-oc:whack:${p.seed}:${skill}`)), skills[skill]));
        return decodeWhackRun(played.steps[played.steps.length - 1]!.answer).events;
      },
      encode: (_p: Record<string, unknown>, r: never) => encodeWhackRun(r),
      replay: (p: Record<string, unknown>, raw: string) => replayWhackRun(p.seed as number, raw, WHACK_REV_LAWN, (p.bonkLevel as never) ?? null),
    },
  ];
  for (const c of cases) {
    let withExtra = 0;
    let played = 0;
    for (const level of ["easy", "normal", "hard", "expert"] as const)
      for (const [i, skill] of (["weak", "good", "elite"] as const).entries()) {
        const p = withSeededRandom(i * 31 + 7, () => generatePuzzle(c.type, level === "normal" ? {} : { level })) as Record<string, unknown> & { seed: number };
        const label = `${c.name} ${level} ${skill} seed ${p.seed}`;
        const game = c.game(p);
        let st = game.init(p.seed) as unknown as { tick: number; oc?: { from: number; to: number }; ocExtra?: number };
        const w = ocWindow(p.seed, game.runTicks);
        ok(JSON.stringify(st.oc) === JSON.stringify(w) && st.ocExtra === 0, `${label}: the run's one window is the seed's (${JSON.stringify(st.oc)})`);
        ok(w.to - w.from === OC_TICKS && w.from >= game.runTicks / 4 && w.to <= (game.runTicks * 65) / 100, `${label}: an ${OC_TICKS / 60} s window inside a quarter to 65 % of the run (${w.from}–${w.to})`);
        const log = c.play(p, skill);
        const byTick = new Map(log.map((e) => [e.t, e]));
        let counted = 0;
        let high = c.units(st);
        const cps: unknown[] = [];
        while (!game.isOver(st as never) && st.tick < game.runTicks) {
          st = game.step(st as never, byTick.get(st.tick + 1) ?? null) as never;
          const u = c.units(st);
          if (u > high) {
            if (ocActive(st.oc as never, st.tick)) counted += u - high;
            high = u;
          }
          if (st.tick % c.interval === 0) cps.push(c.checkpoint(st));
        }
        played++;
        if ((st.ocExtra ?? 0) > 0) withExtra++;
        ok(st.ocExtra === counted, `${label}: exactly the core's units won inside the window are counted again (${st.ocExtra}, ${counted})`);
        ok(c.core(st) <= 150, `${label}: the core stays under its own cap (${c.core(st)} of 150)`);
        const score = game.score(st as never);
        const used = log.filter((e) => e.t <= st.tick);
        const raw = c.encode(p, { seed: p.seed, claimedScore: score, events: used, endTick: st.tick, checkpoints: cps } as never);
        const replay = quiet(() => c.replay(p, raw)) as { score: number; flagged?: boolean };
        ok(replay.score === score && !replay.flagged, `${label}: the server's replay scores ${score} (${replay.score})`);
        const graded = quiet(() => gradeAnswer(p as never, raw, 0)) as { score: number; extra?: Record<string, unknown> };
        const stored = (graded.extra?.["depth"] as { ocExtra?: number } | undefined)?.ocExtra;
        ok(graded.score === score && stored === st.ocExtra, `${label}: the grader stores ${score} and the window's ${st.ocExtra} (${graded.score}, ${stored})`);
      }
    ok(played === 12 && withExtra > 0, `${c.name}: ${played} runs, ${withExtra} with units counted twice in Overcharge`);
  }
}

console.log(`\nspeed-redesign-check: ${checks - failures.length} of ${checks} passed`);
if (failures.length) {
  console.log(`FAIL ${failures.length} check(s)`);
  process.exit(1);
}
