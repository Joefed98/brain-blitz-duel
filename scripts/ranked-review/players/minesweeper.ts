/** Minefield: the repo's board-reading bot (it never sees a hidden mine) at weak, good and near. */
import { MINES_BOOM, MINES_HIDDEN, MINES_MODE_REVEAL, MINES_INPUT_TAP, minesGeoFor, minesweeperGameFor, type MinesState } from "../../../src/lib/arcade/minesweeper";
import { driveEvents } from "../../arcade-skill-bands/bot";
import { bot } from "../../arcade-skill-bands/bots/minesweeper";
import { Human, type SkillLevel } from "../../arcade-skill-bands/human";
import { fromEvents, type Players, type Who } from "../lib";
const end = (p: any, events: any[]) => { const s = driveEvents<MinesState>(minesweeperGameFor(p.minesRev), (_s, t) => events.find((e) => e.t === t) ?? null, minesweeperGameFor(p.minesRev).init(p.seed)).state; return { hits: s.open.filter((x: number) => x === MINES_BOOM).length, seconds: Math.round(s.tick / 60) }; };
const at = (level: SkillLevel): Who => (p, rng) => {
  const game = minesweeperGameFor(p.minesRev), started = { ...game, init: () => game.init(p.seed) };
  const { events } = bot({ game: started, seed: p.seed, human: new Human("minesweeper", rng.int(1, 1e6), level) } as never) as any;
  return { ...fromEvents(p, events), facts: end(p, events) };
};
const any: Who = (p, rng) => {
  const g = minesGeoFor(p.minesRev), game = minesweeperGameFor(p.minesRev); let next = 60;
  const { events } = driveEvents<MinesState>(game, (s, t) => {
    if (t < next) return null; next = t + 30;
    const hidden = Array.from({ length: g.cells }, (_, c) => c).filter((c) => s.open[c] === MINES_HIDDEN); if (!hidden.length) return null;
    return { k: MINES_INPUT_TAP, a: hidden[rng.int(0, hidden.length - 1)]!, b: MINES_MODE_REVEAL } as never;
  }, game.init(p.seed));
  return { ...fromEvents(p, events), facts: end(p, events) };
};
export default {
  beginner: at("weak"), good: at("good"), master: at("near"),
  rules: { "open any hidden square, twice a second": any },
  about: "The repo's board-reading bot, which sees only what the player sees: weak (0.82 s a tap, finds 30 in 100 of the two-number deductions, guesses soon), good (0.47 s, 75 in 100) and near-perfect (0.33 s, 96 in 100).",
} satisfies Players;
