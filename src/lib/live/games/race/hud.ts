/**
 * What a race's screen says at a moment (docs/live/races.md): the order, the gaps in time, the splits and the race's events, from
 * what the phone knows (drive.ts). Pure but for its memory of when things changed, so a check can drive it.
 *
 * Nothing said is taken back: a pass is told once it has held, a place at the line once the server's record can no longer move it.
 */
import { NO_INK } from "./people";
import { TICKS_PER_SECOND } from "@/lib/arcade/engine";
import type { MatchLineState } from "../../match/line";
import { CROWD_AWAY_MS } from "../../crowd/protocol";
import type { CrowdPhone } from "../../crowd/phone";
import type { RaceDrive } from "./drive";
import type { RaceField } from "./field";
import { RACE_LAST, RACE_MARKS } from "./solo";

export interface RaceRacer {
  seat: number;
  name: string;
  ink: string;
}
export type RaceMode =
  /** The grid fills; the count; the same after a server that went away. */
  | "wait" | "count" | "resume"
  /** Racing; home and looking on; looking on because this player never got in; over. */
  | "race" | "home" | "watch" | "over"
  | "lost" | "elsewhere";
export interface RaceWord {
  tone: "up" | "down" | "plain" | "last";
  text: string;
  small?: string;
  /** Told apart from another with the same words. */
  key: number;
  cue: "pass" | "passed" | "lead" | "last" | null;
  /** The place this word is about: it goes once that is no longer theirs. */
  place?: number;
}
export interface RaceGapRow {
  seat: number;
  name: string;
  ink: string;
  /** Seconds, to a tenth; null while there is nothing to tell. */
  gap: number | null;
  /** Nobody is ahead of the other. */
  level?: boolean;
}
export interface RaceHud {
  mode: RaceMode;
  /** Who is on the grid, by seat. */
  here: readonly number[];
  /** Seconds the grid waits for the rest, once it is worth saying; and whether the race is off. */
  waitLeft: number | null;
  missed: boolean;
  lostLeft: number;
  count: number;
  /** This player's place, 0 until there is one to tell; level with another. Of how many. */
  place: number;
  level: boolean;
  of: number;
  ahead: RaceGapRow | null;
  behind: RaceGapRow | null;
  seconds: number;
  dots: readonly { seat: number; ink: string; at: number; home: boolean; gone: boolean }[];
  /** The last stretch has begun for the run on show. */
  last: boolean;
  word: RaceWord | null;
  /** The player's own finish: the time in ms, and the place once it can't change. */
  finish: { at: number; place: number; sure: boolean; photo: string | null } | null;
}

/** The order means nothing in the first rush; then a change is told when it has held. */
const ORDER_AFTER = 2 * TICKS_PER_SECOND;
const PASS_HOLDS_MS = 450;
const WORD_MS = 1_700;
const WAIT_SAYS_MS = 3_000;
const MARK_WAIT_MS = 900;
/** Two this close at the line, ms, and it is a photo finish. */
export const PHOTO_MS = 100;
const MARK_NAMES = ["A quarter", "Halfway", "Three quarters"];

export const nth = (place: number): string => `${place}${place % 100 > 10 && place % 100 < 14 ? "th" : (["th", "st", "nd", "rd"][place % 10] ?? "th")}`;
/** "71.50", and to the thousandth where two are too close to tell. */
export const raceTime = (ms: number, close = false): string => (Math.floor(ms / (close ? 1 : 10)) / (close ? 1000 : 100)).toFixed(close ? 3 : 2);
export const raceGap = (ms: number): string => raceTime(ms, ms < 10);

/** How a close finish is told; null for one that wasn't. */
export function photoWords(mine: number, theirs: number, name: string): string | null {
  const apart = Math.abs(theirs - mine);
  if (apart > PHOTO_MS) return null;
  return apart === 0 ? `Dead heat with ${name}` : `Photo finish: ${raceGap(apart)} s ${theirs < mine ? "behind" : "ahead of"} ${name}`;
}

export class RaceTeller {
  /** Who was at the line when it last said, for the count: nobody is in the field until GO. */
  private grid: readonly number[] = [];
  private waitingSince: number | null = null;
  private lostAt: number | null = null;
  private wasLost = false;
  /** The place last told, and the one waiting to be. */
  private told = 0;
  private next = { place: 0, since: 0 };
  private order: number[] = [];
  private marks = -1;
  /** A mark just passed, until the server's clock has passed it too. */
  private mark: { k: number; at: number; since: number } | null = null;
  private wasLast = false;
  private winner = false;
  private words: { word: Omit<RaceWord, "key">; from: number }[] = [];
  private shown: { word: RaceWord; until: number } | null = null;
  private keys = 0;

  constructor(private readonly drive: RaceDrive, private readonly phone: CrowdPhone<RaceField>, private readonly racers: readonly RaceRacer[]) {}

  private say(word: Omit<RaceWord, "key">, now: number, first = false): void {
    if (first) this.words = [];
    // Old news isn't told late: at most one waits behind the one being shown.
    this.words = [...this.words.slice(-1), { word, from: now }];
  }
  private who = (seat: number): RaceRacer => this.racers.find((r) => r.seat === seat) ?? { seat, name: "Player", ink: NO_INK };

  /** `me`: this player's seat, whoever's run is on show. */
  read(line: MatchLineState, now: number): RaceHud {
    const { drive, phone } = this;
    const { track } = drive;
    const me = phone.seat;
    const { field } = drive;
    const began = phone.settled !== null;
    const over = phone.phase === "done";
    this.waitingSince = phone.phase === "waiting" ? (this.waitingSince ?? now) : null;
    if (phone.phase === "waiting" && phone.here.length) this.grid = [...phone.here];
    // The last one's coming is told by the start itself.
    if (began && phone.settled!.tick === 0 && phone.coming().length) this.grid = phone.coming();
    const on = field?.lanes.flatMap((l, i) => (l ? [i] : [])) ?? [];
    const hud: RaceHud = {
      mode: "race", here: on.length ? on : began ? this.grid : phone.here, waitLeft: null, missed: over && !began, lostLeft: 0, count: 0, place: 0, level: false,
      of: this.racers.length, ahead: null, behind: null, seconds: Math.ceil(track.solo.runTicks / TICKS_PER_SECOND), dots: [], last: false, word: null, finish: null,
    };
    const lost = began && !over && (line === "lost" || line === "hidden");
    this.lostAt = lost ? (this.lostAt ?? now) : null;
    if (line === "elsewhere") hud.mode = "elsewhere";
    else if (over) hud.mode = began ? "over" : "wait";
    else if (lost) {
      hud.mode = "lost";
      hud.lostLeft = Math.max(0, Math.ceil((CROWD_AWAY_MS - (now - this.lostAt!)) / 1000));
    } else if (!began) {
      hud.mode = "wait";
      if (this.waitingSince !== null && now - this.waitingSince >= WAIT_SAYS_MS && phone.by) hud.waitLeft = Math.max(0, Math.ceil(phone.waitLeft(now) / 1000));
    } else if (phone.startsIn(now) > 0) {
      hud.mode = phone.settled!.tick === 0 ? "count" : "resume";
      hud.count = Math.ceil(phone.startsIn(now) / 1000);
    }
    if (!field) return hud;

    const { lanes, tick } = field;
    const since = tick - track.solo.go;
    const places = drive.places();
    const mine = lanes[me] ?? null;
    hud.of = on.length || this.racers.length;
    hud.seconds = Math.max(0, Math.ceil((track.solo.runTicks - tick) / TICKS_PER_SECOND));
    // Once it is over the server's record says who got home, however far behind this phone's own picture of it is.
    const last = over ? phone.settled?.lanes : undefined;
    hud.dots = lanes.flatMap((lane, seat) => (lane ? [{ seat, ink: this.who(seat).ink, at: Math.round(drive.share(seat) * 1000) / 1000, home: (last?.[seat] ?? lane).home > 0, gone: lane.here === 0 && !(last?.[seat] ?? lane).home }] : []));
    const eye = drive.seat;
    hud.last = drive.share(eye) >= RACE_LAST / 8 && !lanes[eye]?.home;
    if (!mine && hud.mode === "race") hud.mode = "watch";
    if (mine?.home && hud.mode === "race") hud.mode = "home";

    // Cut off, this phone only knows its own run: no place and no gaps until it hears from the race again.
    if (mine && since > ORDER_AFTER && !lost) this.orderOf(hud, places, me, now);
    if (mine?.home) this.finishOf(hud, me);
    if (hud.mode === "race" && mine) this.events(hud, me, now);
    if (this.wasLost && !lost && !over && began) this.say({ tone: "plain", text: "You’re back", ...(hud.place ? { small: nth(hud.place) } : {}), cue: null }, now, true);
    this.wasLost = lost;

    // Places can change hands twice before a word about one is read: one that is no longer so goes.
    const stale = (w: { place?: number }): boolean => w.place !== undefined && w.place !== hud.place;
    if (this.shown && (now >= this.shown.until || stale(this.shown.word))) this.shown = null;
    while (!this.shown && this.words.length) {
      const { word, from } = this.words.shift()!;
      if (now - from < WORD_MS && !stale(word)) this.shown = { word: { ...word, key: ++this.keys }, until: now + WORD_MS };
    }
    hud.word = (hud.mode === "race" || hud.mode === "home") && this.shown ? this.shown.word : null;
    return hud;
  }

  private orderOf(hud: RaceHud, places: readonly number[], me: number, now: number): void {
    const { drive } = this;
    const mine = places[me]!;
    // The order with this player in it, the rest by place: whoever is level stands in the order they were in.
    const order = places.flatMap((p, seat) => (p ? [seat] : [])).sort((a, b) => places[a]! - places[b]! || this.order.indexOf(a) - this.order.indexOf(b));
    this.order = order;
    hud.place = mine;
    hud.level = places.filter((p) => p === mine).length > 1;
    const i = order.indexOf(me);
    const row = (seat: number | undefined, gap: (seat: number) => number | null): RaceGapRow | null => {
      if (seat === undefined) return null;
      const ticks = gap(seat);
      return { ...this.who(seat), ...(places[seat] === mine ? { level: true } : {}), gap: ticks === null ? null : Math.round((ticks * 10) / TICKS_PER_SECOND) / 10 };
    };
    hud.ahead = row(order[i - 1], (seat) => drive.gap(seat, me));
    hud.behind = row(order[i + 1], (seat) => drive.gap(me, seat));

    if (!this.told) this.told = mine;
    if (mine !== this.next.place) this.next = { place: mine, since: now };
    if (mine === this.told || now - this.next.since < PASS_HOLDS_MS || hud.mode !== "race") return;
    const up = mine < this.told;
    const by = Math.abs(mine - this.told);
    const other = up ? hud.behind : hud.ahead;
    this.told = mine;
    if (up && mine === 1) this.say({ tone: "up", text: "You take the lead", ...(other ? { small: `${other.name} behind you` } : {}), cue: "lead", place: mine }, now);
    else if (by === 1 && other) this.say(up ? { tone: "up", text: `You pass ${other.name}`, small: nth(mine), cue: "pass", place: mine } : { tone: "down", text: `${other.name} passes you`, small: nth(mine), cue: "passed", place: mine }, now);
    else this.say({ tone: up ? "up" : "down", text: `${up ? "Up" : "Down"} to ${nth(mine)}`, cue: up ? "pass" : "passed", place: mine }, now);
  }

  private events(hud: RaceHud, me: number, now: number): void {
    const { drive } = this;
    const mine = drive.field!.lanes[me]!;
    if (this.marks < 0) this.marks = mine.splits.length;
    if (mine.splits.length > this.marks) {
      const k = mine.splits.length - 1;
      this.marks = mine.splits.length;
      if (k < RACE_MARKS.length) this.mark = { k, at: mine.splits[k]!, since: now };
    }
    if (this.mark) this.markOf(this.mark, me, now);
    if (drive.share(me) >= RACE_LAST / 8 && !this.wasLast) {
      // So close that they may swap while the card is up: it says so, and the header says who is in front.
      this.wasLast = true;
      const near = [hud.ahead, hud.behind].filter((r): r is RaceGapRow => r?.gap != null).sort((a, b) => a.gap! - b.gap!)[0];
      this.say({ tone: "last", text: "Last stretch", ...(near ? { small: near.gap! < 0.25 ? `Side by side with ${near.name}` : `${near.name} ${near.gap!.toFixed(1)} s ${near === hud.ahead ? "ahead" : "behind"}` } : {}), cue: "last" }, now, true);
    }
    // The first one home, told from the record.
    const home = this.phone.settled!.lanes.flatMap((lane, seat) => (lane?.home ? [{ seat, at: lane.home }] : [])).sort((a, b) => a.at - b.at)[0];
    if (home && home.seat !== me && !this.winner) {
      this.winner = true;
      this.say({ tone: "plain", text: `${this.who(home.seat).name} is home`, small: `${raceTime(home.at)} s`, cue: null }, now);
    }
  }

  /** Who was first through is known when nobody can still come under this time; a line too slow to say so gets the time alone. */
  private markOf({ k, at: saw, since }: { k: number; at: number; since: number }, me: number, now: number): void {
    const settled = this.phone.settled!;
    const sure = ((settled.tick - this.drive.track.solo.go) * 1000) / TICKS_PER_SECOND >= saw && settled.lanes[me]?.splits[k] !== undefined;
    if (!sure && now - since < MARK_WAIT_MS) return;
    this.mark = null;
    const at = sure ? settled.lanes[me]!.splits[k]! : saw;
    const first = settled.lanes.flatMap((lane, seat) => (lane && seat !== me && lane.splits[k] !== undefined ? [{ seat, at: lane.splits[k]! }] : [])).sort((a, b) => a.at - b.at)[0];
    const small = !first || first.at > at ? (sure ? "First through" : "") : first.at === at ? `Level with ${this.who(first.seat).name}` : `${raceGap(at - first.at)} behind ${this.who(first.seat).name}`;
    this.say({ tone: "plain", text: `${MARK_NAMES[k]}, ${raceTime(at)}`, ...(small ? { small } : {}), cue: null }, now);
  }

  private finishOf(hud: RaceHud, me: number): void {
    const { drive } = this;
    const { settled, phase } = this.phone;
    const known = drive.known(me);
    const at = known?.home || drive.field!.lanes[me]!.home;
    const lanes = (known?.home ? settled : drive.field)!.lanes;
    const times = lanes.flatMap((lane, seat) => (lane?.home && seat !== me ? [{ seat, at: lane.home }] : [])).sort((a, b) => Math.abs(a.at - at) - Math.abs(b.at - at));
    const clock = ((settled!.tick - drive.track.solo.go) * 1000) / TICKS_PER_SECOND;
    // Nobody still out there can come in under this time once the settled clock has passed it.
    const sure = !!known?.home && (phase === "done" || clock >= at || lanes.every((lane) => !lane || lane.home > 0 || lane.here === 0));
    const near = times[0];
    hud.finish = { at, place: 1 + times.filter((t) => t.at < at).length, sure, photo: sure && near ? photoWords(at, near.at, this.who(near.seat).name) : null };
  }
}
