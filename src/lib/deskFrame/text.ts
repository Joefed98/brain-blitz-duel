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

const FIGURE = String.raw`\+?\d[\d,.]*(?: ?(?:\/|of) ?\d+)?(?: (?:km|m|s))?`;
const cap = (word: string) => word.charAt(0).toUpperCase() + word.slice(1);

/**
 * A board's own counts ("0 moves", "Par 12", "Round 2 of 12, 0 right") as figures. `names` are for the bare ones ("0 / 16", "0 km"), in
 * order; a bare figure with no name and a line of plain words are left out, and a figure said twice is shown once.
 */
export function countStats(texts: readonly string[], names: readonly string[] = []): DeskStat[] {
  const out: DeskStat[] = [];
  const bare = [...names];
  for (const part of texts.flatMap((t) => t.split(/, | · /))) {
    const text = part.trim();
    const value = (v: string) => spaced(v.replace(/ of /, " / "));
    let stat: DeskStat | null = null;
    if (new RegExp(`^${FIGURE}$`).test(text)) {
      const label = bare.shift();
      if (label) stat = { label, value: value(text) };
    } else {
      const named = new RegExp(`^([a-z][a-z ]*?) (${FIGURE})$`, "i").exec(text);
      const counted = named ? null : new RegExp(`^(${FIGURE}) ([a-z][a-z ]*)$`, "i").exec(text);
      if (named) stat = { label: cap(named[1]!), value: value(named[2]!) };
      else if (counted) stat = { label: cap(counted[2]!), value: value(counted[1]!) };
    }
    // (A longer line is words, not a figure's name: "a finish allows 2".)
    if (stat && stat.label.split(" ").length <= 2 && !out.some((s) => s.label === stat.label)) out.push(stat);
  }
  return out;
}

/**
 * The game's key list (desktopKeys.ts) as key caps and a line. "← →" is two caps, "I / O" two keys; where a line gives another way to
 * do the same thing ("Click / Space", "S / ↓") the first is drawn, the rest are in the game menu. A held key says so in its words;
 * "plus" joins two keys pressed together.
 */
export function keyLines(keys: readonly (readonly [string, string])[] | undefined): (readonly [string[], string])[] {
  return (keys ?? []).map(([key, action]) => {
    const pair = /^(\S) \/ (\S)$/.exec(key);
    const caps = (pair && !/[←→↑↓]/.test(key) ? `${pair[1]} ${pair[2]}` : key)
      .replace(/ ?\([^)]*\)/, "")
      .replace(/^Hold (?=\S)/, "")
      .split(/ or | \/ |, /)[0]!
      .replace(/^Arrows$/, "← ↑ ↓ →")
      .replace(" + ", " plus ")
      .trim();
    const words = action.charAt(0).toUpperCase() + action.slice(1);
    return [/^[A-Z][a-z]+(?: (?!plus)[a-z]+)*$/.test(caps) ? [caps] : caps.split(" "), /\bhold\b/i.test(key) && caps !== "Hold" ? `Hold: ${action}` : words] as const;
  });
}

/** The player to beat: the one just ahead of you in the room, or just behind when you lead. Someone who has left is passed over. */
export function rivalOf(rows: readonly RoomPanelRow[], mySlot: number): RoomPanelRow | undefined {
  const mine = rows.findIndex((r) => r.slot === mySlot);
  const ahead = rows.slice(0, Math.max(0, mine)).reverse();
  const here = (r: RoomPanelRow) => !r.left;
  return ahead.find(here) ?? rows.slice(mine + 1).find(here) ?? ahead[0] ?? rows[mine + 1];
}

const ordinal = (n: number) => `${n}${n % 100 > 10 && n % 100 < 14 ? "th" : (["th", "st", "nd", "rd"][n % 10] ?? "th")}`;

/** The right board's first two lines: how far you are from the player to beat, after the last round everyone has seen. */
export function gapLine(rows: readonly RoomPanelRow[], mySlot: number, round: number): { title: string; name?: string; sub: string } {
  const after = round > 1 ? `After round ${round - 1}` : "Before round 1";
  const me = rows.find((r) => r.slot === mySlot);
  // Where the board can't show everyone, it says where you are among them.
  const sub = round > 1 && me && rows.length > DESK_ROWS ? `${ordinal(me.position)} of ${rows.length}, after round ${round - 1}` : after;
  const other = rivalOf(rows, mySlot);
  if (!me || !other || round <= 1) return { title: "Standings", sub };
  const gap = other.total - me.total;
  const name = other.name || "Player";
  const lead = gap > 0 ? `${gap} behind` : gap < 0 ? `${-gap} ahead of` : "Level with";
  // A long name takes a line of its own rather than shrinking the whole title.
  return `${lead} ${name}`.length > 17 ? { title: lead, name, sub } : { title: `${lead} ${name}`, sub };
}

/** The most players the right board shows in full; a bigger room shows the first three and the three round you. */
export const DESK_ROWS = 7;

/**
 * The standings drawn, and where a space goes in them (the row it stands above, or -1). Up to seven players: everyone. Eight or more:
 * the first three, a space, then you with the player each side of you. With one side board (`few`): the first few, and always you.
 */
export function standingsShown(rows: readonly RoomPanelRow[], mySlot: number, few?: number): { shown: readonly RoomPanelRow[]; space: number } {
  const mine = Math.max(0, rows.findIndex((r) => r.slot === mySlot));
  if (few !== undefined) {
    if (mine < few) return { shown: rows.slice(0, few), space: -1 };
    return { shown: [...rows.slice(0, few - 1), rows[mine]!], space: mine > few - 1 && few > 1 ? few - 1 : -1 };
  }
  if (rows.length <= DESK_ROWS) return { shown: rows, space: -1 };
  const from = Math.min(Math.max(3, mine - 1), rows.length - 3);
  return { shown: [...rows.slice(0, 3), ...rows.slice(from, from + 3)], space: from > 3 ? 3 : -1 };
}

const WORDS = ["", "", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve", "thirteen", "fourteen", "fifteen", "sixteen"];

export function stillPlayingLine(players: number, finished: number): string {
  if (finished > 0) return `${finished} of ${players} finished`;
  return players === 2 ? "Both still playing" : players > 2 ? `All ${WORDS[players] ?? players} still playing` : "Still playing";
}
