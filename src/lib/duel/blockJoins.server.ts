/** Tessellate's deal on blockRev 5 (22 Dec 2026): boards with studs and sockets from their proved bank. Server only. */
import type { BlockJoinLevel } from "@/lib/levels/pattern/blockparty.levels";
import { BLOCK_REV_JOINS } from "./blockJoins";
import { BLOCK_JOIN_BANK } from "./blockJoinBank.server";
import { decodePlacements } from "./blockParty";
import { randInt } from "./random";
import { saltSeed, seededRng } from "./seededRng";
import type { BlockPartyPuzzleData } from "./types";

export function readJoinBoard(entry: string): Required<Pick<BlockPartyPuzzleData, "blockers" | "connectors" | "solution" | "solutions">> {
  const [pegs, joins, tiling, count] = entry.split("|") as [string, string, string, string];
  return {
    blockers: pegs.split(",").map(Number),
    connectors: joins.split(",").map((j) => {
      const [piece, r, c, dr, dc, kind, stud] = j.split(".").map(Number) as [number, number, number, number, number, number, number];
      return { piece, r, c, dr, dc, kind, stud: stud === 1 };
    }),
    solution: decodePlacements(tiling),
    solutions: Number(count),
  };
}

/** The board by the deal's seed; the level's size, pieces and clock stay as the deal before gave them. */
export function dealBlockJoins(puzzle: BlockPartyPuzzleData, levelName: string | undefined, bankSeed: number | undefined): BlockPartyPuzzleData {
  const level: BlockJoinLevel = levelName === "easy" || levelName === "hard" || levelName === "expert" ? levelName : "normal";
  const bank = BLOCK_JOIN_BANK[level];
  const at = bankSeed === undefined ? randInt(0, bank.length - 1) : seededRng(saltSeed(bankSeed, `block-joins:${level}`)).below(bank.length);
  return { ...puzzle, ...readJoinBoard(bank[at]!), blockRev: BLOCK_REV_JOINS };
}
