/**
 * The score bug (stage 2a PR 2, 29 Nov 2026; src/lib/gameFrame/scoreBug.ts, src/components/frame/ScoreBug.tsx). No browser,
 * ~2 s. Fails unless:
 *  1. the games whose canvas HUD already draws the run's score are exactly Gemstone, Roofbound, Five Hands and Pinball, each
 *     proved against its renderer's source, and no other renderer under src/lib/arcade draws a score-like HUD label (so a
 *     new game that does must be added to the list);
 *  2. the games that publish a live score are exactly the stages built on ArcadeCanvasStage or calling useLiveScorePublisher (src/puzzles), and the bug
 *     shows a live score only for those, never for a game whose HUD already shows it, never for a puzzle;
 *  3. the face follows the round (Changed with Joe's approval, 30 Nov 2026, the header build: Joe's choice of version B): a live arcade
 *     game shows its score (a gold number and its line) with nothing under it, and in Practice your best as a cyan tick on the line; a puzzle
 *     or a game whose HUD already shows the score shows Practice's best in quiet text, a room puzzle its place, and nothing else (a room's
 *     arcade round has its strip, the Daily no context); with nothing to show nothing is drawn; Overcharge puts "Double points · 6s" in
 *     the sub-line and makes the line glow; with no round context it draws the note it is handed;
 *  4. the markup keeps what the checks and CSS read (data-frame-score, game-frame-score and its label, value and note
 *     classes), FrameScore stays the one export every route imports, GameLayout provides the round's context, the arena's
 *     panel draws the bug in its panel size and the old Cabinet run score is gone;
 *  5. no plate (no background, border, shadow or padding): the category stripe (3 x 26 px, in the title gap), the gold number on the
 *     Title score role with its 2 px, 58 px line on the --jz-line track filling towards 200, the context in quiet text, a
 *     transform-only tick when the live number changes, and under reduced motion no tick and a stepping line;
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
// Changed with Joe's approval, 30 Nov 2026 (the header build).
import { HUD_SHOWS_SCORE, LIVE_SCORE_GAMES, contextLine, overchargeLine, scoreFace, scoreModeOf, scoreShare, showsLiveScore } from "../src/lib/gameFrame/scoreBug";
import { SCORE_CEILING } from "../src/lib/duel/roundMax";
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
check(sameSet(HUD_SHOWS_SCORE, new Set(["flip", "fivehands"])), "the HUD-shows-score games are Roofbound and Five Hands"); // Gemstone's December 2026 look moved its score to the header (was "matchup" too); // pinRev 11, 22 Dec 2026: Pinball's HUD shows its objectives, not its points (was "pinball" too)
const matchup = read("src/lib/arcade/matchup.renderer.ts");
check((matchup.match(/if \(state\.queue16\) return drawCut\(ctx, state, size/g) ?? []).length === 2 && !/["'`]Score["'`]/.test(read("src/lib/arcade/matchupCut.renderer.ts")), "Gemstone's December 2026 look (matchupRev 16) draws no Score pill: the header shows it");
check(/left:\s*\[\{\s*label:\s*"SCORE",\s*value:\s*String\(flipGame\.score\(state\)\)/.test(read("src/lib/arcade/flipArt.renderer.ts")), "Roofbound's HUD draws SCORE");
check(/drawChip\(ctx, 10, 9, "POINTS"/.test(read("src/lib/arcade/cards/fiveHands.renderer.ts")), "Five Hands' HUD draws POINTS");
check(/retroHud\(ctx, PIN_WORLD_W, \{ text: state\.points\./.test(read("src/lib/arcade/pinball.renderer.ts")), "Pinball's HUD draws its points as the main count");
const allowedScoreHud = new Set([
  "rallyCourt.renderer.ts", // the end panel on rallyRev 16 (POINTS, BEST STREAK), never during play
  "pinball4.renderer.ts", // the end panel on the tables before pinRev 13 (POINTS, RAMPS, TARGETS), never during play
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
const stageFiles = walk(join(ROOT, "src/puzzles"), /\.tsx$/).filter((p) => /import[^;]*ArcadeCanvasStage|<ArcadeCanvasStage|useLiveScorePublisher\(/.test(readFileSync(p, "utf8")));
const stageTypes = new Set<string>();
for (const f of stageFiles) {
  const m = /\btype:\s*"([a-z0-9]+)"/.exec(readFileSync(f, "utf8"));
  if (m) stageTypes.add(m[1]!);
}
check(sameSet(LIVE_SCORE_GAMES, stageTypes), `the live-score games are the ArcadeCanvasStage and useLiveScorePublisher stages (extra: ${[...LIVE_SCORE_GAMES].filter((t) => !stageTypes.has(t)).join(",")}; missing: ${[...stageTypes].filter((t) => !LIVE_SCORE_GAMES.has(t as PuzzleType)).join(",")})`);
for (const type of LIVE_SCORE_GAMES) check(type in PUZZLE_REGISTRY, `${type} is a registered game`);
for (const type of HUD_SHOWS_SCORE) {
  check(type in PUZZLE_REGISTRY, `${type} is a registered game`);
  check(!showsLiveScore(type, true), `${type}: the bug never repeats the HUD's score`);
}
check(showsLiveScore("tilt", true) && showsLiveScore("homerun", true) && showsLiveScore("orbit", true), "a publishing arcade stage whose HUD has no score shows the live score");
check(showsLiveScore("breaker", true) && showsLiveScore("snake", true) && showsLiveScore("hover", true) && showsLiveScore("cross", true), "a stage that runs its own loop and publishes shows the live score");
check(showsLiveScore("pinball", true) && showsLiveScore("matchup", true), "Gemstone and Pinball publish and their HUDs don't show the score, so the bug does"); // pinRev 11, 22 Dec 2026 (was !showsLiveScore("pinball", true))
// Changed with Joe's approval, 1 Dec 2026 (stage 3 PR 2).
  // Changed with Joe's approval, 19 Dec 2026: Swish (bintoss) publishes its live score since the comebacks build; Slice is the other arcade-screen game that publishes none.
  check(!showsLiveScore("snip", true) && !showsLiveScore("slice", true), "an arcade-screen game whose stage publishes nothing shows the context, never a permanent 0");
check(showsLiveScore("whack", true) && showsLiveScore("tendrop", true) && showsLiveScore("clayshoot", true), "Bonk, Tenfall and Pull! publish and their HUDs don't show the score, so the bug shows the live score");
check(!showsLiveScore("equation", false) && !showsLiveScore("flood", false) && !showsLiveScore("tilt", false), "a puzzle (or a frame that is not arcade) never shows a live score");
check(!showsLiveScore(undefined, true), "no game, no live score");

// 3. The face.
check(scoreModeOf("Practice") === "practice" && scoreModeOf("Daily") === "daily" && scoreModeOf("Round 2 of 6") === "room" && scoreModeOf(undefined) === "room", "the mode comes from the frame's context label");
const live = (type: PuzzleType, arcade: boolean) => scoreFace({ type, arcade, mode: "room" }).live;
// Changed with Joe's approval, 1 Dec 2026 (stage 3 PR 2).
check(live("tilt", true) && live("homerun", true) && live("breaker", true) && !live("flip", true) && live("pinball", true) /* pinRev 11, 22 Dec 2026 (was !live) */ && !live("equation", false) && !live("tilt", false) && !live("snip", true), "the live face is a publishing arcade game whose HUD doesn't show the score");
// Changed with Joe's approval, 30 Nov 2026 (the header build).
const ctx = (label: string, value: number | null, note?: string, arcade = false) => contextLine(scoreModeOf(label), value, note, arcade);
check(JSON.stringify(ctx("Practice", 132)) === JSON.stringify({ source: "best", text: "Best 132" }) && JSON.stringify(ctx("Practice", 132, undefined, true)) === JSON.stringify({ source: "best", text: "Best 132" }), "Practice's context is Best n");
check(ctx("Practice", null) === null, "Practice with no best yet has nothing to show");
// Changed with Joe's approval, 30 Nov 2026 (the header build).
check(JSON.stringify(ctx("Round 2 of 6", 412, "2nd of 6")) === JSON.stringify({ source: "place", text: "2nd of 6" }), "a room puzzle's context is its place");
check(ctx("Round 2 of 6", 412, "2nd of 6", true) === null && ctx("Round 2 of 6", 412) === null, "a room's arcade round says nothing here (its strip carries the place), and a room with no place no longer falls back to its total");
check(ctx("Daily", 233, "4th of 20") === null && ctx("Daily", 233) === null && ctx("Daily", 233, undefined, true) === null, "the Daily has no context under the score");
check(overchargeLine(6000) === "Double points · 6s" && overchargeLine(5100) === "Double points · 6s" && overchargeLine(100) === "Double points · 1s" && overchargeLine(8000) === "Double points · 8s", "Overcharge's sub-line counts whole seconds down, the second it is in");
check(scoreShare(100, 200) === 0.5 && scoreShare(0, 200) === 0 && scoreShare(200, 200) === 1 && scoreShare(300, 200) === 1 && scoreShare(-5, 200) === 0 && scoreShare(Number.NaN, 200) === 0 && scoreShare(5, 0) === 0, "the line's fill is the score's share of the ceiling, held to 0 to 1");
check(SCORE_CEILING === 200, "the ceiling is 200");

const text = (html: string) => html.replace(/<[^>]*>/g, "|").replace(/\|+/g, "|");
const draw = (frame: { type: PuzzleType; arcade: boolean; label: string } | null, props: { label?: string; value: number | null; note?: string }, place: "header" | "panel" = "header") =>
  renderToStaticMarkup(
    <ScoreFrameContext.Provider value={frame ? { type: frame.type, arcade: frame.arcade, mode: scoreModeOf(frame.label) } : null}>
      <ScorePlaceContext.Provider value={place}>
        <FrameScore {...props} />
      </ScorePlaceContext.Provider>
    </ScoreFrameContext.Provider>,
  );
const tiltRoom = draw({ type: "tilt", arcade: true, label: "Round 2 of 6" }, { value: 412, note: "2nd of 6" });
check(/data-score-source="run"/.test(tiltRoom) && /\|Score\|0\|/.test(text(tiltRoom)) && /game-frame-score-line-fill/.test(tiltRoom) && /scaleX\(0\)/.test(tiltRoom) && !/412|2nd of 6/.test(tiltRoom), "markup: a live game shows its score (0 before the first reading) and the line at that share, not the total or the place");
const tiltPractice = draw({ type: "tilt", arcade: true, label: "Practice" }, { label: "Best", value: 132 });
// Changed with Joe's approval, 30 Nov 2026 (the header build).
check(/data-score-source="run"/.test(tiltPractice) && /data-score-best/.test(tiltPractice) && /left:66%/.test(tiltPractice) && /<span class="sr-only">Best 132<\/span>/.test(tiltPractice), "markup: a live game in Practice shows its score and your best as a tick at 66 % of the line (for screen readers \"Best 132\"), not as text");
check(!/data-score-best/.test(draw({ type: "tilt", arcade: true, label: "Practice" }, { label: "Best", value: null })) && !/data-score-best/.test(tiltRoom), "markup: no tick before a first best, and none in a room");
const flipRoom = draw({ type: "flip", arcade: true, label: "Round 2 of 6" }, { value: 412, note: "2nd of 6" });
// Changed with Joe's approval, 30 Nov 2026 (the header build).
check(/data-score-empty/.test(flipRoom) && !/2nd of 6|game-frame-score-line|game-frame-score-value/.test(flipRoom), "markup: a game whose HUD shows the score shows nothing in a room (the strip carries the place), no number and no line");
const flipPractice = draw({ type: "flip", arcade: true, label: "Practice" }, { label: "Best", value: 132 });
// Changed for Joe's review of #760 (18 Dec 2026, Hybrid A): "Best" small and quiet, then the best in the gold score face.
check(/data-score-source="best"/.test(flipPractice) && /\|Best\|132\|/.test(text(flipPractice)) && /class="game-frame-score-best-label">Best</.test(flipPractice) && /class="game-frame-score-value jz-score-m">132</.test(flipPractice) && !/game-frame-score-line/.test(flipPractice), "markup: a game whose HUD shows the score shows \"Best\" in quiet text, then 132 in the gold score face, no line");
const puzzleRoom = draw({ type: "equation", arcade: false, label: "Round 2 of 6" }, { value: 233, note: "1st of 2" });
check(/data-score-source="place"/.test(puzzleRoom) && /\|1st of 2\|/.test(text(puzzleRoom)) && !/game-frame-score-line/.test(puzzleRoom), "markup: a puzzle in a room shows the place in quiet text");
const puzzleDaily = draw({ type: "equation", arcade: false, label: "Daily" }, { value: 233, note: "4th of 20" });
// Changed with Joe's approval, 30 Nov 2026 (the header build).
check(/data-score-empty/.test(puzzleDaily) && !/4th of 20/.test(puzzleDaily) && /data-score-empty/.test(draw({ type: "equation", arcade: false, label: "Daily" }, { value: 233 })), "markup: a puzzle in the Daily shows nothing under the score");
const silent = draw({ type: "snip", arcade: true, label: "Round 2 of 6" }, { value: 412, note: "2nd of 6" });
// Changed with Joe's approval, 30 Nov 2026 (the header build).
// Changed with Joe's approval, 1 Dec 2026 (stage 3 PR 2): the game that publishes nothing is now Scrumper.
check(/data-score-empty/.test(silent) && !/game-frame-score-line|\|0\|/.test(silent), "markup: an arcade-screen game that publishes nothing shows nothing in a room, never a 0");
const nothing = draw({ type: "equation", arcade: false, label: "Practice" }, { label: "Best", value: null });
check(/data-score-empty/.test(nothing) && text(nothing).replace(/\|/g, "") === "" && /data-frame-score/.test(nothing), "markup: no best yet draws nothing at all (the block stays in the markup, empty)");
const legacy = draw(null, { value: 123, note: "x" });
check(/\|x\|/.test(text(legacy)) && /data-score-source="legacy"/.test(legacy), "markup: with no round context it draws the note it is handed");
for (const html of [tiltRoom, flipRoom, puzzleRoom, legacy]) {
  check(/data-frame-score/.test(html) && /class="game-frame-score"/.test(html), "markup: the hooks the checks and CSS read are kept");
}
check(/data-score-place="panel"/.test(draw({ type: "tilt", arcade: true, label: "Practice" }, { value: 1 }, "panel")) && /data-score-place="header"/.test(tiltRoom), "markup: the place says header or panel");
check(!/<svg|bolt/i.test(tiltRoom + flipRoom + puzzleRoom), "no bolt or icon in the block");
check(renderToStaticMarkup(<ScoreBug value={5} />).includes("Score 5"), "markup: ScoreBug draws with no provider at all");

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
const headerRules = cssRules.slice(0, cssRules.indexOf("/* The arena's panel"));
// Changed with Joe's approval, 30 Nov 2026 (the header build).
check(!/background\s*:|border\s*:|box-shadow|padding/.test(cssRules.replace(/\.game-frame-score\[data-overcharge\] \.game-frame-score-line-fill\s*\{[\s\S]*?\}/, "").replace(/\.game-frame-score\[data-overcharge\] \.game-frame-score-line\s*\{[\s\S]*?\}/, "").replace(/\.game-frame-score-track\s*\{[\s\S]*?\}/, "").replace(/\.game-frame-score-line\s*\{[\s\S]*?\}/, "").replace(/\.game-frame-score-tick\s*\{[\s\S]*?\}/, "").replace(/\.game-frame-score-line-fill\s*\{[\s\S]*?\}/, "")), "no plate: the score has no background, border, shadow or padding of its own (the 2 px line's track and fill aside)");
check(/\.game-frame-score-track\s*\{[^}]*width:\s*58px/.test(cssRules) && /\.game-frame-score-line\s*\{[^}]*height:\s*2px;[^}]*background:\s*var\(--jz-line\)/.test(cssRules), "the line is 2 px tall and 58 px wide on the --jz-line track");
check(/\.game-frame-score-tick\s*\{[^}]*background:\s*var\(--jz-cyan\)/.test(cssRules), "the best tick is --jz-cyan, the app's accent for your best");
check(/\.game-frame-score\[data-overcharge\] \.game-frame-score-line\s*\{[^}]*box-shadow/.test(cssRules) && /\.game-frame-score-sub\s*\{[^}]*color:\s*var\(--jz-gold-ink\)/.test(cssRules), "Overcharge: the line glows and the sub-line is gold");
{
  const src = readFileSync(join(ROOT, "src/components/frame/ScoreBug.tsx"), "utf8");
  check(/useOvercharge\(\)/.test(src) && /overchargeLine\(overcharge\.msLeft\)/.test(src) && /data-overcharge=\{ocAttr\}/.test(src) && /className="game-frame-score-sub"/.test(src), "the bug reads lane C's useOvercharge (read only) for the sub-line and the glow");
  check(!/overcharge[^;\n]*2×|pill/i.test(src.replace(/\/\*[\s\S]*?\*\//g, "").replace(/\/\/.*$/gm, "")), "nothing beside the number and no pill for Overcharge");
}
check(/\.game-frame-score-line-fill\s*\{[^}]*background:\s*var\(--jz-gold-ink\)/.test(cssRules) && /\.game-frame-score\[data-score-bug\] \.game-frame-score-value\s*\{[^}]*color:\s*var\(--jz-gold-ink\)/.test(cssRules), "the number and the line fill are --jz-gold-ink");
check(/\.game-frame-score-context\s*\{[^}]*color:\s*var\(--jz-text-2\)/.test(cssRules) && !/gold/.test(/\.game-frame-score-context\s*\{[^}]*\}/.exec(cssRules)?.[0] ?? "gold"), "the context is quiet text, no gold");
// Changed with Joe's approval, 30 Nov 2026 (the header build).
check(!/game-frame-titles::before/.test(cssRules) && !/height:\s*26px/.test(cssRules), "the tall left-edge category stripe is gone from the score bug's css");
{
  const hl = read("src/components/frame/header-line.css");
  // Changed for Joe's review of #760 (18 Dec 2026, Hybrid A): the name stands alone; no category line beside it.
  check(!/\.game-frame-cat-line\s*\{/.test(hl) && !/data-frame-cat-line/.test(read("src/components/frame/FrameLabel.tsx")), "no category line beside the name in the header (the signed header draws none)");
  check(!/game-frame-left(\[[^\]]*\])?::before/.test(hl), "no tall stripe at the header's left edge");
}
check(/jz-score-m/.test(bug) && /var\(--jz-size-title\)/.test(cssRules) && /var\(--jz-width-score\)/.test(cssRules), "the number is on the Title score role");
check(/@keyframes frame-score-tick\s*\{\s*from\s*\{\s*transform:[^}]*\}\s*to\s*\{\s*transform:\s*scale\(1\);/.test(cssRules) && !/(width|height|margin|padding|top|left)\s*:/.test(/@keyframes frame-score-tick[\s\S]*?\n\}\n/.exec(cssRules)?.[0] ?? ""), "the tick is a transform that settles to scale 1 and moves no layout");
check(/prefers-reduced-motion: reduce\)\s*\{\s*\.game-frame-score-value\[data-score-tick\]\s*\{\s*animation:\s*none/.test(cssRules) && /\[data-calm\]\s*\{\s*transition:\s*none/.test(cssRules), "reduced motion: no tick, and the line steps");
check(/data-score-tick=\{ticks > 0 && !reduced \? ""/.test(bug), "the tick runs on a change, not on the first paint, and not under reduced motion");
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
