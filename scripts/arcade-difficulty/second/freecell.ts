/**
 * Free Cell's second pair of hands (2 Jan 2027), written apart from the first: no solver. They look a number of moves ahead along
 * the few lines that look best, judged as a person reads the table: cards home, how deep the next cards needed lie, free cells
 * filled, columns emptied and cards in order. They then play the first few moves of the line they liked and look again.
 */
import { FC_COLS, FC_INPUT_MOVE, fcAllHome, fcApply, fcHomeCount, fcRunStart, type FcState } from "../../../src/lib/arcade/cards/freecell";
import { rankOf, suitOf } from "../../../src/lib/arcade/cards/cards";
import { driveEvents } from "../../arcade-skill-bands/bot";
import { fcMoves, type FcMove } from "../../cards/freecellSolver";
import { gameOf, play } from "../bands";
import type { Player, Strength } from "../lib";

/** Seconds a move, lines kept, moves looked ahead, moves played before looking again, how often a move is a slip. */
const HANDS: Record<Strength, { think: number; lines: number; ahead: number; keep: number; slip: number; haze: number }> = {
  beginner: { think: 4.2, lines: 2, ahead: 2, keep: 1, slip: 0.1, haze: 5 },
  good: { think: 2.6, lines: 10, ahead: 6, keep: 2, slip: 0.045, haze: 2.5 },
  master: { think: 1.05, lines: 120, ahead: 34, keep: 40, slip: 0.004, haze: 0 },
};

/** How a person reads the table. */
function reads(s: FcState): number {
  let v = 12 * fcHomeCount(s);
  for (let c = 0; c < FC_COLS; c++) {
    const col = s.cols[c]!;
    if (!col.length) {
      v += 7;
      continue;
    }
    v += 1.2 * (col.length - fcRunStart(col));
    for (let k = 0; k < col.length; k++) {
      const short = rankOf(col[k]!) - s.home[suitOf(col[k]!)]!;
      if (short <= 2) v -= (short <= 1 ? 2.6 : 1.3) * (col.length - 1 - k);
    }
  }
  for (const c of s.cells) if (c >= 0) v -= 3.2;
  return v;
}
const face = (s: FcState): string => `${[...s.cols].map((c) => c.join(".")).sort().join("|")}/${[...s.cells].sort((a, b) => a - b).join(".")}`;

interface Line { s: FcState; first: FcMove[]; v: number }

export const player: Player = (puzzle, strength) => {
  const me = HANDS[strength];
  const game = gameOf(puzzle);
  let r = (puzzle.seed * 7919 + 0x3c6ef372) >>> 0;
  const rnd = (): number => ((r = (Math.imul(r, 1664525) + 1013904223) >>> 0) / 4294967296);
  const been = new Set<string>();
  let plan: FcMove[] = [];
  const look = (start: FcState): FcMove[] => {
    let lines: Line[] = [{ s: start, first: [], v: -Infinity }];
    let best: Line | null = null;
    const met = new Set<string>(been);
    met.add(face(start));
    for (let d = 0; d < me.ahead && lines.length; d++) {
      const next: Line[] = [];
      for (const line of lines)
        for (const m of fcMoves(line.s)) {
          const s = fcApply(line.s, m[0], m[1], m[2]);
          if (!s) continue;
          const key = face(s);
          if (met.has(key)) continue;
          met.add(key);
          const at: Line = { s, first: [...line.first, m], v: reads(s) - 0.4 * d + me.haze * (rnd() - 0.5) };
          if (fcAllHome(s)) return at.first;
          next.push(at);
        }
      next.sort((a, b) => b.v - a.v);
      lines = next.slice(0, me.lines);
      if (lines[0] && (!best || lines[0].v > best.v)) best = lines[0];
    }
    return best ? best.first.slice(0, me.keep) : [];
  };
  let due = Math.round(60 * me.think * 1.6);
  const { events } = driveEvents<FcState>(game, (s, t) => {
    if (t < due || fcAllHome(s)) return null;
    due = t + Math.round(60 * me.think * (0.6 + 0.8 * rnd()));
    been.add(face(s));
    let move: FcMove | undefined;
    if (rnd() < me.slip) {
      const any = fcMoves(s).filter((m) => fcApply(s, m[0], m[1], m[2]));
      move = any[Math.floor(rnd() * any.length)];
      plan = [];
    } else {
      if (plan[0] && !fcApply(s, plan[0][0], plan[0][1], plan[0][2])) plan = [];
      if (!plan.length) plan = look(s);
      move = plan.shift();
    }
    return move ? { k: FC_INPUT_MOVE, a: move[0], b: move[1], c: move[2], d: 0 } : null;
  }, game.init(puzzle.seed) as FcState);
  return play(puzzle, { events });
};
