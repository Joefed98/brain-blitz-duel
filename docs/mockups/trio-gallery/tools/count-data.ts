/**
 * Round 3 (Joe, 18 Dec 2026): the count as a feature. Writes the tables count.html draws (mockup tooling only).
 *   bun docs/mockups/trio-gallery/tools/count-data.ts
 * Normal and Hard are the first half's real 81-card deals (seed 10003 and 10004). Easy is the first half's real Easy deal with its
 * third feature read as the fill and the count fixed at one (the same trios: a feature is only renamed). Expert's 9-card table is
 * the first nine cards of the first seeded 81-card deal from 10005 whose nine hold a trio (the proposal; the real deal is built after sign-off).
 */
import { writeFileSync } from "node:fs";
import { generateTrio } from "../../../../src/lib/duel/trio.server";
import { findTrios } from "../../../../src/lib/duel/trio";

const dig = (c: number) => [c % 3, Math.floor(c / 3) % 3, Math.floor(c / 9) % 3, Math.floor(c / 27) % 3];
// Easy: shape, colour, fill; count one. Card ids here are shape + 3 colour + 9 count + 27 fill, the full deck's.
const easyDeal = generateTrio(10_003, "easy");
const easy = easyDeal.deck.slice(0, 12).map((c) => { const [s, co, n] = dig(c); return s + 3 * co + 27 * n; });
const normal = generateTrio(10_003).deck.slice(0, 12);
const hard = generateTrio(10_004).deck.slice(0, 12);
let expert: number[] = [];
for (let seed = 10_005; !expert.length; seed++) { const d = generateTrio(seed).deck.slice(0, 9); if (findTrios(d).length) expert = d; }
const out = {
  easy: { cards: easy, goal: 6, trio: findTrios(easy)[0] },
  normal: { cards: normal, goal: 10, trio: findTrios(normal)[0] },
  hard: { cards: hard, goal: 12, trio: findTrios(hard)[0] },
  expert: { cards: expert, goal: 10, trio: findTrios(expert)[0] },
};
for (const [k, v] of Object.entries(out)) if (!v.trio) throw new Error(`${k}: no trio`);
writeFileSync("docs/mockups/trio-gallery/assets/count.json", JSON.stringify(out));
console.log(Object.entries(out).map(([k, v]) => `${k}: ${v.cards.length} cards, ${findTrios(v.cards).length} trios on the table`).join("\n"));
