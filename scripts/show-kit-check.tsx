/**
 * show-kit-check (stage 8 PR 1, 1 Dec 2026; display only, no browser, ~1 s). Fails unless:
 *  1. the timings table (src/lib/fx/showTimings.ts) gives Joe's approved lengths for the winner reveal, names last and
 *     with no stakes step (30 Nov 2026): 2 players 6.3 s (close finish 7.3 s), 3 8.2 s (9.2), 6 9.55 s (10.55), 16 10.0 s
 *     (11.0); every step in order; the winner's name before 2nd's; rooms of two with no rows, podium step or 3rd, rooms
 *     of three with no rows; the versus screen's fade ending exactly at DUEL_START_MS (unchanged, 6.0 s); arrivals that
 *     settle 2 px; the close finish on the voice line's rule (1–5 apart, never level);
 *  2. nothing reads winnerRevealMs yet (PR 3 wires it): the server and the room still end the reveal on WINNER_REVEAL_MS;
 *  3. the kit draws: GoldRule a decorative hairline; CardArc stage 1's Arc, unchanged, struck once; CardSlot carrying
 *     its child, its arrival on the slot (never the card's insides), a blank slot with no name, avatar or colour and a
 *     label for screen readers (stage 6's MiniPlayerCard and its blank state), a card landing on a blank of exactly
 *     its size with the blank kept underneath, and no arrival or landing at rest;
 *  4. show.css: every keyframe ends visible, each animated rule has a reduced-motion fade, the arrival carries 2 px past
 *     and comes back (no bounce: one overshoot), colours only through tokens;
 *  5. every tier word lives in src/lib/words/tiers.ts with today's values, and lane C's combo milestones and W3a's rating
 *     tiers read them from there (no word typed twice).
 *
 *   bun scripts/show-kit-check.tsx
 */
import { readFileSync } from "node:fs";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";

import {
  CLOSE_FINISH_POINTS,
  LINEUP,
  SCENE,
  SHOW_SETTLE_PX,
  VERSUS,
  VERSUS_ENDS_AT,
  VERSUS_PHASE_MS,
  closeFinish,
  scenePlan,
  winnerRevealMs,
} from "../src/lib/fx/showTimings";
import { CardArc, CardSlot, GoldRule } from "../src/components/moments/show";
import { COMBO_WORDS, RATING_TIER_WORDS, RESULT_TIER_WORDS } from "../src/lib/words/tiers";
import { COMBO_MILESTONES } from "../src/lib/feel/milestones";
import { TIER_DEFS, TIER_NAME } from "../src/lib/rated/tiers";

const failures: string[] = [];
let passes = 0;
const check = (ok: boolean, message: string) => (ok ? passes++ : failures.push(message));
const read = (p: string) => readFileSync(p, "utf8");

/* 1. The timings. */
const approved: [number, boolean, number][] = [
  [2, false, 6300], [2, true, 7300],
  [3, false, 8200], [3, true, 9200],
  [6, false, 9550], [6, true, 10550],
  [16, false, 10000], [16, true, 11000],
];
for (const [n, close, ms] of approved) check(winnerRevealMs(n, close) === ms, `${n} players${close ? ", close finish" : ""}: ${ms} ms, got ${winnerRevealMs(n, close)}`);
for (let n = 2; n <= 16; n++) {
  for (const close of [false, true]) {
    const p = scenePlan(n, close);
    const order = [p.rows, p.podiums, p.third, p.count, p.secondStop, p.goldStop, p.winnerName, p.secondName, p.end];
    check(order.every((v, i) => i === 0 || v >= order[i - 1]!), `${n} players${close ? " close" : ""}: steps in order`);
    check(p.rows === 0, `${n} players: opens straight on its first step (no stakes step)`);
    check(p.winnerName < p.secondName && p.goldStop - p.secondStop === SCENE.goldBeatMs && p.winnerName - p.goldStop === SCENE.silenceMs, `${n} players: silver stops, gold a beat later, silence, the winner's name before 2nd's`);
    check(p.secondStop - p.count === (close ? SCENE.closeCountMs : SCENE.countMs), `${n} players: the blank count ${close ? "slowed for a close finish" : "at its pace"}`);
    if (n === 2) check(p.two && p.count === 0 && p.podiums === 0 && p.third === 0 && p.rowSteps === 0, "two players: straight to the blank cards");
    if (n === 3) check(!p.two && p.rowSteps === 0 && p.podiums === 0 && p.count === SCENE.podiumsMs + SCENE.thirdMs, "three players: opens on the podiums rising");
    if (n >= 4) check(p.rowSteps === Math.min(n - 3, SCENE.maxRowSteps) && p.podiums === p.rowSteps * SCENE.rowMs, `${n} players: last place up to 4th first (${Math.min(n - 3, 4)} steps)`);
  }
}
check(scenePlan(1, false).players === 2 && scenePlan(40, false).players === 16, "the plan clamps to 2–16 players");
check(VERSUS_ENDS_AT === VERSUS_PHASE_MS && VERSUS_PHASE_MS === 6000, "the versus screen fades out exactly as Prepare to Duel's 6.0 s phase ends (unchanged)");
check(VERSUS.cardsAt < VERSUS.ruleAt && VERSUS.ruleAt < VERSUS.arcAt && VERSUS.arcAt + VERSUS.arcMs === VERSUS.vsAt && VERSUS.linesAt[0] < VERSUS.countdownAt, "versus: cards meet, then the rule, the arc strikes, VS lands, then the lines");
check(LINEUP.gapMs === 80 && LINEUP.cardsAt > LINEUP.ruleAt, "lineup: the rule, then a card every 80 ms");
check(SHOW_SETTLE_PX === 2, "arrivals settle 2 px");
check(CLOSE_FINISH_POINTS === 5 && closeFinish([1041, 1038]) && closeFinish([1041, 1036]) && !closeFinish([1041, 1035]) && !closeFinish([900, 900]) && !closeFinish([963]), "a close finish: the top two 1–5 apart, never level (the photo-finish voice line's rule)");

/* 2. Not wired yet. */
{
  const files = ["src/lib/duel/duel.functions.ts", "src/routes/duel.$code.tsx", "src/lib/fx/roomMoments.ts", "src/components/duel/WinnerReveal.tsx"];
  check(files.every((f) => !read(f).includes("winnerRevealMs")), "nothing reads winnerRevealMs yet (PR 3 switches the server and the room to it)");
  check(/WINNER_REVEAL_MS = 6_300;/.test(read("src/lib/duel/startPresentation.ts")), "the server's winner reveal is still 6.3 s in PR 1");
}

/* 3. The kit draws. */
{
  const rule = renderToStaticMarkup(createElement(GoldRule, { delayMs: 760 }));
  check(/aria-hidden="true"/.test(rule) && /data-play=""/.test(rule) && /--show-delay:760ms/.test(rule), "GoldRule: decorative, playing after its delay");
  check(!/data-play/.test(renderToStaticMarkup(createElement(GoldRule, { play: false }))), "GoldRule at rest: no arrival");
  const arc = renderToStaticMarkup(createElement(CardArc, { from: { x: 10, y: 10 }, to: { x: 10, y: 90 }, width: 100, height: 100, delayMs: 1080 }));
  check(/class="jz-motif jz-arc"/.test(arc) && /--show-delay:1080ms/.test(arc) && /--show-dim-at:2400ms/.test(arc), "CardArc: stage 1's Arc, struck at its delay, dimming 1.32 s later");
  const sam = { kind: "card", name: "Sam", look: null, playerNumber: 12 } as const;
  const slot = renderToStaticMarkup(createElement(CardSlot, { player: sam, height: 72, arrive: "left", delayMs: 300 }));
  check(/data-arrive="left"/.test(slot) && /data-play=""/.test(slot) && /class="jzcard jzcard-mini/.test(slot) && /Sam/.test(slot), "CardSlot: stage 6's mini card inside; the arrival on the slot");
  check(/width:193px;height:72px/.test(slot) && /data-card-height="72"/.test(slot), "CardSlot: the slot is exactly the mini card's size (72 px tall, 193 px wide)");
  check(!/data-play/.test(renderToStaticMarkup(createElement(CardSlot, { player: sam, arrive: "drop", play: false }))) && !/data-play/.test(renderToStaticMarkup(createElement(CardSlot, { player: sam }))), "CardSlot: no arrival at rest or with arrive none");
  const blank = renderToStaticMarkup(createElement(CardSlot, { player: sam, blank: true, label: "Second place, name to come" }));
  check(!/Sam/.test(blank) && /data-card-blank=""/.test(blank) && /role="img" aria-label="Second place, name to come"/.test(blank) && !/--jz-player/.test(blank), "a blank slot: stage 6's blank card, no name, avatar or colour; labelled for screen readers");
  check((blank.match(/class="jzcard jzcard-mini/g) ?? []).length === 1, "a blank slot draws the blank alone, never the player's card underneath");
  const named = renderToStaticMarkup(createElement(CardSlot, { player: sam, height: 72, nameDrop: true }));
  const blankAt = named.indexOf("data-card-blank");
  const cardAt = named.indexOf("jzcard-landing");
  check(/class="jz-card-slot-blank" aria-hidden="true"/.test(named) && blankAt > 0 && cardAt > blankAt && /Sam/.test(named), "a name landing: stage 6's landing card over the blank, the blank kept underneath and hidden from screen readers");
  check((named.match(/data-card-height="72"/g) ?? []).length === 1 && (named.match(/width:193px;height:72px/g) ?? []).length === 3, "the blank and the landed card are the same size and shape (nothing can peek out)");
  check(!/jzcard-landing/.test(renderToStaticMarkup(createElement(CardSlot, { player: sam, nameDrop: true, play: false }))), "a reopened screen: the card at rest, no landing");
}

/* 4. show.css. */
{
  const css = read("src/design/show.css");
  const frames = [...css.matchAll(/@keyframes ([\w-]+) \{([\s\S]*?)\n\}/g)];
  check(frames.length >= 4, "show.css has its keyframes (rule, arc dim, arrival, reduced-motion fade)");
  for (const [, name, body] of frames) {
    const last = body!.trim().split(/\n\s*(?=(?:to|100%)\s*\{)/).pop() ?? "";
    check(!/opacity:\s*0[;\s}]/.test(last), `@keyframes ${name} ends visible`);
  }
  const reduced = css.slice(css.indexOf("@media (prefers-reduced-motion: reduce)"));
  for (const sel of [".jz-gold-rule[data-play]", ".jz-card-slot[data-play]", ".jz-card-arc[data-play]"]) check(reduced.includes(sel), `reduced motion covers ${sel}`);
  check(/72% \{\s*transform: translate\(var\(--show-past-x\), var\(--show-past-y\)\);/.test(css) && /--show-past-x: 2px;/.test(css) && /--show-past-x: -2px;/.test(css) && /--show-past-y: 2px;/.test(css), "the arrival carries 2 px past its place, once, and comes back");
  check(!/#[0-9a-fA-F]{3,8}\b|rgba?\(|hsla?\(/.test(css), "show.css: colours through tokens only");
  check(/\.jz-card-slot:not\(\[data-blank\]\) \.jz-card-slot-blank \{[^}]*opacity: 0;/.test(css) && /\.jz-card-slot-blank \{\s*transition: opacity 360ms/.test(css), "a blank fades out as its card drops on (a transition, so no animation ends hidden)");
  check(/@import "\.\/design\/show\.css";/.test(read("src/styles.css")), "show.css is imported by styles.css");
  check(/\.jz-card-arc\[data-play\] \.jz-arc-bolt \{[\s\S]*?jz-arc-strike[^;]*both;\s*\}/.test(css) && !/jz-arc-flicker/.test(css.split("@media")[0]!.split(".jz-card-arc[data-play] .jz-arc-bolt")[1]!.split("}")[0]!), "the card arc strikes once, no flicker after");
}

/* 5. Tier words in one file. */
{
  check(COMBO_WORDS.join() === "CHARGED,SUPERCHARGED,OVERLOAD,LIGHTNING", "combo words unchanged");
  check(RESULT_TIER_WORDS.join() === "Charged,Supercharged,Overload,Lightning", "result tier words unchanged");
  check(JSON.stringify(RATING_TIER_WORDS) === JSON.stringify({ spark: "Spark", charge: "Charge", volt: "Volt", surge: "Surge", storm: "Storm", lightning: "Lightning", top500: "Top 500" }), "rating tier words unchanged");
  check(COMBO_MILESTONES.map((m) => `${m.at}:${m.word}`).join() === "3:CHARGED,5:SUPERCHARGED,8:OVERLOAD,12:LIGHTNING", "lane C's milestones: the same steps and words");
  check(JSON.stringify(TIER_NAME) === JSON.stringify(RATING_TIER_WORDS) && TIER_DEFS.every((d) => d.name === RATING_TIER_WORDS[d.tier]), "W3a's tiers: the same names");
  const sources: [string, RegExp][] = [
    ["src/lib/feel/milestones.ts", /word: "[A-Z]/],
    ["src/lib/rated/tiers.ts", /name: "(Spark|Charge|Volt|Surge|Storm|Lightning)"|: "Top 500"/],
    ["src/design/ComponentsGallery.tsx", /text="(Charged|Supercharged|Overload|Lightning)"/],
  ];
  for (const [file, typed] of sources) check(!typed.test(read(file)) && read(file).includes("@/lib/words/tiers"), `${file} reads its tier words from src/lib/words/tiers.ts`);
}

if (failures.length) {
  for (const f of failures) console.log(`FAIL ${f}`);
  console.log(`FAIL show-kit-check: ${failures.length} of ${passes + failures.length} checks failed`);
  process.exit(1);
}
console.log(`PASS show-kit-check: ${passes} checks — stage 8's timings, kit, styles and tier words`);
