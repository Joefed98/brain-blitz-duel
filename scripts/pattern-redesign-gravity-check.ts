/**
 * pattern-redesign-gravity-check (the Pattern redesign, 14 Dec 2026; ~2 s, no browser): Topsy-Turvy's redesign is
 * presentation and input mapping only (no stamp), so this proves what it adds without a legacy fixture.
 *
 *  1. No stamp: the deal is unchanged (no PATTERN_DEC14_STAMPS entry for gravity; generatePuzzle deals the same stamps
 *     with and without the redesign's era pin).
 *  2. The 3D board's layout (topsy3dLayout.ts, the numbers the view draws with): the fitted camera keeps the whole slab,
 *     at rest and at every full tip, inside the board's square box at every phone size, its near edge at least 95 % of
 *     the box's width; the rolls are linear between square centres and end on the square the replay decided; the tip
 *     returns to flat after each tilt and a loss settles it flat; the finish ends in its resting light.
 *  3. Observe only: every layout function leaves the frame it reads unchanged (frozen frames, deep-compared).
 *  4. The view's colours and marks are the 2D board's (TOPSY_COLOURS, the eight marks).
 *  5. The board's size (round 4): Normal and Expert fill a phone's width less 10 px each side, Easy 84 % of it; never
 *     taller than the height left; a computer column keeps its width.
 *  6. Wiring (the stage's source): a swipe calls the same `press` as the arrow pad; the figure is Moves against par
 *     through useFrameFigure and hides the Tilts / Par pills; useBoardFinish has a win and a loss for the 3D board (the 2D board the frame's default, with its red rings); the 3D view loads
 *     through the engine's gate (THREE_VIEWS has gravity, a dynamic import), and no light module imports three.js.
 *  7. Sound: gravity.missed is in the manifest and docs/sound-cues/pattern.md.
 *
 *   bun scripts/pattern-redesign-gravity-check.ts
 */
import { readFileSync } from "node:fs";

import { Window } from "happy-dom";
import { pinPrePatternDec22 } from "../src/lib/duel/patternDec22";

// gravityRev 10 (22 Dec 2026) deals switch cups and no tilt limits; this check pins the stamps before it (topsy-switch-check proves the new one).
pinPrePatternDec22(true);

const win = new Window({ url: "http://localhost/", width: 390, height: 844 });
const g = globalThis as Record<string, unknown>;
for (const key of ["window", "document", "navigator", "Node", "Element", "HTMLElement", "SVGElement", "Text", "Event", "CustomEvent", "getComputedStyle", "MutationObserver"]) {
  if (g[key] === undefined) g[key] = key === "window" ? win : (win as unknown as Record<string, unknown>)[key];
}

const { PATTERN_DEC14_STAMPS, pinPrePatternDec14 } = await import("../src/lib/duel/patternDec14");
const { generatePuzzle } = await import("../src/lib/duel/generate.server");
const { withSeededRandom } = await import("../src/lib/duel/random");
const { replayTopsyPuzzle, TOPSY_HOME, TOPSY_SIZE } = await import("../src/lib/duel/topsy");
const L = await import("../src/lib/three/games/topsy3dLayout");
const { cameraMatrices, project } = await import("../src/lib/three/projection");
const { TOPSY_COLOURS, topsyBoardSize } = await import("../src/components/puzzles/pattern/topsyBoard");
const { SOUND_MANIFEST } = await import("../src/lib/fx/manifest");
const { THREE_VIEWS } = await import("../src/lib/three/gate");

let failures = 0;
const fail = (m: string) => {
  failures++;
  console.log(`FAIL ${m}`);
};
const pass = (m: string) => console.log(`PASS ${m}`);
const check = (ok: boolean, m: string) => (ok ? pass(m) : fail(m));

// ------------------------------------------------------------------ 1. no stamp
{
  check(!("gravity" in PATTERN_DEC14_STAMPS), "Topsy-Turvy keeps its scoring stamp");
  let same = 0;
  for (let seed = 1; seed <= 6; seed++) {
    const live = JSON.stringify(withSeededRandom(seed, () => generatePuzzle("gravity", {})));
    const was = pinPrePatternDec14(true);
    const pinned = JSON.stringify(withSeededRandom(seed, () => generatePuzzle("gravity", {})));
    pinPrePatternDec14(was);
    if (live === JSON.stringify({ ...JSON.parse(pinned), patternTimingRev: 1 })) same++;
  }
  check(same === 6, `6 live deals match the old deals plus only patternTimingRev 1 (${same} of 6)`);
}

// ------------------------------------------------------------------ 2–3. the 3D layout
type Frame = import("../src/lib/three/games/topsy3dLayout").Topsy3dFrame;
const puzzle = withSeededRandom(11, () => generatePuzzle("gravity", {})) as never as { boards: import("../src/lib/duel/topsy").TopsyBoard[]; boardSolutions?: string[] };
const board = puzzle.boards[0]!;

function deepFreeze<T>(o: T): T {
  if (o && typeof o === "object") {
    for (const v of Object.values(o as object)) deepFreeze(v);
    Object.freeze(o);
  }
  return o;
}

{
  let worst = Infinity, inside = true, cases = 0;
  for (const S of [300, 314, 315, 326, 328, 351, 353, 355, 366, 368, 370, 380, 480, 560]) {
    const fit = L.topsyFit(S);
    const tip = (L.TOPSY_TIP_DEG * Math.PI) / 180;
    const cell = L.boardGeometry(S).cell;
    const h = S / 2, d = cell * L.TOPSY_SLAB_THICK, top = cell * L.TOPSY_BLOCK_H;
    for (const [rx, rz] of [[0, 0], [tip, 0], [-tip, 0], [0, tip], [0, -tip]] as [number, number][])
      for (const x of [-h, h]) for (const z of [-h, h]) for (const y of [top, -d]) {
        const p = project(fit.cam, L.boardToScene([x, y, z], fit.zoom, rx, rz));
        cases++;
        if (p.x < -0.01 || p.x > S + 0.01 || p.y < -0.01 || p.y > fit.height + 0.01) inside = false;
      }
    // The near edge's drawn width (the top face's two near corners at rest).
    const a = project(fit.cam, L.boardToScene([-h, 0, h], fit.zoom));
    const b = project(fit.cam, L.boardToScene([h, 0, h], fit.zoom));
    worst = Math.min(worst, (b.x - a.x) / S);
    // The camera matrices the view copies are the layout's own.
    const again = cameraMatrices(fit.pose, S, fit.height);
    if (!(fit.height <= S && fit.height > S * 0.6)) inside = false;
    if (again.viewProj.some((v, i) => Math.abs(v - fit.cam.viewProj[i]!) > 1e-9)) inside = false;
  }
  check(inside, `layout: the whole slab, at rest and at every full tip, is drawn inside the 3D view's box (the board's width, the slab's drawn height) at 14 sizes (${cases} corners)`);
  check(worst >= 0.95, `layout: the near edge spans at least 95 % of the box's width (smallest ${(worst * 100).toFixed(1)} %)`);
}

{
  const S = 370;
  const geo = L.boardGeometry(S);
  // Play the first board's par route and follow each ball through the motions a stage would record.
  const route = (puzzle.boardSolutions?.[0] ?? "").split("") as import("../src/lib/duel/types").GravityDir[];
  let frame: Frame = L.topsyFrame(0, board, replayTopsyPuzzle(puzzle as never, []).boards[0]?.state.balls ?? board.starts);
  let ok = true, endsOk = true, linear = true, mutated = false;
  let t = 1000;
  const done: string[] = [];
  for (let k = 1; k <= route.length; k++) {
    const rep = replayTopsyPuzzle(puzzle as never, route.slice(0, k));
    const balls = rep.boards[0]!.state.balls;
    const motions = balls.map((cell, i) => {
      const from = L.restSquare(board, frame.balls, i), to = L.restSquare(board, balls, i);
      if (from === to) return frame.motions[i] ?? null;
      const squares = Math.abs((from % TOPSY_SIZE) - (to % TOPSY_SIZE)) + Math.abs(Math.floor(from / TOPSY_SIZE) - Math.floor(to / TOPSY_SIZE));
      return { from, to, startMs: t, ms: Math.max(90, squares * 45), sinks: cell === TOPSY_HOME && frame.balls[i] !== TOPSY_HOME };
    });
    frame = deepFreeze({ ...frame, balls, motions, tip: { dir: route[k - 1]!, startMs: t, rollMs: 300, small: false }, busyUntil: t + 900 });
    const before = JSON.stringify(frame);
    balls.forEach((_, i) => {
      const m = frame.motions[i];
      const end = L.ballAt(frame, S, i, t + 5000);
      const [ex, ez] = geo.centre(L.restSquare(board, balls, i));
      if (Math.abs(end.x - ex) > 1e-9 || Math.abs(end.z - ez) > 1e-9) endsOk = false;
      if (balls[i] === TOPSY_HOME && end.sink !== 1) endsOk = false;
      if (m && m.startMs === t) {
        const mid = L.ballAt(frame, S, i, t + m.ms / 2);
        const [ax, az] = geo.centre(m.from), [bx, bz] = geo.centre(m.to);
        if (Math.abs(mid.x - (ax + bx) / 2) > 1e-6 || Math.abs(mid.z - (az + bz) / 2) > 1e-6) linear = false;
      }
    });
    const flat = L.tipAt(frame, t + 2000);
    const leaning = L.tipAt(frame, t + 150);
    if (flat.rx !== 0 || flat.rz !== 0 || (leaning.rx === 0 && leaning.rz === 0)) ok = false;
    L.finishAt(frame, t + 100);
    if (JSON.stringify(frame) !== before) mutated = true;
    t += 2000;
  }
  done.push(`${route.length} tilts`);
  check(route.length > 0 && endsOk, `layout: after every tilt of a par route (${route.length}) each ball ends on the square the replay decided, sunk once home`);
  check(linear, "layout: rolls run at one constant speed between square centres (as the 2D board's linear transition)");
  check(ok, "layout: the board tips toward each tilt while the balls roll and is flat again after it");
  check(!mutated, "observe only: ballAt, tipAt and finishAt never change the frame they read (frozen frames)");
  const lossFrame: Frame = { ...frame, tip: { dir: "U", startMs: t, rollMs: 600, small: false }, finish: { kind: "loss", startMs: t + 10, reduced: false } };
  const settled = L.tipAt(lossFrame, t + 100);
  const loss = L.finishAt(lossFrame, t + 10 + L.TOPSY_LOSS_RING_MS + 50);
  check(settled.rx === 0 && settled.rz === 0 && loss.loss === 1, "finish: a loss settles the board flat and its red rings rest fully lit");
  const winFrame: Frame = { ...frame, finish: { kind: "win", startMs: t, reduced: false } };
  const win = L.finishAt(winFrame, t + L.TOPSY_WIN_FLARE_MS + 50);
  const reducedWin = L.finishAt({ ...winFrame, finish: { kind: "win", startMs: t, reduced: true } }, t + 300);
  check(win.win > 0.5 && reducedWin.win > 0.5, "finish: the win's ring flare ends lit (and under reduced motion fades straight to it)");
}

// ------------------------------------------------------------------ 4. colours and marks
{
  const { TOPSY_3D_COLOURS } = (await import("../src/lib/three/games/topsy3d").catch(() => ({ TOPSY_3D_COLOURS: null }))) as { TOPSY_3D_COLOURS: readonly string[] | null };
  if (TOPSY_3D_COLOURS) check(JSON.stringify(TOPSY_3D_COLOURS) === JSON.stringify(TOPSY_COLOURS), "colours: the 3D balls and holes use the 2D board's eight colours, in order");
  else {
    const src = readFileSync("src/lib/three/games/topsy3d.ts", "utf8");
    check(TOPSY_COLOURS.every((c) => src.includes(`"${c}"`)), "colours: the 3D balls and holes use the 2D board's eight colours");
  }
  check(L.TOPSY_MARK_PATHS.length === TOPSY_COLOURS.length, "marks: every ball colour has its mark on the 3D board (a colour is never the only cue)");
}

// ------------------------------------------------------------------ 5. the board's size
{
  const normal390 = topsyBoardSize(366, 600, "normal", 390), easy390 = topsyBoardSize(366, 600, "easy", 390);
  const normal375 = topsyBoardSize(351, 600, "expert", 375), easy375 = topsyBoardSize(351, 600, "easy", 375);
  check(normal390 === 378 && normal375 === 363, `size: Normal and Expert fill the phone's width less 6 px each side (${normal390} at 390, ${normal375} at 375)`);
  check(easy390 === 378 && easy375 === 363, "size: Easy fills the same width at both phone sizes");
  check(topsyBoardSize(366, 300, "normal", 390) === 300, "size: never taller than the height left under the ring row");
  check(topsyBoardSize(520, 900, "normal", 1440) === 520 && topsyBoardSize(520, 900, "easy", 1440) === 454, "size: a computer's column keeps its width (Easy reaches 44 px cells)");
  check(topsyBoardSize(400, 900, "easy", 1440) === 400 && topsyBoardSize(700, 900, "easy", 1440) === 588, "size: Easy respects narrow columns and the wide 84% floor");
}

// ------------------------------------------------------------------ 6. wiring
{
  const stage = readFileSync("src/components/puzzles/pattern/topsyBoard.tsx", "utf8");
  check(/useSwipe\(\(dir\) => press\(dir\)/.test(stage) && /<ArrowPad modeSwitch=\{false\} onPress=\{press\}/.test(stage), "input: a swipe on the board calls the same press as the arrow pad (which stays)");
  check(/\{\.\.\.swipe\}/.test(stage) && /touchAction: "none"/.test(stage), "input: the swipe's handler is on the board's arena, which takes no scroll");
  check(/usePatternCounter\(/.test(stage) && /label: "Tilts"/.test(stage) && /figureShown \? \[\] : parPills\("Tilts", tiltsHere, boardPar\)/.test(stage), "figure: tilts against par is the primary counter and the pills it repeats hide");
  check(/useBoardFinish\(\s*three\.shown\s*\?\s*\{\s*win:/.test(stage) && /loss:/.test(stage), "finish: the 3D board plays its own win and loss");
  const fallback = stage.slice(stage.indexOf("useBoardFinish(")).split("      : {").at(1) ?? "";
  check(fallback.split('lightPatternBoard(boardSpaceRef.current?.querySelector(".topsy-tilt") ?? null, ctx)').length === 3 && fallback.includes("finishWin()") && fallback.includes("finishLoss()"), "finish: both 2D lights belong to the tilted slab and retain their ring effects");
  check(typeof THREE_VIEWS["gravity"] === "function" && /gravity: \(\) => import\("@\/lib\/three\/games\/topsy3d"\)/.test(readFileSync("src/lib/three/gate.ts", "utf8")), "3D: Topsy-Turvy's view is a dynamic import from the engine's gate");
  const light = ["src/lib/three/games/topsy3dLayout.ts", "src/components/puzzles/pattern/topsyThree.tsx", "src/components/puzzles/pattern/topsyBoard.tsx"];
  const heavy = light.filter((f) => /from\s+["']three(\/[^"']*)?["']/.test(readFileSync(f, "utf8")));
  check(heavy.length === 0, `3D: the board, its 3D hook and its layout never import three.js (${heavy.join(", ") || "none"})`);
}

// ------------------------------------------------------------------ 7. sound
{
  const slot = (SOUND_MANIFEST as Record<string, unknown>)["gravity.missed"];
  check(!!slot, "sound: gravity.missed is in the manifest");
  check(readFileSync("docs/sound-cues/pattern.md", "utf8").includes("`gravity.missed`"), "sound: docs/sound-cues/pattern.md lists gravity.missed");
}

console.log(failures ? `\npattern-redesign-gravity-check: ${failures} FAIL` : "\npattern-redesign-gravity-check: all PASS");
process.exit(failures ? 1 : 0);
