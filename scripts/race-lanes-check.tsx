/**
 * race-lanes-check (stage 4 PR 4.8): the reveal's race lanes for rooms of 3 or more players.
 *  1. Geometry (src/lib/duel/raceLanes.ts): x from the score on 0–200, clamped to the game's maximum; one lane a player
 *     in place order from the stored scores (a shared score keeps seat order and shares the dot's column; players with
 *     no score yet last); every leader marked; lane heights that fit 16 players on a 375 × 667 reveal (at least 18 px).
 *  2. Drawing (RaceLanes.tsx): one lane and at most one dot a player, mine gold and drawn last, my best's cyan tick only
 *     in my lane, the guides at 150, 175 (★), 190 and 200 (flag), and no number anywhere in the lanes; screen readers get
 *     the order, never a score.
 *  3. Where: the arcade reveal's Room view draws lanes from 3 players and keeps the snake for 2; the puzzle reveal's
 *     "Who's ahead" (a header button, the board kept laid out underneath) only in rooms of 3 or more, never in practice
 *     or the final round; the server sends puzzle rows' stored scores (no answer, summary or extra) and nothing in the
 *     final round; my landing's sound slot is in the manifest with its file (Joe's pick, 5 Dec 2026).
 *
 *   bun scripts/race-lanes-check.tsx
 */
import { readFileSync } from "node:fs";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";

import { LANE_MIN, LANE_TOP, RACE_LANES_FROM, laneHeight, laneOrder, laneX, lanesBlockHeight } from "../src/lib/duel/raceLanes";
import { SOUND_MANIFEST as MANIFEST } from "../src/lib/fx/manifest";

const failures: string[] = [];
let passes = 0;
function check(ok: boolean, message: string): void {
  if (ok) passes++;
  else failures.push(message);
}

/* 1. Geometry. */
{
  check(laneX(0) === 0 && laneX(200) === 1 && laneX(100) === 0.5, "x on 0–200");
  check(laneX(180, 150) === 0.75 && laneX(-5) === 0 && laneX(260) === 1, "clamped to the game's maximum and to 0–200");
  const order = laneOrder([
    { slot: 1, name: "You", isMe: true, score: 182 },
    { slot: 2, name: "Sam", isMe: false, score: 194 },
    { slot: 3, name: "Jo", isMe: false, score: 182 },
    { slot: 4, name: "Kai", isMe: false, score: null },
    { slot: 5, name: "Ava", isMe: false, score: 97 },
  ]);
  check(order.map((l) => l.slot).join() === "2,1,3,5,4", `place order, a tie in seat order, no score last (${order.map((l) => l.slot).join()})`);
  check(order[1]!.x === order[2]!.x, "a shared score shares the column");
  check(order.map((l) => l.index).join() === "0,1,2,3,4", "one lane each");
  check(order.filter((l) => l.lead).map((l) => l.slot).join() === "2", "the leader");
  check(order[4]!.x === null, "no dot before a score lands");
  const tie = laneOrder([{ slot: 1, name: "A", isMe: false, score: 150 }, { slot: 2, name: "B", isMe: true, score: 150 }, { slot: 3, name: "C", isMe: false, score: 20 }]);
  check(tie.filter((l) => l.lead).length === 2, "a shared top: both lead");
  check(laneOrder([{ slot: 1, name: "A", isMe: true, score: 0 }, { slot: 2, name: "B", isMe: false, score: 0 }, { slot: 3, name: "C", isMe: false, score: 0 }]).every((l) => !l.lead), "nobody leads on 0");
  // 16 players on a 375 × 667 reveal: the stage's spare height there is about 330 px (the gallery's frame).
  check(laneHeight(16, 330) >= LANE_MIN && lanesBlockHeight(16, laneHeight(16, 330)) <= 330 + 16 * 0 + LANE_TOP, `16 lanes fit 375 × 667 (${laneHeight(16, 330)} px each)`);
  for (let n = RACE_LANES_FROM; n <= 16; n++)
    for (const avail of [200, 330, 500])
      check(laneHeight(n, avail) >= LANE_MIN && laneHeight(n, avail) <= 40, `${n} lanes in ${avail} px: ${laneHeight(n, avail)} px`);
}

/* 2. Drawing. */
{
  const { RaceLanes } = await import("../src/components/results/RaceLanes");
  const look = (colour: number) => ({ colour, icon: null }) as never;
  const players = Array.from({ length: 16 }, (_, i) => ({
    slot: i + 1,
    name: ["You", "Sam", "Jo", "Priya", "Alex", "Kai", "Morgan", "Robin", "A very long player name", "Ava", "Noah", "Leo", "Mia", "Zara", "Ellis", "Remi"][i]!,
    isMe: i === 0,
    score: i === 15 ? null : [176, 196, 188, 188, 181, 172, 166, 160, 151, 149, 140, 133, 121, 108, 90][i]!,
    look: look(i),
  }));
  const html = renderToStaticMarkup(React.createElement(RaceLanes, { players, type: "matchup", best: 181, animate: false }));
  check((html.match(/data-lane="/g) ?? []).length === 16, "16 lanes: everyone, never a top 8");
  check((html.match(/data-dot="/g) ?? []).length === 15, "a dot for every stored score");
  const dots = [...html.matchAll(/data-dot="(\d+)"/g)].map((m) => m[1]);
  check(dots[dots.length - 1] === "1", "mine drawn last (on top)");
  check((html.match(/data-lane-best/g) ?? []).length === 1 && /data-lane="1" data-me=""[\s\S]*?data-lane-best/.test(html), "my best's tick, in my lane only");
  for (const g of ["faint", "star", "flag"]) check(new RegExp(`data-lane-guide="${g}"`).test(html), `the ${g} guide`);
  const text = html.replace(/<[^>]*>/g, " ");
  check(!/\d/.test(text), `no number in the lanes (${text.match(/\d+/)?.[0] ?? ""})`);
  check(/aria-label="Sam leads; you are 5th of 16"/.test(html), `screen readers: the order, never a score (${html.match(/aria-label="([^"]*)"/)?.[1]})`);
  check(/data-lead=""/.test(html) && (html.match(/data-lane-spark/g) ?? []).length === 1, "one spark, on the leader");
  const css = readFileSync("src/components/results/raceLanes.css", "utf8");
  check(!/#[0-9a-fA-F]{3,8}\b|rgb\(|hsl\(/.test(css.replace(/\/\*[\s\S]*?\*\//g, "")) && !/@keyframes/.test(css), "tokens only, no CSS keyframes (the run is Web Animations, never under reduced motion)");
  check(/\.race-lane\[data-me\] \.race-line \{[^}]*var\(--jz-gold\)/.test(css), "my lane in gold");
  const src = readFileSync("src/components/results/RaceLanes.tsx", "utf8");
  check(/prefersReducedMotion\(\)/.test(src) && /fill: "backwards"/.test(src), "reduced motion: in place; the run starts from 0 and ends where the markup put it");
}

/* 3. Where. */
{
  const arcade = readFileSync("src/components/duel/ArcadeReveal.tsx", "utf8");
  check(/players\.length >= RACE_LANES_FROM \? \(\s*<RaceLanes/.test(arcade) && /<ArcadeScoreChart/.test(arcade), "arcade: lanes from 3 players, the snake for 2");
  const reveal = readFileSync("src/components/duel/AnswerReveal.tsx", "utf8");
  check(/const lanesOn = !practice && !finalRound && !!players && players\.length >= RACE_LANES_FROM/.test(reveal), "puzzles: rooms of 3 or more, never practice or the final round");
  check(/data-race-hidden=\{lanesOn && roomView \? "" : undefined\}/.test(reveal) && /\[data-race-hidden\] \{\s*visibility: hidden;/.test(readFileSync("src/components/results/raceLanes.css", "utf8")), "the board stays laid out under the lanes (its size never changes)");
  check(/aria-label="Who’s ahead"/.test(reveal) && /aria-pressed=\{roomView\}/.test(reveal), "the header button, named and pressed");
  const server = readFileSync("src/lib/duel/reveal.server.ts", "utf8");
  check(/const finalRound = roundNumber >= room\.round_count;/.test(server) && /for \(const row of finalRound \? \[\] : rows\)/.test(server), "the server: nothing in the final round");
  check(/progress\.push\(\{ playerSlot: row\.player_slot, score: row\.score \}\);/.test(server), "the server: a puzzle row's stored score alone");
  const slot = (MANIFEST as Record<string, { url: string | null }>)["shared.lanes.land"];
  check(!!slot && slot.url === "/sounds/shared.lanes.land.mp3", "my landing's sound slot, with its file");
}

if (failures.length) {
  console.log(`race-lanes-check: FAIL (${failures.length} of ${passes + failures.length})`);
  for (const f of failures.slice(0, 30)) console.log(`  FAIL ${f}`);
  process.exit(1);
}
console.log(`PASS race-lanes-check: ${passes} checks — the lanes' geometry and drawing, arcade and puzzle reveals, the server's scores`);
