/**
 * results-meter-check (stage 4 PR 4.1, 30 Nov 2026; display only, no browser, ~1 s). Fails unless:
 *  1. the reveal meter's rules (src/lib/results/meter.ts): marks at 150, 175 ★, 190 and 200 ★; a score's share of the
 *     arc on 0–200, clamped; the arc's geometry; the line under it: practice "N off a star" only from 165 to 174, rooms
 *     and the Daily "N off your best" only within 10 of a known best, nothing otherwise;
 *  2. ArcMeter draws a fine gold arc to the stored score round its centre content, with exactly one data-reveal-score
 *     (the reveal's own element, its words unchanged: "150 points"), the ★ only in practice, the cyan best mark only
 *     with a best, nothing filled while the score is pending;
 *  3. LiveWord: the word once as text, its light, pulses and crackle as aria-hidden copies (none when `play` is off),
 *     the crackle drawn with lane C's crackle.ts (crackleStrike), timings of 30 ms a letter plus 180 ms, then two
 *     pulses (strength 1–2) or three (3–4); its reduced-motion rule leaves only a fade, and Battery saver drops the crackle;
 *  4. StageBackdrop to stage 8's spec: the six --jz-stage-* tokens in the dark, light and game-screen blocks of
 *     tokens.css; the layers in order (base, light, versus band, vignette, rated edge); warmth 0–1 easing over 450 ms,
 *     stepped in quarters under reduced motion and Battery saver, which also drops the vignette; the depth mode adds no
 *     colour of its own; the room's round results (0.25) and standings (0.3) take the spotlight and a reveal the depth;
 *  5. the arc's colour by score (src/lib/results/arcColour.ts; answer reveal redesign, Joe, 4 Dec 2026): red to 50,
 *     orange 51–100, yellow 101–149, green 150–174, gold from the star (175) on; one colour at a time, a 120 ms blend
 *     between steps; the five --jz-arc-* tokens with gold as --jz-gold; the headline under 150 ("Warming up" 0–100,
 *     "Nearly there" 101–149, changing where the colour does) from src/lib/words/tiers.ts; DESIGN.md names the glow.
 *
 *   bun scripts/results-meter-check.tsx
 */
import { readFileSync } from "node:fs";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";

import { METER_MARKS, meterGeometry, meterLine, meterShare } from "../src/lib/results/meter";
import { ArcMeter } from "../src/components/results/ArcMeter";
import { StoredScore } from "../src/components/duel/AnswerReveal";
import { LiveWord, liveWordTimings } from "../src/design/components/LiveWord";
import { backdropWarmth } from "../src/design/components/StageBackdrop";
import { ARC_BLEND_MS, LOW_WORDS_UNDER, NEARLY_THERE_FROM, arcBlend, arcColourAt, arcStepFor, lowWordFor } from "../src/lib/results/arcColour";
import { STAR_SCORE } from "../src/lib/practice/progressRules";
import { RESULT_LOW_WORDS, RESULT_TIER_WORDS } from "../src/lib/words/tiers";
import { TIERS } from "../src/lib/results/tiers";
import { bandArcFor, bandBudget, bandStepDown } from "../src/lib/results/bandFit";
import { SHORT_REVEAL_QUERY as SHORT_QUERY_LIB } from "../src/lib/results/shortReveal";
import { revealShown, revealSummary } from "../src/components/duel/ArcadeReveal";
import { ROOM_SLIDE_AFTER_LAND_MS, ROOM_SLIDE_PX, slideInRoom } from "../src/components/results/useAutoRoomView";
import { ROOM_REVEAL_ARCADE_MS, ROOM_REVEAL_PUZZLE_MS, roomRevealMs, puzzleRevealMs, typesInCategory } from "../src/lib/duel/catalogue";
import { sequencePlan } from "../src/lib/results/timings";
import { LANE_COUNT_MS, laneDotAt, laneFront, laneLandShare } from "../src/lib/duel/raceLanes";
import { summaryText } from "../src/lib/duel/revealBreakdown";
import { SCORE_JARGON } from "../src/lib/duel/scoreList";
import { LANE_FILL_MAX, LANE_MAX, LANE_NAME_SIZES, LANES_FILL_BLOCK, LANE_TOP, laneFillNameWidth, laneHeight, laneNameWidth } from "../src/lib/duel/raceLanes";
import { BAND_ARC_COMPACT, BAND_ARC_SHORT, BAND_ARC_TALL, bandArcGeometry, bandArcSlim } from "../src/lib/results/meter";
import { REEL_STOPS, REEL_TICK_SLOT, reelIndexFor, reelLandingFor, reelLandingMs, reelLevelFor, reelLongestWord, reelWordFor, settledWordFor } from "../src/lib/results/reel";
import { TierReel } from "../src/components/results/TierReel";
import { valueAt } from "../src/lib/results/timings";
import { BEAT, beatReelOpacityAt } from "../src/lib/results/openingBeat";
import { SOUND_MANIFEST } from "../src/lib/fx/manifest";

const failures: string[] = [];
let passes = 0;
const check = (ok: boolean, message: string) => (ok ? passes++ : failures.push(message));
const read = (p: string) => readFileSync(p, "utf8");

/* 1. The rules. */
check(METER_MARKS.map((m) => `${m.at}${m.star ? "*" : ""}`).join() === "150,175*,190,200*", "marks: 150, 175 ★, 190, 200 ★");
check(meterShare(0) === 0 && meterShare(100) === 0.5 && meterShare(200) === 1 && meterShare(260) === 1 && meterShare(-5) === 0 && meterShare(null) === 0, "a score's share of the arc, clamped to 0–200");
{
  const g = meterGeometry(220);
  check(Math.abs(g.length - g.circumference * 0.75) < 1e-9 && g.r === 90 && g.height > g.cy, "a 270° arc, radius size/2 − 20, its box tall enough for the lower ends");
}
const lines: [Parameters<typeof meterLine>, string | null][] = [
  [["practice", 174, null], "1 off a star"],
  [["practice", 165, 190], "10 off a star"],
  [["practice", 164, null], null],
  [["practice", 175, null], null],
  [["practice", 200, null], null],
  [["room", 181, 185], "4 off your best"],
  [["room", 175, 185], "10 off your best"],
  [["room", 174, 185], null],
  [["room", 190, 185], null],
  [["room", 185, 185], null],
  [["daily", 180, null], null],
  [["daily", 180, 189], "9 off your best"],
  [["room", null, 185], null],
];
for (const [args, want] of lines) check(meterLine(...args) === want, `meterLine(${args.join(", ")}) should be ${want}, got ${meterLine(...args)}`);

/* 2. ArcMeter round the reveal's own score. */
{
  const html = renderToStaticMarkup(createElement(ArcMeter, { score: 150, best: 172, stars: true, line: "x" }, createElement(StoredScore, { score: 150, type: "sudoku" })));
  const scores = [...html.matchAll(/data-reveal-score="([^"]*)"/g)].map((m) => m[1]);
  check(scores.length === 1 && scores[0] === "150", `one data-reveal-score, the stored score (${scores.join()})`);
  const text = html.replace(/<[^>]+>/g, "");
  check(/150 points/.test(text), "the score keeps its words, “150 points”");
  check(/class="arc-score/.test(html), "the score is drawn large in the meter's centre");
  check((html.match(/data-arc-star=/g) ?? []).length === 2, "practice: the ★ at 175 and 200");
  check(/data-arc-best="172"/.test(html), "the cyan best mark at the best");
  check(/class="arc-meter-fill"/.test(html), "the gold arc is drawn");
  check(/data-arc-line=""/.test(html), "the line under the arc");
  const room = renderToStaticMarkup(createElement(ArcMeter, { score: 120, best: null, stars: false }));
  check(!/data-arc-star=/.test(room) && !/data-arc-best=/.test(room) && !/data-arc-line=/.test(room), "a room: plain marks, no best mark without a best, no line");
  const pending = renderToStaticMarkup(createElement(ArcMeter, { score: null }, createElement(StoredScore, { score: null, type: "sudoku" })));
  check(!/arc-meter-fill/.test(pending) && /data-reveal-score="pending"/.test(pending), "pending: no fill, the waiting line");
  const plain = renderToStaticMarkup(createElement(StoredScore, { score: 1, type: "sudoku" }));
  check(/>1 point</.test(plain) && !/arc-score/.test(plain), "outside the meter the score is unchanged (“1 point”)");
}
{
  const reveal = read("src/components/duel/AnswerReveal.tsx");
  // Changed for Joe's review of #760 (18 Dec 2026, reveal option B): the stored score is in the score strip at the top.
  const stripSrc = read("src/components/results/ScoreStrip.tsx");
  check(/<ScoreStrip[\s\S]*?\n\s*score=\{myScore\}/.test(reveal) && /data-reveal-score=\{score\}/.test(stripSrc), "the puzzle reveal draws its stored score in the score strip at the top");
  // 1 Dec 2026 (Joe's hard rule: no board smaller), drawn since 4 Dec 2026 as the score band (answer reveal redesign):
  // the band arc in the score's colour round the stored score, taking the place of the hero strip, the verdict row and
  // the lines, so nothing above the board grows (answer-board-size-check measures every board at two stored scores).
  // Changed for Joe's review of #760 (18 Dec 2026, reveal option B): once, in the strip, in the strip's colour by score.
  check(
    (reveal.match(/<ScoreStrip\b/g) ?? []).length === 1 &&
      !/<StoredScore |<ArcMeter/.test(reveal) &&
      /data-strip-tone=\{tone \?\? undefined\}/.test(stripSrc) &&
      /return score >= 200 \? "top" : score >= 100 \? "mid" : "low";/.test(stripSrc),
    "the puzzle reveal draws its stored score once, in the strip, coloured by the score (under 100, from 100, at 200)",
  );
  const css = read("src/components/results/results.css");
  check(/\.arc-meter\[data-band\] \.arc-meter-fill \{\s*stroke: var\(--arc-colour, var\(--jz-gold\)\);/.test(css) && /\.arc-meter\[data-band\] \.arc-meter-edge \{\s*stroke: var\(--jz-arc-edge\);/.test(css), "the band arc takes the score's colour on the dark edge");
  const arcade = read("src/components/duel/ArcadeReveal.tsx");
  // Changed for Joe's review of #760 (18 Dec 2026, reveal option B): the arcade reveal's score is in the same strip.
  check(/<ScoreStrip[\s\S]*?\n\s*score=\{myScore\}/.test(arcade) && !/<ArcMeter/.test(arcade), "the arcade reveal draws its stored score in the score strip at the top");
}

/* 3. LiveWord. */
{
  const t1 = liveWordTimings("Charged", 1);
  const t4 = liveWordTimings("Lightning", 4);
  check(t1.sweepMs === 7 * 30 + 180 && t1.pulses === 2 && liveWordTimings("Supercharged", 2).pulses === 2, "light runs 30 ms a letter plus 180 ms; two pulses at strength 1–2");
  check(t4.pulses === 3 && liveWordTimings("Overload", 3).pulses === 3 && t4.restMs === t4.sweepMs + 3 * 480, "three pulses at strength 3–4, then still");
  const word = renderToStaticMarkup(createElement(LiveWord, { text: "Lightning", strength: 4, crackle: true }));
  const visible = word.replace(/<span aria-hidden="true"[^>]*>[^<]*<\/span>/g, "").replace(/<svg[\s\S]*?<\/svg>/g, "").replace(/<[^>]+>/g, "");
  check(visible === "Lightning", `the word once for readers (${visible})`);
  check(/jz-liveword-light/.test(word) && /jz-liveword-pulse/.test(word) && /jz-liveword-crackle/.test(word) && /<polyline/.test(word), "the light, the pulses and the crackle on top, aria-hidden");
  const still = renderToStaticMarkup(createElement(LiveWord, { text: "Overload", strength: 3, play: false }));
  check(!/jz-liveword-light|jz-liveword-pulse|jz-liveword-crackle/.test(still), "play off: the word at rest, no copies");
  const src = read("src/design/components/LiveWord.tsx");
  check(/from "@\/lib\/feel\/crackle"/.test(src) && /crackleStrike\(/.test(src), "the crackle is lane C's crackle.ts (crackleStrike)");
  const css = read("src/design/components.css");
  check((css.match(/(?<!-webkit-)background-clip:\s*text/g) ?? []).length === 1 && /\.jz-liveword-light \{[^}]*background-clip: text/.test(css), "one gradient clipped to text in components.css: LiveWord's");
  check(/@media \(prefers-reduced-motion: reduce\)\s*\{\s*\.jz-liveword-light,\s*\.jz-liveword-pulse,\s*\.jz-liveword-crackle\s*\{\s*display: none;\s*animation: none;/.test(css), "reduced motion: no light, pulse or crackle");
  check(/\[data-battery-saver\] \.jz-liveword-crackle\s*\{\s*display: none;/.test(css), "Battery saver: no crackle");
  check(/hard rule 5[\s\S]{0,400}LiveWord|LiveWord[\s\S]{0,400}hard rule 5/.test(read("DESIGN.md")), "DESIGN.md names LiveWord as hard rule 5's one exception");
}

/* 4. StageBackdrop. */
{
  const tokens = read("src/design/tokens.css");
  const names = ["--jz-stage-top", "--jz-stage-bottom", "--jz-stage-spot", "--jz-stage-vignette", "--jz-stage-glow", "--jz-stage-band"];
  for (const n of names) check((tokens.match(new RegExp(`${n}:`, "g")) ?? []).length === 3, `${n} in the dark, light and game-screen blocks`);
  check(/--jz-stage-top: #0A1226;/.test(tokens) && /--jz-stage-bottom: #060A16;/.test(tokens) && /--jz-stage-top: #EEF1F8;/.test(tokens) && /--jz-stage-bottom: #E4E8F2;/.test(tokens), "the navy and its pale tones, as the spec");
  check(/--jz-stage-spot: #E2C07A;/.test(tokens) && /--jz-stage-spot: #C9A55A;/.test(tokens) && /--jz-stage-glow: 0\.24;/.test(tokens) && /--jz-stage-glow: 0\.3;/.test(tokens) && /--jz-stage-band: 0\.08;/.test(tokens) && /--jz-stage-band: 0\.1;/.test(tokens), "the spot, glow and band values, as the spec");
  const bd = read("src/design/backdrop.css");
  check(/--bd-spot-base: 0\.1;\s*--bd-spot-gain: 0\.22;/.test(bd) && /--bd-spot-base: 0\.18;\s*--bd-spot-gain: 0\.3;/.test(bd), "the spot's strength: dark 0.10 + 0.22 × warmth, light 0.18 + 0.30 × warmth");
  check(/radial-gradient\(ellipse 70% 52% at 50% 26%, var\(--bd-spot\), transparent 72%\), var\(--bd-base\)/.test(bd), "spotlight: one gold ellipse, 70 % × 52 % at 50 % / 26 %, over the base");
  check(/transition: --bd-warmth 450ms var\(--jz-ease\)/.test(bd), "warmth eases over 450 ms");
  check(/\[data-battery-saver\] \.jz-backdrop::before\s*\{\s*display: none;/.test(bd) && /\.jz-backdrop::before\s*\{[^}]*--jz-stage-vignette/.test(bd), "the vignette is layer 4 and Battery saver drops it");
  check(/\.jz-backdrop\[data-rated\]::after/.test(bd), "the rated edge is layer 5");
  const depth = /\.jz-backdrop\[data-mode="depth"\]\s*\{([^}]*)\}/.exec(bd)?.[1] ?? "";
  check(/--jz-white/.test(depth) && !/--jz-stage-spot|--jz-gold|--category/.test(depth), "depth: a soft white light, no colour of its own");
  check(!/#[0-9a-fA-F]{3,8}\b|rgb\(|hsl\(/.test(bd.replace(/\/\*[\s\S]*?\*\//g, "")), "backdrop.css uses tokens only");
  check(backdropWarmth(0.3, false) === 0.3 && backdropWarmth(0.3, true) === 0.25 && backdropWarmth(0.4, true) === 0.5 && backdropWarmth(2, false) === 1 && backdropWarmth(-1, true) === 0, "warmth 0–1, in quarters when stepped");
  const shell = read("src/components/duel/PhoneShell.tsx");
  check(/<StageBackdrop mode="spotlight" warmth=\{backdrop\} \/>/.test(shell) && /reveal && gameScreen \? <StageBackdrop mode="depth" \/>/.test(shell), "PhoneShell: the spotlight between rounds, the depth on a reveal");
  const route = read("src/routes/duel.$code.tsx");
  // The arc fits a room's folded reveal (room-16-check proves no scroll with 16 players at 375×667): only there, down to 88.
  const arcade = read("src/components/duel/ArcadeReveal.tsx");
  // Changed with Joe's approval, 4 Dec 2026 (stage 4.8: race lanes): rooms of RACE_LANES_FROM or more show the race
  // lanes, which scroll in their own box, so the arc keeps its full size there.
  // Changed with Joe's approval, 6 Dec 2026 (answer reveal PR 5): the band arc is `bandArc`, 200 px on a computer or tablet, `fullArc` on a phone.
  // Changed for Joe's review of #760 (18 Dec 2026, reveal option B): no arc to fit; the strip is one fixed row (44 px, 55 px on a
  // taller phone), so a room's folded reveal never grows with the score (room-16-check proves no scroll at 375×667).
  const stripCss = read("src/components/results/reveal-strip.css");
  check(!/<ArcMeter/.test(arcade) && /\.reveal-strip-row \{[^}]*height: 44px;/.test(stripCss) && /@media \(min-height: 721px\) and \(max-width: 600px\) \{\s*\.reveal-strip-row \{\s*height: 55px;/.test(stripCss), "the room's folded reveal has a fixed-height score row (44 px, 55 px on a taller phone), no arc to fit");
  check(/calc\(var\(--arc-size, 208px\) \* 0\.29\)/.test(read("src/components/results/results.css")), "the arcade number shrinks with a fitted arc, 60 px at the full one");
  // Changed with Joe's approval, 6 Dec 2026 (batch: stage 9's knocked-out screen takes the round results' 0.25).
  // Changed with Joe's approval, 24 Dec 2026 (rooms and lobby redraw): 3 to 4, the lobby stands on the results slate too.
  // Changed with Joe's approval, 2 Jan 2027: 0.25 is 3 to 4, the room's new bans and picks screen (PR 1102).
  check((route.match(/backdrop=\{0\.25\}/g) ?? []).length === 4 && (route.match(/<PhoneShell skin="room" results/g) ?? []).length === 4, "round results and the knocked-out screen at warmth 0.25, standings and both finishes on the results slate");
}

/* 5. The arc's colour by score, and the words under 150. */
{
  const want: Array<[number, number]> = [[0, 1], [1, 1], [50, 1], [51, 2], [100, 2], [101, 3], [149, 3], [150, 4], [174, 4], [175, 5], [199, 5], [200, 5], [214, 5]];
  for (const [score, step] of want) check(arcStepFor(score) === step, `arc step at ${score} is ${step} (got ${arcStepFor(score)})`);
  check(arcStepFor(null) === 1 && arcStepFor(Number.NaN) === 1, "a missing score draws red (the lowest step)");
  check(arcStepFor(STAR_SCORE) === 5 && arcStepFor(STAR_SCORE - 1) === 4, "gold starts exactly at the star, so a gold arc always means a star");
  check(TIERS[0].at === 150 && arcStepFor(TIERS[0].at) === 4 && arcStepFor(TIERS[0].at - 1) === 3, "green starts at the first tier (150)");
  check(arcColourAt(30) === "var(--jz-arc-1)" && arcColourAt(80) === "var(--jz-arc-2)" && arcColourAt(130) === "var(--jz-arc-3)" && arcColourAt(160) === "var(--jz-arc-4)" && arcColourAt(190) === "var(--jz-arc-5)", "each step draws its own token");
  check(arcBlend(1, 2, 0) === "var(--jz-arc-1)" && arcBlend(1, 2, 1) === "var(--jz-arc-2)" && arcBlend(1, 2, 2) === "var(--jz-arc-2)", "a blend starts on one step's colour and rests on the next");
  check(arcBlend(3, 4, 0.5) === "color-mix(in srgb, var(--jz-arc-4) 50%, var(--jz-arc-3))", "mid-blend is one mixed colour (never stripes)");
  check(ARC_BLEND_MS === 120, "the blend between steps takes 120 ms");
  const tokens = read("src/design/tokens.css");
  const rootBlock = tokens.slice(tokens.indexOf(":root {"), tokens.indexOf(':root[data-theme="light"] {'));
  check(/--jz-arc-1: #FF7A70;/.test(rootBlock) && /--jz-arc-2: #FF9A3D;/.test(rootBlock) && /--jz-arc-3: #FFDF4D;/.test(rootBlock) && /--jz-arc-4: #46E38A;/.test(rootBlock), "red, orange, yellow and green tokens, as approved");
  check(/--jz-arc-5: var\(--jz-gold\);/.test(rootBlock), "gold is --jz-gold itself");
  check(/--jz-arc-edge: rgb\(6 8 15 \/ 0\.7\);/.test(rootBlock), "the thin dark edge under the arc");
  check(!/--jz-arc-/.test(tokens.slice(tokens.indexOf(':root[data-theme="light"] {'))), "the light theme leaves the arc colours alone (reveals stay dark)");
  // The words: Warming up 0–100, Nearly there 101–149, then the tier (where the colour turns yellow, then green).
  check(RESULT_LOW_WORDS.join() === "Warming up,Nearly there", "the two low words, lowest first");
  check(NEARLY_THERE_FROM === 101 && LOW_WORDS_UNDER === 150, "the words change at 101 and give way to the tier at 150");
  check(lowWordFor(0) === "Warming up" && lowWordFor(100) === "Warming up" && lowWordFor(101) === "Nearly there" && lowWordFor(149) === "Nearly there" && lowWordFor(150) === null && lowWordFor(null) === "Warming up", "the low word by score");
  check(arcStepFor(NEARLY_THERE_FROM) === 3 && arcStepFor(NEARLY_THERE_FROM - 1) === 2, "the word changes where the colour does");
  check(RESULT_TIER_WORDS.join() === "Charged,Supercharged,Overload,Lightning", "the tier words unchanged");
  const lowSrc = read("src/lib/results/arcColour.ts").replace(/\/\*[\s\S]*?\*\//g, "");
  check(!/"Warming up"|"Nearly there"/.test(lowSrc), "the low words are typed only in src/lib/words/tiers.ts");
  const design = read("DESIGN.md");
  check(/The second named exception: the reveal arc's glow/.test(design) && /`--jz-arc-1`…`--jz-arc-5`/.test(design), "DESIGN.md names the arc's glow beside LiveWord");
}

/* 6. The score band's fit rule (answer reveal redesign, 4 Dec 2026): never taller than main's rows were for the same
   reveal (main a76405ca's measured heights), the largest arc within that, the arc always drawn. */
{
  const rows = (short: boolean, more: Partial<Parameters<typeof bandBudget>[0]> = {}) => ({ short, mark: true, hero: false, scoreLine: false, best: false, payoff: false, nearMiss: false, ...more });
  // Main's score slot as answer-board-size-check's harness draws it: 130 / 142 with the Captain's strip, 56 / 68 without.
  check(bandBudget(rows(true, { hero: true })) === 130 && bandBudget(rows(false, { hero: true })) === 142, "with the Captain's strip the budget is main's 130 / 142 px");
  check(bandBudget(rows(true)) === 56 && bandBudget(rows(false)) === 68, "a low score's budget is main's verdict card, 56 / 68 px");
  check(bandBudget(rows(false, { mark: false })) === 64 && bandBudget(rows(true, { mark: false })) === 56, "without main's verdict mark (finish-only games) a taller phone's card was 64 px");
  check(bandBudget(rows(false, { scoreLine: true, best: true, payoff: true })) === 68 + 31 + 28 + 42 && bandBudget(rows(true, { payoff: true })) === 56, "each of main's rows adds its height and gap (short phones' stars sat in the lines)");
  check(bandArcFor(130, true).mode === "full" && bandArcFor(130, true).size === BAND_ARC_SHORT && bandArcFor(142, false).size === BAND_ARC_TALL, "the full arc where main's strip and card were");
  check(bandArcFor(95, false).mode === "compact" && bandArcFor(95, false).size === BAND_ARC_COMPACT, "the compact arc where only it fits");
  let fits = true;
  let some = true;
  for (let budget = 40; budget <= 260; budget++)
    for (const short of [true, false]) {
      const a = bandArcFor(budget, short);
      if (bandArcGeometry(a.size).height > budget && a.size > 56) fits = false;
      if (!(a.size >= 56)) some = false;
      if ((a.mode === "slim") !== bandArcSlim(a.size)) fits = false;
    }
  check(fits, "every arc chosen is no taller than its budget (from 56 px up), and only the slim one is slim");
  check(some, "an arc is always drawn");
  check(bandArcGeometry(BAND_ARC_SHORT).height === 124 && bandArcGeometry(BAND_ARC_TALL).height === 136 && bandArcGeometry(BAND_ARC_COMPACT).height === 92, "the band arcs' heights (124, 136, 92)");
  check(bandStepDown("full") === "compact" && bandStepDown("compact") === "slim" && bandStepDown("slim") === "slim", "a band whose words run past the budget steps down, ending slim");
  const slim = renderToStaticMarkup(createElement(ArcMeter, { band: true, size: 64, score: 92, best: 120, stars: true, colour: arcColourAt(92) }));
  check(/data-slim=""/.test(slim) && !/data-arc-mark|data-arc-best|data-arc-star/.test(slim), "the slim arc draws no marks, best or stars");
  const full = renderToStaticMarkup(createElement(ArcMeter, { band: true, size: BAND_ARC_SHORT, score: 176, stars: true, colour: arcColourAt(176) }));
  check(/--arc-colour:var\(--jz-arc-5\)/.test(full) && /data-arc-step="5"/.test(full) && /arc-meter-edge/.test(full) && /<feDropShadow[^>]*stdDeviation="3\.5"/.test(full), "the full arc: the score's colour, the dark edge, the 7 px glow at gold");
  const room = renderToStaticMarkup(createElement(ArcMeter, { band: true, size: BAND_ARC_SHORT, score: 130, colour: arcColourAt(130) }));
  check(/stdDeviation="2\.5"/.test(room) && !/data-arc-star/.test(room) && !/data-arc-mark="200"/.test(room) && /data-arc-mark="175"/.test(room), "below gold the 5 px glow; in a room no ★, plain marks to 190");
}

/* 7. The arcade reveal's score band (answer reveal PR 3, 4 Dec 2026): the band arc in the score's colour (blending as
   the sequence charges), the headline and lines beside it, the Captain's lane out of its flow. */
{
  const arcade = read("src/components/duel/ArcadeReveal.tsx");
  // Changed for Joe's review of #760 (18 Dec 2026, reveal option B): the strip counts up with the sequence, then rests on the stored score.
  check(/<ScoreStrip\s+data-reveal-band="arcade"/.test(arcade) && /shown=\{seq\.plan \? \(seq\.value \?\? 0\) : countUp\}/.test(arcade), "the arcade reveal's strip counts up with the sequence, then rests on the stored score");
  check(/useArcColour\(seq\.plan \? seq\.value : myScore, myScore, !!seq\.plan && !seq\.done, seq\.t\)/.test(arcade), "the arc's colour follows the charge, then rests on the stored score's");
  // Changed with Joe's request, 5 Dec 2026 (#626, the tier word's reel): the headline is one TierReel carrying both words.
  // Changed for Joe's review of #760 (18 Dec 2026, reveal option B): the tier word and the one line sit in the strip; practice's
  // best (or "New best", "Star earned", "First go") is the head's note, which the arcade reveal is handed as its header.
  check(/<ScoreStrip[\s\S]*?word=\{[\s\S]*?<TierReel[\s\S]*?data-reveal-word=\{settledTier \? "tier" : "low"\}[\s\S]*?data-reveal-tier=\{seqTier \? "" : undefined\}[\s\S]*?line=\{[\s\S]*?stripLine/.test(arcade) && /data-reveal-best=""/.test(read("src/components/duel/AnswerReveal.tsx")) && /header=\{head\}/.test(read("src/components/duel/AnswerReveal.tsx")), "the tier word and the line sit in the strip; practice's best is in the head the arcade reveal is given");
  check(!/ARC_FULL_PRACTICE|ARC_FULL_ROOM/.test(arcade) && /const fullArc = shortPhone \? BAND_ARC_SHORT : BAND_ARC_TALL;/.test(arcade), "the full arc is the band's (150 / 164)");
  check(SHORT_QUERY_LIB === /export const SHORT_REVEAL_QUERY = "([^"]+)";/.exec(read("src/components/duel/AnswerReveal.tsx"))?.[1], "the short-phone query is the same for both reveals");
  const css = read("src/polish-layout/reveal-screen.css");
  check(/\.reveal-band-hero \{\s*position: absolute;/.test(css), "the Captain's lane is out of the band's flow");
  check(!/\.race-name \{[^}]*text-overflow: ellipsis/.test(read("src/components/results/raceLanes.css")) && !/truncate rounded-full px-1\.5/.test(read("src/components/duel/ArcadeScoreChart.tsx")), "no player name in the room view ends in an ellipsis");
}

/* 8. #626 review (5 Dec 2026, Joe): the tier word in gold (the palest gold token that reads at 4.5:1 on every reveal
   gradient), no "Core" on the folded bar (the game's own part name), and the room chart taking the spare height. */
{
  const css = read("src/polish-layout/reveal-screen.css");
  check(/\.reveal-band-tier \{\s*color: var\(--jz-metal-gold-4\);/.test(css), "the tier word is --jz-metal-gold-4");
  const tokens = read("src/design/tokens.css");
  const gold4 = /--jz-metal-gold-4: (#[0-9A-Fa-f]{6});/.exec(tokens)?.[1] ?? "";
  const lum = (h: string) => {
    const c = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
    return 0.2126 * c[0]! + 0.7152 * c[1]! + 0.0722 * c[2]!;
  };
  const palette = read("src/lib/duel/revealPalette.data.ts");
  const stops = [...palette.matchAll(/"(#[0-9A-Fa-f]{6})"/g)].map((m) => m[1]!);
  const worst = Math.min(...stops.map((st) => (lum(gold4) + 0.05) / (lum(st) + 0.05)));
  check(stops.length > 100 && worst >= 4.5, `the gold tier word reads at 4.5:1 or more on every reveal stop (worst ${worst.toFixed(2)})`);
  // Measured on the pixels behind the word with the spotlight (46 arcade games at 390x844 and 1920x1080): the lightest
  // was luminance 0.0917, which this gold clears at 5.2:1.
  check((lum(gold4) + 0.05) / (0.0917 + 0.05) >= 4.5, "the gold tier word clears the lightest measured background");
  const fixture = { axis: { value: 112, max: 150, label: "Core" }, lines: ["Core 112 / 150", "Ice 8 / 10"], tiles: [] } as never;
  const lines = revealShown(fixture, 176, "Holes").lines;
  check(lines[0] === "Holes 112 / 150" && lines[1] === "Ice 8 / 10", "a stored line led by Core reads with the game's first part name");
  check(revealShown(fixture, 176).lines[0] === "Score 112 / 150", "with no part name, Score");
  const shownSummary = summaryText(revealSummary(lines, 176)!.summary);
  check(SCORE_JARGON.every((re) => !re.test(shownSummary)), `the folded bar has no jargon ("${shownSummary}")`);
  const std = revealShown({ lines: ["Core: 27 stars → 110 of 140", "Bonus: 3 → 30 of 60", "Total → 140"], tiles: [] } as never, 140, "Stars").lines;
  const stdSummary = summaryText(revealSummary(std, 140)!.summary);
  check(SCORE_JARGON.every((re) => !re.test(stdSummary)) && /stars 110/.test(stdSummary), `a standard line led by Core folds to its part name ("${stdSummary}")`);
  check(laneHeight(4, LANES_FILL_BLOCK, LANE_FILL_MAX) === LANE_FILL_MAX && laneHeight(6, LANES_FILL_BLOCK, LANE_FILL_MAX) === Math.floor((LANES_FILL_BLOCK - LANE_TOP) / 6) && laneHeight(4, 500) === LANE_MAX, "the reveal's lanes fill up to 360 px; elsewhere they keep LANE_MAX");
  check(/best=\{roomBest\}\s*fill\s/.test(read("src/components/duel/ArcadeReveal.tsx")), "the arcade reveal's race lanes take the spare height");
  // #626 follow-up (5 Dec 2026, Joe: the names read ~11 px): a tall lane's name takes the largest size that fits, from
  // 17 px, on one line or two inside the lane, in a wider column; the other lanes keep FitText and their column.
  const lanesSrc = read("src/components/results/RaceLanes.tsx");
  check(LANE_NAME_SIZES[0] === 17 && LANE_NAME_SIZES[LANE_NAME_SIZES.length - 1] === 10 && laneFillNameWidth(6) > laneNameWidth(6) && laneFillNameWidth(9) === laneNameWidth(9), "tall lanes' names: 17 px down to 10, a wider column below 9 players");
  check(/\{fill \? <LaneName text=\{l\.isMe \? "You" : l\.name\} laneH=\{lh\} \/> : <FitText min=\{10\} className="race-name">/.test(lanesSrc) && /const nameW = fill \? laneFillNameWidth\(n\) : laneNameWidth\(n\);/.test(lanesSrc), "the reveal's lanes fit each name to its lane; elsewhere unchanged");
}

/* 9. Joe's room reveal flow (5 Dec 2026): your score first, then the room's race lanes, inside the reveal's own time. */
{
  const arcade = read("src/components/duel/ArcadeReveal.tsx");
  const puzzle = read("src/components/duel/AnswerReveal.tsx");
  check(ROOM_SLIDE_AFTER_LAND_MS === 3000, "the room view comes 3 s after the score lands");
  check(/const \[view, setViewState\] = useState\("run"\);/.test(arcade) && /useAutoRoomView\(autoRoom, seq\.plan \? Math\.round\(seq\.plan\.land\) : 0,/.test(arcade) && /const autoRoom = !practice && players\.length >= 2;/.test(arcade), "a room's arcade reveal opens on Your run and slides to Room after the landing (never in practice)");
  check(/const setView = \(id: string\) => \{\s*auto\.stop\(\);/.test(arcade) && /onView=\{setView\}/.test(arcade), "a tap on the arcade switch stops the auto-slide");
  check(/key=\{roomSeen \? "seen" : "waiting"\}\s*animate=\{roomSeen\}/.test(arcade), "the lanes run in when Room first shows, so their run-in is seen");
  check(/useAutoRoomView\(lanesOn, autoLand,/.test(puzzle) && /const setRoomView = \(next: \(v: boolean\) => boolean\) => \{\s*autoRoomView\.stop\(\);/.test(puzzle) && /setAutoLand\(Math\.round\(sequencePlan\(myScore, "puzzle"\)\.land\)\)/.test(puzzle), "a room's puzzle reveal brings the lanes in after the landing; a tap on Who's ahead stops it");
  const played: { frames: Keyframe[]; opts: KeyframeAnimationOptions }[] = [];
  const el = { animate: (frames: Keyframe[], opts: KeyframeAnimationOptions) => { played.push({ frames, opts }); } } as unknown as Element;
  const g = globalThis as unknown as { window?: unknown };
  const had = g.window;
  for (const reduce of [false, true]) {
    g.window = { matchMedia: () => ({ matches: reduce }) };
    slideInRoom(el);
  }
  g.window = had;
  const [full, calm] = played;
  check(!!full && JSON.stringify(full.frames[0]).includes(`translateX(${ROOM_SLIDE_PX}px)`) && full.frames[1]!.opacity === 1, "the room view slides in from the right as it fades up");
  check(!!calm && calm.frames.every((f) => !("transform" in f)) && calm.frames[0]!.opacity === 0 && calm.frames[1]!.opacity === 1, "reduced motion: a fade, no slide");
}

/* 10. The longer room reveal and the slow count (Joe, 5 Dec 2026: neither view should feel quick). "Your run" holds
   3 s after the landing, then Room has at least 5 s; the lanes count over 3.5 s and end with at least 1.5 s left. */
{
  check(ROOM_REVEAL_ARCADE_MS === 10_500 && ROOM_REVEAL_PUZZLE_MS === 9_000, "room reveals: arcade 10.5 s, every other game 9 s");
  const arcadeTypes = typesInCategory("arcade");
  const puzzleTypes = (["word", "number", "speed", "attention", "pattern", "logic"] as const).flatMap((c) => typesInCategory(c));
  check(arcadeTypes.every((t) => roomRevealMs({ type: t } as never) === ROOM_REVEAL_ARCADE_MS) && puzzleTypes.every((t) => roomRevealMs({ type: t } as never) === ROOM_REVEAL_PUZZLE_MS), "every active game takes its room reveal length");
  // The latest landing on each surface (a 200), then 3 s of Your run, then Room.
  const arcadeRoom = ROOM_REVEAL_ARCADE_MS - (sequencePlan(200, "arcade").land + ROOM_SLIDE_AFTER_LAND_MS);
  const puzzleRoom = ROOM_REVEAL_PUZZLE_MS - (Math.max(...[0, 120, 160, 200].map((v) => sequencePlan(v, "puzzle").land)) + ROOM_SLIDE_AFTER_LAND_MS);
  check(arcadeRoom >= 5_000 && puzzleRoom >= 5_000, `Room has at least 5 s after the slide (arcade ${arcadeRoom} ms, puzzle ${puzzleRoom} ms at the latest landing)`);
  check(Math.min(arcadeRoom, puzzleRoom) - LANE_COUNT_MS >= 1_500, "the lanes' count ends with at least 1.5 s of Room left");
  const server = read("src/lib/duel/duel.functions.ts");
  const phone = read("src/routes/duel.$code.tsx");
  // Changed with Joe's approval, 25 Dec 2026 (the signed room moments): both move on after "Round over" and the reveal's own length, one function.
  check(/if \(room\.phase === "reveal"\) \{[\s\S]{0,200}elapsed >= revealPhaseMs\(room, puzzle\)/.test(server) && /else if \(phase === "reveal"\) due = elapsed >= revealPhaseMs\(duel, puzzle\);/.test(phone) && /revealMs=\{roomRevealMs\(/.test(phone) && /export function revealPhaseMs\([^)]*\): number \{\s*return handMs\(room\) \+ roomRevealMs\(puzzle\);/.test(read("src/lib/duel/momentTimings.ts")), "the server and the room's phone move on, and count down, on the same room reveal length");
  check(/puzzleRevealMs\(step\.puzzle\)/.test(read("src/components/async/AsyncRun.tsx")) && /puzzleRevealMs\(puzzle\)/.test(read("src/lib/round/window.ts")) && puzzleRevealMs({ type: "sudoku" } as never) === 8_000 && puzzleRevealMs({ type: "chain" } as never) === 5_000, "the Daily, challenges and async rooms keep their reveal lengths");
  check(/const revealLength = revealMs \?\? puzzleRevealMs\(puzzle\);/.test(read("src/components/duel/AnswerReveal.tsx")), "the reveal's countdown and its beat's time check read the length it is given");
  // The slow count: one eased front; the leader lands last, everyone else on the way; the order in doubt until late.
  check(laneFront(0) === 0 && laneFront(1) === 1 && laneFront(0.25) < 0.25 && laneFront(0.75) > 0.75, "the front starts slowly and slows again near the end");
  check(laneLandShare(0.9, 0.9) > 0.999 && laneLandShare(0.6, 0.9) < laneLandShare(0.8, 0.9) && laneLandShare(0.8, 0.9) < 1, "lower dots land first, the leader last, at the end of the count");
  check(laneDotAt(0.9, 0.9, 0.5) === laneDotAt(0.85, 0.9, 0.5) && laneDotAt(0.4, 0.9, 1) === 0.4, "half way the leading pack still rides together; each dot ends at its own place");
  const lanes = read("src/components/results/RaceLanes.tsx");
  check(/duration: LANE_COUNT_MS, easing: "linear", fill: "backwards"/.test(lanes) && /prefersReducedMotion\(\)/.test(lanes), "the dots count over LANE_COUNT_MS; under reduced motion they appear in place");
}

// The tier word's reel (Joe, 5 Dec 2026): the words in turn from the existing lists, each tick as the arc crosses its
// mark on the one timeline, landing on the settled word with the count, a bigger landing the higher the tier.
{
  const words = REEL_STOPS.map((x) => x.word);
  check(JSON.stringify(words) === JSON.stringify([...RESULT_LOW_WORDS, ...RESULT_TIER_WORDS]), "the reel's words are the low words then the tiers, from the word lists");
  check(REEL_STOPS[1]!.at === NEARLY_THERE_FROM && REEL_STOPS.slice(2).every((x, i) => x.at === TIERS[i]!.at && x.tier === TIERS[i]), "each word's mark is the existing one (101, then 150, 175, 190, 200)");
  let same = true;
  for (let sc = 0; sc <= 200; sc++) if (reelWordFor(sc) !== settledWordFor(sc)) same = false;
  check(same, "the reel lands on the settled headline for every score 0–200");
  check(reelLongestWord() === "Supercharged" || reelLongestWord().length >= Math.max(...words.map((w) => w.length)), "the box is sized for the longest word");
  // Every tick lands as the arc crosses its mark, on both surfaces' timelines; the last tick is the landing's word.
  let inStep = true;
  let lands = true;
  for (const surface of ["arcade", "puzzle"] as const)
    for (const sc of [0, 60, 101, 120, 149, 150, 176, 190, 196, 200]) {
      const plan = sequencePlan(sc, surface);
      let prev = 0;
      for (let t = 0; t <= plan.land + 40; t += 2) {
        const i = reelIndexFor(valueAt(plan, t));
        if (i < prev) inStep = false;
        if (i > prev && valueAt(plan, t) < REEL_STOPS[i]!.at) inStep = false;
        prev = i;
      }
      if (REEL_STOPS[reelIndexFor(valueAt(plan, plan.land))]!.word !== reelWordFor(sc)) lands = false;
      // A tier word ticks in no later than the tier's own arrival on the timeline (its hold keeps it there).
      for (const a of plan.tiers) if (reelIndexFor(valueAt(plan, a.at + 1)) < REEL_STOPS.findIndex((x) => x.tier === a.tier)) inStep = false;
    }
  check(inStep, "the reel only rolls up, each word as the value reaches its mark (tiers at their arrival)");
  check(lands, "the reel stops on the player's word as the count lands");
  // The landing grows with the tier; Lightning the strongest, with the edge flash.
  const ls = [60, 120, 150, 176, 190, 200].map((sc) => reelLandingFor(sc));
  let grows = true;
  for (let k = 3; k < ls.length; k++) if (!(ls[k]!.glowPx > ls[k - 1]!.glowPx && ls[k]!.pop > ls[k - 1]!.pop && ls[k]!.beats >= ls[k - 1]!.beats)) grows = false;
  check(grows && ls[0]!.pop === 1 && ls[2]!.pop > 1, "the landing grows with the tier (glow, pop, beats)");
  check(ls.filter((l) => l.edgeFlash).length === 1 && ls[5]!.edgeFlash, "only Lightning's landing takes the edge flash");
  check(reelLandingMs(200) <= 3 * 480 && reelLandingMs(60) === 2 * 480, "the pulse is a few beats, then rests");
  // The beat keeps its length: the reel shows from the first frame and fades as the tier word did before.
  check(beatReelOpacityAt(0) === 1 && beatReelOpacityAt(BEAT.tierAtMs) === 1 && beatReelOpacityAt(BEAT.tierFadeFromMs + BEAT.tierFadeMs) === 0 && BEAT.endMs === 1050, "the puzzle beat's reel fades before the glide; the beat is no longer");
  // Markup: landed, the word alone (its text the word); rolling, the landed word holds the box and the strip rolls.
  const landed = renderToStaticMarkup(createElement(TierReel, { score: 196, rolling: false, pulse: true }));
  check(/data-tier-reel="landed"/.test(landed) && /data-reel-pulse=""/.test(landed) && /class="feel-callout-host jz-reel-word" data-level="3"[^>]*><span class="feel-callout-word" data-text="Overload">Overload/.test(landed) && !/Warming up/.test(landed), "landed: Overload is the game's own callout word at level 3, alone");
  const lowLanded = renderToStaticMarkup(createElement(TierReel, { score: 92, rolling: false, pulse: true }));
  check(/<span class="jz-reel-word">Warming up<\/span><\/p>$/.test(lowLanded) && !/feel-callout/.test(lowLanded), "a low word has no in-game look: plain, pulsing in its arc colour");
  // The in-game look is the game's own piece (Joe, 5 Dec 2026: never a second copy): the callout in game and the reveal's
  // tier word both draw CalloutWord, nothing else draws the callout word's class, and every level rule in feel.css also
  // matches the reveal's host, so they can never drift apart.
  const game = read("src/components/fx/ComboCharge.tsx");
  const reel = read("src/components/results/TierReel.tsx");
  check(/<CalloutWord word=\{burst\?\.word/.test(game) && /<CalloutWord word=\{stop\.word\} level=\{level\}/.test(reel), "the game's callout and the reveal's tier word draw the same CalloutWord");
  const drawers = ["src/components/fx/ComboCharge.tsx", "src/components/results/TierReel.tsx", "src/components/duel/AnswerReveal.tsx", "src/components/duel/ArcadeReveal.tsx", "src/components/results/OpeningBeat.tsx"].filter((f) => /className="feel-callout-word"/.test(read(f)));
  check(drawers.length === 0 && /className="feel-callout-word"/.test(read("src/components/fx/CalloutWord.tsx")), "only CalloutWord draws the callout word (no lookalike)");
  const feel = read("src/lib/feel/feel.css");
  const gameSels = [...feel.matchAll(/\.feel-callout\[data-level="(\d)"\] \.feel-callout-word(::after)?/g)].map((m) => `${m[1]}${m[2] ?? ""}`);
  const hostSels = [...feel.matchAll(/\.feel-callout-host\[data-level="(\d)"\] \.feel-callout-word(::after)?/g)].map((m) => `${m[1]}${m[2] ?? ""}`);
  check(gameSels.length >= 9 && JSON.stringify(gameSels) === JSON.stringify(hostSels) && /\.feel-callout-host::before,\s*\.feel-callout::before \{/.test(feel), "every level rule (and the dark band) matches the reveal's host, the same rules as in game");
  check(REEL_STOPS.slice(2).every((x, i) => reelLevelFor(x) === i + 1) && reelLevelFor(REEL_STOPS[0]!) === 0, "each tier wears its in-game level (Charged 1 … Lightning 4)");
  const rmLanded = renderToStaticMarkup(createElement(TierReel, { score: 200, rolling: false }));
  check(!/feel-callout-flash|feel-callout-crackle|feel-callout-flames/.test(rmLanded) && /data-level="4"/.test(rmLanded), "no reel (reduced motion, Battery saver, automation): the level's colours only, as in game");
  const still = renderToStaticMarkup(createElement(TierReel, { score: 196, rolling: false }));
  check(!/data-reel-pulse/.test(still), "no reel, no pulse (reduced motion, Battery saver, automation, reopened)");
  const rolling = renderToStaticMarkup(createElement(TierReel, { score: 200, value: 160, rolling: true }));
  check(/data-tier-reel="rolling"/.test(rolling) && /data-reel-index="2"/.test(rolling) && /jz-reel-hold[^>]*>Lightning</.test(rolling) && /sr-only">Lightning</.test(rolling), "rolling: at 160 the reel shows Charged; Lightning holds the box and is read out");
  const css = readFileSync("src/components/results/results.css", "utf8");
  check(/\.jz-reel \{[^}]*white-space: nowrap/.test(css) && !/\.jz-reel[^{]*\{[^}]*text-overflow/.test(css), "one line, never cut with …");
  check(/function TierReel[\s\S]*REEL_MIN_PX = 10|REEL_MIN_PX = 10/.test(readFileSync("src/components/results/TierReel.tsx", "utf8")), "never under 10 px");
  check(REEL_TICK_SLOT in SOUND_MANIFEST && (SOUND_MANIFEST as Record<string, { url: string | null }>)[REEL_TICK_SLOT]!.url === "/sounds/shared.tier.reel.mp3", "the reel's tick plays the file Joe picked (26 Dec 2026)");
}

if (failures.length) {
  for (const f of failures) console.log(`FAIL ${f}`);
  console.log(`FAIL results-meter-check: ${failures.length} of ${passes + failures.length} checks failed`);
  process.exit(1);
}
console.log(`PASS results-meter-check: ${passes} checks — the reveal meter, LiveWord, StageBackdrop and the arc's colours`);
