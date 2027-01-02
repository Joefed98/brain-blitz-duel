/** The words and order of the watching screen (WatchView.tsx). Pure. */
export interface LookRow {
  slot: number;
  name: string;
  /** The number shown by their name: a score, or a share done of a puzzle ("62%"). Null: nothing may be said (or nothing has been yet). */
  value: number | null;
  /** In and finished. Another player's finished score stays closed until the reveal, so it never has a value. */
  finished: boolean;
  me: boolean;
}

/** Still playing by what they have, highest first, then whoever has finished, each in seat order where level. */
export function lookOrder(rows: readonly LookRow[]): LookRow[] {
  const rank = (r: LookRow) => (r.value !== null ? 0 : r.finished ? 2 : 1);
  return [...rows].sort((a, b) => rank(a) - rank(b) || (b.value ?? 0) - (a.value ?? 0) || a.slot - b.slot);
}

const PLACES = ["1st", "2nd", "3rd"];
const place = (i: number): string => PLACES[i] ?? `${i + 1}th`;

/** "2nd, 7 behind Kez": against those whose score is known. The place is only said where everyone's is, or it might not be true. */
export function gapLine(rows: readonly LookRow[], slot: number, unit: "" | "%"): string {
  const known = lookOrder(rows).filter((r) => r.value !== null);
  const i = known.findIndex((r) => r.slot === slot);
  if (i < 0) return "";
  const where = known.length === rows.length && rows.length > 1 ? `${place(i)}, ` : "";
  const mine = known[i]!.value!;
  const gap = (n: number) => `${Math.round(n)}${unit}`;
  const level = known.find((r) => r.slot !== slot && r.value === mine);
  if (level) return `${where}level with ${level.me ? "you" : level.name}`;
  if (i > 0) return `${where}${gap(known[i - 1]!.value! - mine)} behind ${known[i - 1]!.me ? "you" : known[i - 1]!.name}`;
  return known.length > 1 ? `${where}${gap(mine - known[1]!.value!)} ahead` : "";
}

/** Where the cyan meets the red, in per cent from the left: the signed bar's own sums, and never all one colour. */
export function tugAt(left: number | null, right: number | null, unit: "" | "%"): number {
  if (left === null || right === null) return 50;
  return 50 + Math.max(-34, Math.min(34, (left - right) * (unit === "%" ? 1 : 3)));
}

/** "1:02" */
export function clockText(ms: number): string {
  const s = Math.max(0, Math.ceil(ms / 1_000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}
