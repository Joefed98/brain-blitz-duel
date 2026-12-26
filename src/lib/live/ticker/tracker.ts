/**
 * What the event ticker says during one round (docs/live/ticker.md): readings in, lines out. It keeps each seat's last known
 * score itself, since a 16-player room hears a seat every four seconds and the strip forgets it after 2.5 (liveSeats.ts).
 *
 * What it never tells:
 *  - in the dark final round, anything but who has finished;
 *  - in a ranked match's last fifth (`quietFromMs`), anything about the other player, a finish included;
 *  - a finished player's score: their readings stop counting the moment they finish, no line is made by passing them, and
 *    from the first finish the resting text is how many are done, not a place.
 * Display only. Pure: the clock is passed in.
 */
import type { PuzzleData } from "@/lib/duel/types";

import { liveHz } from "../budget";
import type { LivePacket } from "../packet";
import { linesFor, OUT_WORDS, WORDS, type GameLine, type Reading } from "./rules";

export interface TickerSeat {
  slot: number;
  name: string;
}

export interface TickerRound {
  puzzle: PuzzleData;
  arcade: boolean;
  mySlot: number;
  /** Every seat in the room, this phone's included. */
  seats: readonly TickerSeat[];
  ranked: boolean;
  /** The room's last round. */
  dark: boolean;
  /** A ranked match's last fifth starts here (server ms); null in a room. */
  quietFromMs: number | null;
  /** The course's own point for a place line (courseMark.ts), once known. */
  mark: number | null;
}

/** One line, as it waits to come in. */
export interface TickerEvent {
  slot: number;
  words: string;
  /** Yours: gold, and first in the queue. */
  you: boolean;
  /** A plain finish: several waiting join as one line. */
  done: boolean;
}

/** The resting text: bold, then quieter. */
export type Rest = readonly [string, string];

interface Heard extends Reading {
  /** The sender's clock at its last score. */
  scT: number | null;
  out: boolean;
}

/** A lead must last a moment, and long enough for everyone to have been heard again, before it is said. */
export const leadHoldMs = (players: number) => 1000 / liveHz(players) + 500;
/** A finish in a game that can end early waits this long for how it ended: the player's next packet, and a little over. */
export const outWaitMs = (players: number) => 1000 / liveHz(players) + 1500;

/** A player not heard from this long after the first who was counts as having no points in the resting text. */
export const SILENT_MS = 10_000;

const ordinal = (n: number) => `${n}${n % 100 > 10 && n % 100 < 14 ? "th" : (["th", "st", "nd", "rd"][n % 10] ?? "th")}`;
const nameOf = (name: string) => name.trim() || "Player";

export class TickerTracker {
  private readonly heard = new Map<number, Heard>();
  private readonly finishedAt = new Map<number, number>();
  private readonly told = new Set<string>();
  private readonly lines: readonly GameLine[];
  private out: TickerEvent[] = [];
  private mine: number | null = null;
  private leader: number | null = null;
  /** The first packet of the round. */
  private since: number | null = null;
  private chase: { slot: number; since: number } | null = null;

  constructor(private readonly round: TickerRound) {
    this.lines = round.dark ? [] : linesFor(round.puzzle, round.ranked);
  }

  /** The other player's part of the round is private now. */
  quiet(serverNow: number): boolean {
    return this.round.quietFromMs !== null && serverNow >= this.round.quietFromMs;
  }

  /** A packet the race feed kept (raceFeed.ts), or a position from Apex's own channel. */
  hear(slot: number, p: Pick<LivePacket, "t" | "sc" | "pr" | "gx" | "o">, now: number, serverNow: number): void {
    if (this.round.dark || this.quiet(serverNow) || slot === this.round.mySlot) return;
    const before = this.heard.get(slot);
    const seat: Heard = before ?? { sc: null, prevSc: null, gapMs: 0, pr: null, gx: null, scT: null, out: false };
    this.since ??= now;
    if (p.o) seat.out = true;
    // A finished player's readings no longer count: the room holds their score until the reveal.
    if (!this.finishedAt.has(slot)) {
      if (p.sc !== undefined) {
        seat.prevSc = seat.sc;
        seat.gapMs = seat.scT === null ? 0 : p.t - seat.scT;
        seat.sc = p.sc;
        seat.scT = p.t;
      }
      if (p.pr !== undefined) seat.pr = p.pr;
      if (p.gx !== undefined) seat.gx = p.gx;
    }
    this.heard.set(slot, seat);
    if (this.finishedAt.has(slot)) return;
    for (const line of this.lines) this.tell(slot, line.words, line.is(seat, this.round.mark));
  }

  /** This phone's own live score. */
  score(sc: number | null): void {
    if (!this.round.dark && sc !== null && !this.finishedAt.has(this.round.mySlot)) this.mine = sc;
  }

  /** The seats whose answer for this round is stored. `late`: they were already done when the ticker came up. */
  finished(slots: Iterable<number>, now: number, late = false): void {
    for (const slot of slots) {
      if (this.finishedAt.has(slot)) continue;
      this.finishedAt.set(slot, now);
      if (late || slot === this.round.mySlot) this.told.add(`${slot}:end`);
    }
  }

  /** One step: the lines that have become true since the last. */
  step(now: number, serverNow: number): TickerEvent[] {
    const quiet = this.quiet(serverNow);
    if (quiet) {
      this.heard.clear();
      this.chase = null;
      this.out = [];
      return [];
    }
    // Only a game that can end early has words for it; `o` from any other says nothing.
    const outWords = this.round.dark ? undefined : OUT_WORDS[this.round.puzzle.type];
    const wait = outWords ? outWaitMs(this.round.seats.length) : 0;
    for (const [slot, at] of this.finishedAt) {
      if (this.told.has(`${slot}:end`)) continue;
      const out = outWords !== undefined && this.heard.get(slot)?.out === true;
      if (!out && now - at < wait) continue;
      this.told.add(`${slot}:end`);
      this.push(slot, out ? outWords : WORDS.done, !out);
    }
    this.lead(now);
    const out = this.out;
    this.out = [];
    return out;
  }

  /** The resting text, or null when nothing true can be said. */
  rest(now: number, serverNow: number): Rest | null {
    const { round } = this;
    if (this.quiet(serverNow)) return [round.seats.length > 2 ? "Scores hidden until everyone finishes" : "Scores hidden until you both finish", ""];
    const others = round.seats.filter((s) => s.slot !== round.mySlot);
    if (!others.length) return null;
    const done = others.filter((s) => this.finishedAt.has(s.slot));
    if (done.length) return others.length === 1 ? [`${nameOf(done[0]!.name)} finished`, ""] : [`${done.length} of ${others.length} done`, ""];
    const nobody: Rest = ["Nobody’s finished yet", ""];
    if (!round.arcade || round.dark || this.mine === null || this.since === null) return nobody;
    // A place once everyone has been heard, or has had long enough (a player who sends nothing has nothing), and someone has a point.
    const silent = now - this.since > SILENT_MS ? 0 : null;
    const scores = others.map((s) => ({ s, sc: this.heard.get(s.slot)?.sc ?? silent }));
    if (scores.some((x) => x.sc === null) || (this.mine === 0 && scores.every((x) => x.sc === 0))) return nobody;
    const me = this.mine;
    const best = scores.reduce((a, b) => (b.sc! > a.sc! ? b : a));
    const place = 1 + scores.filter((x) => x.sc! > me).length;
    const gap = me - best.sc!;
    const who = nameOf(best.s.name);
    return [`${ordinal(place)} of ${round.seats.length}`, gap === 0 ? `Level with ${who}` : gap > 0 ? `${gap} ahead of ${who}` : `${-gap} behind ${who}`];
  }

  private tell(slot: number, words: string, yes: boolean): void {
    const key = `${slot}:${words}`;
    if (!yes || this.told.has(key)) return;
    this.told.add(key);
    this.push(slot, words, false);
  }

  private push(slot: number, words: string, done: boolean): void {
    if (this.round.seats.some((s) => s.slot === slot)) this.out.push({ slot, words, you: slot === this.round.mySlot, done });
  }

  /**
   * The lead: one player strictly ahead of everyone else's last known score for `leadHoldMs`. Said only while both the old
   * leader and the new one are still playing, so passing a finished player says nothing about the score the room is holding.
   */
  private lead(now: number): void {
    const { round } = this;
    if (!round.arcade || round.dark) return;
    let top: { slot: number; sc: number } | null = null;
    let tie = false;
    for (const s of round.seats) {
      const sc = s.slot === round.mySlot ? this.mine : (this.heard.get(s.slot)?.sc ?? null);
      if (sc === null) continue;
      if (!top || sc > top.sc) {
        top = { slot: s.slot, sc };
        tie = false;
      } else if (sc === top.sc) tie = true;
    }
    if (!top || tie || top.sc <= 0 || top.slot === this.leader) {
      this.chase = null;
      return;
    }
    if (this.chase?.slot !== top.slot) {
      this.chase = { slot: top.slot, since: now };
      return;
    }
    if (now - this.chase.since < leadHoldMs(round.seats.length)) return;
    const before = this.leader;
    this.leader = top.slot;
    this.chase = null;
    if (this.finishedAt.has(top.slot) || (before !== null && this.finishedAt.has(before))) return;
    this.push(top.slot, WORDS.lead, false);
  }
}
