/**
 * placing-screens-check (Joe, 24 Dec 2026): what a position points room says about itself after the default changed.
 *
 *  1. The photo finish: level on points or one apart there; a Total score room keeps "5 or fewer apart, not level".
 *     Every place that calls one reads the same rule: the podium and two-player lines, the winner scene and the TV.
 *  2. The share image, this device's history and the drop-out banner show the placing points, the total beside them as the
 *     smaller figure; a Total score room, and every history entry already saved, reads as it did.
 *
 *   bun scripts/placing-screens-check.tsx
 */
import { readFileSync } from "node:fs";
import { Window } from "happy-dom";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";

import { DropoutBanner } from "../src/components/duel/DropoutBanner";
import { gameRecord, placingFor, readRoomHistory, recordRoomGame } from "../src/lib/duel/deviceHistory";
import { winnerScene } from "../src/lib/duel/winnerScene";
import { isPhotoFinish, photoFinishRows } from "../src/lib/fx/roomVoices";
import { closeFinish } from "../src/lib/fx/showTimings";
import { bragLine } from "../src/lib/share/brag";
import { roomHeadline } from "../src/lib/share/cards/room";
import { roomShareData, roomShareLine } from "../src/lib/share/roomShare";
import { buildTvView } from "../src/lib/tv/tv.server";
import { playerRow, resultRow, roomRow } from "./place-rule-legacy";
import { roomCheck } from "./room-checks-lib";

const t = roomCheck("placing-screens-check", "position points rooms: the photo finish on points; the share image, device history and drop-out banner show the points with the total beside them; Total score rooms unchanged.");
const { check, section } = t;

const players = [playerRow(1), playerRow(2)];
const puzzles = [1, 2, 3].map(() => ({ type: "snake", tieRev: 1 }));
const room = (mode: string | undefined, over: Record<string, unknown> = {}) => roomRow({ round_count: 3, current_round: 3, round_order: ["snake", "snake", "snake"], puzzles_public: puzzles, created_at: "2026-12-24T10:00:00Z", ...(mode ? { scoring_mode: mode } : {}), ...over });
/** Three rounds between two players from [seat 1, seat 2] scores. */
const games = (rows: [number, number][]) => rows.flatMap(([a, b], i) => [resultRow(1, i + 1, a, 1_000), resultRow(2, i + 1, b, 1_000)]);
// Seat 1 wins two rounds to one (2 pts to 1) and loses on the total, 100 to 200.
const SPLIT = games([[50, 0], [50, 0], [0, 200]]);
// Seat 1 wins all three (3 pts to 0), the totals 3 apart.
const SWEEP = games([[51, 50], [51, 50], [51, 50]]);

/* ------------------------------------------------------------------ 1. the photo finish */
await section("the photo finish", async () => {
  check(isPhotoFinish([9, 9], true) && isPhotoFinish([9, 8, 2], true) && !isPhotoFinish([9, 7], true), "position points: level or one apart, never two");
  check(!isPhotoFinish([0, 0], true), "position points: nobody on 0 has one");
  check(isPhotoFinish([905, 900]) && isPhotoFinish([901, 900]) && !isPhotoFinish([906, 900]) && !isPhotoFinish([900, 900]), "Total score: 1 to 5 apart, as before");
  check(closeFinish([9, 9], true) && !closeFinish([9, 7], true) && closeFinish([9, 7]) && !closeFinish([9, 9]), "the show's close finish is the same rule");
  check(photoFinishRows([{ total: 100, points: 2 }, { total: 200, points: 1 }]) && !photoFinishRows([{ total: 153, points: 3 }, { total: 150, points: 0 }]) && photoFinishRows([{ total: 153 }, { total: 150 }]), "from standings rows: the figure the room ranks by");
  for (const [name, results, mode, want] of [
    ["2 pts to 1", SPLIT, "placings", true],
    ["3 pts to 0 with totals 3 apart", SWEEP, "placings", false],
    ["totals 100 apart", SPLIT, "total", false],
    ["totals 3 apart", SWEEP, "total", true],
  ] as const) {
    check(winnerScene(players, results, 3, mode).close === want, `winner scene, ${mode}, ${name}: ${want ? "a photo finish" : "none"}`);
    const view = buildTvView(room(mode), players, results, 1_001_000);
    check(view.ending?.photoFinish === want && closeFinish(view.standings.slice(0, 2).map((s) => s.total), view.placings) === want, `TV, ${mode}, ${name}: ${want ? "a photo finish" : "none"}, the voice line and the podium alike`);
  }
  const src = (file: string) => readFileSync(file, "utf8");
  check(/photoFinishRows\(rows\)/.test(src("src/components/duel/Podium.tsx")) && /isPhotoFinish\(placings \? \[placings\.mine, placings\.theirs\]/.test(src("src/components/duel/FinalResult.tsx")), "the podium and the two-player result call it on the room's figure");
  const tv = src("src/components/tv/TvScreen.tsx");
  check((tv.match(/closeFinish\(/g) ?? []).length === (tv.match(/closeFinish\([^\n]*view\.placings\)/g) ?? []).length, "and so does the TV everywhere it asks");
});

/* ------------------------------------------------------------------ 2. the three screens */
await section("the share image", async () => {
  const share = (mode: string | undefined, me = 0) => roomShareData({ duel: room(mode), players, results: SPLIT, me: players[me]!, origin: "https://joulz.uk" });
  const points = share("placings");
  const card = points.card as Extract<typeof points.card, { kind: "room" }>;
  check(roomHeadline(card) === "1st of 2 · 2 pts", `position points: the headline is the points (${roomHeadline(card)})`);
  check(card.roomLine === "Room ZK4P · 3 rounds · 100 on score", `position points: the total is in the smaller line (${card.roomLine})`);
  check(card.top.map((r) => r.points).join() === "2,1", "position points: the podium's figures are the points");
  check(JSON.stringify(points).includes("Can you beat 2 pts?"), "position points: the challenge is the points");
  check(JSON.stringify(points).includes("Joulz room – 2 pts, 100 on score"), "position points: the message says the points, then the total");
  check(roomShareLine(2, 6, 612, 1) === "I came 2nd in a 6-round Joulz room – 1 pt, 612 on score.", `one point is "1 pt" (${roomShareLine(2, 6, 612, 1)})`);
  for (const mode of ["total", undefined]) {
    const total = share(mode, 1);
    const old = total.card as typeof card;
    check(roomHeadline(old) === "1st of 2 · 200" && old.roomLine === "Room ZK4P · 3 rounds" && !("points" in old) && !JSON.stringify(total).includes("on score"), `Total score${mode ? "" : " (no stored mode)"}: the image is as it was (${roomHeadline(old)})`);
  }
  // The bragging line's margin: one placing point is close, two aren't; totals keep 1 to 5.
  const brag = (by: number, placing: boolean) => JSON.stringify(bragLine({ beat: { name: "Sam", by, placing } } as never)).includes(`by ${by}`);
  check(brag(1, true) && !brag(2, true) && brag(5, false), "the bragging line: a margin of 1 point, or 1 to 5 on the total");
});

await section("this device's history", async () => {
  const points = gameRecord(room("placings"), players, SPLIT, players[0]!);
  check(points.placing === 2 && points.points === 100 && points.place === 1, "position points: the entry keeps the points and the total");
  const total = gameRecord(room("total"), players, SPLIT, players[1]!);
  check(!("placing" in total) && total.points === 200, "Total score: the entry is as it was");
  check(!("placing" in gameRecord(room("placings"), players, SPLIT, players[0]!, true)), "a rated room's entry is Total score whatever its column says");
  check(placingFor(SPLIT, [players[0]!], 2, 3) === 1, "a player who left still has the points their rounds took");

  const window = new Window({ url: "https://joulz.uk/" });
  Object.assign(globalThis, { window, document: window.document, localStorage: window.localStorage });
  recordRoomGame(total);
  recordRoomGame({ ...points, key: `${points.key}-b` });
  const saved = readRoomHistory();
  check(saved.length === 2 && saved.filter((r) => r.placing === undefined).length === 1, "entries with and without points are both read back");
  for (const file of ["src/routes/profile.tsx", "src/routes/tournaments.tsx"]) {
    const text = readFileSync(file, "utf8");
    check(/r\.placing === undefined \? r\.points\.toLocaleString\("en-GB"\) : ptsLabel\(r\.placing\)/.test(text) && /on score/.test(text), `${file.split("/").at(-1)}: the points as the figure, the total in the small line`);
  }
});

await section("the drop-out banner", async () => {
  const text = (props: Partial<React.ComponentProps<typeof DropoutBanner>>) =>
    renderToStaticMarkup(React.createElement(DropoutBanner, { absentNames: ["Priya"], myTotal: 612, absentTotal: 540, onFinish: async () => {}, ...props })).replace(/<!-- -->/g, "").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ");
  check(text({ placing: { mine: 4, absent: 1 } }).includes("You 4 pts, Priya 1 pt (612–540 on score)."), `position points: points first, then the totals (${text({ placing: { mine: 4, absent: 1 } }).slice(0, 120)})`);
  check(text({ absentNames: ["Priya", "Sam"], absentTotal: null, placing: { mine: 4, absent: null } }).includes("You 4 pts (612 on score)."), "position points, several gone: mine alone");
  check(text({}).includes("You 612, Priya 540.") && !text({}).includes("pts"), "Total score: as it was");
});

t.finish();
