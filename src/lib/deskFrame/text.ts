import type { RoomPanelRow } from "@/components/duel/RoomPanel";

/** The words and figures on the framed game screen's side boards (components/deskFrame/). Pure: no React, no layout. */

export interface DeskStat {
  label: string;
  value: string;
}

const sentence = (s: string) => (s && s === s.toUpperCase() && s !== "TNT" ? s.charAt(0) + s.slice(1).toLowerCase() : s);
const spaced = (v: string) => v.replace(/(\d)\/(\d)/g, "$1 / $2");

/** A value as the side board shows it: its label in sentence case, "7/35" as "7 / 35". */
export function statOf(label: string, value: string): DeskStat {
  return { label: sentence(label), value: spaced(value) };
}

/** A HUD value, which can hold two figures ("1 of 3 · Par 2" is the hole and its par). */
export function hudStats(label: string, value: string): DeskStat[] {
  const [first = "", ...rest] = value.split(" · ");
  const more = rest.map(progressPart);
  return more.every((p): p is DeskStat => p !== null) ? [statOf(label, first), ...more] : [statOf(label, value)];
}

/** The goal line's progress as figures ("0 / 26 pours · Par 20" is two), or the line as it is. */
export function progressStats(line: string): DeskStat[] {
  const parts = line.split(" · ").map(progressPart);
  return parts.every((p): p is DeskStat => p !== null) ? parts : [statOf("Progress", line)];
}

/** "0 of 17 points" → Points 0 of 17; "0 / 26 pours" → Pours 0 / 26; "Par 20" → Par 20; anything else is not a figure. */
function progressPart(text: string): DeskStat | null {
  const counted = /^(\d[\d,.]*(?: ?(?:\/|of) ?\d[\d,.]*)?) ([a-z][a-z ]*)$/i.exec(text.trim());
  if (counted) return { label: counted[2]!.charAt(0).toUpperCase() + counted[2]!.slice(1), value: spaced(counted[1]!) };
  const named = /^([A-Z][a-z ]*?) (\d[\d,.]*(?: ?(?:\/|of) ?\d[\d,.]*)?)$/.exec(text.trim());
  return named ? { label: named[1]!, value: spaced(named[2]!) } : null;
}

/** The game's key list (desktopKeys.ts) as key caps and a line: "← →" is two caps, "Click / Space" is Click or Space. */
export function keyLines(keys: readonly (readonly [string, string])[] | undefined): (readonly [string[], string])[] {
  return (keys ?? []).map(([key, action]) => {
    const caps = key.split(" / ").flatMap((part, i) => {
      const bits = part.split(" ");
      const each = bits.length > 1 && bits.every((b) => b.length <= 2) ? bits : [part];
      return i ? ["or", ...each] : each;
    });
    return [caps, action.charAt(0).toUpperCase() + action.slice(1)] as const;
  });
}

/** The right board's first two lines: how far you are from the player to beat, after the last round everyone has seen. */
export function gapLine(rows: readonly RoomPanelRow[], mySlot: number, round: number): { title: string; name?: string; sub: string } {
  const sub = round > 1 ? `After round ${round - 1}` : "Before round 1";
  const me = rows.find((r) => r.slot === mySlot);
  const other = rows.find((r) => r.slot !== mySlot && !r.left) ?? rows.find((r) => r.slot !== mySlot);
  if (!me || !other || round <= 1) return { title: "Standings", sub };
  const gap = other.total - me.total;
  const name = other.name || "Player";
  const lead = gap > 0 ? `${gap} behind` : gap < 0 ? `${-gap} ahead of` : "Level with";
  // A long name takes a line of its own rather than shrinking the whole title.
  return `${lead} ${name}`.length > 17 ? { title: lead, name, sub } : { title: `${lead} ${name}`, sub };
}

/** How many rows the right board holds at a size that can be read. */
export const DESK_ROWS = 9;

/** The rows drawn: all of them, or in a bigger room the top three and the ones round you. Places are always the true ones. */
export function standingsShown(rows: readonly RoomPanelRow[], mySlot: number): { shown: readonly RoomPanelRow[]; more: number } {
  if (rows.length <= DESK_ROWS) return { shown: rows, more: 0 };
  const mine = Math.max(0, rows.findIndex((r) => r.slot === mySlot));
  const near = DESK_ROWS - 1 - 3;
  const from = Math.min(Math.max(3, mine - Math.floor(near / 2)), rows.length - near);
  const shown = [...rows.slice(0, 3), ...rows.slice(from, from + near)];
  return { shown, more: rows.length - shown.length };
}

const WORDS = ["", "", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve", "thirteen", "fourteen", "fifteen", "sixteen"];

export function stillPlayingLine(players: number, finished: number): string {
  if (finished > 0) return `${finished} of ${players} finished`;
  return players === 2 ? "Both still playing" : players > 2 ? `All ${WORDS[players] ?? players} still playing` : "Still playing";
}
