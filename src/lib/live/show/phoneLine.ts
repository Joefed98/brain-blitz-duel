/**
 * A phone's end of the show channel (docs/live/server-plan.md section 13). Loaded only once the room's heartbeat has said that a
 * TV is showing the room (phoneShow.ts), so a room without one never fetches it.
 */
import { setRoomSoundsOnTv } from "@/lib/tv/tvSoundGate";
import type { openShowLine, ShowLineDeps } from "./client";
import type { ShowMoment } from "./protocol";

/** A phone's live score goes no more often than this, and is said again after a while so that it doesn't go stale on the TV. */
const LIVE_MS = 1_000;

export interface PhoneShow {
  moved(room: RoomSeen): void;
  live(score: number, risk: number | null): void;
  moment(mo: ShowMoment): void;
  react(receipt: string): void;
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

/** `onTv`: whether a TV is showing the room now; null while the line is down and nobody knows. */
export function startPhoneShow(open: (deps: Pick<ShowLineDeps, "ticket" | "onMessage" | "onHealth">) => Line, ticket: ShowLineDeps["ticket"], onTv: (tv: { on: boolean; sound: boolean } | null) => void, now: () => number = Date.now): PhoneShow {
  let seen: RoomSeen | null = null;
  let tv = false;
  let last: { sc: number; rk: number | null; at: number } | null = null;
  const line = open({
    ticket,
    onMessage: (msg) => {
      if (msg.m !== "tv") return;
      const came = msg.on && !tv;
      tv = msg.on;
      setRoomSoundsOnTv(msg.on && msg.sound);
      onTv({ on: msg.on, sound: msg.sound });
      // What the room looks like now, for a TV that has just come.
      if (came && seen) line.send({ v: 1, m: "moved", at: seen.at, r: seen.r, f: seen.f });
    },
    onHealth: (healthy) => {
      if (healthy) return;
      tv = false;
      setRoomSoundsOnTv(false);
      onTv(null);
    },
  });
  const score = (mo?: ShowMoment): void => {
    if (!tv || !last) return;
    line.send({ v: 1, m: "live", sc: last.sc, ...(last.rk === null ? {} : { rk: last.rk }), ...(mo ? { mo } : {}) });
  };
  return {
    moved(next) {
      const before = seen;
      seen = next;
      const same = before?.at === next.at && before.r === next.r && before.f === next.f;
      if (same && before.who === next.who) return;
      if (!same) last = null;
      if (tv) line.send({ v: 1, m: "moved", at: next.at, r: next.r, f: next.f, ...(same ? { who: true } : {}) });
    },
    live(sc, rk) {
      if (last && now() - last.at < LIVE_MS) return;
      last = { sc: Math.max(0, Math.round(sc)), rk: rk === null ? null : Math.max(0, Math.round(rk)), at: now() };
      score();
    },
    moment: (mo) => score(mo),
    react: (ok) => tv && line.send({ v: 1, m: "react", ok }),
    stop() {
      line.stop();
    },
  };
}
