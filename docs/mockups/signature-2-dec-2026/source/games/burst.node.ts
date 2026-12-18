/**
 * Fission (`burst`): real runs at the live stamp (burstRev 17), from which the page picks and edits its states.
 * - near: the Near-perfect bot on Normal (today-play, today-moment and every new frame's base);
 * - perfect: a flawless run's end (the win); weak: a weak run that loses its lives (the loss);
 * - easy / hard / expert: Near-perfect at each level (the level frames).
 */
import { botRun, type BotRun } from "../runs";

type S = {
  tick: number; x: number; balls: { size: number; x: number; y: number; vy: number; id?: number }[]; popTick: number; popX: number; popSize: number;
  ended?: number; oc?: { from: number; to: number }; hits: number; ocExtra?: number; whiffs?: number; cleared: number; lives: number; worldH?: number;
};

/** The new split (90 / 50 / 35 / 25) as counts read off a run's every tick, so the new frames' headers follow it. Atoms:
 *  hits (+ Overcharge's extra) of the level's full line. Controlled splits: a split counts once both halves are popped or
 *  have touched the floor, neither having come within 48 px of the cannon in the lowest 140 px (today's sim's flight: the
 *  mock reads today's splits by the new rule). Clean waves: waves cleared with no life lost in them, 7 each. Beam
 *  accuracy: 25 less wasted beams beyond the free allowance. */
const FULL = { normal: [87, 24, 20], easy: [42, 11, 60], hard: [98, 28, 20], expert: [105, 34, 20] } as const;
export type Split = { atoms: number; ctrl: number; ctrlN: number; clean: number; cleanN: number; acc: number; wasted: number; popped: number; total: number };
function splitOf(r: BotRun, level: keyof typeof FULL): Record<number, Split> {
  const [atomsFull, ctrlFull, free] = FULL[level];
  const ticks = Object.keys(r.states).map(Number).sort((a, b) => a - b);
  const out: Record<number, Split> = {};
  const half = new Map<number, { near: boolean; done: boolean; vy: number }>(); // ball id -> its state
  const counted = new Set<number>(); // parent ids counted (or failed)
  let ctrlN = 0, cleanN = 0, prevCleared = 0, livesAtWave = -1, prevIds = new Set<number>();
  for (const t of ticks) {
    const s = r.states[t] as S;
    const floor = (s.worldH ?? 650) * 256;
    if (livesAtWave < 0) livesAtWave = s.lives;
    if (s.cleared > prevCleared) {
      if (s.lives >= livesAtWave) cleanN += s.cleared - prevCleared;
      prevCleared = s.cleared;
      livesAtWave = s.lives;
    }
    const ids = new Set<number>();
    for (const b of s.balls) {
      if (b.id === undefined || (b.id & 15) < 2) continue; // only split halves (path >= 2)
      ids.add(b.id);
      let h = half.get(b.id);
      if (!h) half.set(b.id, (h = { near: false, done: false, vy: b.vy }));
      if (Math.abs(b.x - s.x) <= 48 * 256 && b.y >= floor - 140 * 256) h.near = true;
      if (h.vy > 0 && b.vy < 0) h.done = true; // first floor bounce
      h.vy = b.vy;
    }
    for (const id of prevIds) if (!ids.has(id)) { const h = half.get(id); if (h) h.done = true; } // popped
    prevIds = ids;
    for (const [id, h] of half) {
      const parent = (id & ~15) | ((id & 15) >> 1);
      if (counted.has(parent)) continue;
      const sib = half.get(id ^ 1);
      if (!sib) continue;
      if (h.near || sib.near) { counted.add(parent); continue; }
      if (h.done && sib.done) { counted.add(parent); ctrlN++; }
    }
    const popped = Math.min(atomsFull, s.hits + (s.ocExtra ?? 0));
    const wasted = Math.max(0, (s.whiffs ?? 0) - Math.max(free, s.hits));
    const atoms = Math.floor((90 * popped) / atomsFull);
    const ctrl = Math.floor((50 * Math.min(ctrlN, ctrlFull)) / ctrlFull);
    const clean = 7 * Math.min(5, cleanN);
    const acc = Math.max(0, 25 - wasted);
    out[t] = { atoms, ctrl, ctrlN, clean, cleanN, acc, wasted, popped, total: atoms + ctrl + clean + acc };
  }
  return out;
}

function pick(r: BotRun, ticks: number[], level: keyof typeof FULL = "normal") {
  const states: Record<number, unknown> = {};
  const all = splitOf(r, level);
  const split: Record<number, Split> = {};
  for (const t of ticks) {
    states[t] = r.states[t];
    split[t] = all[t]!;
  }
  return { rev: r.rev, puzzle: r.puzzle, runTicks: r.runTicks, lastTick: r.lastTick, score: r.score, states, split };
}

/** The tick nearest `share` of the run with at least `min` atoms in play, two of them an L or M (something to split),
 *  outside the Overcharge window (its gold edge would hide the frame's point). */
function busy(r: BotRun, share: number, min: number): number {
  const ticks = Object.keys(r.states).map(Number).sort((a, b) => a - b);
  const want = r.lastTick * share;
  let best = -1;
  for (const t of ticks) {
    const s = r.states[t] as S;
    const big = s.balls.filter((b) => b.size <= 1).length;
    const inOc = s.oc && t >= s.oc.from && t < s.oc.to;
    if (s.balls.length >= min && big >= 2 && !s.ended && !inOc && (best < 0 || Math.abs(t - want) < Math.abs(best - want))) best = t;
  }
  return best < 0 ? ticks[Math.floor(ticks.length / 2)]! : best;
}

/** Real deals, written out: `generatePuzzle`'s seed does not come from Math.random, so runs.ts's seeded Math.random does
 *  not fix it (three calls dealt three seeds). Each is a seed the server dealt on 18 Dec 2026 at burstRev 17 (Normal and each level's proved list). */
const DEALS = {
  normal: { type: "burst", seed: 855957879, burstRev: 17, speedPar: 1, puzzleScoreRev: 3 },
  easy: { type: "burst", seed: 1194025825, burstRev: 17, speedPar: 1, puzzleScoreRev: 3, level: "easy" },
  hard: { type: "burst", seed: 1552559434, burstRev: 17, speedPar: 1, puzzleScoreRev: 3, level: "hard" },
  expert: { type: "burst", seed: 292333300, burstRev: 17, speedPar: 1, puzzleScoreRev: 3, level: "expert" },
};

export async function plan() {
  const near = await botRun("burst", { bot: "near", puzzle: DEALS.normal, every: 1 });
  const play = busy(near, 0.72, 4);
  // Today's closest moment to the signature: a split right over the cannon (10 ticks after it), the two halves
  // flying apart, one of them coming down on the cannon's lane.
  let moment = play;
  let bestScore = -1;
  for (const [k, v] of Object.entries(near.states)) {
    const s = v as S;
    const age = s.tick - s.popTick;
    if (age !== 12 || s.popSize > 1 || s.ended || (s.oc && s.tick >= s.oc.from && s.tick < s.oc.to)) continue;
    const dx = Math.abs(s.popX - s.x) / 256;
    if (dx > 70) continue;
    const score = 100 - dx + s.balls.length;
    if (score > bestScore) {
      bestScore = score;
      moment = Number(k);
    }
  }
  const perfect = await botRun("burst", { bot: "perfect", puzzle: DEALS.normal, every: 1 });
  // the rival in the mini-view: a Good player on the same deal, at the same tick
  const rival = await botRun("burst", { bot: "good", puzzle: DEALS.normal, every: 1 });
  const weak = await botRun("burst", { bot: "weak", puzzle: DEALS.normal, every: 1 });
  // the loss's last 90 ticks (the atom that ended it, traced back by its identity)
  const trail = Object.keys(weak.states).map(Number).filter((t) => t > weak.lastTick - 90 && t % 3 === 0);
  const lv: Record<string, unknown> = {};
  for (const level of ["easy", "hard", "expert"] as const) {
    const r = await botRun("burst", { bot: "near", puzzle: DEALS[level], every: 1 });
    lv[level] = pick(r, [busy(r, 0.35, 4)], level);
  }
  return {
    near: { ...pick(near, [play, moment, near.lastTick]), play, moment },
    perfect: pick(perfect, [perfect.lastTick]),
    rival: pick(rival, [Math.min(play, rival.lastTick)]),
    weak: { ...pick(weak, [weak.lastTick, ...trail]), trail },
    lv,
  };
}
