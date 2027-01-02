import type { ArcadeInputEvent } from "../../../src/lib/arcade/engine";
import { summitApply, summitParkGame, TP_CARDS, TP_INPUT_PARK, TP_INPUT_TAP, TP_PARK_PILE, TP_STOCK_PILE, tpFree, tpNext, type TpState } from "../../../src/lib/arcade/cards/tripeaks";
import { summitCardBox, summitParkBox, summitSignedHit, summitTable } from "../../../src/lib/arcade/cards/tripeaksSigned.renderer";
import { signedView } from "../../../src/lib/arcade/cards/signedDeck.renderer";
import type { GuidePlay, Notes } from "../record";
import { SimRun } from "../plays-lib/simrun";

/** The example deal's first run, by place on the table: 5♥ 4♦ 3♣ 2♣. Nothing more plays on the two. */
const FIRST = [27, 19, 18, 20];
/** The 2♦ lies on the A♥. */
const [TWO, ACE] = [26, 17];
const plays = (s: TpState) => {
  const out: number[] = [];
  for (let i = 0; i < TP_CARDS; i++) if (tpFree(s, i) && tpNext(s.tab[i]!, s.top)) out.push(i);
  return out;
};

/** From the played-back two to a clear, by place on the table (28 the stock): found by trying, and played by the game's own rules. */
const REST = [28, 22, 9, 10, 28, 28, 21, 25, 28, 28, 3, 24, 28, 28, 12, 28, 16, 11, 23, 15, 14, 7, 28, 4, 13, 28, 28, 28, 8, 5, 28, 2, 28, 28, 28, 6, 28, 28, 1, 0];
/** How many of those the last clip shows, one after another. */
const SHOWN = 17;

/** Two rounds of the example in the game's own sim: a stock card turned when stuck, then the same spot with a card parked, to a clear. */
export function playSummit(seed: number, size: { w: number; h: number }, log: (s: string) => void, notes: Notes) {
  const game = summitParkGame("normal");
  const { k, h } = signedView({ width: size.w, height: size.h } as never);
  const table = summitTable(h);
  const box = (b: { x: number; y: number; w: number; h: number }) => [b.x * k, b.y * k, b.w * k, b.h * k];
  const round = (n: number) => {
    const run = new SimRun<TpState>(game.init(seed), [], game as never, n);
    const wait = (ticks: number) => void run.to(run.s.tick + ticks);
    /** The middle of the part of a card a finger can touch. */
    const spot = (i: number): [number, number] => {
      if (i === TP_STOCK_PILE || i === TP_PARK_PILE) {
        const b = i === TP_STOCK_PILE ? table.stock : summitParkBox(run.s, table);
        return [((b.x + b.w / 2) * k) / size.w, ((b.y + b.h / 2) * k) / size.h];
      }
      const b = summitCardBox(i, table);
      let [x, y, c] = [0, 0, 0];
      for (let fx = 0.04; fx < 1; fx += 0.04) for (let fy = 0.04; fy < 1; fy += 0.04) if (summitSignedHit(run.s, b.x + b.w * fx, b.y + b.h * fy, table) === i) [x, y, c] = [x + fx, y + fy, c + 1];
      if (!c) throw new Error(`card ${i} is covered`);
      return [((b.x + (b.w * x) / c) * k) / size.w, ((b.y + (b.h * y) / c) * k) / size.h];
    };
    const tap = (i: number, after: number, kind = TP_INPUT_TAP) => {
      const at = spot(i);
      const before = run.s;
      run.touch(0, ...at);
      wait(5);
      run.touch(2, ...at);
      run.step({ t: run.s.tick + 1, k: kind, a: i, b: 0, c: 0, d: 0 } as ArcadeInputEvent);
      if (run.s.rejects > before.rejects) throw new Error(`tap ${i} was refused`);
      wait(after);
    };
    return { run, wait, tap, spot };
  };
  const want = (what: string, ok: boolean) => {
    if (!ok) throw new Error(`off the plan: ${what}`);
  };

  const one = round(0);
  one.wait(70);
  one.run.start("cards");
  one.wait(45);
  for (const c of FIRST) one.tap(c, 38);
  one.run.end();
  want("stuck", !plays(one.run.s).length && one.run.s.run === 4);
  one.run.start("stock");
  one.wait(35);
  one.tap(TP_STOCK_PILE, 75);
  want("the run ended", one.run.s.run === 0);
  one.tap(plays(one.run.s)[0]!, 60);
  one.run.end();

  const two = round(1);
  two.wait(70);
  for (const c of FIRST) two.tap(c, 20);
  two.wait(40);
  notes.two = box(summitCardBox(TWO, table));
  notes.ace = box(summitCardBox(ACE, table));
  notes.slot = box(summitParkBox(two.run.s, table));
  two.run.start("park");
  two.wait(30);
  // The slot first, then the card, as the game has it.
  two.run.touch(0, ...two.spot(TP_PARK_PILE));
  two.wait(6);
  two.run.touch(2, ...two.spot(TP_PARK_PILE));
  two.wait(38);
  two.tap(TWO, 62, TP_INPUT_PARK);
  two.tap(ACE, 55);
  two.tap(TP_PARK_PILE, 80);
  two.run.end();
  want("a run of six", two.run.s.run === 6);
  for (const c of REST.slice(0, -SHOWN)) two.tap(c, 10);
  two.wait(50);
  two.run.start("last");
  two.wait(12);
  for (const [i, c] of REST.slice(-SHOWN).entries()) two.tap(c, i === SHOWN - 1 ? 0 : i > SHOWN - 4 ? 22 : 5);
  want("cleared", two.run.s.ended === 1);
  two.run.end(1500);
  log(`cleared on tick ${two.run.s.tick}, ${two.run.s.turns} stock cards (par ${two.run.s.stockPar}), best run ${two.run.s.bestRun}`);
  return [one.run, two.run];
}

export default (async (d, notes) => {
  const { seed } = d.puzzle as { seed: number };
  return (log) => {
    for (const run of playSummit(seed, { w: log.w, h: log.h }, (s) => d.log(s), notes)) run.into(log, seed);
  };
}) satisfies GuidePlay;
