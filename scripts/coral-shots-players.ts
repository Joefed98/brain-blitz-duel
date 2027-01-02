/**
 * Coral Pop's computer players on bubbleRev 17, and the table its levels are tuned on (docs/arcade-standard/bubble.md):
 *
 *   bun scripts/coral-shots-players.ts [--seeds=24] [--levels=normal,hard] [--who=beginner,good,master] [--from=0] [--json]
 *
 * Each plays the real sim with hands that react late and aim a little off (arcade-skill-bands/human.ts under HUMAN_LIMITS,
 * Joe's quarter second to see and 150 ms to move), on the seeds rooms deal. What sets them apart is what they look for:
 *   beginner  the loaded bubble and the biggest pop. Seldom swaps. Fires an earned shot soon after getting it.
 *   good      pops, what falls with them, the chests and both bubbles. Keeps an earned shot for a hit that is worth one.
 *   master    the same, one shot further on: what each shot leaves for the next, the run of matches, the swing it starts,
 *             which seat it would fill, and whether an earned shot pays more now or later.
 * Script-only: floats and Math are fine here; the result is an input log the sim replays.
 */
import { bubbleShotsGame, bubDangerLine, bubCellY, bubStdCleared, bubbleStdParts, bubV17RulesOf, BUB_COLS, BUB_INPUT_ARM, BUB_INPUT_SHOT, BUB_INPUT_SWAP, BUB_R, BUB_SHOOTER_LIFT, BUB_LAGOON_H, BUB_V16_SHOTS_MAX, BUB_V17_LEVELS, type BubState } from "../src/lib/arcade/bubble";
import type { ArcadeInputEvent } from "../src/lib/arcade/engine";
import { Human, HUMAN_LIMITS, type SkillLevel } from "./arcade-skill-bands/human";
import { options, shotAt, type Option } from "./coral-shots-lib";
import { BANK_LEVELS, candidateSeed, type BankLevel } from "./strategy-deal-lib";

export const PLAYERS = ["beginner", "good", "master"] as const;
export type Player = (typeof PLAYERS)[number];
const HANDS: Record<Player, SkillLevel> = { beginner: "weak", good: "good", master: "elite" };
const THINK_MS = 1100;
const DRAG_PX = 150;
const SPEED: Record<Player, number> = { beginner: 0, good: 1, master: 2 };

const count = (grid: readonly number[], f: (v: number, i: number) => boolean) => grid.reduce((n, v, i) => n + (f(v, i) ? 1 : 0), 0);
/** Points on the board: the two parts already earned. */
const banked = (s: BubState) => (120 * bubStdCleared(s)) / Math.max(1, s.origTotal!) + 10 * (s.chests ?? 0);
function low(s: BubState): number {
  let cell = s.grid.length - 1;
  while (cell >= 0 && !s.grid[cell]) cell--;
  return cell < 0 ? 999 : bubDangerLine(s) - bubCellY(Math.floor(cell / BUB_COLS), s.descents) - BUB_R;
}

/** What a position is worth to a player who knows the game: points banked, the reef still up and how near it is to letting go. */
export function worth(s: BubState): number {
  const { par, none } = bubV17RulesOf(s);
  const shotPoints = (at: number) => (BUB_V16_SHOTS_MAX * Math.max(0, Math.min(1, (none - at) / (none - par))));
  if (s.cleared) return banked(s) + shotPoints(s.shots) + 40;
  if (s.dead) return banked(s) - 40;
  const strays = count(s.grid, (v, i) => v > 0 && !s.orig![i]);
  const gap = low(s);
  // Seats filled, and the way towards the next, at about what they turn out to buy.
  const seats = s.seats![0]! * 5 + s.seats![1]! * 7 + s.seats![2]! * 6 + (s.run ?? 0) * 1.1 + (s.pair ?? 0) * 2;
  return banked(s) - 2.2 * Math.max(0, s.shots - par * 0.4) + seats - 4 * s.roots!.length - 0.8 * strays - (gap < 90 ? (90 - gap) / 5 : 0);
}

/** How likely a shot is to land as meant, for a hand that is `sd` radians off on average. */
const sure = (width: number, sd: number) => {
  const z = (((width + 1) / 2) * Math.PI) / 360 / Math.max(1e-6, sd);
  return Math.min(1, 1 - Math.exp(-0.72 * z - 0.42 * z * z));
};

interface Choice {
  option: Option;
  value: number;
}
function choose(s: BubState, who: Player, human: Human): Choice | null {
  const path = BUB_LAGOON_H - BUB_SHOOTER_LIFT - 300;
  const sd = Math.hypot(human.p.aimSdPx / path, (0.3 * human.p.aimSdPx) / DRAG_PX);
  const all = options(s, who === "beginner" ? 4 : 2, who === "beginner" ? 0 : 2);
  if (!all.length) return null;
  const before = banked(s);
  const joins = (o: Option) => {
    if (o.seen.cell === null || o.seen.settled.waves[0]!.popped.length) return 0;
    const v = o.seen.value;
    const row = Math.floor(o.seen.cell / BUB_COLS), odd = row % 2;
    return [o.seen.cell - 1, o.seen.cell + 1, o.seen.cell - BUB_COLS - 1 + odd, o.seen.cell - BUB_COLS + odd, o.seen.cell + BUB_COLS - 1 + odd, o.seen.cell + BUB_COLS + odd].filter((i) => s.grid[i] === v).length;
  };
  if (who === "beginner") {
    const eager = s.seats!.some(Boolean) && human.chance(0.55);
    const own = all.filter((o) => (eager ? o.arm > 0 : o.arm === 0) && (!o.swap || human.chance(0.2)));
    const open = own.length ? own : all.filter((o) => o.arm === 0);
    // The pop is plain; what falls with it is lit too, but a beginner counts it only sometimes.
    const values = open.map((o) => o.seen.settled.waves[0]!.popped.length + (human.chance(0.5) ? 0.5 * o.seen.drops : 0) + 0.8 * joins(o) + (o.seen.chests && human.chance(0.5) ? 3 : 0));
    // The aim preview rings what would pop, so a pop is half as easy to overlook as the profile's guess at a hidden worth.
    const k = human.pick(values, 0.5);
    return { option: open[k]!, value: values[k]! };
  }
  if (who === "good") {
    const open = all.filter((o) => o.arm === 0 || o.seen.drops + o.seen.settled.waves[0]!.popped.length >= 5 || o.seen.chests > 0);
    const values = open.map((o) => {
      const gain = banked(o.after) - before + 2.5 * (s.roots!.length - o.after.roots!.length) + 1.2 * joins(o) + (o.after.cleared ? 20 : 0) - (o.after.dead ? 60 : 0) - (o.arm ? 6 : 0);
      const gap = low(o.after);
      return gain * sure(o.width, sd) - (gap < 80 ? (80 - gap) / 8 : 0);
    });
    const k = human.pick(values);
    return { option: open[k]!, value: values[k]! };
  }
  // The master: every shot's own worth first, then the best few looked at again with the shot after them.
  const now = worth(s) - 4;
  const first = all.map((o) => ({ o, p: sure(o.width, sd), w: worth(o.after) })).map((c) => ({ ...c, v: c.p * c.w + (1 - c.p) * now })).sort((a, b) => b.v - a.v).slice(0, 12);
  const values = first.map(({ o, p, w }) => {
    if (o.after.cleared || o.after.dead) return p * w + (1 - p) * now;
    let next = -Infinity;
    for (const q of options(o.after, 4, 2)) {
      const ps = sure(q.width, sd);
      next = Math.max(next, ps * worth(q.after) + (1 - ps) * (w - 4));
    }
    return p * (Number.isFinite(next) ? next : w) + (1 - p) * now;
  });
  const k = human.pick(values);
  return { option: first[k]!.o, value: values[k]! };
}

export interface PlayedRun {
  score: number;
  parts: number[];
  cleared: boolean;
  dead: boolean;
  shots: number;
  earned: number;
  specials: number;
  swings: number;
  chains: number;
  ticks: number;
  events: ArcadeInputEvent[];
  /** Ordinary shots fired between earning a seat's shot and firing it. */
  held: number[];
  state: BubState;
}
export function playRun(seed: number, level: BankLevel, who: Player): PlayedRun {
  const game = bubbleShotsGame(level);
  const human = new Human("bubble17", seed, HANDS[who], HUMAN_LIMITS);
  let s = game.init(seed) as BubState;
  const events: ArcadeInputEvent[] = [];
  const held: number[] = [];
  const since = [0, 0, 0];
  const wait = (ticks: number) => {
    for (let k = 0; k < ticks && !game.isOver(s); k++) s = game.step(s, null) as BubState;
  };
  const act = (k: number, a = 0, b = 0, c = 0) => {
    if (game.isOver(s)) return;
    const e = { t: s.tick + 1, k, a, b, c, d: 0 } as ArcadeInputEvent;
    events.push(e);
    s = game.step(s, e) as BubState;
  };
  while (!game.isOver(s)) {
    const choice = choose(s, who, human);
    if (!choice) break;
    const { option } = choice;
    wait(human.reactTicks() + human.thinkTicks(THINK_MS + (option.arm ? 300 : 0)) + human.moveTicks());
    if (option.swap) {
      act(BUB_INPUT_SWAP);
      wait(human.moveTicks() + 6);
    }
    if (option.arm) {
      act(BUB_INPUT_ARM, option.arm);
      wait(human.moveTicks() + 6);
    }
    while (s.busy && !game.isOver(s)) wait(1);
    const path = Math.max(140, option.seen.ticks * 6);
    const sd = Math.hypot(human.p.aimSdPx / path, (0.3 * human.p.aimSdPx) / DRAG_PX);
    let off = sd * human.normal();
    if (human.slip(0.3)) off += 4 * sd * human.normal();
    const { a, b } = shotAt(Math.max(-162, Math.min(162, Math.round(option.aim + (off * 360) / Math.PI))));
    const was = s;
    act(BUB_INPUT_SHOT, a, b, SPEED[who]);
    while (s.flightColour && !game.isOver(s)) wait(1);
    if (option.arm) held.push(was.shots - since[option.arm - 1]!);
    s.seats!.forEach((v, k) => {
      if (v && (!was.seats![k] || option.arm === k + 1)) since[k] = s.shots;
    });
  }
  return {
    score: game.score(s), parts: bubbleStdParts(s)!.map((p) => p.points), cleared: s.cleared, dead: s.dead, shots: s.shots, earned: s.earned ?? 0, specials: s.specials ?? 0,
    swings: s.swung ?? 0, chains: s.chained ?? 0, ticks: s.tick, events, held, state: s,
  };
}

const arg = (name: string, other: string) => process.argv.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3) ?? other;
if (import.meta.main) {
  const seeds = Number(arg("seeds", "24"));
  const from = Number(arg("from", "0"));
  const bank = process.argv.includes("--candidates") ? null : (await import("../src/lib/duel/bubbleDealV17.server").catch(() => null))?.BUBBLE_DEAL_V17;
  // Trying other figures: --set='{"patch":[2,3]}' over every level asked for. Never used by a check.
  const set = JSON.parse(arg("set", "{}")) as object;
  for (const level of arg("levels", BANK_LEVELS.join()).split(",") as BankLevel[]) Object.assign(BUB_V17_LEVELS[level], set);
  const mean = (v: readonly number[]) => (v.length ? v.reduce((a, b) => a + b, 0) / v.length : 0);
  for (const level of arg("levels", BANK_LEVELS.join()).split(",") as BankLevel[])
    for (const who of arg("who", PLAYERS.join()).split(",") as Player[]) {
      const runs = Array.from({ length: seeds }, (_, n) => playRun(bank?.[level][from + n] ?? candidateSeed(from + n), level, who));
      if (process.argv.includes("--json")) {
        console.log(JSON.stringify({ level, who, runs: runs.map(({ events: _e, state: _s, ...r }) => r) }));
        continue;
      }
      const scores = runs.map((r) => r.score).sort((a, b) => a - b);
      const f = (v: number, d = 1) => v.toFixed(d);
      console.log(
        `${level.padEnd(7)}${who.padEnd(9)} mean ${f(mean(scores), 0).padStart(3)}  median ${scores[scores.length >> 1]}  ${scores[0]} to ${scores[scores.length - 1]}  p25-75 ${scores[scores.length >> 2]}-${scores[(scores.length * 3) >> 2]} | parts ${[0, 1, 2].map((k) => f(mean(runs.map((r) => r.parts[k]!)), 0)).join("/")} | clear ${runs.filter((r) => r.cleared).length} line ${runs.filter((r) => r.dead).length} | shots ${f(mean(runs.map((r) => r.shots)))} earned ${f(mean(runs.map((r) => r.earned)))} fired ${f(mean(runs.map((r) => r.specials)))} held ${f(mean(runs.flatMap((r) => r.held)))} | swings ${f(mean(runs.map((r) => r.swings)))} chains ${f(mean(runs.map((r) => r.chains)))} | ${f(mean(runs.map((r) => r.ticks)) / 60, 0)} s`,
      );
    }
}
