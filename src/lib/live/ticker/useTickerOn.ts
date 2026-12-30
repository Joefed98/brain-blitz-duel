/**
 * Whether this round has the event ticker (docs/live/ticker.md): the server's switch, asked for as a room opens and again
 * between rounds once the answer is TICKER_FRESH_MS old. A round keeps what it started with, so its game never moves: an
 * answer that lands during play waits for the next round.
 */
import { useEffect, useRef, useState } from "react";

import { checkOverride } from "@/lib/checkOverride";

export const TICKER_FRESH_MS = 120_000;
/**
 * An "off" is asked again this soon (30 Dec 2026): the server says it for a read that failed or was limited too, and it used to
 * stand for two minutes, so one bad answer took the strip off the next rounds.
 */
export const TICKER_OFF_FRESH_MS = 15_000;
/** Kept for the tab, so a phone that reloads during a round draws that round with the strip it had. */
const TICKER_KEPT_KEY = "duelz-ticker-on:v1";

interface Answer {
  on: boolean;
  at: number;
}
function keptAnswer(): Answer | null {
  try {
    const kept = JSON.parse(window.sessionStorage.getItem(TICKER_KEPT_KEY) ?? "null") as Answer | null;
    return kept && typeof kept.on === "boolean" && typeof kept.at === "number" ? kept : null;
  } catch {
    return null;
  }
}
let held: Answer | null = typeof window === "undefined" ? null : keptAnswer();
const fresh = (): boolean => !!held && Date.now() - held.at < (held.on ? TICKER_FRESH_MS : TICKER_OFF_FRESH_MS);
let asking: Promise<boolean> | null = null;

function ask(): Promise<boolean> {
  asking ??= import("./switch.functions")
    .then(({ tickerSwitchFn }) => tickerSwitchFn())
    .then(
      (a) => {
        held = { on: a?.on === true, at: Date.now() };
        try {
          window.sessionStorage.setItem(TICKER_KEPT_KEY, JSON.stringify(held));
        } catch {
          /* Private browsing: it is asked again after a reload. */
        }
        return held.on;
      },
      // No answer isn't an answer: what it was stands, and it is asked again.
      () => held?.on ?? false,
    )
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
    if (!inRoom || forced !== undefined || fresh()) return;
    let live = true;
    let timer = 0;
    const again = () =>
      void ask().then((answer) => {
        if (!live) return;
        setOn(answer);
        if (!answer) timer = window.setTimeout(again, TICKER_OFF_FRESH_MS);
      });
    again();
    return () => {
      live = false;
      window.clearTimeout(timer);
    };
  }, [inRoom, roundKey, forced]);
  if (!playing) kept.current = null;
  else if (kept.current?.key !== roundKey) kept.current = { key: roundKey, on: (forced ?? on) && fits() };
  return kept.current?.on ?? false;
}
