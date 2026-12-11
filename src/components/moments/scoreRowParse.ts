/**
 * The round intro's score parts (lane B, PR 3, 29 Nov 2026; display only): a game's "?" help score text ("Finish: …, 150.
 * Speed: …, up to 40. …"), which the scoring code's own numbers generate, read into the few parts the intro's icon row shows.
 * Pure. scripts/score-row-build.ts builds the checked data file (scoreRowParts.data.ts) from it for every game's Normal
 * round; a level with its own score text is read the same way at run time.
 */
import { scoreSentences } from "@/lib/duel/scoreList";
import { STANDARD_FINISH } from "@/lib/duel/standard/shape";

export type ScoreKind = "finish" | "speed" | "streak" | "main" | "bonus";
export interface RowPart {
  /** The part's label exactly as the "?" help names it (the check finds this line there). */
  label: string;
  /** What the chip shows: the label itself when it fits, else its first words that do. */
  short: string;
  kind: ScoreKind;
  /** The most the part can earn (or the fixed amount, a finish's 150). */
  amount: number;
}
export interface RowEntry {
  total: number;
  parts: RowPart[];
  /** Parts the help lists that the row leaves to "?" (the row holds four at most, the largest first). */
  more: number;
  /** The amounts of the parts the row leaves out, added up (0 when it leaves none): the "Other" chip's share. */
  rest: number;
}

export const MAX_CHIPS = 4;
export const MAX_CHIP_LABEL = 12;

/** A part line of the help: "Label: how, up to N." or "Label: how, N." (a fixed amount). Not progress credit or penalties. */
export const PART_LINE = /^([A-Z][^:.]{0,34}): (.*?),? (up to )?(\d+(?:\.\d+)?)\.$/;
export const NOT_A_PART = /^(Not |Total|Each |When )/;

const kindOf = (label: string, amount: number, index: number, finishSeen: boolean): ScoreKind => {
  const l = label.toLowerCase();
  // A finish is the scoring standard's 150 for completing the puzzle ("Clear 10" or "Cleared 15" are arcade bonuses).
  if (amount === STANDARD_FINISH && /^(finish|solve|crack|complete|defuse|open)\b/.test(l)) return "finish";
  if (/speed|\btime\b|quick|fast/.test(l)) return "speed";
  if (/streak|\brun\b|combo|\bflow\b|chain|in a row|steady|first try/.test(l)) return "streak";
  // The first part of a game with no finish line is its main score.
  return index === 0 && !finishSeen ? "main" : "bonus";
};

/** A chip's name: the label itself when it fits, else its first words that do (never a cut-off word). */
export const shorten = (label: string): string => {
  if (label.length <= MAX_CHIP_LABEL) return label;
  const words = label.split(" ");
  let out = words[0]!;
  for (const w of words.slice(1)) {
    if (`${out} ${w}`.length > MAX_CHIP_LABEL) break;
    out = `${out} ${w}`;
  }
  return out;
};

/** The parts of a score text, the largest four in the text's order. `overrides` are hand edits by label (the builder's). */
export function parseScoreParts(text: string | undefined, total: number, overrides: Record<string, Partial<Pick<RowPart, "short" | "kind">>> = {}): RowEntry {
  const found: RowPart[] = [];
  let finishSeen = false;
  for (const row of scoreSentences(text)) {
    if (NOT_A_PART.test(row)) continue;
    const m = row.match(PART_LINE);
    if (!m) continue;
    const label = m[1]!;
    const amount = Number(m[4]);
    const kind = kindOf(label, amount, found.length, finishSeen);
    if (kind === "finish") finishSeen = true;
    const o = overrides[label] ?? {};
    found.push({ label, short: o.short ?? shorten(label), kind: o.kind ?? kind, amount });
  }
  const keep = new Set([...found].sort((a, b) => b.amount - a.amount).slice(0, MAX_CHIPS));
  const parts = found.filter((p) => keep.has(p));
  const rest = found.filter((p) => !keep.has(p)).reduce((sum, p) => sum + p.amount, 0);
  return { total, parts, more: found.length - parts.length, rest };
}

/** The name of the chip that holds the parts the row has no room for. */
export const OTHER_LABEL = "Other";

/**
 * The chips the intro draws (Joe, 11 Dec 2026, G5): up to four, one line, and they ADD UP to the round's total. A game with
 * four parts or fewer shows them all; a game with more shows its three largest by name and, as the fourth chip, "Other" with
 * the rest (the smallest shown part and every part left out). The data above is unchanged and the "?" help still lists every part.
 */
export function chipsOf(entry: RowEntry): RowPart[] {
  if (entry.more <= 0 || entry.parts.length < MAX_CHIPS) return entry.parts;
  // The smallest part goes into "Other"; of equal amounts the later one in the text (the earlier keeps its name).
  const ranked = entry.parts.map((p, i) => ({ p, i })).sort((a, b) => b.p.amount - a.p.amount || a.i - b.i);
  const merged = ranked[ranked.length - 1]!;
  const named = entry.parts.filter((_, i) => i !== merged.i);
  const other: RowPart = { label: OTHER_LABEL, short: OTHER_LABEL, kind: "bonus", amount: merged.p.amount + entry.rest };
  return [...named, other];
}
