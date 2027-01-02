/**
 * arcade-standard-check's case for `bubble` (Coral Pop, bubbleRev 12 since the Strategy overhaul; see ./case.ts). The
 * reef starts with 86 bubbles on every seed (9 rows of 10 and 9, chests included), so the core is full at 86 bubbles
 * cleared. bubbleRev 11's 95-bubble reef is still proved below (older stamps replay exactly).
 * Changed with Joe's approval, 15 Nov 2026 (routine consequence of the Strategy overhaul): the case follows the dealt stamp.
 * Changed 22 Dec 2026 (routine consequence of bubbleRev 16): the case is bubbleRev 16's (coral roots, Stage 1); every
 * assertion about bubbleRev 12's play, the mine and bubbleRev 10 and 11 still runs in `extra`.
 * Changed 2 Jan 2027 (routine consequence of bubbleRev 17): the case is bubbleRev 17's (the earned shots); bubbleRev 16's whole case runs in `extra`.
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
import {
  bubbleGameFor,
  bubbleStdParts,
  bubMineNearest,
  bubCellX,
  bubCellY,
  BUB_BOMB,
  BUB_CHEST,
  BUB_COLS,
  BUB_REV_BLAST,
  BUB_REV_FAST,
  BUB_REV_STD,
  BUB_V12_REEF,
  BUB_RUN_TICKS,
  BUB_V11_BANK_PER,
  BUB_V11_BANK_MAX,
  BUB_V11_CHEST_EACH,
  BUB_V11_COMBO_EACH,
  BUB_V11_COMBO_MAX,
  BUB_V11_MINE_POPS,
  BUB_V11_REEF,
  BUB_V11_SPEED_FULL_LEFT,
  BUB_REV_LAGOON,
  BUB_REV_ROOTS,
  BUB_REV_SHOTS,
  BUB_V16_LEVELS,
  BUB_V17_LEVELS,
  type BubState,
} from "../../src/lib/arcade/bubble";
import { BUBBLE_DEAL_V16 } from "../../src/lib/duel/bubbleDealV16.server";
import { BUBBLE_DEAL_V17 } from "../../src/lib/duel/bubbleDealV17.server";
import { TICKS_PER_SECOND } from "../../src/lib/arcade/engine";
import { ARCADE_STANDARD } from "../../src/lib/arcade/standard";
import { caseEntry, type StdCase } from "./entry";

const game = bubbleGameFor(BUB_REV_FAST);
const game11 = bubbleGameFor(BUB_REV_STD);
const REEF = BUB_V12_REEF;
const SEED = 4242;
const played = (patch: Partial<BubState> = {}): BubState => ({ ...(game.init(SEED) as BubState), acted: 1, tick: 600, ...patch });
const part = (s: BubState, key: string) => bubbleStdParts(s)!.find((p) => p.key === key)!.points;
/** A state with `v` reef bubbles gone (net shrink), not cleared. */
function shrunk(v: number): BubState {
  const s = played();
  const grid = [...s.grid];
  let left = v;
  for (let i = grid.length - 1; i >= 0 && left > 0; i--) {
    if (grid[i]) {
      grid[i] = 0;
      left--;
    }
  }
  return { ...s, grid, popped: v - left };
}
const clearedAt = (endedTick: number, patch: Partial<BubState> = {}): BubState =>
  played({ grid: played().grid.map(() => 0), cleared: true, endedTick, tick: endedTick, popped: BUB_V11_REEF, ...patch });

const game16 = bubbleGameFor(BUB_REV_ROOTS);
const start16 = game16.init(BUBBLE_DEAL_V16.normal[0]!) as BubState;
const TOTAL16 = start16.origTotal!;
const played16 = (patch: Partial<BubState> = {}): BubState => ({ ...start16, acted: 1, tick: 600, ...patch });

const game17 = bubbleGameFor(BUB_REV_SHOTS);
const start17 = game17.init(BUBBLE_DEAL_V17.normal[0]!) as BubState;
const TOTAL17 = start17.origTotal!;
const played17 = (patch: Partial<BubState> = {}): BubState => ({ ...start17, acted: 1, tick: 600, ...patch });

export const stdCase: StdCase = {
  game: game17,
  fullAt: TOTAL17,
  perfect: () => played17({ cleared: true, origCleared: TOTAL17, chests: 6, shots: BUB_V17_LEVELS.normal.par }),
  idle: () => played17(),
  core: (v) => played17({ origCleared: Math.min(TOTAL17, v) }),
  older: () => bubbleGameFor(BUB_REV_BLAST).init(SEED),
  extra(ok) {
    // bubbleRev 16 (dealt before): its perfect run, its idle one and its core, as its own case had them.
    ok(game16.score(played16({ cleared: true, origCleared: TOTAL16, chests: 6, shots: BUB_V16_LEVELS.normal.par })) === 200, "bubbleRev 16's perfect run is 200");
    ok(bubbleStdParts(played16())!.every((p) => p.points === 0), "bubbleRev 16's idle run earns nothing");
    for (let v = 0; v <= TOTAL16; v++) ok(part(played16({ origCleared: v }), "core") === Math.floor((120 * v) / TOTAL16 + 1e-9), `bubbleRev 16's core at ${v} bubbles`);
    // An earned shot pays nothing for itself: fired, held or earned, the same reef scores the same.
    for (const patch of [{ specials: 4 }, { earned: 6 }, { swung: 3 }, { seats: [1, 1, 1] }, { run: 4, pair: 1 }] as Partial<BubState>[])
      ok(game17.score(played17({ origCleared: 40, chests: 3, ...patch })) === game17.score(played17({ origCleared: 40, chests: 3 })), `${Object.keys(patch).join()}: no points of its own`);
    // bubbleRev 15 (dealt before): its own six parts, still 200 in all.
    const old15 = bubbleGameFor(BUB_REV_LAGOON).init(SEED) as BubState;
    ok(bubbleStdParts(old15)!.length === 6 && bubbleStdParts(old15)!.reduce((n, p) => n + p.max, 0) === 200, "bubbleRev 15 keeps its six parts to 200");
    ok(game.score(clearedAt(BUB_RUN_TICKS - BUB_V11_SPEED_FULL_LEFT, { chests: 6, banks: BUB_V11_BANK_PER * BUB_V11_BANK_MAX, combos: 15 })) === 200, "bubbleRev 12's perfect run is 200");
    for (let v = 0; v <= REEF + 4; v++) {
      const s = v < REEF ? shrunk(v) : played({ popped: 4 * v });
      ok(part(s, "core") === Math.floor((120 * Math.min(v, REEF)) / REEF), `bubbleRev 12's core at ${v} bubbles`);
    }
    ok(game.init(SEED).startCount === REEF, `the reef starts with ${REEF} bubbles`);
    for (let seed = 1; seed <= 200; seed++) {
      const s = game.init(seed) as BubState;
      ok(s.startCount === REEF, `seed ${seed}: the reef starts with ${REEF}`);
      ok(s.grid.filter((v) => v === BUB_CHEST).length === 6, `seed ${seed}: 6 seeded chests`);
    }
    // Chests: 5 each, 30 for all 6.
    for (let k = 0; k <= 6; k++) ok(part(played({ chests: k }), "chests") === k * BUB_V11_CHEST_EACH, `${k} chests pay ${k * BUB_V11_CHEST_EACH}`);
    // Bank shots: 1 for every 2, up to 15 (30 bank shots); combos 1 each up to 15.
    for (let k = 0; k <= 34; k++) ok(part(played({ banks: k }), "banks") === Math.min(BUB_V11_BANK_MAX, Math.floor(k / BUB_V11_BANK_PER)), `${k} bank shots pay ${Math.min(BUB_V11_BANK_MAX, Math.floor(k / BUB_V11_BANK_PER))}`);
    for (let k = 0; k <= 20; k++) ok(part(played({ combos: k }), "combos") === Math.min(BUB_V11_COMBO_MAX, k * BUB_V11_COMBO_EACH), `${k} combos pay ${Math.min(BUB_V11_COMBO_MAX, k * BUB_V11_COMBO_EACH)}`);
    // Clear 10 and speed: full with half the clock left, even to 0 at the buzzer; nothing for either without a clear.
    ok(part(clearedAt(BUB_RUN_TICKS - 1), "clear") === 10, "a cleared reef pays 10");
    ok(part(clearedAt(BUB_RUN_TICKS / 4), "speed") === 10 && part(clearedAt(BUB_RUN_TICKS / 2), "speed") === 10, "speed is full with half the clock or more left");
    ok(part(clearedAt((3 * BUB_RUN_TICKS) / 4), "speed") === 5, "speed is 5 with a quarter of the clock left");
    ok(part(clearedAt(BUB_RUN_TICKS), "speed") === 0, "speed is 0 at the buzzer");
    ok(part(shrunk(REEF - 1), "clear") === 0 && part(shrunk(REEF - 1), "speed") === 0, "no clear and no speed without a clear");
    ok(game.score(clearedAt(BUB_RUN_TICKS - 30 * TICKS_PER_SECOND)) === 120 + 10 + 6, "a clear with 30 s left scores 120 + 10 + 6");
    // Features never cost core: the same reef with features scores its core plus the features.
    const base = shrunk(60);
    const extra = { ...base, chests: 2, banks: 2, combos: 4 };
    ok(part(extra, "core") === part(base, "core") && game.score(extra) === game.score(base) + 10 + 1 + 4, "features add to the core, never from it");
    // The mine (gameplay change): pops exactly the 4 bubbles nearest where it lands.
    let minesSeen = 0;
    for (let seed = 1; seed <= 400 && minesSeen < 40; seed++) {
      const s0 = game.init(seed) as BubState;
      const slot = s0.queue.indexOf(BUB_BOMB);
      if (slot < 0) continue;
      minesSeen++;
      // Load the mine and fire it straight up from a field with the lowest rows still on it.
      const s = { ...s0, acted: 1, queueAt: slot } as BubState;
      let st: BubState = game.step(s, { t: s.tick + 1, k: 2, a: (seed % 7) * 300 - 900, b: -4000, c: 0, d: 0 });
      while (st.flightColour !== 0 && !game.isOver(st)) st = game.step(st, null);
      const landed = st.lastSpecialCell ?? -1;
      ok(st.lastSpecial === BUB_BOMB && landed >= 0, `seed ${seed}: the mine landed`);
      if (landed < 0) continue;
      const grid = [...s.grid];
      grid[landed] = BUB_BOMB;
      const want = bubMineNearest(grid, landed, BUB_V11_MINE_POPS);
      ok(want.length === BUB_V11_MINE_POPS && st.lastSpecialCleared === BUB_V11_MINE_POPS, `seed ${seed}: the mine popped ${st.lastSpecialCleared}, not ${BUB_V11_MINE_POPS}`);
      ok(st.popped === BUB_V11_MINE_POPS && want.every((i) => st.grid[i] === 0) && st.grid[landed] === 0, `seed ${seed}: the mine popped exactly its 4 nearest`);
      // Nothing else went but what then hung loose (dropped).
      const gone = s.grid.filter((v, i) => v && !st.grid[i]).length;
      ok(gone === BUB_V11_MINE_POPS + st.dropped, `seed ${seed}: only the 4 nearest and the loose bubbles left the reef`);
      // They are the 4 nearest by distance: no bubble left is nearer than the farthest popped.
      const lr = Math.floor(landed / BUB_COLS);
      const d2 = (i: number) => {
        const r = Math.floor(i / BUB_COLS);
        return (bubCellX(r, i % BUB_COLS) - bubCellX(lr, landed % BUB_COLS)) ** 2 + (bubCellY(r, 0) - bubCellY(lr, 0)) ** 2;
      };
      const far = Math.max(...want.map(d2));
      ok(s.grid.every((v, i) => !v || want.includes(i) || i === landed || d2(i) >= far), `seed ${seed}: no bubble nearer than the mine's farthest pop survives`);
    }
    // bubbleRev 11 (older stamp) keeps its 95-bubble reef and never reads the fast-shot level.
    for (let seed = 1; seed <= 50; seed++) {
      const s = game11.init(seed) as BubState;
      ok(s.startCount === BUB_V11_REEF && !s.fast, `seed ${seed}: bubbleRev 11 keeps its ${BUB_V11_REEF}-bubble reef`);
    }
    ok(minesSeen >= 20, `mines tried on ${minesSeen} seeds`);
    // Rev 10 (older) keeps its two-ring blast.
    const blast = bubbleGameFor(BUB_REV_BLAST).init(SEED) as BubState;
    ok(blast.bombR === 2 && blast.minePops === undefined && (game.init(SEED) as BubState).bombR === undefined, "bubbleRev 10 keeps its two-ring blast; bubbleRev 11 carries the 4-pop mine");
  },
};

export const entry = caseEntry("bubble", ARCADE_STANDARD.bubble.spec!, ARCADE_STANDARD.bubble.parts, stdCase);
