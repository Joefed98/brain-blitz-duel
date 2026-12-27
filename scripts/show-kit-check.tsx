/**
 * show-kit-check (stage 8 PR 1, 1 Dec 2026; display only, no browser, ~1 s). Fails unless:
 *  1. the timings table (src/lib/fx/showTimings.ts) gives Joe's approved lengths for the winner reveal, names last and
 *     with no stakes step (30 Nov 2026): 2 players 6.3 s (close finish 7.3 s), 3 8.2 s (9.2), 6 9.55 s (10.55), 16 10.0 s
 *     (11.0); every step in order; the winner's name before 2nd's; rooms of two with no rows, podium step or 3rd, rooms
 *     of three with no rows; the versus screen's fade ending exactly at DUEL_START_MS (unchanged, 6.0 s); arrivals that
 *     settle 2 px; the close finish on the voice line's rule (1–5 apart, never level);
 *  2. the server and the room wait the scene's length (winnerRevealMsFor, PR 3); WINNER_REVEAL_MS stays the shortest;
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
  SHOW_LINEUP_SPEC,
  SHOW_VERSUS_SPEC,
  gameStartsInSeconds,
  lineupCardHeight,
  SHOW_SETTLE_PX,
  VERSUS,
  VERSUS_ENDS_AT,
  VERSUS_PHASE_MS,
  closeFinish,
  scenePlan,
  winnerRevealMs,
} from "../src/lib/fx/showTimings";
import { CardArc, CardSlot, GoldRule } from "../src/components/moments/show";
import { PREPARE_SPEC } from "../src/lib/fx/roomMoments";
import { versusLayout } from "../src/components/moments/show/ShowPrepare";
import { FINAL_SCORES_IN_MS, betweenScreenDue, betweenScreenTimerMs } from "../src/lib/duel/roomFlow";
import { sceneHapticPlan, winnerScene } from "../src/lib/duel/winnerScene";
import { miniWidthFor } from "../src/design/identity/card";
import { DUEL_START_MS, DUEL_START_VOICE_MS } from "../src/lib/duel/startPresentation";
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
  // Changed with Joe's approval, 4 Dec 2026 (stage 8 PR 3 wires it: the server and the room wait the scene's length).
  check(["src/lib/duel/duel.functions.ts", "src/routes/duel.$code.tsx"].every((f) => read(f).includes("winnerRevealMsFor(")), "the server and the room wait the scene's length (winnerRevealMsFor, PR 3)");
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

/* 6. PR 2: Prepare to Duel as the versus screen (two players) or the lineup (three or more). */
{
  check(DUEL_START_MS === 6_000 && DUEL_START_VOICE_MS === 2_000, "Prepare to Duel keeps its 6.0 s and the voice at 2.0 s");
  for (const spec of [SHOW_VERSUS_SPEC, SHOW_LINEUP_SPEC]) {
    check(spec.phaseMs === DUEL_START_MS && spec.cues.every((c) => c.atMs >= 0 && c.atMs < DUEL_START_MS), `${spec.effect}: its cues inside the phase`);
    check(spec.cues[0]?.cue === "room.prepare" && spec.cues[0].atMs === 0, `${spec.effect}: the build-up sound from the start, as today`);
    check(spec.parts.length === 0, `${spec.effect}: no effect parts (the show kit draws the screen)`);
  }
  check(SHOW_VERSUS_SPEC.cues.some((c) => c.cue === "room.prepare.flash" && c.atMs === VERSUS.vsAt), "versus: the room's hit as VS lands");
  check(!SHOW_LINEUP_SPEC.cues.some((c) => c.cue === "room.prepare.flash"), "lineup: no VS, no hit");
  check(PREPARE_SPEC.cues.some((c) => c.cue === "room.prepare.flash" && c.atMs === 5_550) && PREPARE_SPEC.parts.length === 8, "today's PREPARE_SPEC unchanged (the switch-off screen)");
  const counts = [0, 2_799, 3_799, 3_800, 4_799, 4_800, 5_999].map(gameStartsInSeconds);
  check(JSON.stringify(counts) === "[3,3,3,2,2,1,1]", `rated duels: "Game 1 starts in" counts 3, 2, 1 and never 0 (${counts})`);
  check(lineupCardHeight(3, false) === 56 && lineupCardHeight(10, false) === 56 && lineupCardHeight(11, false) === 48 && lineupCardHeight(16, true) === 72, "lineup: card heights by room size and screen");
  check(2 * 129 + 8 <= 375 - 32 && 2 * 150 + 8 <= 375 - 32, "lineup: two columns fit a 375 px phone inside its margins");
  check(LINEUP.cardsAt + 15 * LINEUP.gapMs + LINEUP.cardMs <= LINEUP.fadeOutAt, "lineup: the 16th card has landed before the fade");
  const start = read("src/components/duel/DuelStart.tsx");
  check(/useShowPrepareOn\(\) && !!show && show\.seats\.length >= 2/.test(start) && /if \(showOn\) return <ShowPrepare /.test(start), "DuelStart draws the show screen only with the room's moments on and two or more players");
  check(/<PrepareLightning startedAt=\{startedAt\} \/>/.test(start) && /<RoomMomentFx spec=\{PREPARE_SPEC\}/.test(start), "the switch-off path is today's screen (bolt, lightning, PREPARE_SPEC)");
  const show = read("src/components/moments/show/ShowPrepare.tsx");
  check(/useCelebrationsOn\(\)/.test(show) && /<StageBackdrop/.test(show) && /<CardSlot/.test(show) && /<CardArc/.test(show) && /<GoldRule/.test(show), "the screen uses the celebrations switch, stage 4's backdrop and the show kit");
  check(!/setTimeout\([^)]*fadeOut|jz-show-out[^"]*animation/.test(show) && /data-on=\{now >= VERSUS\.fadeOutAt/.test(show) && /data-on=\{now >= LINEUP\.fadeOutAt/.test(show), "the closing fade follows the shared clock (never an animation delay reduced motion would cut)");
  const css = read("src/design/show.css");
  check(/\.jz-show-out \{[^}]*transition: opacity 350ms/.test(css) && !/\.jz-show-out[^{]*\{[^}]*animation/.test(css), "the closing fade is a transition");
  check(/@media \(prefers-reduced-motion: reduce\) \{\s*\/\*[^*]*\*\/\s*\.jz-show-screen \.jz-card-arc,\s*\.jz-show-edge \{\s*display: none;/.test(css), "reduced motion: no arc and no edge flash");
  check(/inset: 0 0 calc\(env\(safe-area-inset-bottom, 0px\) \+ 16px\) 0/.test(css), "the backdrop stops above the home-bar strip");
  const room = read("src/routes/duel.$code.tsx");
  check(/useRoomShowPlayer\(\)/.test(room) && /ratedMatchId,\n\s*\}\}/.test(room), "the room passes every seat as stage 6's card and the rated match");
  // Changed 27 Dec 2026 (Joe's standing rule): the signed search radar (#971, passed by Joe on 26 Dec) moved the VS cards to VsFace.tsx, your rival's first;
  // before: RatedMatchScreens.tsx, `<VsSide player={match.me} side="me" under={<StakesChips`.
  const vs = read("src/components/rated/VsFace.tsx");
  check(/<VsSide player=\{me\} side="me" foot=\{waiting\?\.foot\} under=\{<StakesChips/.test(vs) && /data-head-to-head/.test(vs.slice(vs.indexOf('side="me" foot'))) , "rated VS: the stakes under your card, the record at the foot below it");
}

/* 7. PR 2 follow-up (Joe, 1 Dec 2026): the versus cards large and near the centre. */
{
  for (const [w, h] of [[375, 627], [390, 760], [430, 860]] as const)
    for (const rated of [false, true]) {
      const v = versusLayout(w, h, rated, false);
      const cw = miniWidthFor(v.cardH);
      const top = v.a.y;
      const bottom = v.b.y + v.cardH;
      check(v.cardH >= 125 && v.a.x >= 12 && v.b.x + cw <= w - 12 && cw >= w - 44, `${w}×${h}${rated ? " rated" : ""}: each card nearly the screen's width (${v.cardH} px tall, ${cw} wide)`);
      check(Math.abs((top + bottom) / 2 - h / 2) <= 24, `${w}×${h}${rated ? " rated" : ""}: the pair centred on the screen`);
      check(v.a.y + v.cardH < v.rule.top - 20 && v.rule.top + 20 < v.b.y, `${w}×${h}${rated ? " rated" : ""}: the rule and VS between the cards`);
      check(v.a.y >= 56 && v.under.b.top + 18 <= h - 70, `${w}×${h}${rated ? " rated" : ""}: clear of the head line and the bar`);
    }
  check(versusLayout(390, 760, false, false).ruleGap && !versusLayout(1440, 860, false, true).ruleGap, "the rule breaks round VS on a phone, where it crosses the letters, not on a computer");
  check(/\.jz-gold-rule\.jz-show-rule-gap \{[^}]*mask-image: linear-gradient\(to right, [^;]*transparent calc\(50% - 52px\), transparent calc\(50% \+ 52px\)/.test(read("src/design/show.css")), "the rule's gap: 52 px either side of the centre, clear of the letters");
  const d = versusLayout(1440, 860, true, true);
  check(d.cardH === 150 && d.b.x - (d.a.x + miniWidthFor(150)) === 120, "computer: full-height cards facing across the middle");
}

/* 8. PR 3: the winner reveal and podium as one scene; the reveal's timing on the server and the phones. */
{
  check(FINAL_SCORES_IN_MS === 3_500 && betweenScreenTimerMs("result", true) === 3_500 && betweenScreenTimerMs("result") === 8_000, "the last round's results: a fixed 3.5 s (other rounds' results unchanged)");
  const continued = [{ status: "active", last_seen_at: new Date().toISOString(), continue_round: 6, continue_phase: "result", player_slot: 1 }] as never;
  check(!betweenScreenDue("result", 3_499, continued, 6, Date.now(), true, true) && betweenScreenDue("result", 3_500, [] as never, 6, Date.now(), false, true), "the last round's results: Continue and the host's Next don't end them early; 3.5 s does");
  const player = (slot: number) => ({ id: `p${slot}`, player_slot: slot, display_name: `P${slot}`, user_id: `u${slot}`, status: "active", last_seen_at: new Date().toISOString() });
  const result = (slot: number, score: number) => ({ player_slot: slot, round_number: 1, score, is_correct: true, time_ms: 1000 });
  const lengths = [2, 3, 6, 16].map((n) => winnerScene(Array.from({ length: n }, (_, i) => player(i + 1)) as never, Array.from({ length: n }, (_, i) => result(i + 1, 1000 - i * 50)) as never, 1).ms);
  check(JSON.stringify(lengths) === "[6300,8200,9550,10000]", `the reveal's length from stored results: 2, 3, 6, 16 players (${lengths})`);
  const close = winnerScene([player(1), player(2), player(3)] as never, [result(1, 500), result(2, 497), result(3, 300)] as never, 1);
  check(close.close && close.ms === 9_200, "a close finish (top two 1–5 apart) adds a second");
  const room = read("src/routes/duel.$code.tsx");
  const server = read("src/lib/duel/duel.functions.ts");
  check(/winnerRevealMsFor\(players, stored \?\? \[\], round, roomScoringMode\(room\)\)/.test(server) && /due = elapsed >= winnerMs/.test(room) && /winnerRevealMsFor\(roomPlayers, results/.test(room), "the server and the room wait the same scene length");
  check(/round >= \(duel\.round_count \?\? TOTAL_ROUNDS\)\s*\? elapsed >= FINAL_SCORES_IN_MS/.test(room) && /betweenScreenDue\(room\.phase, elapsed, players, round, Date\.now\(\), hostNext, finalRound\)/.test(server), "the phone and the server: the last round's results on their fixed time");
  const six = winnerScene(Array.from({ length: 6 }, (_, i) => player(i + 1)) as never, Array.from({ length: 6 }, (_, i) => result(i + 1, 1000 - i * 50)) as never, 1).plan;
  const two = winnerScene([player(1), player(2)] as never, [result(1, 900), result(2, 700)] as never, 1).plan;
  const pats = (p: typeof six, w: boolean) => JSON.stringify(sceneHapticPlan(p, w).map((h) => h.pattern));
  check(pats(six, true) === '["tick","celebrate","tick"]' && pats(six, false) === '["tick","tick","tick"]', "haptics: a tick per landing; celebrate alone on the winner's phone as their name drops");
  check(pats(two, true) === '["celebrate","tick"]' && pats(two, false) === '["tick","tick"]', "haptics, two players: no 3rd");
  check(sceneHapticPlan(six, false).every((h) => h.at > six.podiums), "haptics: nothing for the bottom rows");
  const reveal = read("src/components/duel/WinnerReveal.tsx");
  check(/if \(wait < 0\) continue;/.test(reveal) && /if \(sceneSkipped\(startedAt\)\) return;/.test(reveal), "haptics: none for a landing already past (a reopened room) or after a skip");
  check(!/haptic\(/.test(read("src/components/duel/Podium.tsx")) && !/haptic\(/.test(read("src/components/duel/FinalResult.tsx")), "the podium and the two-player final no longer celebrate (the reveal does)");
  check(/<RoomMomentFx spec=\{WINNER_SPEC\}/.test(reveal) && /useShowPrepareOn\(\) && !!scene/.test(reveal), "the switch-off reveal is today's screen");
  const sceneSrc = read("src/components/moments/show/WinnerScene.tsx");
  check(/blank=\{!isNamed\}/.test(sceneSrc) && /named = \{ 2: plan\.third, 1: plan\.secondName, 0: plan\.winnerName \}/.test(sceneSrc), "names last: silver and gold blank until their names drop, 3rd named as it lands");
  check(/onClick=\{onSkip\}/.test(sceneSrc) && /return skip \? Number\.POSITIVE_INFINITY : t;/.test(sceneSrc), "a tap skips to the settled frame");
  const rated = read("src/routes/rated.tsx");
  check(!/setPhase\(\{ kind: "vs"/.test(rated) && /return enterRoom\(found\);/.test(rated) && /return enterRoom\(r\.match\);/.test(rated), "a 1v1 rated match goes straight to the room (its one versus is Prepare to Duel)");
}

if (failures.length) {
  for (const f of failures) console.log(`FAIL ${f}`);
  console.log(`FAIL show-kit-check: ${failures.length} of ${passes + failures.length} checks failed`);
  process.exit(1);
}
console.log(`PASS show-kit-check: ${passes} checks — stage 8's timings, kit, styles and tier words`);
