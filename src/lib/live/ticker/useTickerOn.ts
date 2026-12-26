/**
 * Whether this round has the event ticker (docs/live/ticker.md): the server's switch, asked for as a room opens and again
 * between rounds once the answer is TICKER_FRESH_MS old. A round keeps what it started with, so its game never moves: an
 * answer that lands during play waits for the next round.
 */
import { useEffect, useRef, useState } from "react";

import { checkOverride } from "@/lib/checkOverride";

export const TICKER_FRESH_MS = 120_000;

let held: { on: boolean; at: number } | null = null;
let asking: Promise<boolean> | null = null;

function ask(): Promise<boolean> {
  asking ??= import("./switch.functions")
    .then(({ tickerSwitchFn }) => tickerSwitchFn())
    .then((a) => a?.on === true, () => held?.on ?? false)
    .then((on) => {
      held = { on, at: Date.now() };
      return on;
    })
    .finally(() => {
      asking = null;
    });
  return asking;
}

/** `roundKey` names the round; `playing` is true while its board is up; `fits`: whether this screen has room, asked as it comes up. */
export function useTickerOn(inRoom: boolean, roundKey: string, playing: boolean, fits: () => boolean): boolean {
  const forced = checkOverride<boolean>("__DUELZ_EVENT_TICKER__");
  const [on, setOn] = useState(held?.on ?? false);
  const kept = useRef<{ key: string; on: boolean } | null>(null);
  useEffect(() => {
    if (!inRoom || forced !== undefined || (held && Date.now() - held.at < TICKER_FRESH_MS)) return;
    let live = true;
    void ask().then((answer) => {
      if (live) setOn(answer);
    });
    return () => {
      live = false;
    };
  }, [inRoom, roundKey, forced]);
  if (!playing) kept.current = null;
  else if (kept.current?.key !== roundKey) kept.current = { key: roundKey, on: (forced ?? on) && fits() };
  return kept.current?.on ?? false;
}
