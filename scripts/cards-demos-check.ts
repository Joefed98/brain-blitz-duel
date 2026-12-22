/**
 * The Cards & Board intro demos (the overhaul's stage 3, 15 Nov 2026; scripts/fixtures/cards-demos.json, recorded by
 * scripts/cards-demos-record.ts, saved by scripts/cards-demos-save.ts):
 *
 *  1. one demo for each of Free Cell, Mahjong Solitaire, Summit, Five Hands and Thirteen;
 *  2. each demo's puzzle is exactly its game's intro example deal's public half (the only deal saveIntroDemoFn takes),
 *     on the recorded stamps, at Normal;
 *  3. each run scores exactly what the server's grade gives it, unflagged, and fits the save's limits;
 *  4. the demo version rule (cardsDemoRules.ts, read by getIntroDemoFn) plays these and stops a demo recorded on an older
 *     stamp or at a level.
 */
import { readFileSync } from "node:fs";
import { gradeAnswer } from "../src/lib/duel/generate.server";
import { splitPuzzle } from "../src/lib/duel/secrets";
import { DEMO_MAX_CHARS } from "../src/lib/arcade/introDemo";
import { CARDS_DEMO_STAMPS, cardsDemoPlays } from "../src/lib/duel/cardsDemoRules";
import "./card-demo-compatibility";
import { FC_REV_PAR98 } from "../src/lib/arcade/cards/freecell";
import { MAHJONG_REV_DEALT } from "../src/lib/arcade/mahjong";
import { TP_REV } from "../src/lib/arcade/cards/tripeaks";
import { FH_REV } from "../src/lib/arcade/cards/fiveHands";
import { PY_REV } from "../src/lib/arcade/cards/pyramid";
import { CARDS_DEMO_GAMES, CARDS_DEMOS_FILE, exampleDeal, type CardsDemo } from "./cards-demos-record";

// Changed with Joe's approval, 23 Nov 2026 (D6): the demos were re-recorded on today's stamps (Free Cell freecellRev 6, Summit tripeaksRev 4, Five Hands fiveHandsRev 4), so the check deals today's game, no pin.
// Changed with Joe's approval, 4 Dec 2026 (routine consequence of O4's Overcharge stamps): Mahjong's, Summit's and Thirteen's demos stay on mahjongRev 2, tripeaksRev 4 and pyramidRev 4 until the final
// pass re-records them (each new stamp plays the one before it exactly, with one Overcharge window), so their Overcharge eras are pinned.
import { setDealPin } from "../src/lib/duel/dealEra";
// Keep the stored Normal Free Cell run on its recorded revision, after checking current deals.
setDealPin("freecellPreTable", true);
setDealPin("fivehandsPreDraft", true); setDealPin("freecellPreCosts", true); setDealPin("tripeaksPrePark", true); setDealPin("mahjongPreBridges", true);
setDealPin("mahjongPreOvercharge", true);
setDealPin("tripeaksPreOvercharge", true);
setDealPin("pyramidPreOvercharge", true);

let passed = 0;
const failures: string[] = [];
function check(ok: boolean, what: string): void {
  if (ok) passed++;
  else {
    failures.push(what);
    console.log(`  FAIL ${what}`);
  }
}

const demos = JSON.parse(readFileSync(CARDS_DEMOS_FILE, "utf8")) as CardsDemo[];
check(demos.map((d) => d.type).join(",") === CARDS_DEMO_GAMES.join(","), "one demo for each of the five games, in order");
const dealt: Record<string, number> = { freecell: FC_REV_PAR98, mahjong: MAHJONG_REV_DEALT, tripeaks: TP_REV, fivehands: FH_REV, pyramid: PY_REV };
for (const t of CARDS_DEMO_GAMES) check(CARDS_DEMO_STAMPS[t]!.rev === dealt[t], `${t}: the demo rule names the recorded stamp (${dealt[t]})`);
for (const d of demos) {
  const made = exampleDeal(d.type);
  const pub = splitPuzzle(made).pub;
  check(JSON.stringify(d.puzzle) === JSON.stringify(pub), `${d.type}: the demo's puzzle is the intro example deal's public half`);
  check(!("level" in (d.puzzle as object)), `${d.type}: recorded at Normal`);
  const g = gradeAnswer(made, d.run, 0);
  const extra = g.extra as { flagged?: boolean };
  check(g.score === d.score && !extra.flagged, `${d.type}: the run scores ${d.score} through the server's grade, unflagged (${g.score})`);
  check(d.run.length > 0 && d.run.length <= DEMO_MAX_CHARS, `${d.type}: the run fits the save's limit (${d.run.length} characters)`);
  check(d.score >= 150, `${d.type}: the demo is a strong run (${d.score})`);
  check(cardsDemoPlays(d.type, d.puzzle), `${d.type}: the demo rule plays it`);
  const field = CARDS_DEMO_STAMPS[d.type]!.field;
  check(!cardsDemoPlays(d.type, { ...d.puzzle, [field]: dealt[d.type]! - 1 }), `${d.type}: a demo on the stamp before stops`);
  check(!cardsDemoPlays(d.type, { ...d.puzzle, level: "hard" }), `${d.type}: a demo at a level stops`);
}
check(cardsDemoPlays("orbit", { type: "orbit" }), "another game's demo is untouched by the rule");

console.log(failures.length ? `FAIL cards-demos-check: ${failures.length} failed, ${passed} passed` : `PASS cards-demos-check: ${passed} checks`);
process.exit(failures.length ? 1 : 0);
