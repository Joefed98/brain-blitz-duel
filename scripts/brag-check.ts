/**
 * brag-check (stage 8 PR 6; Joe's plan v5): the bragging line and the share-card family (src/lib/share/brag.ts,
 * src/lib/share/cards/). No browser: the cards are drawn on @napi-rs/canvas with every fillText captured.
 *
 *  1. Each rule's own example, and the order (the first rule that applies wins): beat a friend or a challenger by a
 *     margin worth saying (1–5, or any win over a named challenger), a new best, a tier 3 or 4 result, a weekly top
 *     500 / top 10 %, a room podium place naming who you beat next, a Daily streak of 3+ or a star, otherwise the
 *     result.
 *  2. Every one of the six cards (challenge, room, back, weekly, daily, series) draws at 1080 × 1350 with its bragging
 *     line first (the highest line under the wordmark), the one wordmark (WORDMARK_TEXT, through wordmark.ts), the
 *     result as its big line, the challenge line and link at its foot, a hidden player sharing no card, and no text
 *     outside the card.
 *  3. The Daily Arcade: a square per 40 points (gold full, orange half, black none), one row a game, the share text exactly
 *     as the plan's chat shows it, with nothing of a game but its score; the link on its own line. The Daily Puzzle (25 Dec
 *     2026): a row a category in its own colour, its squares filled in proportion, and a picture that says the day, the
 *     total, "40 per square", the six categories, the dare and the link, and nothing else.
 *  4. The room card's data: the bragging line names who the sharer beat next, the foot "Can you beat N?" and the
 *     room's link without its query.
 *
 *   bun scripts/brag-check.ts
 */
import { createCanvas } from "@napi-rs/canvas";

import { WORDMARK_TEXT } from "../src/components/brand/wordmark";
import { bragLine, bragRule } from "../src/lib/share/brag";
import { CARD_H, CARD_W, drawShareCard, SHARE_CARD_KINDS, type ShareCard } from "../src/lib/share/cards";
import { dailyGridText, dailySquares } from "../src/lib/share/cards/daily";
import { DAILY_DEFAULT_KIND, DAILY_KINDS } from "../src/lib/duel/daily";
import { shortLink } from "../src/lib/share/cards/frame";
import { dailyShareCard, dailyShareGrid, dailyShareLink } from "../src/lib/share/dailyShare";
import { dailyCategoryRows, squareFills } from "../src/lib/share/dailySquares";
import { shareText } from "../src/lib/share/shareResult";

const failures: string[] = [];
let passed = 0;
function check(ok: boolean, message: string): void {
  if (ok) passed += 1;
  else failures.push(message);
}

/* ------------------------------------------------------------ 1. the rules, each with its example */
const rules: [number, string, Parameters<typeof bragLine>[0]][] = [
  [1, "Beat Sam by 2", { beat: { name: "Sam", by: 2 }, newBest: { game: "Breaker", score: 188 } }],
  [1, "Beat Sam by 40", { beat: { name: "Sam", by: 40, challenger: true } }],
  [2, "New best on Breaker: 188", { beat: { name: "Sam", by: 40 }, newBest: { game: "Breaker", score: 188 }, game: { game: "Breaker", score: 194 } }],
  [3, "Lightning on Breaker", { game: { game: "Breaker", score: 200 }, weekly: { rank: 12 } }],
  [3, "Overload on Gemstone", { game: { game: "Gemstone", score: 194 } }],
  [4, "Top 500 this week", { game: { game: "Breaker", score: 189 }, weekly: { rank: 412 } }],
  [4, "Top 10 % this week", { weekly: { rank: 900, topPercent: 8 } }],
  [5, "Beat Priya by 78", { podium: { place: 2, next: { name: "Priya", by: 78 } }, daily: { streak: 12 } }],
  [6, "Day 12 streak", { podium: { place: 4, next: { name: "Max", by: 9 } }, daily: { streak: 12 } }],
  [6, "A star on Labyrinth", { daily: { streak: 2, best: { game: "Labyrinth", score: 186 } } }],
  [7, "189 on Gemstone", { game: { game: "Gemstone", score: 189 } }],
  [7, "963 in Room KQ7D", { beat: { name: "Max", by: 9 }, fallback: "963 in Room KQ7D" }],
];
for (const [rule, line, facts] of rules) {
  const got = bragRule(facts);
  check(got.rule === rule && got.line === line, `rule ${rule}: "${line}" (got rule ${got.rule}: "${got.line}")`);
}
check(bragLine({ beat: { name: "Sam", by: 6 } }) === "", "a margin of 6 over a friend isn't worth saying (stage 4's 1–5)");
check(bragLine({ beat: { name: "Sam", by: 0, challenger: true }, fallback: "x" }) === "x", "a draw with a challenger isn't a win");
check(bragLine({ podium: { place: 1, next: null }, fallback: "700 in Room ABCD" }) === "700 in Room ABCD", "first with nobody below: the result itself");

/* ------------------------------------------------------------ 2. the six cards */
const P = { name: "Mo", colour: "#8A65F0", sub: "Rookie" };
const CARDS: Record<ShareCard["kind"], ShareCard> = {
  challenge: { kind: "challenge", brag: "Overload on Gemstone", player: P, gameName: "Gemstone", games: ["matchup"], score: 194, detail: "out of 200", foot: "Tap to play · joulz.uk/challenge" },
  room: {
    kind: "room",
    brag: "Beat Priya by 78",
    player: P,
    place: 2,
    players: 6,
    total: 963,
    roomLine: "Room KQ7D · 6 rounds",
    top: [
      { place: 1, name: "Nova", total: 1041 },
      { place: 2, name: "Mo", total: 963 },
      { place: 3, name: "Priya", total: 885 },
    ],
    games: ["reaction", "sudoku", "matchup", "flip", "hover", "cross"],
    foot: "Can you beat 963? joulz.uk/duel/KQ7D",
  },
  back: { kind: "back", brag: "Beat Sam by 5", player: P, them: "Sam", mine: 199, theirs: 194, on: "on Gemstone", foot: "Your turn, Sam · joulz.uk/challenge" },
  weekly: { kind: "weekly", brag: "Top 500 this week", player: P, rank: 412, rating: 1642, tier: "surge", ratingLine: "Joulz Rating · up 86 this week", foot: "Play me · joulz.uk" },
  daily: { kind: "daily", brag: "Day 12 streak", title: "Daily Puzzle", total: 730, dayLine: "Sunday 30 November", rows: [138, 121, 96, 186, 72, 117].map((score, i) => ({ type: ["whack", "gravity", "maze", "flood", "measure", "tilegrid"][i]!, score })), foot: "Can you beat 730? joulz.uk/daily" },
  series: { kind: "series", brag: "Won the best of 3", player: P, them: "Sam", games: [true, false, true], foot: "Rematch me · joulz.uk" },
};
const BIG: Record<ShareCard["kind"], string> = {
  challenge: "I scored 194 on Gemstone.",
  room: "2nd of 6 · 963",
  back: "199 to 194 on Gemstone.",
  weekly: "#412 · 1,642",
  daily: "Daily Puzzle · 730",
  series: "2–1 against Sam",
};
check(SHARE_CARD_KINDS.length === 6 && SHARE_CARD_KINDS.every((k) => k in CARDS), `six card kinds (${SHARE_CARD_KINDS.join(", ")})`);
check(CARD_W === 1080 && CARD_H === 1350, `cards are 1080 × 1350 (${CARD_W} × ${CARD_H})`);
for (const kind of SHARE_CARD_KINDS) {
  for (const hidden of [false, true]) {
    const card = { ...CARDS[kind], ...("player" in CARDS[kind] ? { player: hidden ? null : P } : {}) } as ShareCard;
    if (hidden && !("player" in card)) continue;
    const canvas = createCanvas(CARD_W, CARD_H);
    const ctx = canvas.getContext("2d") as unknown as CanvasRenderingContext2D;
    const drawn: { text: string; x: number; y: number }[] = [];
    const real = ctx.fillText.bind(ctx);
    ctx.fillText = ((text: string, x: number, y: number) => {
      const t = ctx.getTransform();
      drawn.push({ text: String(text), x: t.a * x + t.c * y + t.e, y: t.b * x + t.d * y + t.f });
      real(text, x, y);
    }) as typeof ctx.fillText;
    let error = "";
    try {
      drawShareCard(ctx, card);
    } catch (e) {
      error = String(e);
    }
    const where = `${kind}${hidden ? " (hidden player)" : ""}`;
    check(!error, `${where}: draws (${error})`);
    const texts = drawn.map((d) => d.text);
    check(texts[0] === WORDMARK_TEXT, `${where}: the one wordmark first (${texts[0]})`);
    const brag = drawn.find((d) => d.text === card.brag);
    const below = drawn.filter((d) => d.text !== WORDMARK_TEXT && d !== brag);
    check(!!brag && below.every((d) => d.y > brag.y), `${where}: the bragging line is the first line under the wordmark`);
    check(texts.includes(BIG[kind]), `${where}: the big line "${BIG[kind]}" (${texts.join(" | ")})`);
    check(texts.includes(card.foot), `${where}: the foot "${card.foot}"`);
    check(drawn.every((d) => d.x >= 40 && d.x <= CARD_W - 40 && d.y >= 40 && d.y <= CARD_H - 40), `${where}: every line inside the frame`);
    // The player card draws the sharer's name once more than the rest of the card does (the room's podium names them too).
    const mo = texts.filter((t) => t === "Mo").length;
    // Changed with Joe's approval, 4 Dec 2026 (stage 8 PR 6: the "Your turn" panels name both players).
    const onPodium = kind === "room" || (kind === "back" && !hidden) ? 1 : 0;
    check(kind === "daily" || mo === onPodium + (hidden ? 0 : 1), `${where}: the player card ${hidden ? "left out" : "drawn"} (${mo} × "Mo")`);
  }
}

/* ------------------------------------------------------------ 3. the Daily */
check(JSON.stringify([0, 19, 20, 39, 40, 60, 199, 200].map(dailySquares)) === JSON.stringify([[0, 0, 0, 0, 0], [0, 0, 0, 0, 0], [1, 0, 0, 0, 0], [1, 0, 0, 0, 0], [2, 0, 0, 0, 0], [2, 1, 0, 0, 0], [2, 2, 2, 2, 1], [2, 2, 2, 2, 2]]), "a square per 40 points: full, half from 20, none");
const rounds = [138, 121, 96, 186, 72, 117].map((score, i) => ({ type: ["whack", "gravity", "maze", "flood", "measure", "tilegrid"][i]!, score }));
const grid = dailyGridText(rounds);
check(grid.split("\n").length === 6 && grid.split("\n")[0] === "🟨🟨🟨⬛⬛" && grid.split("\n")[3] === "🟨🟨🟨🟨🟧", `the grid's rows (${JSON.stringify(grid)})`);
const text = dailyShareGrid({ kind: "puzzle", total: 730, rounds, streak: 12, day: "2026-11-30" });
// Changed 25 Dec 2026 (Joe's pick A for the Daily Puzzle's card): a row a category, in its own colour, and no "·".
const want = "Joulz Daily Puzzle 30 Nov, 730\nDay 12 streak\n\n🟦🟦🔵⬛⬛\n🟩🟢⬛⬛⬛\n🟧🟧🟧🟠⬛\n🟥🟥🔴⬛⬛\n🟪🟪🟪🟣⬛\n🟨🟨🟨🟨🟡\n\nCan you beat 730?";
check(text === want, `the Daily's share text:\n${text}\n---\n${want}`);
const arcadeText = dailyShareGrid({ kind: "arcade", total: 730, rounds, streak: 12, day: "2026-11-30" });
check(arcadeText === `Joulz Daily Arcade 30 Nov · 730\nDay 12 streak\n\n${grid}\n\nCan you beat 730?`, `the Daily Arcade's share text, as before (${JSON.stringify(arcadeText)})`);
check(shareText([text], "https://joulz.uk/daily?kind=puzzle&ref=daily", "\n").endsWith("Can you beat 730?\nhttps://joulz.uk/daily?kind=puzzle&ref=daily"), "the link on its own line after the grid");
check(shareText(["a"], "L") === "a Play: L" && shareText(["a"], "L", "") === "a L", "other shares' text unchanged");
const names = ["Bonk", "Topsy-Turvy", "Labyrinth", "Colour Flood", "Brimful", "Interlock", "whack", "gravity"];
check(!names.some((n) => text.includes(n)), "the Daily's text names no game");
const dcard = dailyShareCard({ kind: "puzzle", total: 730, rounds, streak: 1, day: "2026-11-30", link: "https://joulz.uk/daily?kind=puzzle&ref=daily" });
check(dcard.brag === "A star on Colour Flood" && dcard.dayLine === "Monday 30 November" && dcard.foot === "Can you beat 730? joulz.uk/daily", `the Daily card's lines (${dcard.brag} / ${dcard.dayLine} / ${dcard.foot})`);

/* The Daily Puzzle's card (25 Dec 2026): the squares, the rows and the shared picture. */
const fillsOf = (score: number | null) => squareFills(score).map((f) => Math.round(f * 1000) / 1000).join();
check(fillsOf(92) === "1,1,0.3,0,0" && fillsOf(0) === "0,0,0,0,0" && fillsOf(null) === "0,0,0,0,0" && fillsOf(1) === "0.025,0,0,0,0" && fillsOf(40) === "1,0,0,0,0" && fillsOf(200) === "1,1,1,1,1", `92 fills two squares and three tenths of the third (${fillsOf(92)})`);
const mixedDay = dailyCategoryRows([{ type: "tilegrid", score: 0 }, { type: "whack", score: 90, missed: true }, { type: "gravity", score: null }, ...rounds.slice(2, 5)]);
check(mixedDay.map((r) => r.category).join() === "word,number,speed,attention,pattern,logic", `the rows stand in the categories' own order (${mixedDay.map((r) => r.category).join()})`);
check(mixedDay.filter((r) => r.score === null).length === 2 && mixedDay.some((r) => r.type === "tilegrid" && r.score === 0), "a missed or unreached game has no score; a stored 0 is a 0");
{
  const ctx = createCanvas(CARD_W, CARD_H).getContext("2d") as unknown as CanvasRenderingContext2D;
  const said: string[] = [];
  const real = ctx.fillText.bind(ctx);
  ctx.fillText = ((t: string, x: number, y: number) => {
    said.push(String(t));
    real(t, x, y);
  }) as typeof ctx.fillText;
  drawShareCard(ctx, dcard);
  const wanted = [WORDMARK_TEXT, "Daily Puzzle, 30 Nov", "730", "40 per square", "Word", "Number", "Speed", "Attention", "Pattern", "Logic", "Can you beat 730?", "joulz.uk/daily"];
  check(said.join("|") === wanted.join("|"), `the picture says exactly this and nothing else (${said.join(" | ")})`);
}

/* ------------------------------------------------------------ 4. links on the card */
check(shortLink("https://joulz.uk/duel/KQ7D?ref=share") === "joulz.uk/duel/KQ7D", "the card's link drops the query");
check(shortLink("https://joulz.uk/") === "joulz.uk", "the home link is the host");
// Typed in with no Daily open before (the whole-app audit's finding 7, 26 Dec 2026): the printed address opens the card's own Daily.
{
  const { Route } = await import("../src/routes/daily");
  const search = (Route.options as unknown as { validateSearch: (s: Record<string, unknown>) => { kind?: string } }).validateSearch;
  for (const kind of DAILY_KINDS) {
    const card = dailyShareCard({ kind, total: 21, rounds, streak: 0, day: "2026-12-26", link: dailyShareLink("https://joulz.uk", kind) });
    const printed = /joulz\.uk\S*$/.exec(card.foot ?? "")?.[0] ?? "";
    const typed = new URL(`https://${printed}`);
    const opens = search(Object.fromEntries(typed.searchParams)).kind ?? DAILY_DEFAULT_KIND;
    check(typed.pathname === "/daily" && opens === kind, `the Daily ${kind} card's address opens the Daily ${kind} ("${printed}" opens ${opens})`);
    check(!/ref=/.test(printed), `and carries nothing else ("${printed}")`);
  }
}

if (failures.length) {
  for (const f of failures) console.log(`  FAIL ${f}`);
  console.log(`FAIL brag-check: ${failures.length} of ${passed + failures.length} checks failed`);
  process.exit(1);
}
console.log(`PASS brag-check: ${passed} checks`);
