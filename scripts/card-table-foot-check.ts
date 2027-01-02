/**
 * The signed card tables run to the screen's bottom edge (Joe, 24 Dec 2026), on one condition: no card or control a player
 * must tap sits in the last 16 px. They are drawn on a canvas, so the browser checks cannot see them; this reads the boxes
 * the tables draw and tap by, on every phone size from 320 × 568 up, with and without a browser's bar, at each level:
 *
 *  1. every tappable box ends 16 CSS px or more above the table's foot, and starts below its top;
 *  2. on a table shortened by a browser's bar the rows of cards never run into each other.
 *
 *   bun scripts/card-table-foot-check.ts
 */
import { signedView, SIGNED_W, type SignedBox } from "../src/lib/arcade/cards/signedDeck.renderer";
import { freecellGameAt, FC_REV_DEALT, type FcState } from "../src/lib/arcade/cards/freecell";
import { fcSignedButtons, fcSignedLayout } from "../src/lib/arcade/cards/freecellSigned.renderer";
import { mahjongGameAt, mahjongLayoutFor, MAHJONG_REV_BRIDGES, MAHJONG_TWO_STACKS } from "../src/lib/arcade/mahjong";
import { mahjongSignedButtons, mahjongSignedRect, mahjongSignedTable } from "../src/lib/arcade/cards/mahjongSigned.renderer";
import { TP_CARDS } from "../src/lib/arcade/cards/tripeaks";
import { summitCardBox, summitTable } from "../src/lib/arcade/cards/tripeaksSigned.renderer";
import { fiveHandsTable } from "../src/lib/arcade/cards/fiveHandsSigned.renderer";
import { RUMMY_FROM_STOCK, RUMMY_REV_PAR, rummyApplyDraw, rummyGameAt } from "../src/lib/arcade/cards/rummy";
import { rummySignedLayout } from "../src/lib/arcade/cards/rummySigned.renderer";

const FOOT_PX = 16;
/** The header over the table. */
const HEADER_PX = 52;
const LEVELS = ["easy", "normal", "hard", "expert"] as const;
/** Screens as the page sees them: bare, with a browser's bar, and less a notch and home bar. */
const SCREENS: [number, number][] = [
  [320, 568], [360, 560], [360, 640], [375, 553], [375, 587], [375, 667], [390, 664], [390, 700], [390, 763], [390, 764], [390, 844],
  [414, 715], [414, 814], [414, 896], [430, 740], [430, 932],
];

let passes = 0;
const failures: string[] = [];
const ok = (cond: boolean, message: string) => (cond ? passes++ : failures.push(message));

for (const [w, h] of SCREENS) {
  const size = { width: w, height: h - HEADER_PX };
  const table = signedView(size);
  const clear = (what: string, b: SignedBox) => {
    const foot = size.height - (b.y + b.h) * table.k;
    ok(foot >= FOOT_PX - 0.3, `${w}x${h} ${what}: ends ${foot.toFixed(1)} px above the table's foot (want ${FOOT_PX} or more)`);
    ok(b.y >= 0 && b.x >= -1 && b.x + b.w <= SIGNED_W + 1, `${w}x${h} ${what}: runs off the table`);
  };
  for (const level of LEVELS) {
    const fc = freecellGameAt(FC_REV_DEALT, level).init(7) as FcState;
    // The longest column a table can hold too: a dealt one with a whole run on it.
    const long = { ...fc, cols: fc.cols.map((c, i) => (i ? c : [...c, ...c].slice(0, 14))) };
    for (const [name, state] of [["dealt", fc], ["a long column", long]] as const) {
      const lay = fcSignedLayout(state, table.h, table.u);
      state.cols.forEach((col, c) => clear(`Free Cell ${level}, ${name}, column ${c + 1}`, { x: lay.signed!.colX(c), y: lay.top + (col.length - 1) * lay.signed!.step, w: lay.w, h: lay.h }));
    }
    for (const practice of [false, true]) for (const b of fcSignedButtons(table.h, table.u, practice).buttons) clear(`Free Cell ${level}, ${b.label}`, b.box);

    const mj = mahjongGameAt(MAHJONG_REV_BRIDGES, level).init(7);
    const lay = mahjongLayoutFor(mj);
    const mt = mahjongSignedTable(table.h, table.u);
    lay.slots.forEach((_, i) => clear(`Mahjong ${level}, tile ${i}`, mahjongSignedRect(i, lay, mt)));
    for (const b of mahjongSignedButtons(mj, table.h, table.u)) clear(`Mahjong ${level}, ${b.label}`, b.box);
    // mahjongRev 7 (26 Dec 2026): each of its three stacks.
    MAHJONG_TWO_STACKS.forEach(({ layout }, n) => {
      const at = mahjongSignedTable(table.h, table.u, layout);
      layout.slots.forEach((_, i) => clear(`Mahjong stack ${n + 1}, tile ${i}`, mahjongSignedRect(i, layout, at)));
    });

    const dealt = rummyGameAt(level, RUMMY_REV_PAR).init(7);
    for (const [name, state] of [["seven cards", dealt], ["eight cards", rummyApplyDraw(dealt, RUMMY_FROM_STOCK)!]] as const) {
      const r = rummySignedLayout(state, table.h);
      for (const s of r.spots) clear(`Rummy Rush ${level}, ${name}, card ${s.card}`, s);
      clear(`Rummy Rush ${level}, stock`, r.stock);
      clear(`Rummy Rush ${level}, discard pile`, r.pile);
      ok(r.rows[0] >= r.stock.y + r.stock.h && r.rows[1] >= r.rows[0] + r.stock.h, `${w}x${h} Rummy Rush ${level}: its rows of cards overlap`);
    }
  }
  const su = summitTable(table.h);
  for (let i = 0; i < TP_CARDS; i++) clear(`Summit, card ${i}`, summitCardBox(i, su));
  for (const [name, b] of [["stock", su.stock], ["waste", su.waste], ["park slot", su.slot]] as const) clear(`Summit, ${name}`, b);

  const fh = fiveHandsTable(table.h, table.u);
  for (let sq = 0; sq < 25; sq++) clear(`Five Hands, square ${sq}`, fh.square(sq));
  for (const [name, b] of [["left card", fh.pair[0]], ["right card", fh.pair[1]], ["Poker hands", fh.button]] as const) clear(`Five Hands, ${name}`, b);
  ok(fh.next[0].y >= fh.foot, `${w}x${h} Five Hands: the cards in hand run into the grid`);
  ok(fh.square(5).y >= fh.square(0).y + fh.square(0).h, `${w}x${h} Five Hands: its rows overlap`);
  ok(fh.button.y >= fh.discard.y + fh.discard.h, `${w}x${h} Five Hands: Poker hands runs into the discard`);
}

// A phone turned on its side (24 Dec 2026): the cards are cut there, but one under 6 units wide cannot be drawn at all and threw.
for (const h of [120, 156, 189, 225]) ok(fiveHandsTable(h, 1).square(0).w > 6, `Five Hands, a table ${h} units tall: its cards cannot be drawn`);

for (const f of failures.slice(0, 40)) console.log(`FAIL ${f}`);
console.log(failures.length ? `FAIL card-table-foot-check: ${failures.length} of ${passes + failures.length}` : `PASS card-table-foot-check: ${passes} boxes on ${SCREENS.length} screens, nothing tappable in the last ${FOOT_PX} px`);
process.exit(failures.length ? 1 : 0);
