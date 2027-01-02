/**
 * Gold Rush's stand-in player for goldrushRev 3 (docs/arcade-standard/goldrush.md "goldrushRev 3"): what turning back at
 * each depth banks, so the numbers in GOLDRUSH3_RULES can be tuned. A measure, not a check: it never fails.
 *
 * It sees only the rows on the screen, waits before every choice (a quick player 0.3 s, a slow one 0.67 s), takes the
 * gem worth most for its road, digs on down where it sees none, never uses TNT, and drives home at its turn-back depth,
 * with 200 aboard, or when the clock says so. Each run is replayed by the server's replay and the score read there.
 *
 *   bun scripts/goldrush3-standin.ts [caves a level] [level]
 */
import { goldrush2Checkpoint, goldrush2GameFor, GOLDRUSH3_LEVELS, GOLDRUSH_REV_DEEP, GOLDRUSH_REV_SIZE, gr2GemValue, gr2IsGem, GR2_CHECKPOINT_INTERVAL, GR2_COLS as W, GR2_DEPOT, GR2_RELEASE, GR2_RUN_TICKS, type Goldrush2State, type GoldrushDepotRev } from "../src/lib/arcade/goldrush2";
import { encodeGoldrush2Run, replayGoldrush2Run } from "../src/lib/duel/goldrush2";
import { GOLDRUSH3_DEALS } from "../src/lib/duel/goldrushDealV3.server";
import { LEVELS, type Level } from "../src/lib/levels/levels";
import { Driver, pathTo, roads } from "./goldrush2-oracle";

const NONE: ReadonlySet<number> = new Set();

/** A run that turns back at row `cap`, waiting `think` ticks before each choice; its score by the server's replay. */
export function standIn(seed: number, level: Level, cap: number, think: number, rev: GoldrushDepotRev = GOLDRUSH_REV_DEEP): { score: number; state: Goldrush2State; raw: string } {
  const game = goldrush2GameFor(level, rev);
  const d = new Driver(game.init(seed), game.step);
  let up = false;
  const bad = new Map<number, number>();
  const wait = (n: number) => {
    for (let k = 0; k < n && !d.s.ended; k++) d.tick(null);
  };
  while (!d.s.ended) {
    if (d.s.out || d.s.busy > d.s.tick) {
      d.tick(null);
      continue;
    }
    if (d.s.at === GR2_DEPOT) up = false;
    wait(think);
    const s = d.s;
    if (s.ended || s.out) continue;
    const row = Math.floor(s.at / W);
    const f = roads(s, s.at, NONE);
    const home = f.dist[GR2_DEPOT]!;
    if (home < Infinity && (up || s.tick + home * 1.15 + 120 > GR2_RUN_TICKS || s.banked + s.load >= 200)) {
      up = true;
      if (!d.drive(pathTo(f, GR2_DEPOT)) && !d.s.out) wait(20);
      if (d.s.at === GR2_DEPOT || d.s.out) up = false;
      // Home in the last fifteen seconds: no time for another trip.
      if (d.s.at === GR2_DEPOT && d.s.tick > GR2_RUN_TICKS - 900) wait(GR2_RUN_TICKS);
      continue;
    }
    let to = -1;
    let most = 0;
    for (let c = Math.max(W, (row - 8) * W); c < Math.min(s.grid.length, (row + 10) * W); c++) {
      if (!gr2IsGem(s.grid[c]!) || Math.floor(c / W) > cap || f.dist[c] === Infinity || (bad.get(c) ?? 0) > 1) continue;
      const v = gr2GemValue(s.grid[c]!, s.rev) / (f.dist[c]! + 60);
      if (v > most) {
        most = v;
        to = c;
      }
    }
    if (to < 0) {
      // Nothing in sight: on down, or home from the turn-back depth.
      for (let r = Math.min(s.rows - 2, row + 6); row < Math.min(cap, s.rows - 3) && r > row && to < 0; r--)
        for (let c = r * W; c < (r + 1) * W; c++) if (f.dist[c]! < Infinity && (to < 0 || f.dist[c]! < f.dist[to]!)) to = c;
      if (to < 0) {
        up = true;
        if (home === Infinity) wait(30);
        continue;
      }
    }
    const was = s.at;
    if (!d.drive(pathTo(f, to), rev === GOLDRUSH_REV_SIZE && gr2IsGem(s.grid[to]!) ? to : -1)) bad.set(to, (bad.get(to) ?? 0) + 1);
    if (d.s.at === was && !d.s.out) {
      d.tick(GR2_RELEASE);
      bad.set(to, 9);
    }
  }
  let s = game.init(seed);
  const checkpoints = [];
  for (let i = 0; !s.ended; ) {
    s = game.step(s, d.events[i]?.t === s.tick + 1 ? d.events[i++]! : null);
    if (s.tick % GR2_CHECKPOINT_INTERVAL === 0) checkpoints.push(goldrush2Checkpoint(s));
  }
  const raw = encodeGoldrush2Run({ seed, claimedScore: game.score(s), events: d.events, endTick: s.tick, checkpoints });
  const r = replayGoldrush2Run(seed, raw, level, undefined, rev);
  if (r.flagged) console.log(`  ${level} seed ${seed}: the replay flagged the stand-in's log (${r.reason ?? "no reason"})`);
  return { score: r.score, state: r.state, raw };
}

if (import.meta.main) {
  const n = Math.max(1, Math.min(120, Number(process.argv[2]) || 24));
  const depths = [25, 40, 55, 70, 85, 100];
  for (const level of LEVELS.filter((l) => !process.argv[3] || l === process.argv[3])) {
    const rows = GOLDRUSH3_LEVELS[level].rows;
    for (const [name, think] of [["quick", 18], ["slow", 40]] as const) {
      const cols = depths.map((p) => {
        const runs = GOLDRUSH3_DEALS[level].slice(0, n).map((seed) => standIn(seed, level, Math.round((rows * p) / 100), think));
        const mean = Math.round(runs.reduce((a, r) => a + r.score, 0) / runs.length);
        return `${p} %: ${mean} (${runs.filter((r) => r.score === 200).length} at 200, ${runs.filter((r) => r.state.lost > 0).length} lost a digger)`;
      });
      console.log(`${level}, ${rows} rows, ${name}, ${n} caves. Turning back at ${cols.join("; ")}`);
    }
  }
}
