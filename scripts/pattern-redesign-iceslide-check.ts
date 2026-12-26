/**
 * pattern-redesign-iceslide-check (14 Dec 2026, the Pattern redesign, Skid; Joe's signed-off gallery, PR 720). Skid's
 * redesign adds a separate clock stamp, so this proves the look and the finishes, and that no deal or grade moved:
 *
 *  1. The live deal keeps slideRev 5 and adds patternTimingRev 1 and every legacy case of
 *     pattern-overhaul-iceslide-legacy.json.gz still grades the same (also proved there).
 *  2. The pieces: every sprite on disk is what scripts/iceslide-art.ts draws (the gallery's lit rink, ported).
 *  3. The skate marks: standingSlides follows Undo and Reset; the board draws one mark path for the slides made, none
 *     on a fresh board; a fall's next slide starts its own stroke at the start square.
 *  4. The figure and the finish: the stage gives the frame moves against par ("Moves", of par) and its own win and loss
 *     (useBoardFinish), each the frame's length; the Slides / Par pills are left out while the figure shows.
 *  5. iceBoardFinish (happy-dom): the win replays the slide into the exit, flares it and sinks the ball; the loss draws
 *     the dotted line, three ghosts and the dotted ring; every animation ends visible; reduced motion is a fade only.
 *  6. Sound: the two new slots are manifest slots with a file, fired by the stage, listed in both cue docs.
 *
 *   bun scripts/pattern-redesign-iceslide-check.ts
 */
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { spawnSync } from "node:child_process";
import { Window } from "happy-dom";
import { pinPrePatternDec22 } from "../src/lib/duel/patternDec22";

// These are the stamps before slideRev 6 (22 Dec 2026), which has skid-save-check.ts.
pinPrePatternDec22(true);

const win = new Window({ url: "http://localhost/", width: 390, height: 700 });
const g = globalThis as Record<string, unknown>;
for (const key of ["window", "document", "navigator", "Node", "Element", "HTMLElement", "SVGElement", "Text", "Event", "CustomEvent", "getComputedStyle", "MutationObserver"]) {
  if (g[key] === undefined) g[key] = key === "window" ? win : (win as unknown as Record<string, unknown>)[key];
}

const React = await import("react");
const { renderToStaticMarkup } = await import("react-dom/server");
const { generatePuzzle, gradeAnswer } = await import("../src/lib/duel/generate.server");
const { withSeededRandom } = await import("../src/lib/duel/random");
const { slideBoard } = await import("../src/lib/duel/slide");
const { iceSlidePuzzle, standingSlides } = await import("../src/puzzles/iceSlide");
const { IceBoard } = await import("../src/components/puzzles/pattern/iceSlideBoard");
const { iceBoardFinish } = await import("../src/components/puzzles/pattern/iceSlideFx");
const { SOUND_MANIFEST } = await import("../src/lib/fx/manifest");
type SlidePuzzleData = import("../src/lib/duel/types").SlidePuzzleData;
type SlideDir = import("../src/lib/duel/types").SlideDir;

const failures: string[] = [];
let passes = 0;
const check = (ok: boolean, message: string) => {
  if (ok) passes++;
  else failures.push(message);
};
const src = (path: string) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");

/* 1. The clock stamp is the only difference. */
const { PATTERN_DEC14_STAMPS, pinPrePatternDec14 } = await import("../src/lib/duel/patternDec14");
{
  for (const seed of [7, 41, 5150]) {
    const live = withSeededRandom(seed, () => generatePuzzle("iceslide", { bankSeed: seed })) as SlidePuzzleData;
    const was = pinPrePatternDec14(true);
    const old = withSeededRandom(seed, () => generatePuzzle("iceslide", { bankSeed: seed }));
    pinPrePatternDec14(was);
    check(JSON.stringify(live) === JSON.stringify({ ...old, patternTimingRev: 1 }), "Skid changed beyond its timing stamp");
    check(live.slideRev === 5, `seed ${seed}: the live deal is slideRev ${live.slideRev}`);
    check(!Object.keys(live).some((k) => /dec14|redesign/i.test(k)), `seed ${seed}: the deal carries a new key`);
  }
  check(!("iceslide" in PATTERN_DEC14_STAMPS), "Skid changed its scoring stamp");
  const fixture = JSON.parse(gunzipSync(readFileSync(new URL("./fixtures/pattern-overhaul-iceslide-legacy.json.gz", import.meta.url))).toString()) as {
    puzzles: { era: string; seed: number; puzzle: SlidePuzzleData }[];
    cases: { era: string; seed: number; answer: string; msLeft: number; score: number; isCorrect: boolean; extra: unknown }[];
  };
  let diffs = 0;
  for (const c of fixture.cases) {
    const p = fixture.puzzles.find((x) => x.era === c.era && x.seed === c.seed)!.puzzle;
    const r = gradeAnswer(p, c.answer, c.msLeft);
    if (r.score !== c.score || r.isCorrect !== c.isCorrect || JSON.stringify(r.extra ?? null) !== JSON.stringify(c.extra)) diffs++;
  }
  check(fixture.cases.length >= 40 && diffs === 0, `${diffs} of ${fixture.cases.length} legacy cases grade differently`);
}

/* 2. the pieces */
{
  const run = spawnSync("bun", ["scripts/iceslide-art.ts", "--check"], { cwd: new URL("..", import.meta.url).pathname, encoding: "utf8" });
  check(run.status === 0 && /OK 13 sprites match/.test(run.stdout), `the sprites aren't iceslide-art.ts's: ${run.stdout.trim().split("\n").slice(-2).join(" | ")}`);
}

/* 3. the skate marks */
{
  // A 4 × 4 board: start 0, a wall at 3 (a slide right stops at 2), a hole at 14, exit 15.
  const p = { type: "iceslide", cols: 4, rows: 4, walls: [3], holes: [14], start: 0, exit: 15, slideRev: 5 } as unknown as SlidePuzzleData;
  const b = slideBoard(p);
  const s1 = standingSlides(b, ["R"] as SlideDir[]);
  check(s1.length === 1 && s1[0]!.from === 0 && s1[0]!.path.join() === "1,2", `one slide right: ${JSON.stringify(s1)}`);
  const s2 = standingSlides(b, ["R", "D"] as SlideDir[]);
  check(s2.length === 2 && s2[1]!.from === 2, `the second slide doesn't start where the first stopped: ${JSON.stringify(s2)}`);
  check(standingSlides(b, ["R", "D", "X"] as SlideDir[]).length === 1, "Undo doesn't take the last mark back");
  check(standingSlides(b, ["R", "D", "Y"] as SlideDir[]).length === 0, "Reset doesn't clear the marks");
  const fell = standingSlides(b, ["R", "D", "R"] as SlideDir[]);
  // R to 2, D to 14 (the hole: back to the start), R from 0.
  check(fell.length === 3 && fell[1]!.fell && fell[2]!.from === 0, `after a fall the next slide doesn't start at the start: ${JSON.stringify(fell)}`);
  const board = (marks?: { from: number; path: number[] }[]) =>
    renderToStaticMarkup(React.createElement(IceBoard, { cols: 4, cells: 16, walls: [3], holes: [14], start: 0, exit: 15, ball: 0, marks }));
  check(!board().includes("ice-marks"), "a fresh board draws skate marks");
  const marked = board(fell);
  check((marked.match(/class="ice-marks-line"/g) ?? []).length === 1 && /class="ice-marks-groove"/.test(marked), "the marks aren't one groove and one line");
  const d = /class="ice-marks-line" d="([^"]+)"/.exec(marked)?.[1] ?? "";
  check((d.match(/M/g) ?? []).length === 3 && d.startsWith("M0.5 0.5"), `each slide isn't its own stroke from where it started: ${d}`);
  // The exit stays drawn under a ball that reached it.
  const atExit = renderToStaticMarkup(React.createElement(IceBoard, { cols: 4, cells: 16, walls: [], start: 0, exit: 15, ball: 15 }));
  check(atExit.includes("/pattern-art/iceslide/exit.webp") && atExit.includes("/pattern-art/iceslide/ball.webp"), "the exit isn't drawn under the ball on it");
}

/* 4. the figure and the finish */
{
  const stage = src("src/puzzles/iceSlide.tsx");
  check(/usePatternCounter\(/.test(stage) && /label: "Slides"/.test(stage) && /of: par, unit: "par"/.test(stage), "the stage doesn't show slides against par");
  check(/useBoardFinish\(\{\s*win: \(\{ reduced \}\) => playFinish\("win", reduced\),\s*loss: \(\{ reduced \}\) => playFinish\("loss", reduced\)/.test(stage), "the stage doesn't play its own win and loss");
  check(/BOARD_WIN_MS/.test(stage) && /BOARD_LOSS_MS/.test(stage) && /BOARD_FINISH_REDUCED_MS/.test(stage), "the finishes aren't the frame's lengths");
  check(/figureShown \? \[\]/.test(stage), "the Slides / Par pills aren't left out while the figure shows");
  // Outside a live round (no frame) the stage still draws its pills and its finish layer.
  const p = withSeededRandom(41, () => generatePuzzle("iceslide", { bankSeed: 41 })) as SlidePuzzleData;
  const html = renderToStaticMarkup(React.createElement(iceSlidePuzzle.Stage, { puzzle: p, phaseStartedAt: 0, now: 0, locked: false, onSubmit: () => {} } as never));
  check(/class="ice-finish"/.test(html), "the stage has no finish layer");
}

/* 5. iceBoardFinish */
{
  type Rec = { el: Element; frames: Keyframe[]; options: KeyframeAnimationOptions };
  const recs: Rec[] = [];
  (win.HTMLElement.prototype as unknown as { animate: unknown }).animate = function (this: Element, frames: Keyframe[], options: KeyframeAnimationOptions) {
    recs.push({ el: this, frames, options });
    return { cancel() {}, finished: Promise.resolve() };
  };
  (win.SVGElement.prototype as unknown as { animate: unknown }).animate = (win.HTMLElement.prototype as unknown as { animate: unknown }).animate;
  const layer = win.document.createElement("div") as unknown as HTMLElement;
  const points = [0, 1, 2, 3].map((i) => ({ x: 15 + i * 30, y: 45 }));
  const plan = (kind: "win" | "loss", reduced: boolean) => ({ kind, points, exit: points[3]!, cell: 30, fell: false, ms: kind === "win" ? 900 : 800, reduced, ballSrc: "/pattern-art/iceslide/ball.webp" });
  const endsVisible = (r: Rec) => {
    const last = r.frames[r.frames.length - 1]!;
    return last.opacity === undefined || Number(last.opacity) > 0;
  };

  recs.length = 0;
  const flare = iceBoardFinish(layer, plan("win", false));
  check(!!flare && layer.querySelector(".ice-finish-flare") === flare, "the win doesn't flare the exit");
  const ball = recs.find((r) => r.el.classList.contains("ice-finish-ball"));
  const lastBall = String(ball?.frames[ball.frames.length - 1]?.transform ?? "");
  check(!!ball && ball.frames.length === points.length + 1 && /translate\(90\.0px, 0\.0px\) scale\(0\.62\)/.test(lastBall), `the win's ball doesn't slide into the exit and sink: ${lastBall}`);
  check(!!layer.querySelector(".ice-finish-line polyline") && !layer.querySelector(".ice-finish-ring"), "the win's skate mark or a loss ring is wrong");
  check(recs.every(endsVisible), "a win animation ends hidden");
  check(recs.every((r) => r.frames.every((f) => Object.keys(f).every((k) => ["transform", "opacity", "offset"].includes(k)))), "the win animates more than transform and opacity");

  recs.length = 0;
  iceBoardFinish(layer, plan("loss", false));
  check(layer.querySelectorAll(".ice-finish-ghost").length === 3, "the loss doesn't draw three ghosts");
  check(!!layer.querySelector(".ice-finish-line polyline[stroke-dasharray]") && !!layer.querySelector(".ice-finish-ring"), "the loss's line isn't dotted or has no ring");
  check(!layer.querySelector(".ice-finish-flare"), "the loss flares the exit");
  check(recs.every(endsVisible), "a loss animation ends hidden");

  for (const kind of ["win", "loss"] as const) {
    recs.length = 0;
    iceBoardFinish(layer, plan(kind, true));
    check(recs.length > 0 && recs.every((r) => r.frames.every((f) => f.transform === undefined) && Number(r.options.duration) <= 240), `reduced motion: the ${kind} moves or runs long`);
    check(recs.every(endsVisible), `reduced motion: a ${kind} fade ends hidden`);
  }
  // A loss with no slide: the ball ringed where it stands, nothing to replay.
  recs.length = 0;
  iceBoardFinish(layer, { ...plan("loss", false), points: [points[1]!] });
  check(!layer.querySelector(".ice-finish-line") && !!layer.querySelector(".ice-finish-ring") && layer.querySelectorAll(".ice-finish-ghost").length === 0, "a loss with no slide isn't just the ringed ball");
}

/* 6. sound */
{
  const manifest = SOUND_MANIFEST as unknown as Record<string, { url: string | null }>;
  const stage = src("src/puzzles/iceSlide.tsx");
  const cues = src("docs/sound-cues/pattern.md");
  const doc = src("docs/sound-cues/pattern-elevenlabs.md");
  const skid = doc.slice(doc.indexOf("<!-- skid:start -->"), doc.indexOf("<!-- skid:end -->"));
  for (const slot of ["iceslide.exitFlare", "iceslide.lastSlide"]) {
    const url = manifest[slot]?.url;
    check(!!url && readFileSync(new URL(`../public${url}`, import.meta.url)).length > 0, `${slot}: no slot or no file`);
    check(stage.includes(`"${slot}"`) || (stage.includes('"iceslide.exitFlare" : "iceslide.lastSlide"') && slot.startsWith("iceslide.")), `the stage never fires ${slot}`);
    check(cues.includes(`\`${slot}\``) && skid.includes(`\`${slot}\``), `${slot} isn't in both cue docs`);
  }
}

console.log(`pattern-redesign-iceslide-check: ${passes} passed, ${failures.length} failed`);
if (failures.length) {
  for (const f of failures) console.log(`FAIL ${f}`);
  process.exit(1);
}
