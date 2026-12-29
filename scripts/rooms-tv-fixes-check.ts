/**
 * rooms-tv-fixes-check (rooms and TV fixes, Dec 2026; the rooms audit's F2, F3 and F7, docs/audit-dec-2026/rooms-and-tv.md
 * on the audit's branch). Pure rules, no browser, no database:
 *
 *  F3. An arcade round's puzzle phase waits ARCADE_LATE_RUN_MS (5 s) for a late run only while someone still owing an
 *      answer is here: once everyone missing is away it closes at the round's own time-out and grace, as a puzzle
 *      round's; a missing player who is here still gets the full wait; everyone in still closes at once.
 *  F2. The TV asks again just after its phase is due (tvPhaseDueAtMs, tvNextPollMs), once more if the room hadn't moved,
 *      never more often than that or less often than TV_POLL_MS; the due times are the phones' own phase lengths; its voice
 *      lines play up to TV_VOICE_LATE_MS (3 s) late, the round title's number up to TV_TITLE_VOICE_LATE_MS (1.8 s).
 *  F7. The TV's round scores take the phones' order (score, then time used) and places (level rows share; everyone on 0
 *      shares one place), not seat order.
 *  F10. (Joe's option (b), 11 Dec 2026) A player who has gone by the end (missed rounds, or unseen AWAY_MS) keeps their
 *      place and is marked "Left" on the final screens, phones and TV; the ranking is unchanged and a player who comes
 *      back loses the tag.
 *
 *   bun scripts/rooms-tv-fixes-check.ts
 */
import {
  ARCADE_LATE_RUN_MS,
  ROOM_CLOSE_GRACE_MS,
  puzzleCloseReason,
  roomAwayCloseMs,
  roomPuzzleCloseMs,
} from "../src/lib/duel/roomClose";
import { puzzleDurationMs, roomRevealMs } from "../src/lib/duel/catalogue";
import { roundResultOrder } from "../src/lib/duel/resultPresentation";
import { roundPlaces, tieMarks } from "../src/lib/duel/tieDisplay";
import { DUEL_START_MS, ROUND_TITLE_MS } from "../src/lib/duel/startPresentation";
import { INTRO_MS, NEXT_ROUND_AUTO_MS, STANDINGS_MS, type PuzzleData, type RoundResultRow } from "../src/lib/duel/types";
import { AWAY_MS, FINAL_SCORES_IN_MS, goneAtEnd } from "../src/lib/duel/roomFlow";
import { standings } from "../src/lib/duel/scoring";
import { TV_DUE_FOLLOW_MS, TV_DUE_POLL_MS, TV_POLL_MS, tvNextPollMs } from "../src/lib/tv/tv";
import { tvPhaseDueAtMs, tvRoundScores } from "../src/lib/tv/tv.server";
import { readFileSync } from "node:fs";

let passes = 0;
const failures: string[] = [];
function check(ok: boolean, label: string): void {
  if (ok) passes++;
  else {
    failures.push(label);
    console.log(`  FAIL ${label}`);
  }
}

/* ------------------------------------------------------------------ F3 */
{
  const arcade = { type: "snake", seed: 1 } as unknown as PuzzleData;
  const puzzle = { type: "numpyramid", seed: 1 } as unknown as PuzzleData;
  const run = puzzleDurationMs(arcade);
  check(roomAwayCloseMs(arcade) === run + ROOM_CLOSE_GRACE_MS, "F3: the away close is the round's own time-out and grace");
  check(roomPuzzleCloseMs(arcade) === run + ARCADE_LATE_RUN_MS + ROOM_CLOSE_GRACE_MS, "F3: the arcade close with someone here still waits the 5 s late run");
  check(roomAwayCloseMs(puzzle) === roomPuzzleCloseMs(puzzle), "F3: a puzzle round's close is unchanged (it never waited for a late run)");
  const at = (ms: number, missingAway: boolean) => puzzleCloseReason(arcade, ms, 3, 4, missingAway);
  check(at(run + ROOM_CLOSE_GRACE_MS + 1, true) === "timer", "F3: everyone missing away: closes just after the time-out and grace");
  check(at(run + ROOM_CLOSE_GRACE_MS - 1, true) === null, "F3: everyone missing away: never before the time-out and grace");
  check(at(run + ROOM_CLOSE_GRACE_MS + 1, false) === null, "F3: a missing player who is here: still the late-run wait");
  check(at(run + ARCADE_LATE_RUN_MS + ROOM_CLOSE_GRACE_MS + 1, false) === "timer", "F3: a missing player who is here: closes after the full wait, as before");
  check(puzzleCloseReason(arcade, 100, 4, 4, true) === "all_answered" && puzzleCloseReason(arcade, 100, 4, 4) === "all_answered", "F3: everyone in still closes at once");
  check(puzzleCloseReason(arcade, run + ARCADE_LATE_RUN_MS + ROOM_CLOSE_GRACE_MS + 1, 3, 4) === "timer", "F3: the old four-argument call is unchanged");
  // Both the phone and the server pass who is missing and away.
  const route = readFileSync("src/routes/duel.$code.tsx", "utf8");
  const server = readFileSync("src/lib/duel/duel.functions.ts", "utf8");
  check(/missingAllAway && awayClosesAt !== null && now > awayClosesAt/.test(route), "F3: the room page moves on at the away close");
  check(/puzzleCloseReason\(puzzle, elapsed, answered, waitingOn\.length, missingAllAway\)/.test(server) && /missing\.every\(\(p\) => !isHere\(p, Date\.now\(\)\)\)/.test(server), "F3: the server's advance reads who is missing and away");
}

/* ------------------------------------------------------------------ F2 */
{
  const start = 1_000_000;
  const room = (phase: string, round = 1) =>
    ({ status: "in_progress", phase, phase_started_at: new Date(start).toISOString(), current_round: round, round_count: 3 }) as never;
  const arcade = { type: "snake", seed: 1 } as unknown as PuzzleData;
  const due = (phase: string, round = 1) => tvPhaseDueAtMs(room(phase, round), arcade, () => 7_777);
  check(due("starting") === start + DUEL_START_MS, "F2: Prepare to Duel is due at DUEL_START_MS");
  check(due("round_title") === start + ROUND_TITLE_MS, "F2: the round title at ROUND_TITLE_MS");
  check(due("intro") === start + INTRO_MS, "F2: the intro at INTRO_MS");
  check(due("puzzle") === start + roomPuzzleCloseMs(arcade), "F2: the puzzle phase at the room's own close");
  check(due("reveal") === start + roomRevealMs(arcade), "F2: the reveal at its own length");
  check(due("result") === start + NEXT_ROUND_AUTO_MS && due("result", 3) === start + FINAL_SCORES_IN_MS, "F2: results at 8 s; the last round's at FINAL_SCORES_IN_MS");
  check(due("standings") === start + STANDINGS_MS, "F2: standings at STANDINGS_MS");
  check(due("winner_reveal") === start + 7_777, "F2: the winner reveal at its scene's length");
  check(due("veto") === null && tvPhaseDueAtMs({ ...(room("puzzle") as object), status: "waiting" } as never, arcade, () => 0) === null, "F2: no due time in the lobby or a format's own screen");

  check(tvNextPollMs(null, 0, false) === TV_POLL_MS, "F2: no due time: the regular poll");
  check(tvNextPollMs(10_000, 0, false) === TV_POLL_MS, "F2: due far off: the regular poll");
  check(tvNextPollMs(1_000, 0, false) === 1_000 + TV_DUE_POLL_MS, "F2: due within the poll: asks just after it's due");
  check(tvNextPollMs(1_000, 1_000 + TV_DUE_POLL_MS, false) === TV_DUE_FOLLOW_MS, "F2: due and the room hasn't moved: one quick follow-up");
  check(tvNextPollMs(1_000, 1_000 + TV_DUE_POLL_MS + TV_DUE_FOLLOW_MS, true) === TV_POLL_MS, "F2: after the follow-up: the regular poll");
  let fastest = Infinity;
  for (let now = 0; now < 5_000; now += 37) for (const followed of [false, true]) fastest = Math.min(fastest, tvNextPollMs(2_000, now, followed));
  check(fastest >= 1, "F2: the next poll is never immediate");
  // At most two extra asks a phase: over a 10 s standings screen the TV asks no more than TV_POLL_MS's count plus two.
  {
    let t = 0;
    let asks = 0;
    let followed = false;
    const dueAt = 10_000;
    while (t < 12_000) {
      asks++;
      const f = followed;
      if (t >= dueAt + TV_DUE_POLL_MS) followed = true;
      t += tvNextPollMs(dueAt, t, f);
    }
    check(asks <= Math.ceil(12_000 / TV_POLL_MS) + 2, `F2: a phase costs at most two extra asks (${asks} in 12 s)`);
  }
  const sound = readFileSync("src/components/tv/useTvSound.ts", "utf8");
  check(/TV_VOICE_LATE_MS = 3_000/.test(sound) && /TV_TITLE_VOICE_LATE_MS = 1_800/.test(sound), "F2: the TV's late-voice graces are 3 s and 1.8 s");
  check(/playVoice\("voice\.timesUp"\), TV_VOICE_LATE_MS\)/.test(sound) && /playVoice\("prepareToDuel"\), TV_VOICE_LATE_MS\)/.test(sound), "F2: Time's up and Prepare to duel take the TV's grace");
  const page = readFileSync("src/routes/tv.tsx", "utf8");
  check(/setTimeout\(\(\) => void ask\(\), next\)/.test(page) && /tvNextPollMs\(due, answer\.serverNowMs, followed\)/.test(page), "F2: the TV schedules its next ask from tvNextPollMs");
}

/* ------------------------------------------------------------------ F7 */
{
  const puzzle = { type: "numpyramid", seed: 1 } as unknown as PuzzleData;
  const row = (slot: number, score: number, msRemaining: number) =>
    ({ player_slot: slot, round_number: 2, score, ms_remaining: msRemaining, reaction_avg_ms: null }) as unknown as RoundResultRow;
  const names = new Map([1, 2, 3, 4, 5, 6].map((s) => [s, `P${s}`]));
  // Six players, everyone on 0 with different times (the audit's tie room).
  const zeros = [6, 5, 4, 3, 2, 1].map((s) => row(s, 0, s * 1000));
  const z = tvRoundScores(zeros, 2, names, puzzle)!;
  check(z.length === 6 && z.every((r) => r.place === 1 && r.shared), `F7: everyone on 0 shares one place (${z.map((r) => `${r.slot}:${r.place}`).join()})`);
  // Mixed: 120 twice (time splits them), 90, then two on 0.
  const mixed = [row(1, 120, 10_000), row(2, 120, 30_000), row(3, 90, 5_000), row(4, 0, 40_000), row(5, 0, 1_000)];
  const m = tvRoundScores(mixed, 2, names, puzzle)!;
  check(m.map((r) => r.slot).join() === "2,1,3,5,4" || m.map((r) => r.slot).join() === "2,1,3,4,5", `F7: score first, then less time used (${m.map((r) => r.slot).join()})`);
  check(m.map((r) => `${r.place}${r.shared ? "=" : ""}`).slice(0, 3).join() === "1,2,3" && m[3]!.place === 4 && m[3]!.shared && m[4]!.place === 4, `F7: 120s split by time; the 0s share 4th (${m.map((r) => `${r.slot}:${r.place}`).join()})`);
  // The phones' own order and places, from the same rows (the round results screen's helpers).
  const limit = 90_000;
  const times = new Map(mixed.map((r) => [r.player_slot, Math.max(0, limit - r.ms_remaining)]));
  const phone = roundResultOrder(mixed.map((r) => ({ slot: r.player_slot, roundScore: r.score }) as never), times) as unknown as { slot: number }[];
  const marks = tieMarks(roundPlaces(phone as never, times));
  check(
    phone.map((r) => r.slot).join() === m.map((r) => r.slot).join() && m.every((r) => marks.get(r.slot)?.label.replace("=", "") === String(r.place)),
    "F7: the TV's order and places are the phones' (roundResultOrder, roundPlaces)",
  );
  // A player still in the room who sent no answer is listed on 0, as the phones list them (docs/audit-dec24).
  const silent = tvRoundScores(mixed, 2, names, puzzle, [1, 2, 3, 4, 5, 6])!;
  const last = silent.find((r) => r.slot === 6);
  check(silent.length === 6 && last?.score === 0 && last.place === 4 && last.shared, `no answer: listed on 0, sharing the zeros' place (${JSON.stringify(last)})`);
  check(silent.filter((r) => r.slot !== 6).map((r) => `${r.slot}:${r.place}`).join() === m.map((r) => `${r.slot}:${r.place}`).join(), "no answer: the other rows keep their order and places");
  // Level non-zero scores keep the phones' time rule (tie-display-check's dead heat still shares).
  const heat = roundPlaces([{ slot: 1, roundScore: 50 }, { slot: 2, roundScore: 50 }], new Map([[1, 9], [2, 9]]));
  check(heat.every((p) => p.position === 1), "F7: a dead heat on time still shares");
  const split = roundPlaces([{ slot: 1, roundScore: 50 }, { slot: 2, roundScore: 50 }], new Map([[1, 9], [2, 10]]));
  check(split.find((p) => p.slot === 1)?.position === 1 && split.find((p) => p.slot === 2)?.position === 2, "F7: level non-zero scores still split by time");
  const table = readFileSync("src/components/duel/RoundResultsTable.tsx", "utf8");
  check(/mark && row\.roundScore > 0 \? <Medal/.test(table), "F7: the phones draw no medal for a round scored 0");
  const screen = readFileSync("src/components/tv/TvScreen.tsx", "utf8");
  check(/r\.score > 0 \? `\$\{r\.shared \? "=" : ""\}\$\{r\.place\}` : ""/.test(screen), "F7: the TV labels places as the phones do (\"=2\"; none on 0)");
}

// F10: gone at the end is marked, never re-ranked.
{
  const now = Date.parse("2026-12-11T12:00:00Z");
  const seen = (ago: number) => new Date(now - ago).toISOString();
  const player = (slot: number, ago: number, status: "active" | "inactive" | "left" = "active") =>
    ({ id: `p${slot}`, duel_id: "r", user_id: `u${slot}`, player_slot: slot, display_name: `P${slot}`, status, last_seen_at: seen(ago), joined_at: seen(60_000) }) as never;
  check(!goneAtEnd(player(1, 1_000), now), "F10: a player seen a second ago is here");
  check(!goneAtEnd(player(1, AWAY_MS), now), "F10: seen exactly AWAY_MS ago is still here");
  check(goneAtEnd(player(1, AWAY_MS + 1), now), "F10: unseen longer than AWAY_MS has gone");
  check(goneAtEnd(player(1, 0, "inactive"), now), "F10: a player who missed rounds in a row (inactive) has gone");
  check(!goneAtEnd(player(1, 1_000), now + 0) && goneAtEnd(player(1, 1_000), now + AWAY_MS + 1_001), "F10: checked live: the same row is here, then gone");
  // The ranking reads no presence: the same rows rank the same whoever is away.
  const results = [1, 2, 3].map((slot) => ({ id: `r${slot}`, duel_id: "r", round_number: 1, player_slot: slot, score: [0, 90, 60, 30][slot]!, ms_remaining: 1000, is_correct: true, answer: null, extra: null, created_at: seen(0) })) as unknown as RoundResultRow[];
  const here = standings([player(1, 0), player(2, 0), player(3, 0)], results, 1);
  const gone = standings([player(1, 0), player(2, 60_000), player(3, 0)], results, 1);
  check(JSON.stringify(here.map((r) => [r.slot, r.position])) === JSON.stringify(gone.map((r) => [r.slot, r.position])), "F10: a gone player keeps their place (standings read no presence)");
  const route = readFileSync("src/routes/duel.$code.tsx", "utf8");
  check(/return slot !== mySlot && !!p && goneAtEnd\(p, seenAt\);/.test(route), "F10: phones mark gone players on the final screens, never their own row");
  check(/goneSlot\(r\.slot\) \? \{ \.\.\.r, status: "inactive" as const \} : r/.test(route) && /opponentLeft=\{goneSlot\(opponentSlot\)\}/.test(route), "F10: the podium's rows and the two-player final carry the mark");
  const podium = readFileSync("src/components/duel/Podium.tsx", "utf8");
  check(/left: r\.status === "inactive"/.test(podium), "F10: the podium's top cards carry the mark");
  const cards = readFileSync("src/components/duel/RoomPlayer.tsx", "utf8");
  check(/<span className="room-podium-box">\s*\{shown\}\s*<LeftTag \/>/.test(cards), "F10: a gone player's podium card shows the Left tag on its corner");
  const tvServer = readFileSync("src/lib/tv/tv.server.ts", "utf8");
  check(/p && goneAtEnd\(p, nowMs\) \? \{ \.\.\.row, left: true \} : row/.test(tvServer) && /room\.status === "finished" \|\| room\.phase === "winner_reveal" \? await withPresence/.test(tvServer), "F10: the TV's final standings mark gone players from the heartbeat");
  const screen = readFileSync("src/components/tv/TvScreen.tsx", "utf8");
  check((screen.match(/data-left-tag=""/g) ?? []).length >= 2, "F10: the TV's podium and final table draw Left");
}

console.log(`rooms-tv-fixes-check: ${passes} passed, ${failures.length} failed`);
if (failures.length) {
  console.log("FAIL");
  process.exit(1);
}
console.log("PASS: arcade rounds don't wait for away players' runs, the TV asks at each phase's due time and plays late lines late, the TV's round order and places are the phones', and gone players are marked Left at the end.");
