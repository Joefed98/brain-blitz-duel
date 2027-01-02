/** The watch-it loops: real matches of the rules in sim.ts, from a set board with set hands, so each shows its option's key moment every time. */
import { BF_INPUT_DROP, BF_INPUT_MOVE, BF_INPUT_TURN, BF_ROWS, BF_W, bfCells } from "@/lib/arcade/blockfall";
import { BOT_STEADY, Rival } from "./rival";
import { INPUT_THROW, KIT, newMatch, type In, type Match, type Option, type Seat } from "./sim";

/** One piece: seconds after it appears to begin, quarter turns, and the column of its left edge. */
type Move = { wait: number; turn?: number; x: number } | { wait: number; throw: true };
interface Part { rows: string[]; pieces: number[]; moves: Move[]; charge?: number; since?: number; score: number }
export interface Scene { option: Option; seats: number; from: number; len: number; parts: Part[]; says: [number, string, string][] }

// Shapes: 0 long, 1 square, 2 T, 3 S, 4 Z, 5 and 6 the two hooks. Letters in a board are a shape's square, "." is empty.
const board = (rows: string[]): number[] => [...Array.from({ length: (BF_ROWS - rows.length) * BF_W }, () => 0), ...rows.join("").split("").map((c) => (c === "." ? 0 : Number(c) + 1))];

class Hands {
  private i = 0; private pieces = -1; private at = 0; private todo: In[] = [];
  constructor(private readonly moves: Move[]) {}
  press(s: Seat, tick: number): In {
    const mv = this.moves[this.i];
    if (!mv || s.out || s.well.chain) return null;
    if (s.well.pieces !== this.pieces || this.todo.length === 0 && this.at < 0) { this.pieces = s.well.pieces; this.at = tick + Math.round(mv.wait * 60); this.todo = []; }
    if (tick < this.at) return null;
    if ("throw" in mv) { this.i++; this.at = -1; this.todo = []; return { k: INPUT_THROW, a: 0 }; }
    if (!this.todo.length) {
      const turn = mv.turn ?? 0, left = Math.min(...bfCells(s.well.piece.shape, turn).map(([x]) => x)), dx = mv.x - left - s.well.piece.x;
      for (let n = 0; n < turn; n++) this.todo.push({ k: BF_INPUT_TURN, a: 1 });
      for (let n = 0; n < Math.abs(dx); n++) this.todo.push({ k: BF_INPUT_MOVE, a: Math.sign(dx) });
      this.todo.push({ k: BF_INPUT_DROP, a: 0 });
    }
    const p = this.todo.shift()!;
    this.at = tick + 6;
    if (p?.k === BF_INPUT_DROP) this.i++;
    return p;
  }
}


export class Play {
  m: Match; private readonly hands: { press(m: Match): In }[];
  constructor(readonly scene: Scene) {
    const m = newMatch(scene.option, scene.seats, 41);
    this.m = { ...m, tick: scene.from * 60, seats: m.seats.map((s, i) => {
      const p = scene.parts[i];
      if (!p) return { ...s, score: 40 + i * 9, well: { ...s.well, tick: scene.from * 60, board: board(["2266.33.55", "1146.33455.".slice(0, 10), "55566.1122"].slice(0, 1 + (i % 3))) } };
      const [first, ...queue] = p.pieces, x = s.well.piece, shape = first!;
      return { ...s, score: p.score, charge: p.charge ?? 0, since: p.since ?? 0, well: { ...s.well, tick: scene.from * 60, board: board(p.rows), piece: { ...x, shape, x: shape === 1 ? 4 : 3, turn: 0 }, queue: [...queue, ...s.well.queue] } };
    }) };
    this.hands = this.m.seats.map((_, i) => { const p = scene.parts[i]; if (!p) { const r = new Rival(900 + i, BOT_STEADY, i % 2); return { press: (q) => r.press(q, i) }; } const h = new Hands(p.moves); return { press: (q) => h.press(q.seats[i]!, q.tick) }; });
  }
  inputs(): In[] { return this.hands.map((h) => h.press(this.m)); }
  get t(): number { return this.m.tick / 60 - this.scene.from; }
  get done(): boolean { return this.t >= this.scene.len; }
  /** The line under the picture now. */
  get line(): [string, string] { const s = this.scene.says.filter(([at]) => at <= this.t).pop(); return s ? [s[1], s[2]] : ["", ""]; }
}


const A = { // four rows open at the right, then two more open by two
  rows: ["25........", "2553366...", "55336622..", "11446655..", "1144226655".slice(0, 9) + ".", "553366441.", "336644226.", "226611335."],
};

const THEIRS = ["5533......", "113366442.", "446611225.", "335544116.", "661122334."];
export const SCENES: Record<Option, Scene[]> = {
  trade: [
    { option: "trade", seats: 2, from: 30, len: 14.5, says: [[0, "Trade", "A good clear sends rows at once"], [1.8, "Four rows cleared", "Four rows go straight to Marlowe"], [6.4, "Marlowe hits back", "Your walls light up: three seconds’ warning"], [7.9, "Answer it", "Clear two at once, then clear again"], [10, "What’s left lands", "Only as a piece goes down, never under it"]],
      parts: [
        { score: 74, rows: A.rows, pieces: [0, 2, 1, 2, 6, 3, 5], moves: [{ wait: 1.2, turn: 1, x: 9 }, { wait: 3.2, x: 2 }, { wait: 1.5, x: 8 }, { wait: 0.3, x: 7 }, { wait: 1, x: 4 }, { wait: 1.4, x: 0 }] },
        { score: 68, rows: THEIRS, pieces: [2, 5, 0, 1, 6, 2], moves: [{ wait: 2, x: 4 }, { wait: 2.5, x: 0 }, { wait: 0.9, turn: 1, x: 9 }, { wait: 2.5, x: 3 }, { wait: 2, x: 6 }] },
      ] },
    { option: "trade", seats: 5, from: 40, len: 9, says: [[0, "In a room of five", "The lit face takes your next hit"], [1.8, "The light moves on", "To whoever has been sent the fewest rows, so nobody is ganged up on"], [4.6, "Who is hitting you", "Their face turns orange until the rows land"]],
      parts: [{ score: 88, rows: A.rows, pieces: [0, 2, 1, 2, 6, 3], moves: [{ wait: 1.2, turn: 1, x: 9 }, { wait: 1.6, x: 2 }, { wait: 1.6, x: 5 }, { wait: 1.2, x: 0 }, { wait: 1, x: 4 }] }] },
  ],
  throw: [
    { option: "throw", seats: 2, from: 30, len: 15.5, says: [[0, "Throw", "Each row you clear lights one of your six lights"], [1.5, "Six lights", "A full throw is worth eight rows. You choose when"], [3.3, "Thrown", "Marlowe has three seconds to clear"], [4.7, "Marlowe clears two", "Six of the eight are left"], [6, "Marlowe throws five", "Their lights warned you. The moment didn’t"], [8.6, "You clear two", "Three of the five are left"], [10.4, "What’s left lands", "Four at most in one go, then a rest"]],
      parts: [
        { score: 74, charge: 4, rows: ["25........", "2553366...", "55336622..", "11446655..", "114422665.", "553366441."], pieces: [1, 2, 0, 6, 2, 3, 5], moves: [{ wait: 1.1, x: 8 }, { wait: 1.5, throw: true }, { wait: 0.7, x: 3 }, { wait: 4.2, turn: 1, x: 9 }, { wait: 1.2, x: 0 }, { wait: 1.2, x: 5 }] },
        { score: 68, charge: 5, rows: ["66........", "33446622..", "22665511.."], pieces: [2, 1, 6, 5, 3, 2], moves: [{ wait: 1.2, x: 2 }, { wait: 3, x: 8 }, { wait: 1, throw: true }, { wait: 0.4, x: 4 }, { wait: 2, x: 0 }, { wait: 2, x: 6 }, { wait: 2.5, x: 3 }] },
      ] },
  ],
  bell: [
    { option: "bell", seats: 2, from: 37.5, len: 14, says: [[0, "The bell", "Every 15 seconds the bell compares rows cleared"], [2.4, "You are behind", "The dotted walls show what the bell would send"], [4.2, "Catching up", "Two rows cleared: three behind becomes one"], [7.5, "The bell", "Only the difference is sent, four at most"], [10.6, "One row lands", "Then the count starts again"]],
      parts: [
        { score: 74, since: 1, rows: ["25........", "2553366...", "55336622..", "11446655..", "114422665."], pieces: [2, 1, 6, 5, 3, 2, 0], moves: [{ wait: 1.6, x: 2 }, { wait: 1.4, x: 8 }, { wait: 2.2, x: 0 }, { wait: 2.2, x: 5 }, { wait: 2, x: 3 }] },
        { score: 82, since: 4, rows: ["66........", "5533..144.", "334466221.", "226655113."], pieces: [2, 6, 1, 5, 3, 2], moves: [{ wait: 2, x: 3 }, { wait: 2.2, x: 4 }, { wait: 2.2, x: 7 }, { wait: 2, x: 0 }, { wait: 2, x: 3 }] },
      ] },
  ],
};
