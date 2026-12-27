/**
 * One Match's Expert boards (src/lib/duel/onematchBank.server.ts), found beforehand because each takes a second or more of search.
 *
 * On every board exactly one bomb, with the loose bomb turned one way, takes the lot, and the two slow fuses decide which: read as
 * plain ones, another bomb or another turn does and the winner does not (`omBoardFault`, the same rules as every dealt board).
 * The search holds the winner and the bomb a careless reader would pick, and changes the rest until nothing else wins.
 *
 *   bun scripts/onematch-bank.ts --slot=<0 to 4> [--count=100] [--part=0] [--out=<file>]   finds one place's boards (minutes); another part searches elsewhere
 *   bun scripts/onematch-bank.ts --join <file> <file> <file> <file> <file>      writes the bank from the five
 *   bun scripts/onematch-bank.ts --check                                        proves the bank as it stands
 */
import { appendFileSync, readFileSync, writeFileSync } from "node:fs";

import { rngBelow } from "../src/lib/arcade/engine";
import { OM_BOARDS, OM_LOOSE, OM_SLOW, ONE_MATCH_LEVEL_SPECS, omArms, omBombs, omChain, omTurned } from "../src/lib/arcade/onematch";
import { OM_NEAR, OM_NEAR_SHARE, omBankBoard, omBankLine, omBoardFault, omCount, omMostArms, omTrick } from "../src/lib/arcade/onematchDeal";

const FILE = "src/lib/duel/onematchBank.server.ts";
const args = process.argv.slice(2);
const value = (name: string) => args.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3);
const spec = ONE_MATCH_LEVEL_SPECS.expert;
const n = spec.w * spec.h;

/** The least of a board's four mirrored forms: two boards are the same puzzle when these are equal. */
const name = (line: string) => [0, 1, 2, 3].map((m) => omBankLine(omBankBoard(line, spec, m))).sort()[0]!;

function find(slot: number, count: number, part: number, found: (line: string) => void): string[] {
  let state = 0x51a7 + slot * 7919 + part * 104_729;
  const draw = (bound: number): number => {
    const next = rngBelow(state, bound);
    state = next.state;
    return next.value;
  };
  const pick = <T>(list: readonly T[]): T => list[draw(list.length)]!;
  const roll = () => {
    const p = draw(100);
    return p < spec.arms[0] ? pick([1, 2, 4, 8]) : p < spec.arms[0] + spec.arms[1] ? pick([3, 5, 6, 9, 10, 12]) : pick([7, 11, 13, 14]);
  };
  const bombs = spec.bombs[slot]!;
  const lines: string[] = [];
  const names = new Set<string>();
  while (lines.length < count) {
    const line = tryOne();
    if (!line || names.has(name(line))) continue;
    names.add(name(line));
    lines.push(line);
    found(line);
  }
  return lines;

  function tryOne(): string | null {
    const order = Array.from({ length: n }, (_, i) => i);
    for (let i = n - 1; i > 0; i--) {
      const j = draw(i + 1);
      [order[i], order[j]] = [order[j]!, order[i]!];
    }
    const spots = order.slice(0, bombs);
    const cells = new Array<number>(n).fill(0);
    spots.forEach((at, i) => (cells[at] = roll() | (i < spec.slow ? OM_SLOW : 0)));
    const board = { w: spec.w, h: spec.h, cells };
    // The loose bomb, held the way it must be turned until the board is found.
    const loose = spots[draw(bombs)]!;
    const change = (): (() => void) => {
      const a = pick(spots);
      const b = pick(spots);
      const [wasA, wasB] = [cells[a]!, cells[b]!];
      if (draw(4)) cells[a] = roll() | (wasA & OM_SLOW);
      else [cells[a], cells[b]] = [omArms(wasA) | (wasB & OM_SLOW), omArms(wasB) | (wasA & OM_SLOW)];
      return () => ([cells[b], cells[a]] = [wasB, wasA]);
    };
    const turnedBy = <T>(q: number, what: () => T): T => {
      const was = cells[loose]!;
      cells[loose] = omTurned(omArms(was), q) | (was & OM_SLOW);
      const out = what();
      cells[loose] = was;
      return out;
    };
    // The winner.
    let win = -1;
    const best = () => {
      let most = 0;
      for (const at of spots) {
        if (at === loose) continue;
        const c = omCount(board, at);
        if (c > most) [most, win] = [c, at];
      }
      return most;
    };
    let most = best();
    for (let k = 0; k < 200 && most < bombs; k++) {
      const was = win;
      const undo = change();
      const now = best();
      if (now >= most) most = now;
      else undo(), (win = was);
    }
    if (most < bombs) return null;
    const winner = win;
    // The bomb, and the loose bomb's turn, that would win if the slow fuses were plain.
    let lure = { at: -1, q: 0 };
    const bestLure = () => {
      let more = 0;
      for (let q = 0; q < 4; q++)
        turnedBy(q, () => {
          for (const at of spots) {
            if (q === 0 && at === winner) continue;
            const c = omCount(board, at, false);
            if (c > more) [more, lure] = [c, { at, q }];
          }
        });
      return more;
    };
    most = bestLure();
    for (let k = 0; k < 300 && most < bombs; k++) {
      const was = lure;
      const undo = change();
      const now = omCount(board, winner) === bombs ? bestLure() : 0;
      if (now >= most) most = now;
      else undo(), (lure = was);
    }
    if (most < bombs) return null;
    // Hold both, and bring down everything a dealt board may not have.
    const wrong = () => {
      let e = 0;
      let close = 0;
      for (let q = 0; q < 4; q++)
        turnedBy(q, () => {
          for (const at of spots) {
            const c = omCount(board, at);
            e += c === bombs ? 400 : c;
            if (q === 0 && c < bombs && c * 100 >= OM_NEAR_SHARE * bombs) close++;
          }
        });
      if (omCount(board, winner, false) === bombs) e += 300;
      e += 60 * Math.max(0, spec.gaps - omChain(board, winner).gaps);
      e += 45 * Math.max(0, OM_NEAR - close);
      const arms = omMostArms(board);
      e += 4 * Math.max(0, Math.ceil((arms.reduce((sum, at) => sum + omCount(board, at), 0) * 100) / arms.length / bombs - spec.blind));
      return omTrick(board).includes(winner) ? e + 60 : e;
    };
    let left = wrong();
    for (let k = 0; k < 2000; k++) {
      const undo = change();
      const now = omCount(board, winner) === bombs && turnedBy(lure.q, () => omCount(board, lure.at, false)) === bombs ? wrong() : Infinity;
      if (now > left + (draw(8) ? 0 : 20)) {
        undo();
        continue;
      }
      left = now;
      const was = cells[loose]!;
      if (left > 400 + spec.blind * bombs * 0.04 * bombs + bombs * 2 || omArms(was) === 5 || omArms(was) === 10) continue;
      cells[loose] = omTurned(omArms(was), 1 + draw(3)) | (was & OM_SLOW) | OM_LOOSE;
      if (omBoardFault(board, spec, slot) === null) return omBankLine(board);
      cells[loose] = was;
    }
    return null;
  }
}

if (args.includes("--check")) {
  const { ONE_MATCH_BANK } = await import("../src/lib/duel/onematchBank.server");
  const faults: string[] = [];
  if (ONE_MATCH_BANK.length !== OM_BOARDS) faults.push(`${ONE_MATCH_BANK.length} places`);
  ONE_MATCH_BANK.forEach((lines, slot) => {
    if (new Set(lines.map(name)).size !== lines.length) faults.push(`place ${slot + 1}: a board twice`);
    lines.forEach((line, i) => {
      for (let m = 0; m < 4; m++) {
        const board = omBankBoard(line, spec, m);
        const fault = omBombs(board) !== spec.bombs[slot] ? "bombs" : omBoardFault(board, spec, slot);
        if (fault) faults.push(`place ${slot + 1} board ${i + 1} form ${m}: ${fault}`);
      }
    });
  });
  for (const f of faults.slice(0, 20)) console.log(`FAIL ${f}`);
  console.log(`${faults.length ? "FAIL" : "PASS"}: One Match's bank, ${ONE_MATCH_BANK.map((l) => l.length).join(" + ")} boards in four forms each`);
  process.exit(faults.length ? 1 : 0);
} else if (args[0] === "--join") {
  const places = args.slice(1).map((file) => readFileSync(file, "utf8").trim().split("\n"));
  if (places.length !== OM_BOARDS) throw new Error("five files, one a place");
  writeFileSync(
    FILE,
    `/** One Match's Expert boards, one list for each of a round's five places. Server only. Written by scripts/onematch-bank.ts; never edit by hand. */\nexport const ONE_MATCH_BANK: readonly (readonly string[])[] = [\n${places.map((lines) => `  [\n${lines.map((l) => `    "${l}",\n`).join("")}  ],\n`).join("")}];\n`,
  );
  console.log(`wrote ${FILE}: ${places.map((l) => l.length).join(" + ")}`);
} else {
  const slot = Number(value("slot"));
  const out = value("out") ?? `onematch-place-${slot}.txt`;
  // Each board is kept as it is found.
  find(slot, Number(value("count") ?? 100), Number(value("part") ?? 0), (line) => appendFileSync(out, `${line}\n`));
}
