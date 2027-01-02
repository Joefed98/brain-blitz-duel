/**
 * The TV's half of Connect a TV (pair.ts): it asks for a code, shows it, and asks whether a phone has given it a room. The code and its
 * secret are kept on the TV, so turning it off and on comes back to the same room. Only on a screen let in to the trial (joulz.uk/tv?new=1,
 * once); any other opens exactly as before and asks nothing.
 */
import { useEffect, useRef, useState } from "react";

import { featureBuilt } from "@/lib/roomFeatures/features";
import type { RoomKind } from "@/lib/party/kind";
import { PAIR_FAST_FOR_MS, PAIR_POLL_MS, PAIR_POLL_SLOW_MS } from "./pair";

const TRIAL_KEY = "joulz-tv-connect";
const KEPT_KEY = "joulz-tv-pair";
/** With its room on, a TV asks this often whether it still has it: how soon "Disconnect the TV" clears the screen. */
const PAIR_KEEP_MS = 4_000;
const PAIR_RETRY_MS = 3_000;
const PAIR_BUSY_MS = 15_000;

interface Kept {
  code: string;
  secret: string;
  /** The room it was given, once it has one. */
  room?: { tvCode: string; host: string; kind: RoomKind | null };
}

const store = (): Storage | null => {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
};

/** Lets this screen in to the trial, or says whether it is in. */
export function tvTrial(letIn: boolean): boolean {
  if (typeof window === "undefined" || !featureBuilt("tv")) return false;
  try {
    if (letIn) store()?.setItem(TRIAL_KEY, "1");
    return letIn || store()?.getItem(TRIAL_KEY) === "1";
  } catch {
    return letIn;
  }
}

function readKept(): Kept | null {
  try {
    const kept = JSON.parse(store()?.getItem(KEPT_KEY) ?? "null") as Kept | null;
    return kept && typeof kept.code === "string" && typeof kept.secret === "string" ? kept : null;
  } catch {
    return null;
  }
}
function keep(kept: Kept | null): void {
  try {
    if (kept) store()?.setItem(KEPT_KEY, JSON.stringify(kept));
    else store()?.removeItem(KEPT_KEY);
  } catch {
    /* not kept: a reload starts again with a new code */
  }
}

export interface TvPair {
  /** This screen draws the pairing pages. */
  on: boolean;
  /** The code to show. */
  code: string | null;
  /** The room it was given, while the address still opens that room. */
  room: Kept["room"] | null;
  /** The room has only just come: its welcome hasn't been shown. */
  fresh: boolean;
}

/** `open` is the room code in the address (null: none); `onRoom` moves the TV to a room's code, or with null back to waiting. */
export function useTvPair(trial: boolean, open: string | null, onRoom: (tvCode: string | null) => void): TvPair {
  const [kept, setKept] = useState<Kept | null>(() => (trial ? readKept() : null));
  const [refused, setRefused] = useState(false);
  const [fresh, setFresh] = useState<string | null>(null);
  const keptRef = useRef(kept);
  const openRef = useRef(open);
  openRef.current = open;
  const go = useRef(onRoom);
  go.current = onRoom;
  // A room opened by typing its own code isn't this pairing's: nothing is asked while it is on.
  const own = open === null || kept?.room?.tvCode === open;
  const on = trial && !refused;
  useEffect(() => {
    if (!on || !own) return;
    let live = true;
    let timer: ReturnType<typeof setTimeout> | null = null;
    let since = Date.now();
    const set = (next: Kept | null) => {
      keptRef.current = next;
      keep(next);
      setKept(next);
    };
    const ask = async () => {
      let wait = PAIR_RETRY_MS;
      try {
        const { pairOpenFn, pairPollFn } = await import("./pair.functions");
        const mine = keptRef.current;
        if (!mine) {
          const made = await pairOpenFn();
          if (!live) return;
          if (made?.ok) {
            since = Date.now();
            set({ code: made.code, secret: made.secret });
            wait = PAIR_POLL_MS;
          } else if (made?.reason === "off") return setRefused(true);
          else wait = PAIR_BUSY_MS;
        } else {
          const answer = await pairPollFn({ data: { code: mine.code, secret: mine.secret } });
          if (!live || !answer) return;
          if (answer.state === "waiting") wait = Date.now() - since < PAIR_FAST_FOR_MS ? PAIR_POLL_MS : PAIR_POLL_SLOW_MS;
          else if (answer.state === "busy") wait = PAIR_BUSY_MS;
          else if (answer.state === "room") {
            const room = { tvCode: answer.tvCode, host: answer.host, kind: answer.kind };
            if (JSON.stringify(mine.room) !== JSON.stringify(room)) {
              if (mine.room?.tvCode !== room.tvCode) setFresh(room.tvCode);
              set({ ...mine, room });
            }
            if (openRef.current !== room.tvCode) go.current(room.tvCode);
            wait = PAIR_KEEP_MS;
          } else {
            // Run out, let go, or the room has closed: a new code, at once.
            set(null);
            if (openRef.current !== null) go.current(null);
            wait = 0;
          }
        }
      } catch {
        /* no answer: what is on the screen stands, and it asks again */
      }
      if (live) timer = setTimeout(() => void ask(), wait);
    };
    void ask();
    return () => {
      live = false;
      if (timer) clearTimeout(timer);
    };
  }, [on, own]);
  const room = open !== null && kept?.room?.tvCode === open ? kept.room : null;
  return { on, code: kept?.code ?? null, room, fresh: room !== null && fresh === open };
}
