/** Shared by speed-redesign-record.ts (run on the base) and speed-redesign-check.ts. */
export interface LegacyEntry {
  game: string;
  level: string;
  seed: number;
  puzzle: unknown;
  answer: string;
  msRemaining: number;
  score: number;
  isCorrect: boolean;
  extra: unknown;
}

/** A small seeded PRNG (mulberry32), separate from the deal's. */
export function prng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Flash: a seeded tap log (hits from 180 to 600 ms, some misses, some taps on traps and on the dark screen). */
export function flashTaps(puzzle: { flashes: number[]; decoys: { at: number }[] }, seed: number): number[] {
  const r = prng(seed * 31 + 7);
  const taps: number[] = [];
  for (const d of puzzle.decoys) if (r() < 0.25) taps.push(d.at + Math.floor(r() * 300));
  for (const f of puzzle.flashes) {
    if (r() < 0.1) taps.push(f - Math.floor(50 + r() * 900));
    if (r() < 0.12) continue;
    taps.push(f + Math.floor(180 + r() * 420));
  }
  return taps.filter((t) => t >= 0).sort((a, b) => a - b);
}


/** Ascend: a seeded run in order (300 to 1,400 ms a disc, some wrong taps, sometimes stopping short). */
export function ascendTaps(puzzle: { spots: { n: number }[] }, seed: number): { n: number; t: number }[] {
  const r = prng(seed * 17 + 11);
  const order = puzzle.spots.map((s) => s.n);
  const stop = r() < 0.4 ? Math.floor(order.length * (0.3 + r() * 0.6)) : order.length;
  const taps: { n: number; t: number }[] = [];
  let t = 400;
  for (let i = 0; i < stop; i++) {
    t += Math.floor(300 + r() * 1_100);
    if (r() < 0.08) taps.push({ n: order[Math.min(order.length - 1, i + 1)]!, t: t - 120 });
    taps.push({ n: order[i]!, t });
  }
  return taps;
}


/**
 * Tenfall: a seeded run through the given tree's own sim (taps by height, as every client before tenRev 8 sends them):
 * near-greedy taps on real tiles some of the time, the odd tap on empty board. Returns the encoded answer.
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function tenfallRun(m: { sim: any; engine: any; diag: any; duel: any }, puzzle: { seed: number; tenRev?: number; tenLevel?: { stages: unknown[] } }, seed: number): string {
  const r = prng(seed * 13 + 5);
  const { tenDropInit, tenDropGame, tenDropCheckpoint, TD_INPUT_TAP, TD_CHECKPOINT_INTERVAL } = m.sim;
  let state = tenDropInit(puzzle.seed, puzzle.tenRev, puzzle.tenLevel?.stages ?? null);
  const log: unknown[] = [];
  const cps: unknown[] = [];
  const stopAt = r() < 0.4 ? Math.floor(2_000 + r() * 3_000) : Infinity;
  while (!tenDropGame.isOver(state) && state.tick < stopAt) {
    let cand: unknown = null;
    const target = state.plan.targets[state.stage];
    if (state.tick % 12 === 0 && state.tiles.length) {
      // The lowest tile on the board that helps (a digit that fits, ×2 that fits); now and then a slip on any tile.
      const seen = [...state.tiles].filter((t: { y: number }) => t.y > 0).sort((x: { y: number }, y: { y: number }) => y.y - x.y);
      const helps = (t: { tile: number }) => {
        const kind = t.tile >> 4;
        const v = t.tile & 15;
        return (kind === 0 && state.total + v <= target) || (kind === 1 && state.total > 0 && state.total * 2 <= target);
      };
      const slip = r() < 0.12;
      const t = slip ? seen[Math.floor(r() * seen.length)] : seen.find(helps);
      if (t) cand = { t: state.tick + 1, k: TD_INPUT_TAP, a: t.col, b: Math.max(0, Math.floor(t.y / 256) + 30), c: 0, d: 0 };
    } else if (r() < 0.003) {
      cand = { t: state.tick + 1, k: TD_INPUT_TAP, a: Math.floor(r() * 4), b: Math.floor(r() * 520), c: 0, d: 0 };
    }
    m.engine.recordInput(log, cand, tenDropGame.inputRanges);
    state = tenDropGame.step(state, m.engine.inputAt(log, state.tick + 1));
    if (state.tick % TD_CHECKPOINT_INTERVAL === 0) cps.push(tenDropCheckpoint(state));
  }
  return m.diag.appendClientCounters(
    m.duel.encodeTenDropRun({ seed: puzzle.seed, claimedScore: tenDropGame.score(state), events: log, endTick: state.tick, checkpoints: cps }),
    m.diag.arcadeCounters("tendrop", state, tenDropGame.score(state)),
  );
}

/**
 * Bonk: a seeded run through the given tree's own sim: taps the rule's colour some ticks after it rises, now and then a
 * wrong hat, a hedgehog or an empty burrow, sometimes stopping early. Returns the encoded answer.
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function bonkRun(m: { sim: any; engine: any; diag: any; duel: any }, puzzle: { seed: number; whackRev?: number; bonkLevel?: unknown }, seed: number): string {
  const r = prng(seed * 17 + 9);
  const { whackGameFor, whackCheckpoint, whackRule, whackHolesOf, WHACK_INPUT_TAP, WHACK_CHECKPOINT_INTERVAL } = m.sim;
  const game = whackGameFor(puzzle.whackRev, puzzle.bonkLevel ?? null);
  let state = game.init(puzzle.seed);
  const holes = whackHolesOf(state);
  const log: unknown[] = [];
  const cps: unknown[] = [];
  const delay = 14 + Math.floor(r() * 18);
  const stopAt = r() < 0.3 ? Math.floor(1_200 + r() * 1_800) : Infinity;
  while (!game.isOver(state) && state.tick < stopAt) {
    let cand: unknown = null;
    const rule = whackRule(state.schedule.flips, state.tick);
    for (let i = 0; i < state.next && !cand; i++) {
      if (state.status[i] !== 0 || state.tick - state.schedule.at[i] !== delay) continue;
      const k = state.schedule.kind[i];
      if (k === rule || (k !== rule && r() < 0.1)) cand = { t: state.tick + 1, k: WHACK_INPUT_TAP, a: state.schedule.hole[i], b: 0, c: 0, d: 0 };
    }
    if (!cand && state.dp) for (let d = 0; d < state.dp.at.length && !cand; d++) if (state.dp.status[d] === 0 && state.tick - state.dp.at[d] === delay + 4) cand = { t: state.tick + 1, k: WHACK_INPUT_TAP, a: state.dp.hole[d], b: 0, c: 0, d: 0 };
    if (!cand && r() < 0.002) cand = { t: state.tick + 1, k: WHACK_INPUT_TAP, a: Math.floor(r() * holes), b: 0, c: 0, d: 0 };
    m.engine.recordInput(log, cand, game.inputRanges);
    state = game.step(state, m.engine.inputAt(log, state.tick + 1));
    if (state.tick % WHACK_CHECKPOINT_INTERVAL === 0) cps.push(whackCheckpoint(state));
  }
  return m.diag.appendClientCounters(
    m.duel.encodeWhackRun({ seed: puzzle.seed, claimedScore: game.score(state), events: log, endTick: state.tick, checkpoints: cps }),
    m.diag.arcadeCounters("whack", state, game.score(state)),
  );
}

/**
 * Pull!: a seeded run through the given tree's own sim: shoots flying clays some ticks after launch with a little lead
 * (sometimes off target, now and then an empty shot or a bird), sometimes stopping early; on a two-shell stamp it
 * reloads when empty, now and then while one is left, and sometimes fires dry. Returns the encoded answer.
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function clayRun(m: { sim: any; engine: any; diag: any; duel: any }, puzzle: { seed: number; clayRev?: number; pullLevel?: unknown }, seed: number): string {
  const r = prng(seed * 23 + 5);
  const { clayGameFor, clayCheckpoint, CLAY_INPUT_SHOT, CLAY_CHECKPOINT_INTERVAL, CLAY_W } = m.sim;
  const reloadK: number | undefined = m.sim.CLAY_INPUT_RELOAD;
  const game = clayGameFor(puzzle.clayRev, puzzle.pullLevel ?? null);
  let state = game.init(puzzle.seed);
  const H = (state.worldH ?? 400) as number;
  const log: unknown[] = [];
  const cps: unknown[] = [];
  const delay = 18 + Math.floor(r() * 24);
  const stopAt = r() < 0.3 ? Math.floor(900 + r() * 2_400) : Infinity;
  while (!game.isOver(state) && state.tick < stopAt) {
    let cand: unknown = null;
    const empty = typeof state.sh === "number" && state.sh <= 0;
    if (reloadK !== undefined && typeof state.sh === "number" && state.rl < 0 && (empty ? r() < 0.9 : state.sh < 2 && r() < 0.004)) {
      cand = { t: state.tick + 1, k: reloadK, a: 0, b: 0, c: 0, d: 0 };
    } else {
      for (let i = 0; i < state.status.length && !cand; i++) {
        if (state.status[i] !== 1) continue;
        if (state.tick % 60 !== (i * 7 + delay) % 60) continue;
        const off = r() < 0.15 ? 40 : 0;
        const x = Math.max(0, Math.min(CLAY_W, Math.round((state.x[i] + state.schedule.vx[i]) / 256) + off));
        const y = Math.max(0, Math.min(H, Math.round((state.y[i] + state.vy[i]) / 256)));
        cand = { t: state.tick + 1, k: CLAY_INPUT_SHOT, a: x, b: y, c: 0, d: 0 };
      }
      if (!cand && r() < 0.003) cand = { t: state.tick + 1, k: CLAY_INPUT_SHOT, a: Math.floor(r() * CLAY_W), b: Math.floor(r() * H), c: 0, d: 0 };
    }
    m.engine.recordInput(log, cand, game.inputRanges);
    state = game.step(state, m.engine.inputAt(log, state.tick + 1));
    if (state.tick % CLAY_CHECKPOINT_INTERVAL === 0) cps.push(clayCheckpoint(state));
  }
  return m.diag.appendClientCounters(
    m.duel.encodeClayRun({ seed: puzzle.seed, claimedScore: game.score(state), events: log, endTick: state.tick, checkpoints: cps }, puzzle.clayRev),
    m.diag.arcadeCounters("clayshoot", state, game.score(state)),
  );
}
