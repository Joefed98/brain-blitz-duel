/**
 * Meteor snakeRev 18 (the bright tail and its loops, agreed 22 Dec 2026; docs/gameplay/games/snake.md):
 *  1. older stamps: 232 runs recorded on main before this stamp replay and score exactly as they did;
 *  2. what a loop encloses: thin, irregular, edge-side and wormhole-holding loops, with only the loop as the wall;
 *  3. what may be crossed: the bright section, its 30 squares, every reset, and arrivals from an edge or a wormhole;
 *  4. captures: stars, growth and removal, up to a loop that takes nearly the whole tail;
 *  5. empty crossings and the shortest protection that always lets the head get clear;
 *  6. rocks and recoveries; 7. the last move, 200 and an untouched run;
 *  8. the deal: wormholes a level, clear approaches, groups, rocks and stars.
 * The 200 proof of every dealt seed is meteor-loops-deal-check.
 */
import { LEVELS, type Level } from "@/lib/levels/levels";
import { snakeCheckpoint, SNAKE_RUN_TICKS, SNAKE_V9_COLS, SNAKE_V9_ROWS, snakeGameFor } from "@/lib/arcade/snake";
import {
  isSnakeLoops, LOOP_DX, LOOP_DY, SNAKE_LOOPS_STD_SPEC, SNAKE_REV_LOOPS, snakeLoopAhead, snakeLoopBright, snakeLoopFalling, snakeLoopInside,
  snakeLoopsFor, snakeLoopsParts, snakeLoopTurns, type SnakeLoopsState,
} from "@/lib/arcade/snakeLoops";
import {
  LOOP_BRIGHT, LOOP_EMPTY_SAFE_STEPS, LOOP_GOLDS_FULL, LOOP_GROUP_MAX, LOOP_GROUP_MIN, LOOP_GROWTH, LOOP_HOLD_TICKS, LOOP_NORMAL_WARPS,
  LOOP_RECOVERY_KEEP_PCT, LOOP_RECOVERY_SAFE_STEPS, LOOP_SINGLES, LOOP_STARS_FULL, LOOP_START_LEN, SNAKE_LOOP_LEVELS,
} from "@/lib/arcade/snakeLoopsTuning";
import { readLegacy, replayLegacy } from "./ladder-legacy-lib";
import { METEOR_LOOPS_LEGACY } from "./meteor-loops-legacy-record";
import { at, board, COLS, dirsOf, go, movesToClear, ROWS } from "./meteor-loops-lib";

let failed = 0;
let passed = 0;
const ok = (cond: boolean, label: string) => {
  if (cond) passed += 1;
  else { failed += 1; console.log(`FAIL ${label}`); }
};
const section = (name: string) => console.log(`\n== ${name}`);
const sameSet = (a: readonly number[], b: readonly number[]) => a.length === b.length && [...a].sort((x, y) => x - y).join() === [...b].sort((x, y) => x - y).join();
const crashed = (s: SnakeLoopsState) => s.dead;

section("1. older stamps");
{
  const runs = readLegacy(METEOR_LOOPS_LEGACY).runs.length;
  ok(runs === 232, `232 legacy runs are on file (${runs})`);
  for (const [good, label] of replayLegacy(METEOR_LOOPS_LEGACY)) { ok(good, label); console.log(label); }
}

section("2. what a loop encloses");
{
  const loopOf = (from: [number, number], path: string) => board({ from, path }).body.slice(0, -1);
  const inside = (cells: readonly number[]) => [...snakeLoopInside(cells)].flatMap((v, i) => (v ? [i] : []));
  ok(COLS === SNAKE_V9_COLS && ROWS === SNAKE_V9_ROWS, "the sim's board is snakeRev 9's");
  ok(inside(loopOf([10, 5], "r1 d1 l1 u1")).length === 0, "a 2 × 2 loop encloses nothing");
  ok(inside(loopOf([10, 5], "r6 d1 l6 u1")).length === 0, "a loop two squares wide encloses nothing");
  ok(sameSet(inside(loopOf([10, 5], "r6 d2 l6 u2")), [6, 7, 8, 9, 10].map((c) => at(11, c))), "a loop three squares wide encloses its middle row");
  // An L: 6 × 6 with a corner bitten out.
  ok(sameSet(inside(loopOf([10, 4], "r2 d3 r3 d2 l5 u5")), [at(11, 5), at(12, 5), at(13, 5), at(14, 5), at(14, 6), at(14, 7), at(14, 8)]), "an L-shaped loop encloses its L and not the bite");
  // A 3 × 3 ring with a square missing.
  const pinch = [at(5, 5), at(5, 6), at(5, 7), at(6, 7), at(7, 7), at(7, 6), at(7, 5), at(6, 5)];
  ok(sameSet(inside(pinch), [at(6, 6)]), "a 3 × 3 ring encloses one square");
  ok(sameSet(inside(pinch.filter((c) => c !== at(5, 5))), [at(6, 6)]), "a gap at a corner lets nothing out: only up, down, left and right connect");
  ok(inside(pinch.filter((c) => c !== at(5, 6))).length === 0, "a gap in a side lets everything out");
  // Along the edges: the loop's own squares on the border are walls, the border itself is not.
  ok(sameSet(inside(loopOf([0, 0], "r2 d2 l2 u2")), [at(1, 1)]), "a loop in the corner of the board encloses its middle");
  ok(inside([at(0, 2), at(1, 2), at(2, 2), at(2, 1), at(2, 0)]).length === 0, "a corner cut off by tail is not enclosed: edges do not stand in for the loop");
  ok(inside(Array.from({ length: COLS }, (_, c) => at(12, c))).length === 0, "a wall across the whole board encloses nothing");
}

const F = { grace: 0 };
const loopsGame = (level: Level) => snakeLoopsFor(level);
/** A ring of 12 squares (its first and oldest at 20,5) round the four squares 21-22, 6-7. The next move, up, closes it. */
const RING = { from: [20, 5] as [number, number], path: "r3 d3 l3 u2" };

section("3. what may be crossed");
{
  const ring = board({ ...RING, over: F, group: [at(21, 6)] });
  ok(snakeLoopBright(ring) === 11 && !crashed(go(ring, "u1")), "the bright tail may be crossed");
  // Two older squares behind the ring, so its first square is not the tail's end.
  const older = board({ from: [20, 3], path: "r5 d3 l3 u2", over: F });
  ok(!crashed(go(older, "u1")) && go(older, "u1").lp.empties === 1, "a loop closes with older tail still behind it");
  ok(crashed(go({ ...older, lp: { ...older.lp, trail: 10 } }, "u1")), "tail laid before the last reset may not be crossed");
  ok(!crashed(go({ ...older, lp: { ...older.lp, trail: 11 } }, "u1")), "the square the bright section began on may be");
  ok(LOOP_BRIGHT === 30, "the bright section is 30 squares");
  const long = (w: number) => go(board({ from: [16, 0], path: `r${w + 1} d1 l${w}`, over: F }), "u1");
  ok(!crashed(long(14)) && long(14).lp.empties === 1, "a loop of 30 squares closes");
  ok(crashed(long(15)), "a loop of 32 squares crashes: its far side is past the bright section");
  // The very end of the tail: bright closes a loop, and dangerous it has moved off as the head arrives, unless growing.
  ok(go(board({ ...RING, over: F }), "u1").lp.empties === 1, "a loop closes on the tail's very last square");
  const end = board({ ...RING, over: F, trail: 3 });
  ok(!crashed(go(end, "u1")) && go(end, "u1").lp.empties === 0, "a dangerous last square moves off as the head arrives: no crash, no loop");
  ok(crashed(go({ ...end, lp: { ...end.lp, grow: 1 } }, "u1")), "while the tail grows, its last square stays and is a crash");

  // Resets. Heading right across the edge at row 10; then back round into the tail left on the far side.
  const edge = go(board({ from: [10, 12], path: "r6", over: F }), "r1");
  ok(edge.body[0] === at(10, 0) && edge.lp.trail === 0 && snakeLoopBright(edge) === 0 && edge.lp.wraps === 1, "going round an edge comes in the far side, same row, with nothing bright");
  const five = go(edge, "r2");
  ok(snakeLoopBright(five) === 2 && five.lp.trail === 2, "the new bright section counts from the arrival square");
  for (const [path, turn, cell, name] of [["u4", "u1", at(33, 9), "top"], ["d4", "d1", at(0, 9), "bottom"], ["l4", "l1", at(20, 18), "left"], ["r4", "r1", at(20, 0), "right"]] as const) {
    const from: [number, number] = name === "top" ? [4, 9] : name === "bottom" ? [29, 9] : name === "left" ? [20, 4] : [20, 14];
    const s = go(board({ from, path, over: F, singles: [at(16, 1), at(16, 3), at(16, 5), at(16, 7), at(16, 11)] }), turn);
    ok(s.body[0] === cell && s.lp.trail === 0, `the ${name} edge comes out opposite and resets`);
  }
  // A ring that uses an edge: its trail holds the wrap, so its far side is dangerous.
  const across = go(board({ from: [10, 17], path: "r1", over: F, lp: { grow: 40 } }), "r2 d2 l3 u1");
  ok(!crashed(across) && crashed(go(across, "u1")), "a loop that went round an edge does not close: the tail before it is dangerous");
  // Arriving on tail from an edge: bright or not, it is a crash.
  const landing = board({ from: [10, 0], path: "d2 r2 u2 l1 u1 l1", over: F });
  ok(snakeLoopBright(landing) > 0 && crashed(go({ ...landing, body: [at(9, 0), at(9, 1), at(9, 2), at(9, 17), at(9, 18), at(10, 18), at(10, 17), at(10, 16)], dir: 3 }, "l1")), "arriving round an edge on bright tail is a crash, and closes nothing");

  // Wormholes: same way out, resets, and no cover on arrival.
  const warps = [at(10, 9), at(25, 4)];
  for (const [d, from] of [["u", [13, 9]], ["d", [7, 9]], ["l", [10, 12]], ["r", [10, 6]]] as const) {
    const s = go(board({ from: [from[0], from[1]], path: `${d}2`, warps, over: F }), `${d}1`);
    const dir = dirsOf(d)[0]!;
    ok(s.body[0] === at(25, 4) && s.dir === dir && s.lp.trail === 0 && s.warpsUsed === 1, `a wormhole entered going ${d} comes out of the other mouth going ${d}, with nothing bright`);
    ok(go(s, `${d}1`).body[0] === at(25 + LOOP_DY[dir]!, 4 + LOOP_DX[dir]!), `and carries straight on ${d}`);
  }
  const back = go(board({ from: [25, 7], path: "l2", warps, over: F }), "l1");
  ok(back.body[0] === at(10, 9), "the second mouth leads to the first");
  const onRock = board({ from: [10, 6], path: "r2", warps, over: F, rocks: [at(25, 4)] });
  ok(crashed(go(onRock, "r1")) && go(onRock, "r1").rockHit === 1, "a wormhole gives no cover from a rock on its far side");
  const onTail = board({ from: [10, 6], path: "r2", warps, over: { ...F, body: [at(10, 8), at(10, 7), at(10, 6), at(25, 4), at(25, 5)] } });
  ok(crashed(go({ ...onTail, lp: { ...onTail.lp, trail: 4 } }, "r1")), "nor from tail there, bright or not: the trip closes no loop");
  // After a trip the tail left behind stays dangerous.
  const trip = go(board({ from: [12, 4], path: "r5", warps, over: F, lp: { grow: 40 } }), "u2 u3 l3 d1");
  ok(trip.warpsUsed === 1 && !trip.dead, "a trip leaves the rest of the tail where it was");
  ok(snakeLoopBright(trip) === trip.lp.trail && trip.lp.trail === 7, "and only what was laid since it is bright");
}

section("4. captures");
{
  const stars = [at(21, 6), at(22, 7)];
  const ring = board({ from: [20, 3], path: "r5 d3 l3 u2", over: F, group: stars, gold: at(22, 6), singles: [at(21, 7)] });
  const loop = ring.body.slice(0, 12);
  const s = go(ring, "u1");
  ok(!s.dead && s.lp.captures === 1 && s.eaten === 3 && s.goldsEaten === 1 && s.lp.enclosed === 4, "every star inside is taken once: a single, two of the group and the gold");
  ok(s.lp.mark?.kind === "capture" && s.lp.mark.extra === 4 && sameSet(s.lp.mark.cells, loop) && sameSet(s.lp.mark.stars, [...stars, at(21, 7)]), "the mark holds the loop's squares and the stars, for the art");
  ok(s.body[0] === at(20, 5) && s.dir === 0, "the head stands on the crossing square, still going its way");
  ok(sameSet(s.body, [at(20, 5), at(20, 4), at(20, 3)]), "the loop is gone; the older tail follows on from the crossing square");
  ok(s.lp.grow === 4 * LOOP_GROWTH && s.lp.trail === 0 && snakeLoopBright(s) === 0, "the stars' growth is owed and nothing is bright");
  const on = go(s, "u4");
  ok(on.body.length === s.body.length + 4 && on.lp.grow === 4 * LOOP_GROWTH - 4 && on.body[on.body.length - 1] === at(20, 3), "the growth comes a square a move, the tail's end waiting");
  ok(go(on, `u${4 * LOOP_GROWTH}`).body.length === s.body.length + 4 * LOOP_GROWTH, "and stops when it is all paid");
  // The loop is the whole tail.
  const whole = go(board({ ...RING, over: F, group: [at(21, 6)] }), "u1");
  ok(!whole.dead && whole.body.length === 1 && whole.lp.grow === LOOP_GROWTH, "a loop that is the whole tail leaves the head alone, with its growth owed");
  ok(go(whole, "u5").body.length === 1 + LOOP_GROWTH && !go(whole, "u5").dead, "and the tail grows back from there");
  const nearly = go(board({ from: [20, 4], path: "r4 d3 l3 u2", over: F, group: [at(21, 6)] }), "u1");
  ok(nearly.body.length === 2 && nearly.body[1] === at(20, 4), "a loop that is all but one square leaves that square");
  // Growth already owed is kept through a capture.
  const owing = go(board({ ...RING, over: F, group: [at(21, 6)], lp: { grow: 5 } }), "u1");
  ok(owing.lp.grow === 5 + LOOP_GROWTH, "growth owed before the capture is kept");
  // A loop with older tail inside and beside it: only the loop is a wall.
  const through = board({ from: [21, 3], path: "u1 r5 d3 l3 u2", over: { ...F, rocks: [at(21, 7)] }, group: [at(21, 6), at(22, 7)], warps: [at(22, 6), at(30, 9)] });
  const t = go(through, "u1");
  ok(t.eaten === 2 && t.lp.enclosed === 2, "a rock and a wormhole mouth inside change nothing about what is enclosed");
  ok((t.rocks ?? []).join() === String(at(21, 7)) && (t.warps ?? []).length === 2, "the rock and the wormhole stay where they are");
  // Older tail lying across the inside splits nothing.
  const crossed: SnakeLoopsState = { ...board({ ...RING, over: F, group: [at(21, 6), at(22, 6), at(21, 7)] }) };
  crossed.body = [...crossed.body, at(20, 4), at(21, 4), at(22, 4)];
  const split = { ...crossed, body: [...crossed.body, at(22, 7)] };
  ok(go(split, "u1").eaten === 3 && go(split, "u1").body.includes(at(22, 7)), "older tail inside is no wall, and it stays");
  // Tail beside the loop, touching it all the way, is not part of it.
  const beside = board({ from: [23, 9], path: "u4 l4 d1 r3 d3 l3 u2", over: F, group: [at(22, 6)], trail: 40 });
  const b = go(beside, "u1");
  ok(!b.dead && b.lp.captures === 1 && b.lp.mark!.cells.length === 12, "a loop laid against older tail closes on its own squares");
  ok(b.body.length === beside.body.length - b.lp.mark!.cells.length + 1, "and only its own squares leave");
  // The 20-point cap.
  const near20 = go(board({ ...RING, over: F, group: [at(21, 6), at(21, 7), at(22, 6)], lp: { enclosed: 18 } }), "u1");
  ok(near20.lp.mark!.extra === 2 && near20.lp.enclosed === 21 && near20.eaten === 3 && snakeLoopsParts(near20)![2]!.points === 20, "extras stop at 20 points; the stars themselves still count");
  // An outside star is left.
  const outside = go(board({ ...RING, over: F, group: [at(21, 6), at(24, 6)], gold: at(19, 6) }), "u1");
  ok(outside.eaten === 1 && outside.goldsEaten === 0 && outside.lp.group.join() === String(at(24, 6)) && outside.lp.gold === at(19, 6), "stars outside the loop stay, a part-taken group too");
  // The next group waits for all of this one.
  const waiting = board({ ...RING, over: F, group: [at(21, 6), at(24, 6)], lp: { groups: [{ gold: at(5, 5), stars: [at(4, 4)] }] } });
  ok(go(waiting, "u1").lp.gold === -1, "no new group while one star of the last is left");
  const cleared = go({ ...waiting, lp: { ...waiting.lp, group: [at(21, 6)] } }, "u1");
  ok(cleared.lp.gold === at(5, 5) && cleared.lp.group.join() === String(at(4, 4)), "the next group comes when the last star is taken");
}

section("5. empty crossings");
{
  const before = board({ from: [20, 3], path: "r5 d3 l3 u2", over: F });
  const s = go(before, "u1");
  ok(!s.dead && s.lp.empties === 1 && s.eaten === 0 && s.lp.enclosed === 0 && s.lp.captures === 0, "an empty loop pays nothing");
  ok(s.body.length === before.body.length && s.body[0] === at(20, 5) && s.dir === 0, "no tail goes and the head carries on without a pause");
  ok(s.lp.trail === 0 && s.lp.safe === LOOP_EMPTY_SAFE_STEPS, "the bright section starts again and the brief protection begins");
  // Out through the old ring at once, inside the protection; again once it has run out.
  const later = go({ ...s, lp: { ...s.lp, grow: 40 } }, "u1 r1 r1");
  ok(!later.dead && later.lp.safe === 0, "the protection lasts its moves");
  ok(crashed(go(later, "d1")), "after it the tail just crossed is dangerous");
  ok(!crashed(go({ ...s, lp: { ...s.lp, grow: 40 } }, "r1 r1 r1")), "and during it the head may run along that tail");
  ok(crashed(go({ ...s, lp: { ...s.lp, grow: 40 } }, "r1 r1 r1 d1")), "but not a move longer");
  ok(crashed(go({ ...s, rocks: [at(19, 5)] }, "u1")), "the protection is from the tail only: a rock is still a crash");

  // The shortest protection. Every rectangle of tail with every way of coiling in from it and closing on itself, 31
  // squares at most (the bright section and the head's own square), then loose coils drawn at random.
  const seen: Record<number, number> = {};
  const count = (n: number) => { seen[n] = (seen[n] ?? 0) + 1; };
  for (let w = 2; w <= 11; w++) for (let h = 2; 2 * (w + h) <= 26; h++) {
    const ring: [number, number][] = [];
    for (let x = 0; x < w; x++) ring.push([x, 0]);
    for (let y = 0; y < h; y++) ring.push([w, y]);
    for (let x = w; x > 0; x--) ring.push([x, h]);
    for (let y = h; y > 0; y--) ring.push([0, y]);
    for (let r = 0; r < ring.length; r++) {
      const path = [...ring.slice(r), ...ring.slice(0, r)];
      const has = new Set(path.map((c) => c.join()));
      const coil = (x: number, y: number, dir: number) => {
        for (const turn of [0, 1, 3]) {
          const d = (dir + turn) & 3;
          const nx = x + LOOP_DX[d]!;
          const ny = y + LOOP_DY[d]!;
          const key = `${nx},${ny}`;
          if (has.has(key)) count(movesToClear(path, [nx, ny], d));
          else if (nx > 0 && nx < w && ny > 0 && ny < h && path.length < LOOP_BRIGHT + 1) {
            has.add(key);
            path.push([nx, ny]);
            coil(nx, ny, d);
            path.pop();
            has.delete(key);
          }
        }
      };
      const [px, py] = path[path.length - 2]!;
      const [x, y] = path[path.length - 1]!;
      coil(x, y, [0, 1, 2, 3].find((d) => px + LOOP_DX[d]! === x && py + LOOP_DY[d]! === y)!);
    }
  }
  let rnd = 20261222;
  const draw = (n: number) => { rnd = (Math.imul(rnd, 1103515245) + 12345) >>> 0; return (rnd >>> 8) % n; };
  for (let n = 0; n < 150_000; n++) {
    const way = draw(2) ? 1 : 3;
    let d = draw(4), leg = 3 + draw(6), left = leg, x = 0, y = 0;
    const path: [number, number][] = [[0, 0]];
    while (path.length <= LOOP_BRIGHT) {
      if (left <= 0) { d = (d + (draw(10) ? way : 4 - way)) & 3; leg = Math.max(1, leg - draw(2)); left = leg; }
      left -= 1;
      x += LOOP_DX[d]!;
      y += LOOP_DY[d]!;
      const hit = path.findIndex((c) => c[0] === x && c[1] === y);
      if (hit >= 0) { if (hit < path.length - 2) count(movesToClear(path, [x, y], d)); break; }
      path.push([x, y]);
    }
  }
  const worst = Math.max(...Object.keys(seen).map(Number));
  console.log(`moves needed to get clear, by shape: ${JSON.stringify(seen)}`);
  ok(worst === LOOP_EMPTY_SAFE_STEPS, `${LOOP_EMPTY_SAFE_STEPS} protected moves get the head clear of every shape, and one fewer does not (worst ${worst})`);
}

section("6. rocks and recoveries");
{
  const rock = [at(15, 9)];
  const s = go(board({ from: [20, 9], path: "u4", rocks: rock }), "u1");
  ok(!s.dead && s.graceUsed === 1 && s.grace === 1 && s.body[0] === at(16, 9), "a recovery stops the comet where it is, before the rock");
  const long = board({ from: [30, 9], path: "u14", rocks: rock, lp: { grow: 9, enclosed: 7 }, over: { eaten: 11 } });
  const r = go(long, "u1");
  ok(r.body.length === Math.ceil((15 * LOOP_RECOVERY_KEEP_PCT) / 100) && r.lp.grow === 0 && snakeLoopBright(r) === r.body.length - 1, "a recovery shortens the tail to half, bright section with it");
  ok(r.eaten === 11 && r.lp.enclosed === 7, "and keeps the score");
  const game = loopsGame("easy");
  let held = r;
  for (let i = 0; i < LOOP_HOLD_TICKS; i++) held = game.step(held, i === 5 ? { t: held.tick + 1, k: 4, a: 1, b: 0, c: 0, d: 0 } : null) as SnakeLoopsState;
  ok(held.body[0] === r.body[0] && held.nextDir === 1, `the comet holds still for ${LOOP_HOLD_TICKS} ticks and keeps a turn chosen then`);
  ok(held.lp.safe === LOOP_RECOVERY_SAFE_STEPS && go(held, "r1").body[0] === at(16, 10), "then sets off that way, still protected from the tail");
  // A turn into a rock: the comet still faces the way it was going, so every way out is open.
  const turned = go(board({ from: [20, 9], path: "u4", rocks: [at(16, 8)] }), "l1");
  ok(turned.graceUsed === 1 && turned.dir === 0 && turned.lp.turns.length === 0, "after a turn into a rock the comet faces the way it was going");
  // The tail under a recovery's protection.
  const wall = board({ from: [18, 2], path: "r10 u4 l5 d3", trail: 2, lp: { grow: 60 }, over: { grace: 1 } });
  const through = go(wall, "d1");
  ok(!through.dead && through.graceUsed === 1, "older tail costs a recovery");
  // Rocks and the body.
  ok(!crashed(go(board({ from: [20, 9], path: "u4", rocks: [at(18, 9), at(19, 9)], over: F }), "u2")), "rocks under the tail do nothing: only the head can hit one");
  const falling = board({ from: [20, 9], path: "u4", over: { ...F, rockSlots: [{ cell: at(16, 9), tick: 3 }, { cell: at(18, 9), tick: 3 }], rockSlot: 0 } });
  let f = falling;
  ok(snakeLoopFalling(f).length === 2, "falling rocks show their squares");
  for (let i = 0; i < 3; i++) f = game.step(f, null) as SnakeLoopsState;
  ok(f.dead && f.rockHit === 2 && f.rocks!.length === 2, "a rock landing on the head is a crash");
  let g: SnakeLoopsState = { ...falling, rockSlots: [{ cell: at(18, 9), tick: 3 }] };
  for (let i = 0; i < 3; i++) g = game.step(g, null) as SnakeLoopsState;
  ok(!g.dead && g.rocks!.length === 1, "on the tail it does nothing");
}

section("7. turns, the last move, 200 and an untouched run");
{
  ok(snakeLoopTurns(0, [], 2).length === 0 && snakeLoopTurns(0, [], 0).length === 0, "a reversal or the way it is going is no turn");
  ok(snakeLoopTurns(0, [1], 2).join() === "1,2", "a second turn waits for the square after");
  ok(snakeLoopTurns(0, [1], 3).join() === "3", "the opposite of a waiting turn replaces it");
  ok(snakeLoopTurns(0, [1, 2], 1).join() === "1" && snakeLoopTurns(0, [1, 2], 0).join() === "1,0", "a third press corrects the second");
  const last = board({ ...RING, over: { ...F, tick: SNAKE_RUN_TICKS - 1, sinceMove: 9 }, group: [at(21, 6)] });
  const s = loopsGame("easy").step(last, null) as SnakeLoopsState;
  ok(s.tick === SNAKE_RUN_TICKS && s.lp.captures === 1 && s.eaten === 1 && loopsGame("easy").isOver(s), "a loop closed on the last tick counts");
  ok(loopsGame("easy").step(s, null) === s, "and nothing moves after it");
  const late = loopsGame("easy").step({ ...last, sinceMove: 8 }, null) as SnakeLoopsState;
  ok(late.lp.captures === 0 && loopsGame("easy").isOver(late), "a move not yet due when time runs out is not made");
  const full = go(board({ ...RING, over: { ...F, eaten: LOOP_STARS_FULL - 1, goldsEaten: LOOP_GOLDS_FULL }, group: [at(21, 6)], lp: { enclosed: 19 } }), "u1");
  ok(full.lp.done === 1 && loopsGame("easy").score(full) === 200 && loopsGame("easy").isOver(full) && !full.dead, "the run ends the moment all 200 points are in");
  ok(SNAKE_LOOPS_STD_SPEC.parts.map((p) => p.max).join() === "140,40,20", "the parts are 140, 40 and 20");
  for (const level of LEVELS) {
    let idle = snakeLoopsFor(level).init(77);
    while (!snakeLoopsFor(level).isOver(idle)) idle = snakeLoopsFor(level).step(idle, null);
    ok(snakeLoopsFor(level).score(idle) === 0, `an untouched run scores 0 (${level})`);
  }
  ok(snakeGameFor(SNAKE_REV_LOOPS, "hard") === snakeLoopsFor("hard") && snakeGameFor(17, "hard") !== snakeLoopsFor("hard"), "snakeRev 18 plays this game and 17 its own");
  const a = snakeLoopsFor("hard").init(5);
  ok(isSnakeLoops(a) && snakeCheckpoint(a).checksum !== snakeCheckpoint({ ...a, lp: { ...a.lp, grow: 1 } }).checksum, "the checkpoint covers the loop rules' own facts");
}

section("8. the deal");
{
  const pairs: Record<Level, number> = { easy: 0, normal: 1, hard: 2, expert: 3 };
  for (const level of LEVELS) {
    const lv = SNAKE_LOOP_LEVELS[level];
    const problems = new Set<string>();
    const bad = (cond: boolean, what: string) => { if (cond) problems.add(what); };
    for (let seed = 1; seed <= 400; seed++) {
      const s = snakeLoopsFor(level).init(seed * 7919);
      if (!isSnakeLoops(s)) throw new Error("not snakeRev 18");
      const warps = s.warps ?? [];
      const rocks = [...(s.rocks ?? []), ...(s.rockSlots ?? []).map((r) => r.cell)];
      bad(warps.length !== 2 * pairs[level], "wormhole pairs");
      if (level === "normal") bad(warps.join() !== LOOP_NORMAL_WARPS.map(([r, c]) => at(r, c)).join(), "Normal's pair is not in its usual place");
      bad(s.body.length !== LOOP_START_LEN || s.dir !== 0, "the start");
      bad(s.lp.singles.length !== LOOP_SINGLES || s.lp.gold < 0, "five singles and a group");
      const near = (a: number, b: number, by: number) => Math.abs(Math.trunc(a / COLS) - Math.trunc(b / COLS)) <= by && Math.abs((a % COLS) - (b % COLS)) <= by;
      for (const g of [{ gold: s.lp.gold, stars: s.lp.group }, ...s.lp.groups]) {
        bad(g.stars.length < LOOP_GROUP_MIN || g.stars.length > LOOP_GROUP_MAX || new Set(g.stars).size !== g.stars.length, "group size");
        bad(g.stars.some((c) => c === g.gold || !near(c, g.gold, 1)), "a group's star is not beside its gold");
        bad(rocks.some((r) => near(r, g.gold, lv.access)) || warps.some((w) => near(w, g.gold, 2)), "a rock or a wormhole in a group's way");
        const row = Math.trunc(g.gold / COLS), col = g.gold % COLS;
        bad(row < 3 || row > ROWS - 4 || col < 3 || col > COLS - 4, "a group too near an edge to circle");
      }
      bad(rocks.some((r, i) => rocks.some((q, j) => i < j && near(r, q, 1))), "rocks touching");
      bad(s.queue.some((c) => rocks.includes(c) || warps.includes(c)), "a star on a rock or a wormhole");
      for (let i = 0; i <= 8; i++) bad(rocks.includes(at(17 - i, 9)), "a rock in the way at the start");
      for (const w of warps) for (let d = 0; d < 4; d++) {
        let cell = w;
        for (let n = 0; n < 3; n++) { cell = snakeLoopAhead({ ...s, warps: [] }, d, cell).cell; bad(rocks.includes(cell), "a rock on a wormhole's approach"); }
      }
      bad((s.rockSlots ?? []).some((r) => r.tick < lv.warn), "a rock with less than its full warning");
      bad(JSON.stringify(s) !== JSON.stringify(snakeLoopsFor(level).init(seed * 7919)), "the same seed deals twice alike");
    }
    ok(problems.size === 0, `${level}: 400 seeds keep every rule of the deal (${[...problems].join("; ")})`);
  }
  // Normal's first wormhole is straight ahead: doing nothing but one press shows the way in and out.
  let s = snakeLoopsFor("normal").init(3) as SnakeLoopsState;
  while (!s.warpsUsed && !s.dead && s.tick < 600) s = snakeLoopsFor("normal").step(s, null) as SnakeLoopsState;
  ok(s.warpsUsed === 1 && s.body[0] === at(30, 9) && s.dir === 0 && snakeLoopBright(s) === 0, "on Normal, straight ahead from the start is the wormhole: same way out, bright tail reset");
}

console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
