/**
 * What the room's TV says of a live race (docs/live/races.md): everybody in order, the gaps, whose run the camera shows, and one
 * line of story. Pure but for its memory of when things changed, so a check can drive it. Like a phone (hud.ts) it takes nothing
 * back: two rows change places once the pass has held, and a win is told once the server's record can no longer move it.
 */
import { TICKS_PER_SECOND } from "@/lib/arcade/engine";
import type { CrowdPhone } from "../../crowd/phone";
import type { RaceDrive } from "./drive";
import type { RaceField } from "./field";
import { nth, PHOTO_MS, raceGap, raceTime, type RaceRacer } from "./hud";
import { RACE_LAST, RACE_MARKS } from "./solo";

export interface BoardRow {
  seat: number;
  name: string;
  ink: string;
  place: number;
  /** How far along the course, 0 to 1. */
  at: number;
  /** ms at the line; 0 while still racing. */
  home: number;
  /** What the row ends with: the leader's word, a gap, a time. */
  tail: string;
  /** Not on their phone: their run goes on with its hands off. */
  away: boolean;
}
export interface RaceBoardView {
  mode: "wait" | "count" | "race" | "over";
  here: readonly number[];
  count: number;
  seconds: number;
  last: boolean;
  rows: readonly BoardRow[];
  /** The seat whose run is on the camera. */
  eye: number;
  line: string;
}

const PASS_HOLDS_MS = 350;
const STORY_MS = 2_600;
/** The camera stays this long at least; on the leader, who is where a race is looked for, a little less. */
const CAMERA_MS = 9_000;
/** A fight worth the camera: this close, seconds. */
const FIGHT = 0.7;
const ORDER_AFTER = 2 * TICKS_PER_SECOND;
const MARK_NAMES = ["A quarter", "Halfway", "Three quarters"];

export class RaceBoard {
  private order: number[] = [];
  /** Whether the race's first order has been shown. */
  private sorted = false;
  private readonly turned = new Map<string, number>();
  private story: { text: string; until: number } | null = null;
  private marks = 0;
  private lastSaid = false;
  private won = false;
  private cutAt = -Infinity;
  private grid: readonly number[] = [];

  constructor(private readonly drive: RaceDrive, private readonly phone: Pick<CrowdPhone<RaceField>, "phase" | "here" | "settled" | "startsIn" | "coming">, private readonly racers: readonly RaceRacer[]) {}

  private who = (seat: number): RaceRacer => this.racers.find((r) => r.seat === seat) ?? { seat, name: "Player", ink: "" };
  private say(text: string, now: number): void {
    this.story = { text, until: now + STORY_MS };
  }

  read(now: number): RaceBoardView {
    const { drive, phone, racers } = this;
    const { field, track } = drive;
    if (phone.phase === "waiting" && phone.here.length) this.grid = [...phone.here];
    if (phone.settled?.tick === 0 && phone.coming().length) this.grid = phone.coming();
    const over = phone.phase === "done" && !!field && field.tick >= (phone.settled?.tick ?? 0);
    const on = field?.lanes.flatMap((lane, seat) => (lane ? [seat] : [])) ?? [];
    const counting = !!phone.settled && phone.startsIn(now) > 0;
    const view: RaceBoardView = {
      mode: over ? "over" : counting ? "count" : field && on.length ? "race" : "wait", here: on.length ? on : this.grid, count: counting ? Math.ceil(phone.startsIn(now) / 1000) : 0,
      seconds: Math.max(0, Math.ceil((track.solo.runTicks - (field?.tick ?? 0)) / TICKS_PER_SECOND)), last: false, rows: [], eye: drive.seat, line: "",
    };
    if (!field || !on.length) {
      const away = racers.filter((r) => !this.grid.includes(r.seat));
      view.rows = racers.map((r) => ({ ...rowOf(r), away: !this.grid.includes(r.seat) }));
      view.line = counting ? `Starting in ${view.count}` : away.length === 1 ? `Waiting for ${away[0]!.name}` : away.length && this.grid.length ? `Waiting for ${away.length} more` : this.grid.length ? "Everybody’s at the line" : "Phones to the line";
      return view;
    }
    const since = field.tick - track.solo.go;
    const places = drive.places();
    this.sort(on, places, since > ORDER_AFTER, over, now);
    const { order } = this;
    const lead = order[0]!;
    const lane = (seat: number) => field.lanes[seat]!;
    const gap = (a: number, b: number): number | null => {
      const t = drive.gap(a, b);
      return t === null ? null : t / TICKS_PER_SECOND;
    };
    const first = lane(lead).home;
    const homes = order.map((s) => lane(s).home).filter(Boolean);
    const close = new Set(homes.map((ms) => raceTime(ms))).size < homes.length;
    // The order waits for a pass to hold and the gaps don't, so they go by place: how far back second is, and third, whoever is there.
    const racing = (seat: number) => !lane(seat).home && lane(seat).here !== 0;
    const front = [...order].sort((a, b) => places[a]! - places[b]! || order.indexOf(a) - order.indexOf(b))[0]!;
    const gaps = order.filter(racing).map((seat) => (seat === front ? 0 : (gap(front, seat) ?? 0))).sort((a, b) => a - b);
    const back = new Map(order.filter(racing).map((seat, i) => [seat, gaps[i]!]));
    let place = 0;
    view.rows = order.map((seat, i) => {
      if (!i || places[seat] !== places[order[i - 1]!]) place = i + 1;
      const { home, here } = lane(seat);
      const g = back.get(seat) ?? 0;
      const at = Math.round(drive.share(seat) * 1000) / 1000;
      const away = here === 0 && !home;
      const tail = home ? (home === first ? raceTime(home, close) : `+${raceTime(home - first, close)}`) : over ? `${Math.floor(at * 100)}%` : away ? "Away" : since <= ORDER_AFTER ? "" : !i && places[seat] !== places[order[1]!] ? "Leads" : g < 0.05 ? "Level" : `+${g.toFixed(1)}`;
      return { ...rowOf(this.who(seat)), place: since > ORDER_AFTER || over ? place : 0, at, home, tail, away };
    });
    view.last = drive.share(lead) >= RACE_LAST / 8 && !first;
    view.eye = this.camera(view.rows, gap, now);
    view.line = this.tell(view, gap, now);
    return view;
  }

  /** Rows change places one pass at a time, and only once it has held. */
  private sort(on: readonly number[], places: readonly number[], racing: boolean, over: boolean, now: number): void {
    const { order } = this;
    for (const seat of on) if (!order.includes(seat)) order.push(seat);
    this.order = order.filter((s) => on.includes(s));
    if (!racing || over) {
      const before = [...this.order];
      this.order.sort((a, b) => (racing || over ? places[a]! - places[b]! : 0) || before.indexOf(a) - before.indexOf(b));
      if (!over) this.order.sort((a, b) => a - b);
      this.sorted = over;
      return;
    }
    // The first order of the race is simply shown: nobody has passed anybody, or taken the lead from anyone.
    if (!this.sorted) {
      this.order.sort((a, b) => places[a]! - places[b]! || a - b);
      this.sorted = true;
      return;
    }
    // Each pass holds from when it was made, whoever stands between the two rows, so one who goes by four goes up four.
    for (const [i, a] of this.order.entries()) {
      for (const b of this.order.slice(i + 1)) {
        const key = `${b}>${a}`;
        if (places[b]! >= places[a]!) this.turned.delete(key);
        else if (!this.turned.has(key)) this.turned.set(key, now);
      }
    }
    const fresh = !this.story || this.story.until < now;
    for (let pass = 1, moved = true; moved && pass < this.order.length; pass++) {
      moved = false;
      for (let i = this.order.length - 2; i >= 0; i--) {
        const [a, b] = [this.order[i]!, this.order[i + 1]!];
        const key = `${b}>${a}`;
        if (now - (this.turned.get(key) ?? now) < PASS_HOLDS_MS) continue;
        this.turned.delete(key);
        [this.order[i], this.order[i + 1]] = [b, a];
        moved = true;
        if (this.drive.field!.lanes[a]?.home) continue;
        if (i === 0) this.say(`${this.who(b).name} ${places.filter((p) => p === places[b]).length > 1 ? "is level at the front" : "takes the lead"}`, now);
        else if (i < 4 && fresh) this.say(`${this.who(b).name} passes ${this.who(a).name} for ${nth(i + 1)}`, now);
      }
    }
  }

  /** Whose run to show: the lead, or a close fight from behind it, where both can be seen. */
  private camera(rows: readonly BoardRow[], gap: (a: number, b: number) => number | null, now: number): number {
    const { drive } = this;
    const out = rows.filter((r) => !r.home && !r.away);
    if (!out.length) return drive.seat;
    const held = now - this.cutAt < CAMERA_MS;
    const here = out.find((r) => r.seat === drive.seat);
    const leader = out[0]!;
    // The last stretch is the leader's, and whoever is with them.
    const last = leader.at >= RACE_LAST / 8;
    if (here && (held || (last && out.indexOf(here) < 2))) return drive.seat;
    const fight = out.slice(1, 5).find((r, i) => (gap(out[i]!.seat, r.seat) ?? 9) < FIGHT);
    const to = (last || !fight ? leader : fight).seat;
    if (to !== drive.seat) {
      this.cutAt = now;
      drive.seat = to;
    } else if (!held) this.cutAt = now;
    return to;
  }

  private tell(view: RaceBoardView, gap: (a: number, b: number) => number | null, now: number): string {
    const { rows } = view;
    const [one, two] = rows;
    if (!one) return "";
    const lanes = this.drive.field!.lanes;
    const settled = this.phone.settled!;
    const clock = ((settled.tick - this.drive.track.solo.go) * 1000) / TICKS_PER_SECOND;
    if (one.home && !this.won && (view.mode === "over" || clock >= one.home)) {
      this.won = true;
      this.say(`${one.name} wins in ${raceTime(one.home)}`, now);
      this.story!.until += 1_500;
    }
    if (view.mode === "over") return raceEnd(rows);
    if (view.last && !this.lastSaid) {
      this.lastSaid = true;
      this.say("Last stretch", now);
    }
    const through = Math.max(0, ...lanes.map((l) => l?.splits.length ?? 0));
    if (through > this.marks && !view.last) {
      this.marks = through;
      if (through <= RACE_MARKS.length) {
        const best = lanes.flatMap((l, seat) => (l?.splits[through - 1] !== undefined ? [{ seat, at: l.splits[through - 1]! }] : [])).sort((a, b) => a.at - b.at)[0]!;
        this.say(`${MARK_NAMES[through - 1]}: ${this.who(best.seat).name} first, ${raceTime(best.at)}`, now);
      }
    }
    if (this.story && this.story.until > now) return this.story.text;
    if (view.mode === "count") return `Carrying on in ${view.count}`;
    const out = rows.filter((r) => !r.home);
    if (one.home) {
      if (!this.won) return "At the line";
      if (!out.length) return raceEnd(rows);
      const [a, b] = out;
      return b ? `${a!.name} and ${b.name} race for ${nth(a!.place)}` : `${a!.name} is the last one out there`;
    }
    if (!one.place) return rows.length === 1 ? "On the course" : `${rows.length} racing. Same course, same moment`;
    if (!two) return `${one.name} is on their own`;
    const g = gap(one.seat, two.seat);
    return g === null || g < 0.05 ? `${one.name} and ${two.name} are level` : `${one.name} leads by ${g.toFixed(1)} s`;
  }
}

const rowOf = (r: RaceRacer): BoardRow => ({ seat: r.seat, name: r.name, ink: r.ink, place: 0, at: 0, home: 0, tail: "", away: false });
/** How it ended, in one line. */
export function raceEnd(rows: readonly { name: string; home: number; at: number }[]): string {
  const [one, two] = rows;
  if (!one) return "";
  if (!one.home) return `Nobody reached the line. ${one.name} got furthest`;
  if (two?.home && two.home === one.home) return `Dead heat: ${one.name} and ${two.name}`;
  if (two?.home && two.home - one.home <= PHOTO_MS) return `Photo finish: ${one.name} by ${raceGap(two.home - one.home)} s`;
  return two?.home ? `${one.name} wins by ${raceTime(two.home - one.home)} s` : `${one.name} is the only one home`;
}
