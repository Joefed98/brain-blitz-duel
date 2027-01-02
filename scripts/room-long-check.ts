/**
 * room-long-check (30 Dec 2026): Ready and Continue work in every round a room can have. Joe, on the live build: "after
 * about round 7, pressing Continue and Ready does nothing". readyUpFn and continueFn held the round they were sent to the
 * old seven-round limit, so from round 8 every tap read as one for round 7 and was dropped with an "ok".
 *
 * Rooms of two and four players, 12 rounds (the most a room can have) and 10, through the real server functions on a local
 * PostgreSQL. In every round and on each of the three screens that wait for the players: everyone but the last taps and the
 * screen stays; the last taps and it moves on at once, its own timer far from over.
 *
 * Needs the PostgreSQL 16 binaries. No browser.
 *
 *   bun scripts/room-long-check.ts
 */
import { lobby, phaseOf, roomCheck, uid, withRoomHarness } from "./room-checks-lib";
import { MAX_ROUNDS } from "../src/lib/duel/roomSettings";
import { INTRO_WAIT_MS } from "../src/lib/duel/types";

const t = roomCheck("room-long-check", "everyone's Ready and everyone's Continue move the room on at once in every round, two and four players, up to twelve rounds.");
const { check, section } = t;
const USERS = [1, 2, 3, 4].map(uid);

await withRoomHarness(t, "room-long-check", USERS, async (h) => {
  const { q, call, token, duel } = h;
  for (const [count, rounds] of [[2, MAX_ROUNDS], [4, MAX_ROUNDS], [2, 10]] as const) {
    const label = `${count} players, ${rounds} rounds`;
    await section(label, async () => {
      const players = USERS.slice(0, count);
      const id = (await lobby(h, players[0]!, players.slice(1), rounds)).roomId;
      const go = (await call(duel.startRoomFn, { roomId: id }, token(players[0]!))) as { ok: boolean };
      check(go.ok && q(`SELECT round_count FROM public.duels WHERE id = '${id}'`) === String(rounds), `${label}: starts with ${rounds} rounds`);
      const put = (phase: string, round: number) =>
        q(`UPDATE public.duel_players SET last_seen_at = now() WHERE duel_id = '${id}'; UPDATE public.duels SET phase = '${phase}', current_round = ${round}, phase_started_at = now() - interval '1 second' WHERE id = '${id}'`);
      const dead: string[] = [];
      for (let round = 1; round <= rounds; round++) {
        // Ready: the last one starts the 3-2-1 (the intro's clock jumps to it).
        put("intro", round);
        const waited = () => Number(q(`SELECT extract(epoch FROM (now() - phase_started_at)) * 1000 FROM public.duels WHERE id = '${id}'`));
        for (const p of players.slice(0, -1)) await call(duel.readyUpFn, { roomId: id, roundNumber: round }, token(p));
        check(waited() < INTRO_WAIT_MS / 2, `${label}, round ${round}: the intro waits for the last Ready`);
        await call(duel.readyUpFn, { roomId: id, roundNumber: round }, token(players.at(-1)!));
        if (waited() < INTRO_WAIT_MS - 500) dead.push(`round ${round} Ready`);
        // Continue, on the round's results and on the standings; the last round's results wait their fixed time.
        if (round === rounds) continue;
        for (const [screen, next] of [["result", `in_progress:${round}:standings`], ["standings", `in_progress:${round + 1}:round_title`]] as const) {
          put(screen, round);
          for (const p of players.slice(0, -1)) await call(duel.continueFn, { roomId: id, roundNumber: round, phase: screen }, token(p));
          check(phaseOf(h, id) === `in_progress:${round}:${screen}`, `${label}, round ${round}: ${screen} waits for the last Continue`);
          await call(duel.continueFn, { roomId: id, roundNumber: round, phase: screen }, token(players.at(-1)!));
          if (phaseOf(h, id) !== next) dead.push(`round ${round} Continue on ${screen}`);
        }
      }
      check(dead.length === 0, `${label}: every tap counts (${dead.length} did nothing: ${dead.join(", ")})`);
    });
  }
});

t.finish();
