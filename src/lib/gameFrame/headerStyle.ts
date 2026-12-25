import { createContext, useContext, useSyncExternalStore, type ReactNode } from "react";

import { DEFAULT_GAME_TIMER, GAME_TIMERS, type GameTimer } from "@/config/gameFrameConfig";
import { checkOverride } from "@/lib/checkOverride";

/**
 * The game timer the player chose (Settings → Appearance → Game timer; src/config/gameFrameConfig.ts), kept on this
 * device like the other appearance settings. A check can stand one in (window.__DUELZ_GAME_TIMER__); a production
 * build reads only the stored choice and the default.
 */
export const GAME_TIMER_KEY = "duelz-game-timer:v1";
const EVENT = "duelz-game-timer-change";

const isTimer = (v: unknown): v is GameTimer => typeof v === "string" && (GAME_TIMERS as readonly string[]).includes(v);

export function gameTimerNow(): GameTimer {
  const forced = checkOverride<string>("__DUELZ_GAME_TIMER__");
  if (isTimer(forced)) return forced;
  if (typeof window !== "undefined") {
    try {
      const stored = window.localStorage.getItem(GAME_TIMER_KEY);
      if (isTimer(stored)) return stored;
    } catch {
      /* the default */
    }
  }
  return DEFAULT_GAME_TIMER;
}

export function setGameTimer(choice: GameTimer): void {
  if (!isTimer(choice)) return;
  try {
    window.localStorage.setItem(GAME_TIMER_KEY, choice);
  } catch {
    /* this visit only */
  }
  window.dispatchEvent(new Event(EVENT));
}

function subscribe(fn: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  const storage = (e: StorageEvent) => e.key === GAME_TIMER_KEY && fn();
  window.addEventListener(EVENT, fn);
  window.addEventListener("storage", storage);
  return () => {
    window.removeEventListener(EVENT, fn);
    window.removeEventListener("storage", storage);
  };
}

/** The player's game timer, kept current as Settings changes it. */
export function useGameTimer(): GameTimer {
  return useSyncExternalStore(subscribe, gameTimerNow, () => DEFAULT_GAME_TIMER);
}

/** Where a TimerBar draws: the header, or the arena's side panel (larger). */
export type TimerPlace = "header" | "panel";
/**
 * "hybrid" is the live phone header's one look (Hybrid A with the red countdown, signed Dec 2026; docs/mockups/game-header-dec-2026/
 * final/README.md): a 46 px ring round the game's 28 px motif, red digits in place of the motif for the last ten seconds. The
 * player's stored choice (Bar, Ring or Chip) now applies to the computer's side panel only (Settings → Appearance → Panel timer).
 */
export interface TimerLook {
  /** "groove" is the framed game screen's (lib/deskFrame/): the charge standing in the groove left of the board. */
  kind: GameTimer | "hybrid" | "groove";
  place: TimerPlace;
  /** The hybrid ring's centre above ten seconds: the game's motif (GameLayout passes it). */
  motif?: ReactNode;
}

/** Set by GameLayout (the header) and the arena panel; a TimerBar outside either draws the ring. */
export const TimerLookContext = createContext<TimerLook>({ kind: "ring", place: "header" });
export const useTimerLook = () => useContext(TimerLookContext);

/**
 * Not drawn any more (stage 2a PR 1, 29 Nov 2026: every timer look is colour only, no numbers; lib/gameFrame/timerColour.ts).
 * Kept because game-controls-check pins it; the last ten seconds are `TIMER_FINAL_MS`.
 */
export const BAR_SECONDS_FROM_MS = 10_000;

/** m:ss (the rated screens' clock; the game timer's chip no longer shows it). */
export function clockText(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}
