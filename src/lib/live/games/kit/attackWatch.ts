/**
 * What just happened to a player in a game with an attack (attack.ts), for its screen and its sounds: sent, coming, answered, landed.
 * It looks at one player's lane from frame to frame, so it works the same in a match, in its replay and on the TV. It never
 * writes to the game.
 */
import type { AttackLane } from "./attack";

export interface AttackMoment {
  k: "send" | "coming" | "cancel" | "land";
  /** How much. */
  n: number;
  /** What is still coming, for a "cancel". */
  left: number;
  /** When it was seen, ms. */
  at: number;
}
export interface AttackCues {
  send(n: number): void;
  coming(n: number): void;
  cancel(n: number): void;
  land(n: number): void;
}

/** A moment is kept this long, ms. */
export const MOMENT_MS = 1_500;
/** The same thing seen twice (late news put a move a tick on) is one moment. */
const SAME_MS = 400;

export class AttackWatch {
  private was: AttackLane | null = null;
  private newest = 0;
  private list: AttackMoment[] = [];

  /** `same`: 0 for a game whose own side never goes back, and where two good plays can come closer together than that. */
  constructor(private readonly cues: AttackCues | null = null, private readonly same = SAME_MS) {}

  /** Forgets what came before: a replay was moved, or the match goes on from somewhere else. */
  jump(): void {
    this.was = null;
    this.list = [];
  }

  frame(lane: AttackLane, now: number): readonly AttackMoment[] {
    const { was } = this;
    this.was = lane;
    this.list = this.list.filter((m) => now - m.at < MOMENT_MS);
    const last = lane.waiting.at(-1)?.at ?? 0;
    if (!was) this.newest = last;
    else {
      const left = lane.waiting.reduce((n, h) => n + h.n, 0);
      this.add("send", lane.sent - was.sent, 0, now);
      this.add("cancel", lane.answered - was.answered, left, now);
      this.add("land", lane.landed - was.landed, 0, now);
      this.add("coming", lane.waiting.reduce((n, h) => n + (h.at > this.newest ? h.n : 0), 0), 0, now);
      this.newest = Math.max(this.newest, last);
    }
    return this.list;
  }

  private add(k: AttackMoment["k"], n: number, left: number, now: number): void {
    if (n <= 0 || this.list.some((m) => m.k === k && m.n === n && now - m.at < this.same)) return;
    this.list.push({ k, n, left, at: now });
    this.cues?.[k](n);
  }
}
/** The last moment of a kind, or null. */
export const lastOf = (list: readonly AttackMoment[], k: AttackMoment["k"]): AttackMoment | null => [...list].reverse().find((m) => m.k === k) ?? null;
