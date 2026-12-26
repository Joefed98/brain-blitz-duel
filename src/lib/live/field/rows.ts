/**
 * How a live match is kept (audit findings 5 and 16): small rows of text, so no row grows with the match and a save never
 * writes the whole of it again. The Durable Object keeps them in SQLite, the checks in a Map; both run this class.
 *
 *  - The head: who plays what, the clock and the deadlines, how far the match is stored. Rewritten every two seconds.
 *  - The journal: one row for each batch of inputs taken, written before any phone is told they were.
 *  - Once over: the record, in the head or (a long one) in pieces of its own, and the journal goes.
 */
import type { FieldRow } from "./host";
import { decodeFieldRecord } from "./record";

export interface LiveRows {
  read(id: number): string | null;
  write(id: number, text: string): void;
  /** Every row from `from` on, in order. */
  from(id: number, before: number): string[];
  erase(id: number, before: number): void;
}

const HEAD = 1;
const JOURNAL = 1_000;
const RECORD = 1_000_000;
const END = 2_000_000;
/** The widest a row may be, characters: a quarter of what SQLite takes in a Durable Object (2 MB). */
export const LIVE_ROW_CHARS = 500_000;
/** A record no longer than this stays in the head's own row. */
const INLINE_CHARS = 250_000;

interface Kept {
  taken: unknown[];
  logs: unknown[][];
  done?: { record: string | null };
}

/** A text in rows of its own from `at` on; the number of them. */
export function writePieces(rows: LiveRows, at: number, text: string): number {
  const pieces = Math.max(1, Math.ceil(text.length / LIVE_ROW_CHARS));
  for (let i = 0; i < pieces; i++) rows.write(at + i, text.slice(i * LIVE_ROW_CHARS, (i + 1) * LIVE_ROW_CHARS));
  return pieces;
}

/** A match's rows, the same for a pair (`FieldRow`) and for a whole room (`CrowdRow`). */
export class LiveMatchRows<Row extends Kept> {
  private next: number | null = null;
  /** `logsOf`: each seat's inputs out of the finished record. */
  constructor(private readonly rows: LiveRows, private readonly logsOf: (record: string, row: Omit<Row, "taken" | "logs">) => Row["logs"]) {}

  load(): Row | null {
    const text = this.rows.read(HEAD);
    if (text === null) return null;
    const { done, seats, ...head } = JSON.parse(text) as Omit<Row, keyof Kept> & { seats: number; done?: { pieces?: number; record?: string | null } };
    const taken = this.rows.from(JOURNAL, RECORD).map((t) => JSON.parse(t) as unknown);
    const none = Array.from({ length: seats }, () => []);
    if (!done) return { ...head, taken, logs: none } as unknown as Row;
    const { pieces, ...rest } = done;
    const record = pieces === undefined ? (rest.record ?? null) : this.rows.from(RECORD, RECORD + pieces).join("");
    const row = { ...head, done: { ...rest, record } } as unknown as Row;
    return { ...row, taken, logs: record === null ? none : this.logsOf(record, row) };
  }

  append(taken: Row["taken"][number]): void {
    this.next ??= JOURNAL + this.rows.from(JOURNAL, RECORD).length;
    this.rows.write(this.next++, JSON.stringify(taken));
  }

  save({ taken: _taken, logs, done, ...head }: Row): void {
    if (!done) return this.rows.write(HEAD, JSON.stringify({ ...head, seats: logs.length }));
    const { record, ...rest } = done;
    const kept = record === null || record.length <= INLINE_CHARS ? { record } : { pieces: writePieces(this.rows, RECORD, record) };
    this.rows.write(HEAD, JSON.stringify({ ...head, seats: logs.length, done: { ...rest, ...kept } }));
    this.rows.erase(JOURNAL, RECORD);
  }

  /** Everything, once it is told and nobody can come back. */
  clear(): void {
    this.rows.erase(0, END);
  }
}

export class FieldRows extends LiveMatchRows<FieldRow> {
  constructor(rows: LiveRows) {
    super(rows, (record, { slots }) => decodeFieldRecord(record, slots.length).logs);
  }
}

/** Rows in memory, for the checks and the try-it page. */
export class MemoryRows implements LiveRows {
  readonly map = new Map<number, string>();
  /** The widest row so far, characters, and the rows written. */
  widest = 0;
  writes = 0;
  read(id: number): string | null {
    return this.map.get(id) ?? null;
  }
  write(id: number, text: string): void {
    this.map.set(id, text);
    this.widest = Math.max(this.widest, text.length);
    this.writes++;
  }
  private ids(id: number, before: number): number[] {
    return [...this.map.keys()].filter((k) => k >= id && k < before).sort((a, b) => a - b);
  }
  from(id: number, before: number): string[] {
    return this.ids(id, before).map((k) => this.map.get(k)!);
  }
  erase(id: number, before: number): void {
    for (const k of this.ids(id, before)) this.map.delete(k);
  }
}
