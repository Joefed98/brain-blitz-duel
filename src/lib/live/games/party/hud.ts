/** What a whole-room match says at a moment: waiting, the count, the deal, the room in its order, and this phone's own line. Pure but for its memory of the order and of when things changed. */
import type { CrowdPhone } from "../../crowd/phone";
import type { MatchLineState } from "../../match/line";
import type { HudWord } from "../kit/hud";
import type { PartyState } from "./party";
import { placeWord, TIMES_WORD, type PartySpec } from "./spec";

export interface PartyRow {
  seat: number;
  points: number;
  place: number;
  /** What this deal brought them so far; null: nothing yet. */
  up: number | null;
  out: boolean;
  gone: boolean;
}
export interface PartyBoard {
  rows: PartyRow[];
  n: number;
  of: number;
  times: number;
  /** Of the deal's answers, those still to take. */
  left: number;
  /** Seconds left of the deal, and the share of it. */
  seconds: number;
  share: number;
  /** Between two deals. */
  between: boolean;
  /** One line on where it stands, for `me` (-1: for the room). */
  line: string;
}
/** The match at a moment as the strip and the TV show it. `order`: the seats as they stood when the deal was laid. */
export function partyBoard<C>({ game: { tuning: T, standing }, noun, hint }: PartySpec<C>, s: PartyState<C>, time: number, me: number, nameOf: (seat: number) => string, order: readonly number[]): PartyBoard {
  const { places } = standing(s);
  const wonBy = (seat: number) => s.takes.find((t) => t.seats.includes(seat));
  const rows = order.flatMap((seat): PartyRow[] => {
    const p = s.players[seat];
    return p ? [{ seat, points: p.points, place: places[seat]!, up: wonBy(seat)?.points ?? null, out: p.got < 0 && p.misses >= T.misses, gone: !p.here }] : [];
  });
  const left = Math.max(0, s.answers - s.takes.length);
  const mine = s.players[me];
  const times = T.times[s.n] ?? 1;
  const between = s.turn > 0 || s.over > 0;
  const first = s.takes[0];
  const last = s.n + 1 >= T.times.length;
  const counted = `${left} ${left === 1 ? noun[0] : noun[1]} left`;
  const next = T.times[s.n + 1] ?? 1;
  const line =
    between ? (first ? `${first.seats.includes(me) ? "You were" : first.seats.length > 1 ? "A dead heat was" : `${nameOf(first.seats[0]!)} was`} first` : "Nobody found one") + (last ? "" : next > 1 && next !== times ? `. ${TIMES_WORD[next]} next` : "")
    : !mine ? `${counted}${times > 1 ? `. ${TIMES_WORD[times]}` : ""}`
    : mine.got >= 0 ? `You have yours. ${counted}`
    : mine.misses >= T.misses ? `Two wrong: you’re out of this one. ${counted}`
    : s.n === 0 && !mine.took && !mine.wrongs ? hint
    : left === 1 ? `Last ${noun[0]}` : counted;
  const ticks = Math.max(0, s.until - Math.max(time, s.from));
  return { rows, n: s.n, of: T.times.length, times, left, between, line, seconds: between ? 0 : Math.ceil(ticks / 60), share: between ? 0 : ticks / T.cap };
}
/** The seats in the order of the match: by points, and between level players by seat, so that it is the same on every screen. */
export const partyOrder = <C>(s: PartyState<C>): number[] => s.players.flatMap((p, seat) => (p ? [{ seat, points: p.points }] : [])).sort((a, b) => b.points - a.points || a.seat - b.seat).map((p) => p.seat);
/** Keeps the order as it was when the deal was laid: nobody moves while you look. */
export class PartyOrder<C> {
  private key = "";
  private order: number[] = [];
  at(s: PartyState<C>): number[] {
    const key = `${s.turn ? "after" : "in"}:${s.n}:${s.players.map((p) => (p ? 1 : 0)).join("")}`;
    if (key !== this.key) {
      this.key = key;
      this.order = partyOrder(s);
    }
    return this.order;
  }
}

export interface PartyHudState {
  mode: "wait" | "count" | "play" | "over" | "lost" | "elsewhere" | "watch";
  seated: boolean;
  /** The seats that are in, while the match gathers, and whether there are enough for it to start soon. */
  here: number[];
  enough: boolean;
  missed: boolean;
  count: number;
  board: PartyBoard | null;
  word: HudWord | null;
}
const WORD_MS = 1_500;

export class PartyHud<C> {
  private readonly order = new PartyOrder<C>();
  private said: { word: HudWord; until: number } | null = null;
  private was = { n: -1, lost: false, out: false };
  constructor(private readonly phone: CrowdPhone<PartyState<C>>, private readonly spec: PartySpec<C>, private readonly nameOf: (seat: number) => string) {}

  private say(word: HudWord, now: number): void {
    this.said = { word, until: now + WORD_MS };
  }
  /** `s`: what is shown, and its time; null before there is a match. */
  read(state: MatchLineState, s: PartyState<C> | null, time: number, now: number): PartyHudState {
    const { phone, spec } = this;
    const began = phone.settled !== null;
    const over = phone.phase === "done";
    const count = began ? Math.ceil(phone.startsIn(now) / 1000) : 0;
    const hud: PartyHudState = {
      mode: "play", seated: phone.seat >= 0 && state !== "connecting" && state !== "lost", here: phone.here, enough: phone.enough,
      missed: over && !began, count, board: s && partyBoard(spec, s, time, phone.seat, this.nameOf, this.order.at(s)), word: null,
    };
    const lost = began && !over && (state === "lost" || state === "hidden");
    if (state === "elsewhere") hud.mode = "elsewhere";
    else if (over) hud.mode = began ? "over" : "wait";
    else if (lost) hud.mode = "lost";
    else if (!began) hud.mode = "wait";
    else if (count > 0) hud.mode = "count";
    else if (!phone.playing) hud.mode = "watch";
    if (s && hud.mode === "play") {
      if (this.was.lost) this.say({ tone: "you", text: "You’re back" }, now);
      else if (s.n !== this.was.n && hud.board!.times > 1 && time >= s.from) {
        const last = s.n === hud.board!.of - 1;
        this.say({ tone: "plain", text: TIMES_WORD[hud.board!.times]!, ...(last ? { small: "The last one" } : {}) }, now);
      }
      if (time >= s.from) this.was.n = s.n;
    }
    this.was.lost = lost || (this.was.lost && hud.mode !== "play");
    if (hud.mode === "play" && this.said && now < this.said.until) hud.word = this.said.word;
    return hud;
  }
}
/** "3rd", or "1st" for a shared first too. */
export const placeOf = (row: PartyRow): string => placeWord(row.place);
