/**
 * Which room is a tournament's duel or match (24 Dec 2026). They play in ordinary rooms, so the screen that opens one
 * notes the room's code and its event here first, and the finished room hands the player back to that event instead of
 * an ordinary room's last screen. One note is kept, on this device: a player is in one such room at a time, and Home's
 * way back into a room must find it after the app was closed.
 */
import { useMemo } from "react";

const KEY = "duelz-tournament-room:v1";

function store(): Storage | null {
  try {
    return typeof localStorage === "undefined" ? null : localStorage;
  } catch {
    return null;
  }
}

/** Notes that the room `code` plays for event `eventId` (before opening it). */
export function noteTournamentRoom(code: string, eventId: string): void {
  try {
    store()?.setItem(KEY, JSON.stringify({ code: code.toUpperCase(), eventId }));
  } catch {
    /* storage blocked */
  }
}

/** The event the room `code` plays for; null for every other room. */
export function tournamentForRoom(code: string | null | undefined): string | null {
  if (!code) return null;
  try {
    const noted = JSON.parse(store()?.getItem(KEY) ?? "null") as { code?: unknown; eventId?: unknown } | null;
    if (noted?.code !== code.toUpperCase() || typeof noted.eventId !== "string") return null;
    return /^[a-z_]+:\d{4}-\d{2}/.test(noted.eventId) ? noted.eventId : null;
  } catch {
    return null;
  }
}

export function useTournamentRoom(code: string | null | undefined): string | null {
  return useMemo(() => tournamentForRoom(code), [code]);
}
