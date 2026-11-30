/**
 * The final round's stakes line (stage 3 PR 3, 30 Nov 2026; Joe's plan, gallery "Final round: the stakes line"): one line from
 * the stored totals before the final round, telling this player what the round is worth against the player nearest above
 * (or, when leading, the player nearest behind). Shown on the final round's title and during its intro's 3-2-1, gone when
 * play starts. Nothing live: it reads only the standings the room already holds (scoring.ts `standings`, through the round
 * before the final one), in the room's own scoring mode.
 *
 *   leading            "You lead Sam by 12"            (Placings: "You lead Sam by 3 points")
 *   level              "You’re level with Sam"
 *   chasing, in reach  "You need 12 to catch Sam"      (Placings: "You’re 3 points behind Sam")
 *   chasing, too far   "Sam leads you by 230"          (more than the final round's maximum: no false promise)
 *
 * One rule everywhere (Joe, 30 Nov 2026): the line shows where a match or room is decided by total points or placings
 * points, and never where it is decided by games won. `ROOM_FORMATS` below lists every format and how it is decided;
 * `stakesShown` is the one test. Stage 8's winner reveal reuses `stakesFor`, so both screens name the same rival.
 *
 * Pure: no React.
 */
import type { ScoringMode } from "@/lib/duel/scoringMode";

/**
 * Every format a room or match can be, and what decides it (read from each format's own code, 30 Nov 2026):
 *  - room, room_placings: ordinary rooms, by total score (`standings`) or by placings points (scoringMode.ts).
 *  - rated_bo3 / _bo5 / _bo7: W3b's best of N, by games won (`matchClinched`, a game a win).
 *  - rated_ffa4 / _ffa8: W3d's 4- and 8-player rated matches, by placing points over the games (multi/rules.ts), then total.
 *  - arena: W4b's Arena duel, a best of 3 by games won (`arenaDuelClinched` stops it at 2–0).
 *  - category_cup: W4c's Swiss match, a best of 3 by games won (a level match: games, then total, then time).
 *  - championship: W4c's knockout match, a best of 3 by games won (a level match: games, then total, then time, then seed).
 *  - score_attack: W4b's daily tournament, five games played alone, ranked by total score.
 *  - daily, challenge: the Daily and friend challenges, async rooms ranked by total score.
 * The three async formats are decided by points, so the rule shows the line there too; they have no shared final round
 * with rivals still playing, so PR 3 draws it only on a live room's final round (see the gallery's open question).
 */
export const ROOM_FORMATS = {
  room: "points",
  room_placings: "points",
  rated_bo3: "games",
  rated_bo5: "games",
  rated_bo7: "games",
  rated_ffa4: "points",
  rated_ffa8: "points",
  arena: "games",
  category_cup: "games",
  championship: "games",
  score_attack: "points",
  daily: "points",
  challenge: "points",
} as const satisfies Record<string, "points" | "games">;

export type RoomFormat = keyof typeof ROOM_FORMATS;

/** What the server says a live room is (roomKindFn): "room" for an ordinary room (the phone adds its scoring mode). */
export type RoomKind = "room" | "rated_bo3" | "rated_bo5" | "rated_bo7" | "rated_ffa4" | "rated_ffa8" | "arena" | "category_cup" | "championship";

/** The one test: the line shows only where total or placings points decide. */
export function stakesShown(format: RoomFormat | null | undefined): boolean {
  return !!format && ROOM_FORMATS[format] === "points";
}

/** The server's answer for a live room (roomFormat.server.ts), with the room's own scoring mode for an ordinary room. */
export function liveRoomFormat(kind: string | null | undefined, mode: ScoringMode): RoomFormat | null {
  if (kind === "room") return mode === "placings" ? "room_placings" : "room";
  return kind && kind in ROOM_FORMATS ? (kind as RoomFormat) : null;
}

/** The scoring mode the line counts in for a format (rated 4- and 8-player matches count placing points). */
export function stakesMode(format: RoomFormat, mode: ScoringMode): ScoringMode {
  return format === "rated_ffa4" || format === "rated_ffa8" ? "placings" : mode;
}

export interface StakesRow {
  slot: number;
  name: string;
  total: number;
  /** Placings rooms: the placing points. */
  points?: number;
}

export type StakesKind = "lead" | "level" | "chase" | "behind";

export interface Stakes {
  kind: StakesKind;
  /** The other player the line is about. */
  name: string;
  /** The gap, in the room's unit (score, or placing points). */
  gap: number;
  unit: "score" | "points";
}

/** One piece of the line: plain words, or a number drawn in gold. */
export type StakesPart = { text: string; gold?: true };

/** The stakes for `mySlot`, or null (no rivals, or not seated). `roundMax` is the final round's game's maximum score. */
export function stakesFor(rows: readonly StakesRow[], mySlot: number, mode: ScoringMode, roundMax: number): Stakes | null {
  const me = rows.find((r) => r.slot === mySlot);
  const others = rows.filter((r) => r.slot !== mySlot);
  if (!me || others.length === 0) return null;
  const points = mode === "placings";
  const value = (r: StakesRow) => (points ? (r.points ?? 0) : r.total);
  const unit = points ? "points" : "score";
  const mine = value(me);
  // Others in a fixed order (by value, then slot), so every phone picks the same rival.
  const byValue = [...others].sort((a, b) => value(a) - value(b) || a.slot - b.slot);
  const above = byValue.filter((r) => value(r) > mine);
  if (above.length) {
    const next = above[0]!;
    const gap = value(next) - mine;
    if (points) return { kind: "chase", name: next.name, gap, unit };
    return { kind: gap <= roundMax ? "chase" : "behind", name: next.name, gap, unit };
  }
  const level = byValue.find((r) => value(r) === mine);
  if (level) return { kind: "level", name: level.name, gap: 0, unit };
  const below = byValue.filter((r) => value(r) < mine);
  const nearest = below[below.length - 1]!;
  return { kind: "lead", name: nearest.name, gap: mine - value(nearest), unit };
}

const NBSP = " ";

/** The line as words and gold numbers (curly apostrophes; numbers kept with their unit). */
export function stakesParts(s: Stakes): StakesPart[] {
  const n = (gap: number): StakesPart => ({ text: s.unit === "points" ? `${gap}${NBSP}${gap === 1 ? "point" : "points"}` : String(gap), gold: true });
  switch (s.kind) {
    case "lead":
      return [{ text: `You lead ${s.name} by ` }, n(s.gap)];
    case "level":
      return [{ text: `You’re level with ${s.name}` }];
    case "chase":
      return s.unit === "points" ? [{ text: "You’re " }, n(s.gap), { text: ` behind ${s.name}` }] : [{ text: "You need " }, n(s.gap), { text: ` to catch ${s.name}` }];
    case "behind":
      return [{ text: `${s.name} leads you by ` }, n(s.gap)];
  }
}

/** The line as one string (screen readers, checks). */
export function stakesText(s: Stakes): string {
  return stakesParts(s)
    .map((p) => p.text)
    .join("");
}
