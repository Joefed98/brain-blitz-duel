/**
 * results-rows-check (stage 4 PR 4.4): round results' rows and the final round's hand-off, display only.
 *  1. Margins (src/lib/results/margins.ts, Joe's rule: margins only within 5): the winner's "by N" only when 2nd is
 *     within 5, my own "N behind Sam" only when the player just above me is within 5, "Level" on a shared round score
 *     (never on 0), nothing otherwise; every score order 0–200 for 2–4 rows.
 *  2. RoundScoreCell: four bolts, lit one a tier reached (150, 175, 190, 200); gold only on my own row; the tier word
 *     only from 150, mine a LiveWord, anyone else's plain.
 *  3. "Scores are in": my score, tier and bolts; for everyone else only a finished tick, never their score, a place or
 *     a margin; my row first, then seat order (nothing hints at the winner); no Continue.
 *  4. The wiring: the room's final round draws ScoresAreIn and its reveal shows only my own player; the table draws
 *     margins and the score cell.
 *  5. Standings (PR 4.5): with the broadcast reveal (celebrations on) an arrow only on a move (no "–"), the gain
 *     counting up with the total as the row lands; off, the row as before (its "–" kept). StandingsRow and the landing
 *     (useStandingsReveal) are exported for stage 8.
 *
 *   bun scripts/results-rows-check.tsx
 */
import { readFileSync } from "node:fs";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";

import { MARGIN_WITHIN, roundMargins } from "../src/lib/results/margins";
import { TIERS } from "../src/lib/results/tiers";

const failures: string[] = [];
let passes = 0;
function check(ok: boolean, message: string): void {
  if (ok) passes++;
  else failures.push(message);
}

/* 1. Margins. */
{
  const rows = (...scores: number[]) => scores.map((score, i) => ({ slot: i + 1, name: `P${i + 1}`, score }));
  check(roundMargins(rows(180, 177), 2).get(1) === "by 3", "the winner by 3 when 2nd is within 5");
  check(roundMargins(rows(180, 177), 2).get(2) === "3 behind P1", "my own gap to the player above within 5");
  check(!roundMargins(rows(180, 170), 2).size, "nothing past 5");
  check(roundMargins(rows(180, 175), 1).get(1) === "by 5", "exactly 5 is within");
  check(!roundMargins(rows(180, 174), 1).size, "6 is not");
  const level = roundMargins(rows(180, 180, 150), 3);
  check(level.get(1) === "Level" && level.get(2) === "Level" && !level.has(3), "Level on a shared score, and no 'by' on a shared top");
  check(!roundMargins(rows(0, 0), 1).size, "never Level on 0");
  check(!roundMargins(rows(190, 188, 187), 3).has(2), "only my own gap: another player's gap is never drawn");
  check(roundMargins(rows(190, 188, 187), 3).get(3) === "1 behind P2", "my gap names the player just above me");
  check(!roundMargins(rows(150), 1).size, "one row: no margins");
  // Every order 0–200 (step 7) for 2–4 rows: a margin appears only within MARGIN_WITHIN and says the true gap.
  let swept = 0;
  for (let a = 0; a <= 200; a += 7)
    for (let b = 0; b <= a; b += 7)
      for (let c = 0; c <= b; c += 21) {
        const r = rows(a, b, c);
        for (const me of [1, 2, 3]) {
          const m = roundMargins(r, me);
          for (const [slot, text] of m) {
            const at = r.findIndex((x) => x.slot === slot);
            if (text === "Level") check(r.some((x) => x.slot !== slot && x.score === r[at]!.score) && r[at]!.score > 0, `Level ${JSON.stringify(r)}`);
            else if (text.startsWith("by ")) check(at === 0 && Number(text.slice(3)) === r[0]!.score - r[1]!.score && Number(text.slice(3)) <= MARGIN_WITHIN, `by ${JSON.stringify(r)}`);
            else check(slot === me && Number(text.split(" ")[0]) === r[at - 1]!.score - r[at]!.score && Number(text.split(" ")[0]) <= MARGIN_WITHIN, `gap ${text} ${JSON.stringify(r)}`);
            swept++;
          }
        }
      }
  check(swept > 100, `the sweep drew margins (${swept})`);
}

/* 2. RoundScoreCell. */
{
  const { RoundScoreCell, RoundTierWord } = await import("../src/components/results/RoundScoreCell");
  for (const score of [0, 149, 150, 174, 175, 189, 190, 199, 200]) {
    const lit = TIERS.filter((t) => score >= t.at).length;
    const mine = renderToStaticMarkup(React.createElement(RoundScoreCell, { score, mine: true }));
    const theirs = renderToStaticMarkup(React.createElement(RoundScoreCell, { score, mine: false }));
    check((mine.match(/<i data-on=""/g) ?? []).length === lit && (mine.match(/<i/g) ?? []).length === 4, `${score}: ${lit} of 4 bolts lit`);
    check(/data-mine=""/.test(mine) && !/data-mine/.test(theirs), `${score}: gold bolts only on my own row`);
    const word = renderToStaticMarkup(React.createElement(RoundTierWord, { score, mine: true }));
    const other = renderToStaticMarkup(React.createElement(RoundTierWord, { score, mine: false }));
    if (score < 150) check(word === "" && other === "", `${score}: no tier word below 150`);
    else {
      check(/data-mine=""/.test(word) && /data-jz="live-word"/.test(word), `${score}: my tier word is a LiveWord in gold`);
      check(!/data-mine/.test(other) && !/data-jz="live-word"/.test(other), `${score}: anyone else's tier word is plain grey text`);
    }
  }
}

/* 3. Scores are in (source rules; the screen itself is drawn by theme-check and no-wrap-check). */
{
  const src = readFileSync("src/components/duel/ScoresAreIn.tsx", "utf8");
  check(/<RoundScoreCell score=\{row\.roundScore\} mine \/>/.test(src) && /isMe \? \(\s*<RoundScoreCell/.test(src), "only my own row draws a score");
  check(/Finished/.test(src) && !/roundMargins|Medal|position/.test(src), "everyone else: a finished tick only, no margin, medal or place");
  check(/\[\.\.\.mine, \.\.\.others\]/.test(src) && /sort\(\(a, b\) => a\.slot - b\.slot\)/.test(src), "my row first, then seat order");
  check(!/ContinueFooter|onContinue/.test(src), "no Continue button");
  check(/The winner is next/.test(src), "says what comes next");
}

/* 4. Wiring (Changed with Joe's approval, 1 Dec 2026: the room's final round wired with the harness's finalRound;
   25 Dec 2026: the last round's sealing moment (SealMoment) may stand between the two lines). */
{
  const route = readFileSync("src/routes/duel.$code.tsx", "utf8");
  check(/const scoresAreIn = round >= duel\.round_count && !ratedBetween;\s*(?:if \(sealUp && scoresAreIn && phaseStart !== null\)\s*return \(\s*<>\s*<SealMoment [\s\S]{0,600}?<\/>\s*\);\s*)?if \(isMulti \|\| ratedBetween \|\| scoresAreIn\) \{[\s\S]{0,800}\{scoresAreIn \? <ScoresAreIn /.test(route), "the room's final round draws Scores are in, in the results layout (its shell and dropout banner)");
  check(/round < \(duel\.round_count \?\? TOTAL_ROUNDS\) \|\| p\.player_slot === mySlot/.test(route), "the final round's reveal shows only my own player");
  check(/finalRound=\{round >= \(duel\.round_count \?\? TOTAL_ROUNDS\)\}/.test(route), "the final reveal is told it is the final round");
  const table = readFileSync("src/components/duel/RoundResultsTable.tsx", "utf8");
  check(/roundMargins\(/.test(table) && /<RoundScoreCell score=\{row\.roundScore\} mine=\{isMe\} \/>/.test(table), "the round results rows draw margins and the score cell");
}

/* 5. Standings without the place line (PR 4.5). */
{
  const { MoveArrow, Arrow } = await import("../src/components/duel/StandingsRow");
  const row = (position: number, previousPosition: number | null) => ({ slot: 1, name: "A", status: "active", total: 100, roundScore: 50, roundCorrect: true, answerMs: 1, position, previousPosition, summary: "", detail: [] }) as never;
  const same = renderToStaticMarkup(React.createElement(MoveArrow, { standing: row(2, 2) }));
  check(!/–/.test(same) && /data-move="none"/.test(same), `no "–" for a player who held their place (${same})`);
  check(/▲1/.test(renderToStaticMarkup(React.createElement(MoveArrow, { standing: row(1, 2) }))), "an arrow up on a climb");
  check(/▼2/.test(renderToStaticMarkup(React.createElement(MoveArrow, { standing: row(3, 1) }))), "an arrow down on a drop");
  check(/–/.test(renderToStaticMarkup(React.createElement(Arrow, { standing: row(2, 2) }))), "celebrations off: the row as before, its – kept");
  const src = readFileSync("src/components/duel/StandingsRow.tsx", "utf8");
  check(/export \{ useStandingsReveal, type RevealRowState \}/.test(src) && /export function StandingsRow/.test(src), "StandingsRow and the landing are exported for stage 8");
  check(/broadcast \? <MoveArrow standing=\{row\} \/> : <Arrow standing=\{row\} \/>/.test(src), "arrows only on a move with the broadcast reveal");
  check(/<AnimatedScore value=\{row\.roundScore\} from=\{0\} \{\.\.\.landing\} \/>/.test(src), "the gain counts up as the row lands (the total's own delay and length)");
  const standings = readFileSync("src/components/duel/Standings.tsx", "utf8");
  check(/<StandingsRow[\s\S]{0,300}broadcast=\{celebrate\}/.test(standings), "Standings draws StandingsRow with the broadcast look when celebrations are on");
  check(!/You’re \d|You're \d|You’re \$\{|You're \$\{/.test(standings + readFileSync("src/components/duel/DuelOverall.tsx", "utf8")), "no \"You’re nth\" line");
}

if (failures.length) {
  console.log(`results-rows-check: FAIL (${failures.length} of ${passes + failures.length})`);
  for (const f of failures.slice(0, 30)) console.log(`  FAIL ${f}`);
  process.exit(1);
}
console.log(`PASS results-rows-check: ${passes} checks — margins within 5, the tier bolts and words (gold only for me), Scores are in and its wiring`);
