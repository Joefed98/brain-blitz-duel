/**
 * you-page-check (stage 10 PR 10.5, 4 Dec 2026; no browser, ~1 s): You's badges and stars by game.
 *
 *  1. Badges: earned first, newest first, at most eight; the last row of four filled with the nearest locked badges (the
 *     most progress first), never past two rows; nothing with no badge earned; the count is earned out of all 54.
 *  2. Stars by game: only the families started (a counted run on any level), each a Games shelf in the Games page's
 *     order; the first shown is the one with the most stars; a game's three stars by level and Expert's crown at 175+.
 *  3. The sections drawn (static markup): four across with locked ones marked, the count opening the collection; one chip
 *     a started family with the chosen one pressed, every game of the family once with its stars and crown, the total.
 *  4. Wiring (source): You draws the badges and stars between the gauges and the ratings, the quiet Customise under the
 *     card, the lit shelf and the page's styles.
 *
 *   bun scripts/you-page-check.tsx
 */
import { readFileSync } from "node:fs";

import React from "react";
import { renderToStaticMarkup } from "react-dom/server";

import { YouBadgesView } from "../src/components/you/YouBadges";
import { YouStarsView } from "../src/components/you/YouStars";
import { homeShelves } from "../src/components/games/gameMeta";
import { BADGES } from "../src/lib/badges/catalogue";
import { STAR_TOTAL_MAX } from "../src/lib/practice/progressRules";
import { badgeCountLine, crownOf, firstFamily, gameStarted, gameStars, shownBadges, startedFamilies, YOU_BADGES_MAX } from "../src/lib/you/you";
import { YOU_BADGES, YOU_BADGES_NEW, YOU_PROGRESS, YOU_PROGRESS_NEW } from "./screens/you-fixture";

const failures: string[] = [];
let checks = 0;
const check = (ok: boolean, message: string) => {
  checks++;
  if (!ok) {
    failures.push(message);
    console.log(`FAIL ${message}`);
  }
};
const noop = () => {};
const badge = (slug: string, day: number) => ({ slug, earnedAt: `2026-11-${String(day).padStart(2, "0")}T12:00:00.000Z`, number: null, seen: true });

/* ------------------------------------------------------------------ 1. which badges */
{
  const nine = shownBadges(YOU_BADGES.earned);
  check(nine.length === YOU_BADGES_MAX && nine.every((b) => b.earned), `nine earned: eight shown, all earned (${nine.length})`);
  check(nine[0]!.slug === "score-attack-champion" && nine.at(-1)!.slug === "first-win", "newest first; the oldest of nine left out");
  const two = shownBadges(YOU_BADGES_NEW.earned, YOU_BADGES_NEW.progress);
  check(two.length === 4 && two.filter((b) => b.earned).length === 2, `two earned: one row of four, two locked (${two.map((b) => b.slug).join()})`);
  check(two[0]!.slug === "first-win" && two[1]!.slug === "founding-player", "earned before locked, newest first");
  check(two[2]!.slug === "daily-habit" && two[3]!.slug === "hot-streak", `locked: the most progress first (${two[2]!.slug}, ${two[3]!.slug})`);
  const locked = two.filter((b) => !b.earned).map((b) => BADGES.find((x) => x.slug === b.slug)!);
  check(locked.every((b) => b.status === "earnable"), "locked ones only badges the player can earn now");
  const five = shownBadges([1, 2, 3, 4, 5].map((d, i) => badge(BADGES.filter((b) => b.status === "earnable")[i]!.slug, d)));
  check(five.length === 8 && five.filter((b) => b.earned).length === 5, "five earned: two full rows, three locked");
  check(shownBadges([]).length === 0, "no badge earned: no list");
  check(shownBadges([badge("no-such-badge", 1)]).length === 0, "an unknown slug is never shown");
  check(badgeCountLine(YOU_BADGES.earned) === `9 of ${BADGES.length}` && BADGES.length === 54, `the count: ${badgeCountLine(YOU_BADGES.earned)}`);
}

/* ------------------------------------------------------------------ 2. which families and stars */
{
  const order = homeShelves().map((s) => s.id);
  const fams = startedFamilies(YOU_PROGRESS as never);
  check(fams.map((f) => f.id).join() === ["word", "logic", "retro", "cards"].sort((a, b) => order.indexOf(a) - order.indexOf(b)).join(), `the started families, in the Games order (${fams.map((f) => f.id).join()})`);
  check(fams.find((f) => f.id === "logic")!.stars === 5 && fams.find((f) => f.id === "word")!.stars === 3, "each family's stars added up");
  check(firstFamily(fams) === "logic", "the family with the most stars first");
  check(firstFamily([]) === null, "no family started: none");
  check(startedFamilies(null).length === 0 && startedFamilies({ games: {}, stars: 0, gems: [], noteSeen: true, freshStartAt: null }).length === 0, "nothing played: no family");
  check(gameStarted(YOU_PROGRESS as never, "nonogram") && !gameStarted(YOU_PROGRESS as never, "tubes"), "a game is started by any counted run, star or not");
  const box = gameStars(YOU_PROGRESS as never, "sudoku");
  check(box.levels.easy && box.levels.classic && box.levels.hard && box.crown, "Box Six: three stars and the crown");
  check(!crownOf(YOU_PROGRESS as never, "tower") && gameStars(YOU_PROGRESS as never, "tower").levels.classic, "150 on Expert: no crown; a Normal star");
  check(!crownOf(null, "sudoku"), "no progress: no crown");
  const one = startedFamilies(YOU_PROGRESS_NEW as never);
  check(one.length === 1 && one[0]!.id === "word" && one[0]!.stars === 0, "a run under 175 still starts its family");
}

/* ------------------------------------------------------------------ 3. the sections drawn */
{
  const html = renderToStaticMarkup(React.createElement(YouBadgesView, { earned: YOU_BADGES_NEW.earned, progress: YOU_BADGES_NEW.progress, onOpen: noop }));
  check((html.match(/data-you-badge="/g) ?? []).length === 4 && (html.match(/data-locked=""/g) ?? []).length === 2, "four badges, two marked locked");
  check(/data-you-badges-open/.test(html) && html.includes(`2 of ${BADGES.length}`), "the count opens the collection");
  check((html.match(/not earned yet/g) ?? []).length === 2, "a locked badge says so to a screen reader");
  check(renderToStaticMarkup(React.createElement(YouBadgesView, { earned: [], progress: {}, onOpen: noop })) === "", "no badge earned: no section");

  const stars = (chosen: string | null) => renderToStaticMarkup(React.createElement(YouStarsView, { progress: YOU_PROGRESS as never, chosen, onChoose: noop, onOpenGames: noop, onOpenGame: noop }));
  const first = stars(null);
  const logic = homeShelves().find((s) => s.id === "logic")!.games;
  check(/data-you-stars="logic"/.test(first), "the first family shown: Logic (most stars)");
  const chips = [...first.matchAll(/<button[^>]*data-you-family="([a-z]+)"[^>]*>/g)].map((m) => ({ id: m[1], on: /aria-checked="true"/.test(m[0]) }));
  check(chips.length === 4 && chips.filter((c) => c.on).map((c) => c.id).join() === "logic", `one chip a started family, Logic chosen (${chips.map((c) => c.id + (c.on ? "*" : "")).join()})`);
  check((first.match(/data-you-star-game="/g) ?? []).length === logic.length, `every Logic game once (${logic.length})`);
  check(/data-you-star-game="sudoku"[\s\S]*?data-stars="3"[\s\S]*?data-you-crown="on"/.test(first), "Box Six's row: three stars and the crown");
  check((first.match(/data-you-crown="on"/g) ?? []).length === 1, "one crown in Logic");
  check(first.includes(`10 of ${STAR_TOTAL_MAX}`) && /data-you-stars-open/.test(first), "the total opens Games");
  const retro = stars("retro");
  check(/data-you-stars="retro"/.test(retro) && /data-you-star-game="breaker"/.test(retro) && !/data-you-star-game="sudoku"/.test(retro), "another family chosen: its games");
  check(/data-you-stars="logic"/.test(stars("sports")), "a family not started can't be chosen: the first is shown");
  const newer = renderToStaticMarkup(React.createElement(YouStarsView, { progress: YOU_PROGRESS_NEW as never, chosen: null, onChoose: noop, onOpenGames: noop, onOpenGame: noop }));
  check((newer.match(/data-you-family="/g) ?? []).length === 1 && /data-you-stars="word"/.test(newer), "one family: one chip naming it");
  check(renderToStaticMarkup(React.createElement(YouStarsView, { progress: { games: {}, stars: 0, gems: [], noteSeen: true, freshStartAt: null }, chosen: null, onChoose: noop, onOpenGames: noop, onOpenGame: noop })) === "", "nothing played: no section");
}

/* ------------------------------------------------------------------ 4. wiring */
{
  const src = readFileSync("src/routes/profile.tsx", "utf8");
  const at = (n: string) => src.indexOf(n);
  const order = ['aria-label="Mastery stars"', "<YouBadges />", "<YouStars />", "<ProfileRatings />"];
  check(order.every((n) => at(n) > 0) && order.every((n, i) => i === 0 || at(order[i - 1]!) < at(n)), "You: the gauges, then badges, then stars by game, then the ratings");
  check(/\{accountName \? \(/.test(src.slice(0, at("<YouBadges />"))), "badges and stars are an account's");
  const card = readFileSync("src/components/identity/ProfileCard.tsx", "utf8");
  check(/<Button variant="secondary" size=\{44\} className="pf-customise"[^>]*data-customise-open>/.test(card), "Customise is navy, never gold, under the card");
  const css = readFileSync("src/polish-layout/you.css", "utf8");
  check(/\.pf-page \.tn-shelf::after/.test(css) && /\.pf-card-block \.pf-customise/.test(css), "the lit shelf and the centred Customise");
  check(/repeat\(4, minmax\(0, 1fr\)\)/.test(css), "badges four across");
  check(/@import "\.\/polish-layout\/you\.css";/.test(readFileSync("src/styles.css", "utf8")), "the page's styles are imported");
}

console.log(`you-page-check: ${checks - failures.length} passed, ${failures.length} failed`);
if (failures.length) {
  console.log("FAIL");
  process.exit(1);
}
console.log("PASS you-page-check: badges earned first four across, stars by game per started family with the crown, the wiring");
process.exit(0);
