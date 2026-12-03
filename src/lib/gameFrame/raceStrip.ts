/**
 * The race strip's rules (stage 2a PR 4, 29 Nov 2026; Joe: hidden from players until stage 3; every arcade game in a room since the header build). Pure, no React, no
 * sim import (the shell must not pull a game's sim into its chunk): a game's own progress is turned into 0–1 by whoever feeds the
 * strip (stage 3: Apex's ghosts, `s / RACING_TOTAL`). Display only; nothing here touches a sim, an input log or a score.
 */

/**
 * Whether a round has a race strip: every arcade game in a room (stage 3 feeds it, a race on the course or on the score), never a
 * puzzle, Practice or the Daily. (It was Apex alone until the header build, 30 Nov 2026.) The strip sits in the header's round line.
 */
export function hasRaceStrip(arcade: boolean, room: boolean): boolean {
  return arcade && room;
}

/** The strip says nothing until at least this many racers are on it (you alone have nobody to be ahead of). */
export const RACE_STRIP_MIN_RACERS = 2;

export interface RaceStripRacer {
  /** A stable key (the room's public seat key; never an account id). */
  id: string;
  /** The racer's player colour (a `PLAYER_COLOURS` swatch). */
  colour: string;
  /** 0 at the line, 1 at the finish flag; see `raceProgress`. */
  progress: number;
  /** This phone's own racer (drawn larger, ringed, on top). */
  me?: boolean;
  /** Past the flag: rests on it. */
  finished?: boolean;
}

/** A distance along the race as 0–1 (`total` is the race's whole length in the game's own units). */
export function raceProgress(distance: number, total: number): number {
  if (!(total > 0) || !Number.isFinite(distance)) return 0;
  return Math.min(1, Math.max(0, distance / total));
}

/** Racers furthest along first, ties by id so every phone orders them alike. */
export function raceOrder<T extends { id: string; progress: number }>(racers: readonly T[]): T[] {
  return [...racers].sort((a, b) => b.progress - a.progress || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
}

/** 1-based place of the racer with this id (level racers share the better place), or null when not on the strip. */
export function racePlaceOf(racers: readonly RaceStripRacer[], id: string): number | null {
  const mine = racers.find((r) => r.id === id);
  if (!mine) return null;
  return 1 + racers.filter((r) => r.progress > mine.progress).length;
}

export function ordinal(n: number): string {
  const tens = n % 100;
  if (tens >= 11 && tens <= 13) return `${n}th`;
  return `${n}${({ 1: "st", 2: "nd", 3: "rd" } as Record<number, string>)[n % 10] ?? "th"}`;
}

/** Whether a strip with these racers shows anything. */
export function raceStripShows(racers: readonly RaceStripRacer[]): boolean {
  return racers.length >= RACE_STRIP_MIN_RACERS;
}

/** The strip's one accessible line: "You are 2nd of 5 in the race." (no colours, no names). */
export function raceStripLabel(racers: readonly RaceStripRacer[]): string {
  const me = racers.find((r) => r.me);
  if (!me) return `${racers.length} racers`;
  const place = racePlaceOf(racers, me.id) ?? 1;
  return `${me.finished ? "You finished" : "You are"} ${ordinal(place)} of ${racers.length} in the race`;
}
