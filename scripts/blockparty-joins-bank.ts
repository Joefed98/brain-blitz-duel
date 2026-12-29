/**
 * Adds studs and sockets to Tessellate's proved boards for blockRev 5 (22 Dec 2026, docs/gameplay/games/blockparty.md).
 * One of a board's tilings is chosen, pairs are cut into edges its pieces share, and the board is kept when that tiling
 * is the only one any turning of the pieces can join up. A pair's place is picked to look usable in other tilings: the
 * most shape-only tilings where both its pieces still touch.
 *
 *   bun scripts/blockparty-joins-bank.ts     (a few seconds; writes src/lib/duel/blockJoinBank.server.ts)
 */
import { writeFileSync } from "node:fs";
import { BLOCK_JOIN_LEVELS, type BlockJoinLevel } from "../src/lib/levels/pattern/blockparty.levels";
import { BLOCK_GEOMETRY_D4, blockLevelGeometry, type BlockGeometry } from "../src/lib/duel/blockParty";
import { joinState, poseFits, posedConnectors } from "../src/lib/duel/blockJoins";
import { solveBlockBoard } from "../src/lib/duel/blockPartyLevels.server";
import { BLOCK_LEVEL_BANK } from "../src/lib/duel/blockPartyLevelBank.server";
import { BLOCK_D4_BANK } from "../src/lib/duel/depth4/blockD4Bank.server";
import type { BlockConnector, BlockPartyPuzzleData, BlockPlacement } from "../src/lib/duel/types";

const FILE = "src/lib/duel/blockJoinBank.server.ts";
export const JOIN_LEVELS: BlockJoinLevel[] = ["easy", "normal", "hard", "expert"];
export const joinGeometry = (level: BlockJoinLevel): BlockGeometry => (level === "normal" ? BLOCK_GEOMETRY_D4 : blockLevelGeometry(level)!);

/** Every way to tile the board by shape alone. */
export function tilings(geo: BlockGeometry, blockers: readonly number[]): BlockPlacement[][] {
  const all: BlockPlacement[][] = [];
  solveBlockBoard(geo, blockers, Infinity, 50_000_000, all);
  return all;
}
const posesOf = (p: BlockPlacement, geo: BlockGeometry) => [0, 1, 2, 3, 4, 5, 6, 7].filter((pose) => poseFits({ ...p, pose }, geo));

/** The joined-up arrangements of these tilings, told apart by where the pieces and their connectors lie. */
export function arrangements(geo: BlockGeometry, blockers: readonly number[], connectors: readonly BlockConnector[], all: readonly BlockPlacement[][]): BlockPlacement[][] {
  const out = new Map<string, BlockPlacement[]>();
  const withJoins = new Set(connectors.map((k) => k.piece));
  for (const tiling of all) {
    // Poses that put the connectors in different places; a piece with none has one.
    const options = tiling.map((p) => {
      const seen = new Map<string, BlockPlacement>();
      for (const pose of posesOf(p, geo)) {
        const id = withJoins.has(p.piece) ? JSON.stringify(posedConnectors(connectors, p.piece, pose & 3, pose > 3, geo)) : "";
        if (!seen.has(id)) seen.set(id, { ...p, pose });
      }
      return [...seen.entries()];
    });
    const walk = (i: number, placed: BlockPlacement[], id: string) => {
      const state = joinState(connectors, placed, blockers, geo);
      if (state.clashing.size) return;
      if (i === options.length) return void out.set(`${tiling.map((p) => `${p.piece}:${[...p.cells].sort((a, b) => a - b)}`).sort().join(";")}|${id}`, placed);
      for (const [key, p] of options[i]!) walk(i + 1, [...placed, p], `${id}/${p.piece}${key}`);
    };
    walk(0, [], "");
  }
  return [...out.values()];
}

if (import.meta.main) {
  let a = 20261222;
  const rand = () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const mix = <T>(x: readonly T[]): T[] => { const y = [...x]; for (let i = y.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [y[i], y[j]] = [y[j]!, y[i]!]; } return y; };
  const body = JOIN_LEVELS.map((level) => {
    const s = BLOCK_JOIN_LEVELS[level], geo = joinGeometry(level), n = geo.cols;
    const boards = (level === "normal" ? BLOCK_D4_BANK : BLOCK_LEVEL_BANK[level]) as readonly BlockPartyPuzzleData[];
    const list: string[] = [];
    let tried = 0;
    // Expert has few boards with two tilings, so a second pass cuts other joins into some of them.
    for (const board of [...boards, ...boards]) {
      if (list.length >= s.bank) break;
      const all = tilings(geo, board.blockers);
      if (all.length < 2) continue;
      tried++;
      let kept: string | null = null;
      for (let go = 0; go < 80 && !kept; go++) {
        const goal = mix(all)[0]!.map((p) => ({ ...p, pose: mix(posesOf(p, geo))[0]! }));
        const owner = new Map(goal.flatMap((p) => p.cells.map((c) => [c, p] as const)));
        // Edges two different pieces share, by pair of pieces.
        const shared = [...owner].flatMap(([c, p]) => ([[0, 1], [1, 0]] as const).flatMap(([dr, dc]) => {
          const to = dc && c % n === n - 1 ? -1 : c + dr * n + dc;
          const q = owner.get(to);
          return q && q !== p ? [{ c, to, dr, dc, p, q }] : [];
        }));
        const touching = (x: number, y: number) => all.filter((t) => { const px = t.find((p) => p.piece === x)!, py = t.find((p) => p.piece === y)!; return px.cells.some((c) => py.cells.some((d) => Math.abs(c - d) === n || (Math.abs(c - d) === 1 && Math.floor(c / n) === Math.floor(d / n)))); }).length;
        const pick: typeof shared = [];
        for (const e of mix(shared).sort((e, f) => touching(f.p.piece, f.q.piece) - touching(e.p.piece, e.q.piece) + (rand() - 0.5) * all.length)) {
          if (pick.length === s.kinds.length) break;
          const ends = [e.p.piece, e.q.piece];
          const met = pick.filter((x) => ends.includes(x.p.piece) || ends.includes(x.q.piece));
          // No two joins on the same two pieces; a chain hangs on one middle piece; other pairs are apart.
          if (pick.some((x) => ends.includes(x.p.piece) && ends.includes(x.q.piece))) continue;
          if (s.chain ? pick.length > 0 && met.length !== pick.length : s.kinds.length < 3 && met.length > 0) continue;
          pick.push(e);
        }
        if (pick.length < s.kinds.length) continue;
        /** A connector in the piece's own unturned rows and columns, from where it lies on the board. */
        const own = (p: BlockPlacement, c: number, dr: number, dc: number, kind: number, stud: boolean): BlockConnector => {
          const r0 = Math.min(...p.cells.map((x) => Math.floor(x / n))), c0 = Math.min(...p.cells.map((x) => x % n));
          for (const [r, k] of geo.pieces[p.piece]!.cells) for (const [ur, uc] of [[0, 1], [1, 0], [0, -1], [-1, 0]] as const) {
            const base: BlockConnector = { piece: p.piece, r, c: k, dr: ur, dc: uc, kind, stud };
            const at = posedConnectors([base], p.piece, p.pose! & 3, p.pose! > 3, geo)[0]!;
            if ((r0 + at.r) * n + c0 + at.c === c && at.dr === dr && at.dc === dc) return base;
          }
          throw new Error("no such side");
        };
        const connectors = pick.flatMap((e, i) => {
          const first = rand() < 0.5;
          const x = own(e.p, e.c, e.dr, e.dc, s.kinds[i]!, first), y = own(e.q, e.to, -e.dr || 0, -e.dc || 0, s.kinds[i]!, !first);
          return first ? [x, y] : [y, x];
        });
        const fits = arrangements(geo, board.blockers, connectors, all);
        if (fits.length !== 1) continue;
        kept = [board.blockers.join(","), connectors.map((k) => [k.piece, k.r, k.c, k.dr, k.dc, k.kind, k.stud ? 1 : 0].join(".")).join(","), fits[0]!.map((p) => `${p.piece}:${p.cells.join("-")}@${p.pose}`).join(";"), all.length].join("|");
      }
      if (kept && !list.includes(kept)) list.push(kept);
    }
    console.log(level, list.length, "of", tried, "boards tried");
    if (list.length < s.bank) throw new Error(`${level}: too few`);
    return `  ${level}: [\n${list.map((x) => `    ${JSON.stringify(x)},`).join("\n")}\n  ],`;
  });
  writeFileSync(FILE, `/**\n * Tessellate's boards on blockRev 5, generated by scripts/blockparty-joins-bank.ts:\n * "pegs|connectors (piece.row.column.down.right.kind.stud)|the one joined-up tiling|tilings by shape alone".\n */\nexport const BLOCK_JOIN_BANK: Record<"easy" | "normal" | "hard" | "expert", readonly string[]> = {\n${body.join("\n")}\n};\n`);
  console.log(`wrote ${FILE}`);
}
