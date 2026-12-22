/**
 * tessellate-joins-check (blockRev 5, 22 Dec 2026, docs/gameplay/games/blockparty.md): studs and sockets.
 *
 *  1. Every bank board: its level's size, pieces and joins, as many studs as sockets of each kind, Hard's chain; its tiling
 *     scores 200 as 150 + speed 30 + clean 20 in a room and in practice, dropped piece by piece.
 *  2. At least two tilings by shape alone and one with its joins, up to identical pieces (an own search over every pose;
 *     a sample, all with CHECKS_FULL=1).
 *  3. A connector lies on its own piece in all eight poses and faces out of it; turned over, it stays on the same square.
 *  4. A stud or socket against a peg, the edge, a plain side or the wrong kind is a clash; an empty square isn't.
 *  5. Each drop that makes a clash costs 5 once; lifting, putting right, refused overlaps and a false pose are worth nothing.
 *  6. Unfinished is 100 x squares and 30 x joins, clashing pieces out and a join counted once; an untouched board is 0.
 *  7. Rooms deal by seed; the solution stays on the server; blockRev 4 deals and grades as before.
 */
import { BLOCK_JOIN_LEVELS } from "../src/lib/levels/pattern/blockparty.levels";
import { BLOCK_JOIN_BANK } from "../src/lib/duel/blockJoinBank.server";
import { joinState, poseFits, posedConnectors } from "../src/lib/duel/blockJoins";
import { blockGeometry, encodePlacements, orientationOffsets } from "../src/lib/duel/blockParty";
import { readJoinBoard } from "../src/lib/duel/blockJoins.server";
import { pinPrePatternDec22 } from "../src/lib/duel/patternDec22";
import { splitPuzzle } from "../src/lib/duel/secrets";
import type { BlockPartyPuzzleData, BlockPlacement } from "../src/lib/duel/types";
import { arrangements, JOIN_LEVELS, tilings } from "./blockparty-joins-bank";
import { FULL, checker, is200, practiceGrade, roomDeal, roomGrade } from "./pattern-dec22-lib";
import { sentAnswer } from "./standard-lib";

const c = checker("tessellate-joins-check");
/** The answer a phone sends after these boards. */
const sent = (p: BlockPartyPuzzleData, boards: BlockPlacement[][], gap = 900) => sentAnswer(p, boards.map((b, k) => ({ answer: encodePlacements(b), atMs: (k + 1) * gap })));
const build = (list: BlockPlacement[]) => list.map((_, i) => list.slice(0, i + 1));
const SHAPE = { easy: [5, 4], normal: [7, 9], hard: [8, 10], expert: [8, 11] } as const;
const deals = {} as Record<(typeof JOIN_LEVELS)[number], BlockPartyPuzzleData>;
pinPrePatternDec22(false);

for (const level of JOIN_LEVELS) {
  const first = roomDeal("blockparty", level, 5) as BlockPartyPuzzleData;
  deals[level] = first;
  const s = BLOCK_JOIN_LEVELS[level];
  const list = BLOCK_JOIN_BANK[level].map((e): BlockPartyPuzzleData => ({ ...first, ...readJoinBoard(e) }));
  const geo = blockGeometry(first);
  let shape = 0, perfect = 0, practice = 0, chains = 0;
  for (const p of list) {
    const k = p.connectors!;
    const kinds = [...s.kinds].sort().join() === k.filter((x) => x.stud).map((x) => x.kind).sort().join() && [...s.kinds].sort().join() === k.filter((x) => !x.stud).map((x) => x.kind).sort().join();
    if (kinds && geo.cols === SHAPE[level][0] && geo.pieces.length === SHAPE[level][1] && p.solution!.length === geo.pieces.length) shape++;
    if (new Set(k.map((x) => x.piece)).size === 3 && k.length === 4) chains++;
    const boards = build(p.solution!), answer = sent(p, boards), last = boards.length * 900;
    if (is200(roomGrade(p, answer, last))) perfect++;
    if (is200(practiceGrade(p, answer, last))) practice++;
  }
  c.ok(first.blockRev === 5 && list.length === s.bank && shape === list.length, `${level}: ${shape} of ${list.length} boards are ${SHAPE[level][0]} x ${SHAPE[level][0]} with ${SHAPE[level][1]} pieces and ${s.kinds.length} join${s.kinds.length > 1 ? "s" : ""}, as many studs as sockets of each kind`);
  if (s.chain) c.ok(chains === list.length, `${level}: ${chains} of ${list.length} boards chain three pieces through one`);
  c.ok(perfect === list.length && practice === list.length, `${level}: every board scores 200 as 150 + 30 + 20 in a room (${perfect}) and in practice (${practice})`);
  const step = FULL ? 1 : level === "normal" ? 24 : level === "easy" ? 4 : 16;
  let unique = 0, tried = 0;
  for (let i = 0; i < list.length; i += step) {
    const all = tilings(geo, list[i]!.blockers), fits = arrangements(geo, list[i]!.blockers, list[i]!.connectors!, all);
    tried++;
    if (all.length >= 2 && all.length === list[i]!.solutions && fits.length === 1 && fits[0]!.every((x) => list[i]!.solution!.some((y) => y.piece === x.piece && [...y.cells].sort().join() === [...x.cells].sort().join()))) unique++;
  }
  c.ok(unique === tried, `${level}: ${unique} of ${tried} boards have two or more tilings by shape and one with the joins`);
}

/* 3. Poses. */
{
  let good = 0, all = 0;
  for (const level of JOIN_LEVELS) {
    const p = deals[level], geo = blockGeometry(p);
    for (const k of p.connectors!) for (let pose = 0; pose < 8; pose++) {
      all++;
      const cells = orientationOffsets(k.piece, pose & 3, pose > 3, geo.pieces);
      const at = posedConnectors([k], k.piece, pose & 3, pose > 3, geo)[0]!;
      const has = (r: number, x: number) => cells.some(([a, b]) => a === r && b === x);
      if (has(at.r, at.c) && !has(at.r + at.dr, at.c + at.dc)) good++;
    }
  }
  c.ok(good === all, `a stud or socket sits on its own piece and faces out of it in every pose (${good} of ${all})`);
  // The kit's sizes by hand: a two-square piece's right-hand stud turned a quarter clockwise points down, flipped points left.
  const geo = blockGeometry(deals.easy);
  const two = geo.pieces.findIndex((x) => x.cells.length === 2);
  const stud = { piece: two, r: 0, c: 1, dr: 0, dc: 1, kind: 0, stud: true };
  const t = posedConnectors([stud], two, 1, false, geo)[0]!, f = posedConnectors([stud], two, 0, true, geo)[0]!;
  c.ok(t.r === 1 && t.c === 0 && t.dr === 1 && t.dc === 0 && f.r === 0 && f.c === 0 && f.dr === 0 && f.dc === -1, "a stud turns with its piece and is mirrored with it");
}

/* 4-6. A hand-made board on Easy's kit: 5 x 5, no pegs in the way. */
{
  const geo = blockGeometry(deals.easy);
  const two = geo.pieces.findIndex((x) => x.cells.length === 2), three = geo.pieces.findIndex((x) => x.cells.length === 3 && x.cells.every(([r]) => r === 0));
  c.ok(two >= 0 && three >= 0, "Easy has a two and a straight three");
  const make = (a: number, b: number, sameEnds = false, solution: BlockPlacement[] = []): BlockPartyPuzzleData => ({
    ...deals.easy, blockers: [24], solution,
    connectors: [{ piece: two, r: 0, c: 1, dr: 0, dc: 1, kind: a, stud: true }, { piece: three, r: 0, c: 0, dr: 0, dc: -1, kind: b, stud: sameEnds }],
  });
  const T = (cells: number[], pose = 0): BlockPlacement => ({ piece: two, cells, pose });
  const H = (cells: number[], pose = 0): BlockPlacement => ({ piece: three, cells, pose });
  const p = make(0, 0), at = (q: BlockPartyPuzzleData, list: BlockPlacement[]) => joinState(q.connectors!, list, q.blockers, geo);
  const joined = at(p, [T([0, 1]), H([2, 3, 4])]);
  c.ok(joined.matched === 1 && joined.clashing.size === 0, "a stud in its socket is one join");
  c.ok(at(p, [T([0, 1])]).clashing.size === 0 && at(p, [H([2, 3, 4])]).clashing.size === 0, "facing an empty square, a stud or a socket waits");
  c.ok(at(p, [T([3, 4])]).clashing.has(two) && at(p, [T([22, 23])]).clashing.has(two), "a stud against the edge or a peg clashes");
  c.ok(at(p, [T([0, 1]), H([2, 3, 4], 2)]).clashing.size === 2, "a stud against a plain side clashes, for both pieces");
  c.ok(at(make(0, 1), [T([0, 1]), H([2, 3, 4])]).clashing.size === 2 && at(make(0, 0, true), [T([0, 1]), H([2, 3, 4])]).clashing.size === 2, "another kind, or two studs, clash");
  c.ok(!poseFits(T([0, 5]), geo) && poseFits(T([0, 5], 1), geo) && !poseFits({ piece: two, cells: [0, 1] }, geo), "a pose must be the one the squares show");

  const free = geo.free, S2 = (n: number) => (100 * n) / free;
  const near = (score: number, want: number) => Math.abs(score - want) <= 1;
  const g = (boards: BlockPlacement[][]) => practiceGrade(p, boards.length ? sent(p, boards) : "");
  c.ok(g([]).score === 0, "an untouched board scores 0");
  c.ok(near(g([[T([0, 1])]]).score, S2(2)), "unfinished: squares only");
  c.ok(near(g([[T([0, 1])], [T([0, 1]), H([2, 3, 4])]]).score, S2(5) + 30), "unfinished: squares and the one join, counted once");
  const clash = g([[T([0, 1])], [T([0, 1]), H([2, 3, 4], 2)]]);
  c.ok(clash.score === 0 && clash.extra?.["clashDrops"] === 1, "both pieces of a clash count for nothing");
  c.ok(near(g([[H([11, 12, 13])], [H([11, 12, 13]), T([3, 4])]]).score, S2(3)), "a clashing piece is left out, the rest stand");
}

/* 5. Clash drops on a dealt board: its last piece's joins put wrong, then right. */
{
  const p = deals.normal, geo = blockGeometry(p), sol = p.solution!;
  const joinedPiece = p.connectors![0]!.piece;
  const order = [...sol.filter((x) => x.piece !== joinedPiece), sol.find((x) => x.piece === joinedPiece)!];
  const last = order.at(-1)!, rest = order.slice(0, -1);
  // Another pose of the same squares that clashes, else the same piece's mate put down against it.
  const wrong = [0, 1, 2, 3, 4, 5, 6, 7].map((pose) => ({ ...last, pose })).find((x) => poseFits(x, geo) && joinState(p.connectors!, [...rest, x], p.blockers, geo).clashing.has(x.piece));
  const deal = wrong ? { p, rest, last, wrong } : null;
  c.ok(deal !== null, "the dealt board has a piece that fits its squares and clashes in another pose");
  if (deal) {
    const base = build(rest), done = [...rest, last], bad = [...rest, deal.wrong];
    const time = (n: number) => (base.length + n) * 900;
    const run = (tail: BlockPlacement[][]) => roomGrade(p, sent(p, [...base, ...tail]), time(tail.length));
    const drops = (tail: BlockPlacement[][]) => [run(tail).score, run(tail).extra?.["clashDrops"]].join("/");
    c.ok(drops([done]) === "200/0", `a clean fit is 200 (${drops([done])})`);
    c.ok(drops([bad, rest, done]) === "195/1", `one clashing drop costs 5 (${drops([bad, rest, done])})`);
    c.ok(drops([bad, rest, bad, done]) === "190/2", `dropped wrong again, 5 more (${drops([bad, rest, bad, done])})`);
    c.ok(drops([bad, bad, bad, done]) === "195/1", "a clash left standing isn't charged again");
    c.ok(drops([rest.slice(1), rest, rest.slice(2), rest, done]) === "200/0", "lifting pieces and putting them back is free");
    c.ok(drops(Array.from({ length: 6 }, () => [bad, rest]).flat().concat([done])) === "180/6", "the 20 never goes below 0");
    c.ok(!run([bad]).isCorrect && run([bad]).score < 150, "a full board with a clash isn't finished");
    const lie = encodePlacements(done).replace(/@\d/g, "");
    c.ok(!practiceGrade(p, lie, 9000).isCorrect, "an answer with no poses is not finished");
  }
}

/* 7. */
{
  const again = JOIN_LEVELS.every((l) => JSON.stringify(roomDeal("blockparty", l, 5)) === JSON.stringify(deals[l]));
  const many = new Set(Array.from({ length: 12 }, (_, i) => (roomDeal("blockparty", "normal", 100 + i) as BlockPartyPuzzleData).blockers.join()));
  c.ok(again && many.size > 8, `rooms deal by their seed (${many.size} boards in 12)`);
  const pub = splitPuzzle(deals.expert).pub as BlockPartyPuzzleData;
  c.ok(!pub.solution && Array.isArray(pub.connectors), "the phone gets the studs and sockets, never the solution");
  c.legacy("blockparty");
}
c.done();
