/**
 * The Divide's oracle (divideRev 1; docs/arcade-standard/divide.md): a planner that plays a dealt seed through the real
 * sim and, where it can, scores exactly 200 (the land target by the level's par, all three beacons, no cut, the Chain
 * part full). It drives the sim only through the input log (swipes and taps on the ticks it chose), so the run it
 * returns is replayed by the server exactly as a phone's would be. Used by divide-deal.ts (which keeps only the seeds it
 * proves), divide-check.ts and divide-bots.ts (whose "flawless" player it is).
 *
 * How it plays: from home, it looks at U-shaped bites off the land's edge (out L1 cells, across L2, back until land),
 * ranks them by what they would claim (exact, with the sparks where they will be when the loop closes) per tick, and
 * tries the best few with waits of 0, 6, 12 … ticks at the start cell, each run forward through the real sim, taking the
 * first that closes without a cut. While the chain is short of 20 it keeps every loop at the 5 % floor or more and
 * inside the 6 s window.
 *
 * divideRev 2 (22 Dec 2026): pass `rev: 2` and it counts a loop towards the chain only when it is deep as well (three cells
 * from its land, corners included), and `paced` keeps every turn at least two cells after the last (200 ms), as a hand's swipes are.
 */
import type { Level } from "../src/lib/levels/levels";
import {
  divideAtCentre, divideCellOn, divideClaim, divideGridAt, divideInit, divideScore, divideSparkCell, divideStep, divideTargetCells,
  DIVIDE_BEACONS, DIVIDE_CHAIN_FLOOR, DIVIDE_DEEP, DIVIDE_REV, DIVIDE_REV_DEEP, DIVIDE_CHAIN_MAX, DIVIDE_CHAIN_WINDOW, DIVIDE_INPUT,
  DIVIDE_RUN_TICKS, DIVIDE_TAP, type DivideGrid, type DivideState,
} from "../src/lib/arcade/divide";
import type { ArcadeInputEvent } from "../src/lib/arcade/engine";
import { divideCheckpoint, DIVIDE_CHECKPOINT_INTERVAL, type DivideCheckpoint } from "../src/lib/arcade/divide";
import { encodeDivideRun, replayDivideRun } from "../src/lib/duel/divide";

const DC = [0, 0, 1, 0, -1];
const DR = [0, -1, 0, 1, 0];
const REV = [0, 3, 4, 1, 2];

export interface DividePlanMove {
  /** Directions, one per cell moved. */
  land: number[];
  wait: number;
  loop: number[];
}

const atCentre = (s: DivideState) => divideAtCentre(divideGridAt(s.rev), s.px, s.py);

/**
 * Runs a plan from a stopped state at home through the real sim. Returns the state at the close (or at the cut / the
 * end) and the events it sent. `stopOnClose`: stop as soon as the loop closes.
 */
export function runPlan(start: DivideState, plan: DividePlanMove, events: ArcadeInputEvent[] | null): { state: DivideState; closed: boolean; cut: boolean } {
  let s = start;
  const moves = [...plan.land, ...plan.loop];
  const landN = plan.land.length;
  let k = 0;
  let waitLeft = plan.wait;
  let stopped = landN === 0; // already stopped at the start cell
  const loops0 = start.loops.length;
  const cuts0 = start.cuts;
  let guard = 0;
  while (!s.ended && guard++ < 2000) {
    let a = 0;
    if (atCentre(s)) {
      if (k === landN && !stopped) {
        // Arrived at the start cell: stop (a tap) unless there is no wait.
        if (plan.wait > 0) {
          a = DIVIDE_TAP;
          stopped = true;
        } else stopped = true;
      }
      if (!a && stopped && k === landN && waitLeft > 0) {
        waitLeft--;
      } else if (!a && k < moves.length) {
        const d = moves[k]!;
        if (s.dir !== d) a = d;
      }
    } else if (k === landN && stopped && waitLeft > 0) {
      waitLeft--;
    }
    const ev = a ? { t: s.tick + 1, k: DIVIDE_INPUT, a, b: 0, c: 0, d: 0 } : null;
    if (ev && events) events.push(ev);
    const prevCell = atCentre(s) ? divideSparkCell(s) : -1;
    s = divideStep(s, ev);
    if (s.cuts > cuts0) return { state: s, closed: false, cut: true };
    if (s.loops.length > loops0) return { state: s, closed: true, cut: false };
    // Count a cell moved when the spark leaves a centre in its heading.
    if (prevCell >= 0 && s.dir && !atCentre(s)) k++;
    if (k > moves.length + 2) break;
  }
  return { state: s, closed: false, cut: false };
}

/** Land path (directions) from one owned cell to another through owned cells (BFS), or null. */
function landPaths(s: DivideState, from: number, maxD: number): Map<number, number[]> {
  const g = divideGridAt(s.rev);
  const out = new Map<number, number[]>();
  out.set(from, []);
  const q = [from];
  while (q.length) {
    const c = q.shift()!;
    const p = out.get(c)!;
    if (p.length >= maxD) continue;
    for (let d = 1; d <= 4; d++) {
      const col = (c % g.cols) + DC[d]!;
      const row = Math.floor(c / g.cols) + DR[d]!;
      if (col < 0 || row < 0 || col >= g.cols || row >= g.rows) continue;
      const n = divideCellOn(g, col, row);
      if (!s.owned[n] || out.has(n)) continue;
      out.set(n, [...p, d]);
      q.push(n);
    }
  }
  return out;
}

/** Each cell's distance to the nearest land, corners included (0 on land). */
function landSteps(owned: readonly number[], g: DivideGrid): Int16Array {
  const out = new Int16Array(owned.length).fill(-1);
  const q: number[] = [];
  owned.forEach((o, i) => {
    if (o) {
      out[i] = 0;
      q.push(i);
    }
  });
  for (let h = 0; h < q.length; h++) {
    const c = q[h]!;
    for (let d = 0; d < 9; d++) {
      const col = (c % g.cols) + (d % 3) - 1;
      const row = Math.floor(c / g.cols) + Math.floor(d / 3) - 1;
      if (col < 0 || row < 0 || col >= g.cols || row >= g.rows) continue;
      const n = divideCellOn(g, col, row);
      if (out[n]! >= 0) continue;
      out[n] = out[c]! + 1;
      q.push(n);
    }
  }
  return out;
}

/** Whether every straight stretch of a route is at least two cells long. */
function unhurried(dirs: readonly number[]): boolean {
  let run = 0;
  for (let i = 0; i < dirs.length; i++) {
    run++;
    if (dirs[i + 1] !== dirs[i]) {
      if (run < 2) return false;
      run = 0;
    }
  }
  return true;
}

/** Back-to-back loops still needed to fill the Chain part from here (each at the floor, inside the window). */
function loopsNeeded(s: DivideState): number {
  let pts = s.chainPts;
  let chain = s.chain;
  let n = 0;
  while (pts < DIVIDE_CHAIN_MAX && n < 6) {
    chain = Math.min(3, chain + 1);
    pts += chain === 2 ? 5 : chain === 3 ? 10 : 0;
    n++;
  }
  return n;
}

interface Cand {
  plan: DividePlanMove;
  est: number;
  ticks: number;
  trail: number[];
}

/** U-shaped bites from land cell `a`: out `l1` in d1, across `l2` in d2, back in −d1 until land. */
function bite(s: DivideState, a: number, d1: number, l1: number, d2: number, l2: number): number[] | null {
  const g = divideGridAt(s.rev);
  const dirs: number[] = [];
  let c = a % g.cols;
  let r = Math.floor(a / g.cols);
  const seen = new Set<number>();
  const step = (d: number): number => {
    c += DC[d]!;
    r += DR[d]!;
    if (c < 0 || r < 0 || c >= g.cols || r >= g.rows) return -1;
    dirs.push(d);
    const n = divideCellOn(g, c, r);
    if (s.owned[n]) return 1;
    if (seen.has(n)) return -1;
    seen.add(n);
    return 0;
  };
  for (let i = 0; i < l1; i++) if (step(d1) !== 0) return null;
  for (let i = 0; i < l2; i++) if (step(d2) !== 0) return null;
  for (let i = 0; i < 40; i++) {
    const v = step(REV[d1]!);
    if (v === 1) return dirs;
    if (v < 0) return null;
  }
  return null;
}

const L1S = [1, 2, 3, 4, 5, 6, 7, 8, 10, 12, 14];
const L2S = [1, 2, 3, 4, 5, 6, 7, 8, 10, 12, 14];

export interface OracleOptions {
  /** Most candidates tried through the sim per decision. */
  top?: number;
  /** Longest wait tried at a start cell (ticks). */
  maxWait?: number;
}

/**
 * A player's habits (the bots'; divide-bots.ts). The oracle sees every cut coming (foresight Infinity) and swipes on the
 * exact tick; a bot sees only `foresight` ticks ahead and its swipes land up to `jitter` ticks late.
 */
export interface DividePolicy extends OracleOptions {
  foresight?: number;
  jitter?: number;
  /** Loops it is willing to make: the claim's size (cells) and the out leg's depth. */
  minGain?: number;
  maxGain?: number;
  maxDepth?: number;
  /** Starts loops only from the starting border's cells (an edge hugger). */
  edgeOnly?: boolean;
  /** Plans for the chain (keeps loops at the floor and in the window while it is short). */
  chainAware?: boolean;
  /** The stamp to play (divideRev 1 when left out). */
  rev?: number;
  /** Turns at least two cells apart, and no wait shorter than that (a hand's swipes). */
  paced?: boolean;
  /** Open cells it keeps for each chain loop still to come (the floor when left out; divideRev 2's prover keeps more). */
  room?: number;
  /** Bots: the out leg's least depth (a player who always darts out this far). */
  minDepth?: number;
  /** The bot's own PRNG seed (its timing slips; scripts only, never the sim). */
  rng?: number;
}

/** Plays the seed with the oracle's habits. Returns the events, the final state and its score. */
export function divideOracle(seed: number, level: Level, opts: OracleOptions = {}): { events: ArcadeInputEvent[]; state: DivideState; score: number } {
  return dividePlay(seed, level, { ...opts, chainAware: true });
}

/** Plays the seed with a policy (the oracle's when everything is left out). */
export function dividePlay(seed: number, level: Level, policy: DividePolicy = {}): { events: ArcadeInputEvent[]; state: DivideState; score: number } {
  const top = policy.top ?? 10;
  const maxWait = policy.maxWait ?? 240;
  const foresight = policy.foresight ?? Infinity;
  const jitter = policy.jitter ?? 0;
  const minGain = policy.minGain ?? 0;
  const maxGain = policy.maxGain ?? Infinity;
  const maxDepth = policy.maxDepth ?? 99;
  const chainAware = policy.chainAware ?? true;
  let botRng = (policy.rng ?? 1) >>> 0 || 1;
  const slip = () => {
    botRng ^= botRng << 13;
    botRng >>>= 0;
    botRng ^= botRng >>> 17;
    botRng ^= botRng << 5;
    botRng >>>= 0;
    return jitter ? botRng % (jitter + 1) : 0;
  };
  const rev = policy.rev ?? DIVIDE_REV;
  const minDepth = policy.minDepth ?? 0;
  let s = divideInit(seed, level, rev);
  const events: ArcadeInputEvent[] = [];
  const target = divideTargetCells(s.lv);
  const g = divideGridAt(rev);
  /** What a chain loop must claim. */
  const floor = rev >= DIVIDE_REV_DEEP ? DIVIDE_DEEP.cells : DIVIDE_CHAIN_FLOOR;
  let fails = 0;
  while (!s.ended && s.tick < DIVIDE_RUN_TICKS - 6) {
    const here = divideSparkCell(s);
    const paths = landPaths(s, here, 24);
    const chainOn = chainAware && s.chainPts < DIVIDE_CHAIN_MAX;
    const needBeacons = s.plan.beacons.filter((b, i) => !(s.bmask & (1 << i)));
    const cands: Cand[] = [];
    const steps = rev >= DIVIDE_REV_DEEP ? landSteps(s.owned, g) : null;
    for (const [a, path] of paths) {
      if (policy.edgeOnly) {
        const ac = a % g.cols;
        const ar = Math.floor(a / g.cols);
        if (ac !== g.border - 1 && ac !== g.cols - g.border && ar !== g.border - 1 && ar !== g.rows - g.border) continue;
      }
      for (let d1 = 1; d1 <= 4; d1++) {
        const nc = (a % g.cols) + DC[d1]!;
        const nr = Math.floor(a / g.cols) + DR[d1]!;
        if (nc < 0 || nr < 0 || nc >= g.cols || nr >= g.rows || s.owned[divideCellOn(g, nc, nr)]) continue;
        for (const l1 of L1S) for (const d2 of [d1 === 1 || d1 === 3 ? 2 : 1, d1 === 1 || d1 === 3 ? 4 : 3]) for (const l2 of L2S) {
          if (l1 > maxDepth) continue;
          const dirs = bite(s, a, d1, l1, d2, l2);
          if (!dirs) continue;
          if (l1 < minDepth) continue;
          if (policy.paced && !unhurried([...path, ...dirs])) continue;
          const back = dirs.length - l1 - l2;
          if (back > maxDepth + 1) continue;
          const est = Math.min(l1, back) * (l2 + 1);
          if (est > maxGain) continue;
          const ticks = (path.length + dirs.length) * 6 + 12;
          const trail: number[] = [];
          let c = a % g.cols;
          let r = Math.floor(a / g.cols);
          for (const d of dirs.slice(0, -1)) {
            c += DC[d]!;
            r += DR[d]!;
            trail.push(divideCellOn(g, c, r));
          }
          cands.push({ plan: { land: path, wait: 0, loop: dirs }, est, ticks, trail });
        }
      }
    }
    // Exact claims for the best by estimate, with the sparks at the predicted close (a size-limited player ranks the
    // loops it is willing to make).
    if (minGain > 0) for (const c of cands) if (c.est < minGain * 0.6) c.est = -1;
    cands.sort((x, y) => y.est / y.ticks - x.est / x.ticks);
    const pool = cands.slice(0, 160);
    const scored = pool.map((cd) => {
      const owned = s.owned.slice();
      for (const c of cd.trail) owned[c] = 1;
      const pocket = divideClaim(owned, s.plan.hazards, s.tick + cd.ticks, g);
      for (const c of pocket) owned[c] = 1;
      const gain = cd.trail.length + pocket.length;
      const bgain = needBeacons.filter((b) => owned[b]).length;
      // Whether the loop would join the chain: the floor's cells and, on divideRev 2, deep enough.
      const joins = gain >= floor && (!steps || cd.trail.some((c) => steps[c]! >= DIVIDE_DEEP.depth));
      const remaining = Math.max(0, target - s.land);
      let value = Math.min(gain, chainOn ? 70 : remaining + 40) + bgain * 90;
      if (chainOn && !joins) value *= 0.25;
      // Keep enough open field for the chain loops still to come.
      const openAfter = g.field - s.land - gain;
      if (chainOn && openAfter < floor * (loopsNeeded(s) - (joins ? 1 : 0)) + 20) value *= 0.05;
      if (chainOn && s.chain && s.tick + cd.ticks - s.chainAt > DIVIDE_CHAIN_WINDOW - 30) value *= 0.5;
      if (gain < minGain || gain > maxGain) value = -1;
      return { cd, gain, value: value / (cd.ticks + 30) };
    });
    scored.sort((x, y) => y.value - x.value);
    let done = false;
    for (const pick of scored.slice(0, top)) {
      if (pick.value < 0) break;
      for (let w = 0; w <= maxWait && !done; w += w < 24 ? 6 : 12) {
        if (policy.paced && w && (w < 12 || (pick.cd.plan.land.length > 0 && !unhurried(pick.cd.plan.land)))) continue;
        const plan = { ...pick.cd.plan, wait: w };
        const trial = runPlan(s, plan, null);
        const tooBig = chainAware && trial.closed && s.chainPts < DIVIDE_CHAIN_MAX && trial.state.chainPts < DIVIDE_CHAIN_MAX &&
          g.field - trial.state.land < (policy.room ?? floor) * loopsNeeded(trial.state) + 10;
        const unseen = trial.cut && trial.state.tick - s.tick > foresight;
        if ((trial.closed && !tooBig) || unseen) {
          const ev: ArcadeInputEvent[] = [];
          const real = runPlan(s, { ...plan, wait: plan.wait + slip() }, ev);
          events.push(...ev);
          s = real.state;
          done = true;
        }
        if (trial.state.ended && !trial.closed) break;
      }
      if (done) break;
    }
    if (!done) {
      fails++;
      // Nothing safe now: wait a little at home (a tap if moving) and look again.
      const ev = { t: s.tick + 1, k: DIVIDE_INPUT, a: DIVIDE_TAP, b: 0, c: 0, d: 0 };
      if (s.dir) events.push(ev);
      let n = 0;
      let first = true;
      while (n++ < 18 && !s.ended) {
        s = divideStep(s, first && s.dir ? ev : null);
        first = false;
      }
      if (fails > 60) break;
    }
  }
  // Idle to the end (or the run ended already).
  while (!s.ended) s = divideStep(s, null);
  return { events, state: s, score: divideScore(s) };
}

if (import.meta.main) {
  const level = (process.argv[2] ?? "normal") as Level;
  const n = Number(process.argv[3] ?? 5);
  const t0 = Date.now();
  let hits = 0;
  for (let i = 0; i < n; i++) {
    const seed = 1000 + i * 7919;
    const r = divideOracle(seed, level);
    const s = r.state;
    if (r.score === 200) hits++;
    console.log(seed, r.score, `land ${s.land} beacons ${s.beacons} cuts ${s.cuts} chainPts ${s.chainPts} target@${s.targetTick} end ${s.ended}@${s.endTick} loops ${s.loops.length}`);
  }
  console.log(`${hits}/${n} at 200, ${((Date.now() - t0) / n / 1000).toFixed(1)} s a seed`);
}

/** A run's answer as the phone would send it (events, end tick, checkpoints), built by stepping the real sim. */
export function divideAnswerFor(seed: number, level: Level, events: readonly ArcadeInputEvent[], rev: number = DIVIDE_REV): string {
  let s = divideInit(seed, level, rev);
  const byTick = new Map(events.map((e) => [e.t, e]));
  const checkpoints: DivideCheckpoint[] = [];
  while (!s.ended) {
    s = divideStep(s, byTick.get(s.tick + 1) ?? null);
    if (s.tick % DIVIDE_CHECKPOINT_INTERVAL === 0) checkpoints.push(divideCheckpoint(s));
  }
  return encodeDivideRun({ seed, claimedScore: divideScore(s), events: [...events], endTick: s.tick, checkpoints });
}

/** The oracle's run through the server's own encode + replay. */
export function divideOracleRun(seed: number, level: Level) {
  const o = divideOracle(seed, level);
  const answer = divideAnswerFor(seed, level, o.events);
  return { answer, oracle: o, result: replayDivideRun(seed, answer, level) };
}
