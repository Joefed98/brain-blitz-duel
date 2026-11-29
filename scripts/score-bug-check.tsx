/**
 * The score bug (stage 2a PR 2, 29 Nov 2026; src/lib/gameFrame/scoreBug.ts, src/components/frame/ScoreBug.tsx). No browser,
 * ~2 s. Fails unless:
 *  1. the games whose canvas HUD already draws the run's score are exactly Gemstone, Roofbound, Five Hands and Pinball, each
 *     proved against its renderer's source, and no other renderer under src/lib/arcade draws a score-like HUD label (so a
 *     new game that does must be added to the list);
 *  2. the games that publish a live score are exactly the stages built on ArcadeCanvasStage (src/puzzles), and the bug
 *     shows a live score only for those, never for a game whose HUD already shows it, never for a puzzle;
 *  3. the face follows the round: a live arcade game reads "Score" (the place under it in a room or Daily, "Best n" in
 *     Practice), every other game the place over the total in a room or the Daily ("Total" / "Daily" with no place), "Best" in
 *     Practice, so a number is never drawn twice on a phone; with nothing to show (no best yet) nothing is drawn; with no
 *     round context it draws what it is handed, as FrameScore did;
 *  4. the markup keeps what the checks and CSS read (data-frame-score, game-frame-score and its label, value and note
 *     classes), FrameScore stays the one export every route imports, GameLayout provides the round's context, the arena's
 *     panel draws the bug in its panel size and the old Cabinet run score is gone;
 *  5. no plate (no background, border, shadow or padding), the label and number on the type scale's Caption and Heading score
 *     roles, a transform-only tick when the live number changes that is a short fade under reduced motion;
 *  6. the bug only reads the live score (it never publishes) and the stale timer text is gone from the showcase and config.
 *
 *   bun scripts/score-bug-check.tsx
 */
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { renderToStaticMarkup } from "react-dom/server";

import { ScoreBug, ScoreFrameContext, ScorePlaceContext } from "../src/components/frame/ScoreBug";
import { FrameScore } from "../src/components/duel/GameFrame";
import { PUZZLE_REGISTRY } from "../src/lib/duel/registry";
import { HUD_SHOWS_SCORE, LIVE_SCORE_GAMES, scoreFace, scoreModeOf, showsLiveScore } from "../src/lib/gameFrame/scoreBug";
import type { PuzzleType } from "../src/lib/duel/types";

const ROOT = join(import.meta.dir, "..");
const failures: string[] = [];
let passes = 0;
function check(ok: boolean, message: string): void {
  if (ok) passes++;
  else failures.push(message);
}
const read = (p: string) => readFileSync(join(ROOT, p), "utf8");
const walk = (dir: string, match: RegExp, out: string[] = []): string[] => {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) walk(p, match, out);
    else if (match.test(name)) out.push(p);
  }
  return out;
};
const sameSet = (a: ReadonlySet<string>, b: ReadonlySet<string>) => a.size === b.size && [...a].every((x) => b.has(x));

// 1. The HUD list, proved against the renderers.
check(sameSet(HUD_SHOWS_SCORE, new Set(["matchup", "flip", "fivehands", "pinball"])), "the HUD-shows-score games are Gemstone, Roofbound, Five Hands and Pinball");
const matchup = read("src/lib/arcade/matchup.renderer.ts");
check(/drawHudPill\(ctx, 8, SIX_HUD_Y, "Score", String\(matchupStdScore\(state\)\)\)/.test(matchup), "Gemstone's HUD draws its Score pill");
check(/left:\s*\[\{\s*label:\s*"SCORE",\s*value:\s*String\(flipGame\.score\(state\)\)/.test(read("src/lib/arcade/flipArt.renderer.ts")), "Roofbound's HUD draws SCORE");
check(/drawChip\(ctx, 10, 9, "POINTS"/.test(read("src/lib/arcade/cards/fiveHands.renderer.ts")), "Five Hands' HUD draws POINTS");
check(/retroHud\(ctx, PIN_WORLD_W, \{ text: state\.points\./.test(read("src/lib/arcade/pinball.renderer.ts")), "Pinball's HUD draws its points as the main count");
const allowedScoreHud = new Set([
  "matchup.renderer.ts",
  "flipArt.renderer.ts",
  "cards/fiveHands.renderer.ts",
  "cards/pokerSquares.renderer.ts", // retired to practice
  "cards/muggins.renderer.ts", // retired to practice
]);
const scoreLabel = /(drawHudPill|drawChip|drawHudPillRow|sportsChip)\s*\([^)\n]*["'`](SCORE|Score|POINTS|Points|PTS|Pts)["'`]|label:\s*["'`](SCORE|Score|POINTS|Points)["'`]/;
const found = walk(join(ROOT, "src/lib/arcade"), /\.renderer\.ts$/)
  .filter((p) => scoreLabel.test(readFileSync(p, "utf8")))
  .map((p) => relative(join(ROOT, "src/lib/arcade"), p));
check(found.every((f) => allowedScoreHud.has(f)) && [...allowedScoreHud].every((f) => found.includes(f)), `the renderers with a score-like HUD label are the known ones (found: ${found.join(", ")})`);

// 2. The games that publish a live score.
const stageFiles = walk(join(ROOT, "src/puzzles"), /\.tsx$/).filter((p) => /import[^;]*ArcadeCanvasStage|<ArcadeCanvasStage/.test(readFileSync(p, "utf8")));
const stageTypes = new Set<string>();
for (const f of stageFiles) {
  const m = /\btype:\s*"([a-z0-9]+)"/.exec(readFileSync(f, "utf8"));
  if (m) stageTypes.add(m[1]!);
}
check(sameSet(LIVE_SCORE_GAMES, stageTypes), `the live-score games are the ArcadeCanvasStage stages (extra: ${[...LIVE_SCORE_GAMES].filter((t) => !stageTypes.has(t)).join(",")}; missing: ${[...stageTypes].filter((t) => !LIVE_SCORE_GAMES.has(t as PuzzleType)).join(",")})`);
for (const type of LIVE_SCORE_GAMES) check(type in PUZZLE_REGISTRY, `${type} is a registered game`);
for (const type of HUD_SHOWS_SCORE) {
  check(type in PUZZLE_REGISTRY, `${type} is a registered game`);
  check(!showsLiveScore(type, true), `${type}: the bug never repeats the HUD's score`);
}
check(showsLiveScore("tilt", true) && showsLiveScore("homerun", true) && showsLiveScore("orbit", true), "a publishing arcade stage whose HUD has no score shows the live score");
check(!showsLiveScore("breaker", true) && !showsLiveScore("snake", true) && !showsLiveScore("hover", true), "a stage that publishes nothing yet shows the context, never a permanent 0");
check(!showsLiveScore("equation", false) && !showsLiveScore("flood", false) && !showsLiveScore("tilt", false), "a puzzle (or a frame that is not arcade) never shows a live score");
check(!showsLiveScore(undefined, true), "no game, no live score");

// 3. The face.
check(scoreModeOf("Practice") === "practice" && scoreModeOf("Daily") === "daily" && scoreModeOf("Round 2 of 6") === "room" && scoreModeOf(undefined) === "room", "the mode comes from the frame's context label");
const face = (type: PuzzleType, arcade: boolean, label: string) => scoreFace({ type, arcade, mode: scoreModeOf(label) });
check(JSON.stringify(face("tilt", true, "Round 2 of 6")) === JSON.stringify({ source: "run", label: "Score", live: true, note: "given", placeAsLabel: false }), "a live arcade game in a room: Score, the place under it");
check(JSON.stringify(face("tilt", true, "Daily")) === JSON.stringify({ source: "run", label: "Score", live: true, note: "given", placeAsLabel: false }), "a live arcade game in the Daily: Score, the place under it");
check(JSON.stringify(face("tilt", true, "Practice")) === JSON.stringify({ source: "run", label: "Score", live: true, note: "best", placeAsLabel: false }), "a live arcade game in Practice: Score, Best n under it");
check(JSON.stringify(face("flip", true, "Round 2 of 6")) === JSON.stringify({ source: "total", label: "Total", live: false, note: "none", placeAsLabel: true }), "a game whose HUD shows the score, in a room: the place over the room total");
check(JSON.stringify(face("flip", true, "Practice")) === JSON.stringify({ source: "best", label: "Best", live: false, note: "none", placeAsLabel: false }), "a game whose HUD shows the score, in Practice: Best");
check(JSON.stringify(face("flip", true, "Daily")) === JSON.stringify({ source: "daily", label: "Daily", live: false, note: "none", placeAsLabel: true }), "a game whose HUD shows the score, in the Daily: the place (else Daily) over the Daily total");
check(JSON.stringify(face("equation", false, "Round 1 of 6")) === JSON.stringify({ source: "total", label: "Total", live: false, note: "none", placeAsLabel: true }), "a puzzle in a room: the place over the room total");
check(face("equation", false, "Practice").label === "Best" && face("equation", false, "Daily").label === "Daily", "a puzzle in Practice and the Daily: Best, Daily");

const text = (html: string) => html.replace(/<[^>]*>/g, "|").replace(/\|+/g, "|");
const draw = (frame: { type: PuzzleType; arcade: boolean; label: string } | null, props: { label?: string; value: number | null; note?: string }, place: "header" | "panel" = "header") =>
  renderToStaticMarkup(
    <ScoreFrameContext.Provider value={frame ? { type: frame.type, arcade: frame.arcade, mode: scoreModeOf(frame.label) } : null}>
      <ScorePlaceContext.Provider value={place}>
        <FrameScore {...props} />
      </ScorePlaceContext.Provider>
    </ScoreFrameContext.Provider>,
  );
const roomFlip = draw({ type: "flip", arcade: true, label: "Round 2 of 6" }, { value: 412, note: "2nd of 6" });
check(/\|2nd of 6\|412\|/.test(text(roomFlip)) && !/>Score</.test(roomFlip) && !/>Total</.test(roomFlip) && !/game-frame-score-note/.test(roomFlip), "markup: Roofbound in a room shows the place over the total 412, never a second Score");
const practiceFlip = draw({ type: "flip", arcade: true, label: "Practice" }, { label: "Best", value: 132 });
check(/\|Best\|132\|/.test(text(practiceFlip)) && !/Best 132/.test(practiceFlip), "markup: Roofbound in Practice shows Best 132 once");
const roomTilt = draw({ type: "tilt", arcade: true, label: "Round 2 of 6" }, { value: 412, note: "2nd of 6" });
check(/\|Score\|0\|2nd of 6\|/.test(text(roomTilt)) && !/412/.test(roomTilt), "markup: Tilt in a room shows its live Score (0 before the first reading) and the place, not the room total");
const practiceTilt = draw({ type: "tilt", arcade: true, label: "Practice" }, { label: "Best", value: 132 });
check(/\|Score\|0\|Best 132\|/.test(text(practiceTilt)), "markup: Tilt in Practice shows Score and Best 132 under it");
const roomPuzzle = draw({ type: "equation", arcade: false, label: "Round 2 of 6" }, { value: 233, note: "1st of 2" });
check(/\|1st of 2\|233\|/.test(text(roomPuzzle)), "markup: a puzzle in a room shows the place over the total");
const dailyPuzzle = draw({ type: "equation", arcade: false, label: "Daily" }, { value: 233 });
check(/\|Daily\|233\|/.test(text(dailyPuzzle)), "markup: a puzzle in the Daily with no place shows Daily over its total");
check(/\|4th of 20\|233\|/.test(text(draw({ type: "equation", arcade: false, label: "Daily" }, { value: 233, note: "4th of 20" }))), "markup: a puzzle in the Daily with a place shows the place over its total");
const unbuilt = draw({ type: "breaker", arcade: true, label: "Round 2 of 6" }, { value: 412, note: "2nd of 6" });
check(/\|2nd of 6\|412\|/.test(text(unbuilt)), "markup: a stage that publishes nothing yet shows the place over the total, not a 0");
const nothing = draw({ type: "equation", arcade: false, label: "Practice" }, { label: "Best", value: null });
check(/data-score-empty/.test(nothing) && text(nothing).replace(/\|/g, "") === "" && /data-frame-score/.test(nothing), "markup: no best yet draws nothing at all (the block stays in the markup, empty)");
check(text(draw({ type: "tilt", arcade: true, label: "Practice" }, { label: "Best", value: null })).replace(/\|/g, "") === "Score0", "markup: a live game in Practice with no best shows its Score and no best line");
const legacy = draw(null, { value: 123, note: "x" });
check(/\|Score\|123\|x\|/.test(text(legacy)) && /data-score-source="given"/.test(legacy), "markup: with no round context it draws what it is handed under the default label");
for (const html of [roomFlip, roomTilt, roomPuzzle, legacy]) {
  check(/data-frame-score/.test(html) && /class="game-frame-score"/.test(html) && /game-frame-score-label/.test(html) && /game-frame-score-value/.test(html), "markup: the hooks the checks and CSS read are kept");
}
check(/data-score-place="panel"/.test(draw({ type: "tilt", arcade: true, label: "Practice" }, { value: 1 }, "panel")) && /data-score-place="header"/.test(roomTilt), "markup: the place says header or panel");
check(/game-frame-score-note/.test(roomTilt) && !/game-frame-score-note/.test(draw({ type: "equation", arcade: false, label: "Practice" }, { label: "Best", value: 9 })), "markup: a note only where there is one");
check(renderToStaticMarkup(<ScoreBug value={5} />).includes("Score"), "markup: ScoreBug draws with no provider at all");

// 4. The wiring.
const shell = read("src/components/duel/PhoneShell.tsx");
check(/<ScoreFrameContext\.Provider value=\{scoreFrame\}>/.test(shell) && /scoreModeOf\(label\)/.test(shell), "GameLayout provides the round's game and mode");
const panel = read("src/components/duel/ArenaGamePanel.tsx");
check(/<ScorePlaceContext\.Provider value="panel">\{score\}/.test(panel), "the arena's panel draws the bug in its panel size");
check(!/LiveRunScore/.test(panel) && !/cab-run-score/.test(read("src/polish-layout/game-fx.css")), "the old Cabinet run score is gone");
check(/export function FrameScore\(/.test(read("src/components/duel/GameFrame.tsx")) && /<ScoreBug \{\.\.\.props\} \/>/.test(read("src/components/duel/GameFrame.tsx")), "FrameScore stays the export every route imports and is the bug");
for (const route of ["src/routes/duel.$code.tsx", "src/routes/practice.tsx", "src/components/async/AsyncRun.tsx"]) check(/FrameScore/.test(read(route)), `${route} still uses FrameScore, unchanged`);

// 5. Read only, and the stale timer text.
const bug = read("src/components/frame/ScoreBug.tsx");
check(/readLiveScore/.test(bug) && !/publishLiveScore/.test(bug), "the bug only reads the live score");
const cssRaw = read("src/components/frame/score-bug.css");
const cssRules = cssRaw.replace(/\/\*[\s\S]*?\*\//g, "");
check(!/background|border|box-shadow|padding/.test(cssRules) && !/data-score-fit/.test(bug + cssRaw), "no plate: the block has no background, border, shadow or padding of its own");
check(/jz-score-s/.test(bug) && /var\(--jz-size-caption\)/.test(cssRules) && /var\(--jz-size-heading\)/.test(cssRules) && /var\(--jz-width-score\)/.test(cssRules), "the label and number sit on the type scale's Caption and Heading score roles");
check(/@keyframes frame-score-tick\s*\{\s*from\s*\{\s*transform:[^}]*\}\s*to\s*\{\s*transform:\s*scale\(1\);/.test(cssRules) && !/(width|height|margin|padding|top|left)\s*:/.test(/@keyframes frame-score-tick[\s\S]*?\n\}\n/.exec(cssRules)?.[0] ?? ""), "the tick is a transform that settles to scale 1 and moves no layout");
check(/@keyframes frame-score-fade\s*\{\s*from\s*\{\s*opacity:\s*0\.55;\s*\}\s*to\s*\{\s*opacity:\s*1;/.test(cssRules) && /prefers-reduced-motion: reduce\)\s*\{[^]*frame-score-fade/.test(cssRules), "reduced motion: the tick is a short fade that ends fully visible");
check(/data-score-tick=\{ticks > 0 \? \(reduced \? "calm" : "tick"\)/.test(bug), "the tick runs on a change, not on the first paint, and is calm under reduced motion");
const css = read("src/components/frame/score-bug.css");
check(!/#[0-9a-fA-F]{3,8}\b|rgb\(|hsl\(/.test(css.replace(/\/\*[\s\S]*?\*\//g, "")), "score-bug.css holds no raw colour");
check(!/gold (bar|ring)|the seconds on a navy chip/.test(read("src/design/HeaderStylesShowcase.tsx") + read("src/config/gameFrameConfig.ts")), "the showcase and config no longer describe the timer as gold or with seconds");

if (failures.length) {
  for (const f of failures.slice(0, 40)) console.log(`  - ${f}`);
  console.log(`FAIL: score-bug-check: ${failures.length} of ${failures.length + passes}`);
  process.exit(1);
}
console.log(`PASS: score-bug-check: the HUD-score games proved against their renderers, live score only where a stage publishes it and the HUD doesn't show it, the face for a room, Practice and the Daily, the wiring (${passes} assertions)`);
process.exit(0);
