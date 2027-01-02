/**
 * A phone's end of the show channel (docs/live/server-plan.md section 13). Loaded only once the room's heartbeat has said that a
 * TV is showing the room (phoneShow.ts), so a room without one never fetches it.
 */
import { setRoomSoundsOnTv } from "@/lib/tv/tvSoundGate";
import type { openShowLine, ShowLineDeps } from "./client";
import type { FollowLog } from "../follow/log";
import { nextPieces } from "./pieces";
import { placeIn } from "./pictured";
import { SHOW_FAR_MAX, type ShowMoment } from "./protocol";

/** A phone's live score goes no more often than this, and is said again after a while so that it doesn't go stale on the TV. */
const LIVE_MS = 1_000;
/** After a break, a run is said again from this many sendings back. */
const BACK = 10;

export interface PhoneShow {
  moved(room: RoomSeen): void;
  live(score: number, risk: number | null): void;
  moment(mo: ShowMoment): void;
  /** How far through a puzzle, 0 to 1. */
  far(share: number): void;
  /** This player's own run of `puzzle` as it stands, for a live picture of it (pictured.ts): what of it hasn't gone yet. */
  run(puzzle: { type: string }, log: FollowLog): void;
  react(receipt: string): void;
  /** The player is back on this screen: take the line back if another screen of theirs had it. */
  again(): void;
  stop(): void;
}

/** The room as this phone sees it: `<status>:<phase>`, the round, whether its own answer is in, and everybody's names and looks. */
export interface RoomSeen {
  at: string;
  r: number;
  f: boolean;
  who: string;
}

type Line = ReturnType<typeof openShowLine>;

/**
 * The room's sounds (Joe, 25 Dec 2026: never doubled). A line only ever gives them to the TV: once a TV has said it is here, its
 * own word on its sound holds. "No TV", or a line that is lost, proves nothing, since a TV that lost its own line goes on by
 * asking the app and is still playing. Then the room's heartbeat says whether to take them back (api.ts), as without a line.
 *
 * `onTv`: whether a TV is showing the room now; null while the line is down and nobody knows.
 */
export function startPhoneShow(open: (deps: Pick<ShowLineDeps, "ticket" | "onMessage" | "onHealth">) => Line, ticket: ShowLineDeps["ticket"], onTv: (tv: { on: boolean; sound: boolean } | null) => void, now: () => number = Date.now): PhoneShow {
  let seen: RoomSeen | null = null;
  let tv = false;
  let last: { sc: number; rk: number | null; at: number } | null = null;
  let far: number | null = null;
  /** The run sent so far: its next input, the one before the last few seconds' (said again after a break), and the furthest place. */
  let run = { next: 0, back: [0], at: null as number | null, over: false };
  const say = (): void => {
    if (tv && far !== null) line.send({ v: 1, m: "far", pr: far, ...(seen ? { r: seen.r } : {}) });
  };
  const line = open({
    ticket,
    onMessage: (msg) => {
      if (msg.m !== "tv") return;
      const came = msg.on && !tv;
      tv = msg.on;
      if (msg.on) setRoomSoundsOnTv(msg.sound);
      onTv({ on: msg.on, sound: msg.sound });
      // What the room looks like now, for a TV that has just come.
      if (came && seen) line.send({ v: 1, m: "moved", at: seen.at, r: seen.r, f: seen.f });
      if (came) {
        say();
        // What was on its way when the line went may be lost. Never from the beginning: that is another run (heldRuns.ts).
        run.next = Math.max(Math.min(1, run.next), run.back[0]!);
      }
    },
    onHealth: (healthy) => {
      if (healthy) return;
      tv = false;
      onTv(null);
    },
  });
  const score = (mo?: ShowMoment): void => {
    if (!tv || !last) return;
    line.send({ v: 1, m: "live", sc: last.sc, ...(last.rk === null ? {} : { rk: last.rk }), ...(mo ? { mo } : {}), ...(seen ? { r: seen.r } : {}) });
  };
  return {
    moved(next) {
      const before = seen;
      seen = next;
      const same = before?.at === next.at && before.r === next.r && before.f === next.f;
      if (same && before.who === next.who) return;
      if (!same) {
        last = far = null;
        run = { next: 0, back: [0], at: null, over: false };
      }
      if (tv) line.send({ v: 1, m: "moved", at: next.at, r: next.r, f: next.f, ...(same ? { who: true } : {}) });
    },
    live(sc, rk) {
      if (last && now() - last.at < LIVE_MS) return;
      last = { sc: Math.max(0, Math.round(sc)), rk: rk === null ? null : Math.max(0, Math.round(rk)), at: now() };
      score();
    },
    moment: (mo) => score(mo),
    far(share) {
      const next = Math.round(Math.min(1, Math.max(0, share)) * SHOW_FAR_MAX);
      // Said as it changes: a step at a time, and nobody takes many in a second.
      if (!Number.isFinite(next) || far === next) return;
      far = next;
      say();
    },
    run(puzzle, log) {
      if (!tv || !seen || run.over) return;
      const held = log.taps ?? log.events ?? [];
      // Shorter than what has gone: the stage began again, and that is another run.
      if (held.length < run.next) {
        run.over = true;
        return;
      }
      const at = placeIn(puzzle, log.state);
      if (at !== null) run.at = Math.max(run.at ?? 0, at);
      const { pieces, next } = nextPieces(log, run.next, run.at);
      for (const piece of pieces) line.send({ v: 1, m: "pic", r: seen.r, ...piece });
      run.back = [...run.back, run.next].slice(-BACK);
      run.next = next;
    },
    react: (ok) => tv && line.send({ v: 1, m: "react", ok }),
    again: () => line.again(),
    stop() {
      line.stop();
    },
  };
}
