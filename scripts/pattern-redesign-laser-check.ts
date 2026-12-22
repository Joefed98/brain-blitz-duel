/**
 * pattern-redesign-laser-check (14 Dec 2026, the Pattern redesign; Joe's signed-off gallery, rounds 2–4): Lightbender's
 * new look and its in-world finishes. Presentation only, no stamp: no rule, deal or grade changes (the game's own
 * checks prove those unchanged). No browser.
 *
 *   1. The finish plan (laserFinishPlan, pure): branch starts and lengths, each lit gem's reach step in beam order, the
 *      gems missed, and each branch's end with the way it was heading (a bomb hit ends on the bomb).
 *   2. The win's layer: one lit gem a gem the beam lit, in beam order, each lighting later than the one before and all
 *      within the draw; the beam drawn out square by square (each square later than the emitter's), the bursts.
 *   3. The loss's layer: the beam's end sparks (glow, sparks, star, ring) at the wall's face, and every gem it missed is
 *      ringed red, after the spark.
 *   4. Reduced motion: no sparks, bursts or draw-out mask; the finished state (beam, lit gems, ring, missed rings).
 *   5. Every finish fits the frame's timing (BOARD_WIN_MS, BOARD_LOSS_MS, BOARD_FINISH_REDUCED_MS) and its draw ends
 *      before it.
 *   6. The beam is a white core in a cyan glow (red on a bomb), three plain strokes, no blur.
 *   7. The stage: one big figure (mirrors against par through useFrameFigure), the finishes through useBoardFinish, the
 *      dock as the gallery's (Fire, Undo and Reset with drawn arrows whose label stays a word), the new sound slots.
 *
 *   bun scripts/pattern-redesign-laser-check.ts
 */
import { readFileSync } from "node:fs";
import { pinPrePatternDec22 } from "../src/lib/duel/patternDec22";

// These are the stamps before laserRev 5 (22 Dec 2026), which has lightbender-glass-check.ts.
pinPrePatternDec22(true);

const React = await import("react");
const { renderToStaticMarkup } = await import("react-dom/server");
const { traceBeam } = await import("../src/lib/duel/laser");
const { LaserFinishLayer, laserFinishPlan, laserFinishMs, LASER_WIN_DRAW_MS, LASER_LOSS_DRAW_MS } = await import(
  "../src/components/puzzles/pattern/laserFinish"
);
const { LaserBeam } = await import("../src/components/puzzles/pattern/laserArt");
const { beamBranchOffsets } = await import("../src/puzzles/laser");
const { BOARD_WIN_MS, BOARD_LOSS_MS, BOARD_FINISH_REDUCED_MS } = await import("../src/lib/frame/puzzleFrame");
const { SOUND_MANIFEST } = await import("../src/lib/fx/manifest");

const failures: string[] = [];
let passes = 0;
const check = (ok: boolean, message: string) => {
  if (ok) passes++;
  else failures.push(message);
};
const src = (path: string) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");

const COLS = 10;
const UNIT = 30;
const at = (cell: number) => ({ x: (cell % COLS) * UNIT + UNIT / 2, y: Math.floor(cell / COLS) * UNIT + UNIT / 2 });
const delays = (html: string, cls: string) =>
  [...html.matchAll(new RegExp(`class="${cls}"[^>]*?animation-delay:(\\d+)ms`, "g"))].map((m) => Number(m[1]));

// A board: the emitter at 40 firing right, a mirror at 45 turning up, gems on the way; 25's wall stops it at 35.
const source = 40;
const gems = [42, 44, 15, 77];
const placed = [{ cell: 45, kind: "/" as const }];
const blocks = [25];
const trace = traceBeam(source, "R", placed, blocks, [], gems);

/* 1. The plan. */
{
  const plan = laserFinishPlan(trace, beamBranchOffsets(trace.paths), gems, COLS, "R");
  check(plan.steps === trace.paths[0]!.length - 1, `plan: ${plan.steps} steps for a ${trace.paths[0]!.length}-cell beam`);
  check(JSON.stringify(plan.gemAt.map((g) => g.gem)) === "[42,44]", `plan: gems in beam order ${JSON.stringify(plan.gemAt)}`);
  check(plan.gemAt[0]!.step < plan.gemAt[1]!.step, "plan: the gems aren't reached in turn");
  check(JSON.stringify(plan.missed.sort((a, b) => a - b)) === "[15,77]", `plan: missed ${plan.missed}`);
  check(plan.ends.length === 1 && plan.ends[0]!.cell === 35 && plan.ends[0]!.dx === 0 && plan.ends[0]!.dy === -1 && !plan.ends[0]!.bomb, `plan: the end ${JSON.stringify(plan.ends)}`);
  const bombed = traceBeam(source, "R", [], [], [43], gems);
  const bp = laserFinishPlan(bombed, beamBranchOffsets(bombed.paths), gems, COLS, "R");
  check(bp.ends[0]!.bomb && bp.ends[0]!.cell === 43, "plan: a bomb hit doesn't end on the bomb");
  // A splitter: the second branch starts where it forks.
  const split = traceBeam(source, "R", [{ cell: 44, kind: "S-" as never }], [], [], gems);
  const sp = laserFinishPlan(split, beamBranchOffsets(split.paths), gems, COLS, "R");
  check(sp.branches.length === 2 && sp.branches.slice(1).every((b) => b.start > 0), `plan: a split branch starts at 0 (${JSON.stringify(sp.branches)})`);
}

const layer = (kind: "win" | "loss", reduced: boolean, t = trace) =>
  renderToStaticMarkup(
    React.createElement(
      "svg",
      null,
      React.createElement(LaserFinishLayer, {
        finish: { kind, reduced, id: 1 },
        trace: t,
        offsets: beamBranchOffsets(t.paths),
        gems,
        cols: COLS,
        startDir: "R",
        at,
        unit: UNIT,
        placed,
      }),
    ),
  );

/* 2. The win. */
const full = traceBeam(source, "R", placed, [], [], [42, 44, 35, 15]);
{
  const html = layer("win", false, full);
  const lit = [...html.matchAll(/data-fin-gem="(\d+)"/g)].map((m) => Number(m[1]));
  check(JSON.stringify(lit) === JSON.stringify(full.gemsLit), `win: lit gems ${lit} vs the beam's ${full.gemsLit}`);
  const gemDelays = delays(html, "laser-fin-gem");
  check(gemDelays.length === 4 && gemDelays.every((d, i) => i === 0 || d > gemDelays[i - 1]!) && gemDelays.at(-1)! <= LASER_WIN_DRAW_MS, `win: gems don't light in turn within the draw (${gemDelays})`);
  const steps = delays(html, "laser-fin-step");
  check(steps.length === full.paths[0]!.length && steps[0] === 0 && Math.max(...steps) <= LASER_WIN_DRAW_MS, `win: the draw-out squares (${steps.length}, ${Math.max(...steps)} ms)`);
  check(/<mask /.test(html) && /mask="url\(#laser-fin-draw-/.test(html), "win: the beam isn't masked for its draw-out");
  check((html.match(/class="laser-burst"/g) ?? []).length === 4, "win: no burst a gem");
  check(/gem-lit\.webp/.test(html) && !/laser-fin-missed|laser-fin-sparks/.test(html), "win: lit gems missing, or loss parts drawn");
}

/* 3. The loss. */
{
  const html = layer("loss", false);
  const end = html.match(/data-fin-end="(\d+)"[^>]*|transform="translate\(([\d.]+) ([\d.]+)\)" data-fin-end="(\d+)"/);
  check(!!end, "loss: no spark at the beam's end");
  const face = at(35);
  check(html.includes(`translate(${face.x.toFixed(1)} ${(face.y - UNIT / 2).toFixed(1)})" data-fin-end="35"`), "loss: the spark isn't on the wall's face");
  for (const cls of ["laser-fin-glow", "laser-fin-sparks", "laser-fin-star", "laser-fin-ring"]) check(html.includes(`class="${cls}"`), `loss: no ${cls}`);
  const missed = [...html.matchAll(/data-fin-missed="(\d+)"/g)].map((m) => Number(m[1])).sort((a, b) => a - b);
  check(JSON.stringify(missed) === "[15,77]", `loss: missed gems ringed ${missed}`);
  check(delays(html, "laser-fin-missed").every((d) => d > LASER_LOSS_DRAW_MS), "loss: missed rings before the spark");
  check(JSON.stringify([...html.matchAll(/data-fin-gem="(\d+)"/g)].map((m) => Number(m[1]))) === JSON.stringify(trace.gemsLit), "loss: the gems the beam reached aren't lit");
  // A beam turned by a mirror on its last square sparks where the turned beam meets the wall.
  const turned = traceBeam(source, "R", [{ cell: 45, kind: "/" as const }], [35], [], gems);
  const tp = laserFinishPlan(turned, beamBranchOffsets(turned.paths), gems, COLS, "R", [{ cell: 45, kind: "/" }]);
  check(tp.ends[0]!.cell === 45 && tp.ends[0]!.dx === 0 && tp.ends[0]!.dy === -1, `loss: a mirror's turn at the end isn't followed (${JSON.stringify(tp.ends)})`);
}

/* 4. Reduced motion. */
{
  const win = layer("win", true, full);
  check(/data-reduced=""/.test(win) && !/<mask |laser-burst"|animation-delay/.test(win), "reduced win: still animates in steps");
  check((win.match(/data-fin-gem=/g) ?? []).length === 4, "reduced win: gems not lit");
  const loss = layer("loss", true);
  check(!/laser-fin-sparks|animation-delay/.test(loss) && /laser-fin-ring/.test(loss) && /data-fin-missed/.test(loss), "reduced loss: sparks drawn or end state missing");
}

/* 5. Timing. */
check(laserFinishMs("win", false) === BOARD_WIN_MS && laserFinishMs("loss", false) === BOARD_LOSS_MS, "timing: not the frame's lengths");
check(laserFinishMs("win", true) === BOARD_FINISH_REDUCED_MS && laserFinishMs("loss", true) === BOARD_FINISH_REDUCED_MS, "timing: reduced isn't the frame's fade");
check(LASER_WIN_DRAW_MS < BOARD_WIN_MS && LASER_LOSS_DRAW_MS + 440 <= BOARD_LOSS_MS, "timing: a draw or the spark outlasts its finish");
const css = src("src/polish-pattern/laser.css");
for (const [, name, ms] of css.matchAll(/\.(laser-fin-[a-z]+) \{[^}]*animation: laser-fin-[a-z]+ (\d+)ms/g)) {
  check(Number(ms) + (name === "laser-fin-missed" ? LASER_LOSS_DRAW_MS + 80 : name === "laser-fin-gem" ? LASER_WIN_DRAW_MS : LASER_LOSS_DRAW_MS) <= Math.max(BOARD_WIN_MS, BOARD_LOSS_MS), `timing: ${name} runs past its finish`);
}

/* 6. The beam. */
{
  const html = renderToStaticMarkup(React.createElement("svg", null, React.createElement(LaserBeam, { branches: [[at(40), at(45)]], unit: UNIT, danger: false, solved: false })));
  check(/stroke="#22E4FF"/.test(html) && /stroke="#5FF0FF"/.test(html) && /stroke="#FFFFFF"/.test(html), "beam: not a white core in a cyan glow");
  check(!/feGaussianBlur|filter=/.test(html), "beam: blurred");
  const red = renderToStaticMarkup(React.createElement("svg", null, React.createElement(LaserBeam, { branches: [[at(40), at(45)]], unit: UNIT, danger: true, solved: false })));
  check(/stroke="#FF4D5E"/.test(red) && !/#22E4FF/.test(red), "beam: a bomb hit isn't red");
}

/* 7. The stage. */
{
  const stage = src("src/puzzles/laser.tsx");
  check(/usePatternCounter\(/.test(stage) && /label: "Mirrors"/.test(stage) && /unit: "par"/.test(stage), "stage: no mirrors-vs-par figure");
  check(/figureShown \? \(\s*<div className="pattern-lit" role="status"/.test(stage) && /\) : <FramePills/.test(stage), "stage: the gem status and fallback pills must be mutually exclusive");
  check(/useBoardFinish\(\{/.test(stage) && /finish=\{finish\}/.test(stage), "stage: the finishes aren't wired");
  check(/aria-label="Undo"[\s\S]*?<LaserActionIcon kind="undo" \/>\s*Undo/.test(stage) && /<LaserActionIcon kind="reset" \/>\s*Reset/.test(stage), "stage: Undo / Reset aren't the gallery's");
  const art = src("src/components/puzzles/pattern/laserArt.tsx");
  check(/laser-mirror-base/.test(art), "art: mirrors have no turntable");
  for (const slot of ["laser.boardWin", "laser.beamEnd"]) {
    check(slot in SOUND_MANIFEST, `sound: ${slot} isn't in the manifest`);
    check(src("src/components/puzzles/pattern/laserFinish.tsx").includes(`"${slot}"`), `sound: ${slot} never fires`);
    check(src("docs/sound-cues/pattern.md").includes(`\`${slot}\``), `sound: ${slot} has no row in pattern.md`);
  }
}

if (failures.length) {
  for (const f of failures) console.log(`FAIL ${f}`);
  console.log(`FAIL pattern-redesign-laser-check: ${failures.length} failure(s), ${passes} passed`);
  process.exit(1);
}
console.log(`pattern-redesign-laser-check: ${passes} checks passed`);
