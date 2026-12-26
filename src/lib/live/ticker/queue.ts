/**
 * The order lines come in (docs/live/ticker.md; the signed "standing still" ticker): as they happened, yours first, GATE_MS
 * apart at the closest. With more than three waiting, the plain finishes among them join as one ("Jo and 3 more finished").
 * Pure: the clock is passed in; EventTicker.tsx draws it.
 */
import type { TickerEvent } from "./tracker";

/** A line with no news behind it leaves after this long. */
export const LIFE_MS = 6000;
export const GATE_MS = 600;
/** The step to the left, and the fade of a line that goes (event-ticker.css uses the same). */
export const SLIDE_MS = 280;
export const FADE_MS = 180;
/** Lines waiting beyond this many: the finishes join. */
export const JOIN_OVER = 3;

export interface TickerLine {
  id: number;
  /** The players it names, the newest finisher first; only the first is written out. */
  slots: readonly number[];
  words: string;
  you: boolean;
  at: number;
}

export class TickerQueue {
  private wait: TickerEvent[] = [];
  private last = -Infinity;
  private next = 1;

  add(events: readonly TickerEvent[]): void {
    this.wait.push(...events);
  }

  clear(): void {
    this.wait = [];
  }

  /** The line to bring in now, if one is due. */
  take(now: number): TickerLine | null {
    if (!this.wait.length || now - this.last < GATE_MS) return null;
    const first = this.wait.find((e) => e.you) ?? this.wait[0]!;
    const took = first.done && this.wait.length > JOIN_OVER ? this.wait.filter((e) => e.done) : [first];
    this.wait = this.wait.filter((e) => !took.includes(e));
    this.last = now;
    return { id: this.next++, slots: took.map((e) => e.slot).reverse(), words: first.words, you: first.you, at: now };
  }
}

export function lineWho(line: Pick<TickerLine, "slots" | "you">, name: (slot: number) => string): string {
  if (line.you) return "You";
  const first = name(line.slots[0]!);
  return line.slots.length === 1 ? first : `${first} and ${line.slots.length - 1} more`;
}
