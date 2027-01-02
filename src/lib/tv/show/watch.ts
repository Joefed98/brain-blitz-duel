/**
 * What the TV notices for itself while a round is played (docs/live/tv-show.md): where everyone has stood since it began, and
 * from that somebody brilliant. It is told nothing for it but the live points it already draws. Pure but for what it remembers.
 */

/** A climb of two places within this long, or a new leader, is worth a look: twice a round at most, and never close together. */
export const CLIMB = { places: 2, within: 15_000, apart: 15_000, most: 2, settled: 1_000, picture: 4_000, shown: 5_000, left: 15_500, from: 10_000 } as const;
/** How far back the chart goes. */
export const TRAIL_MS = 20_000;
/** A TV that came in the middle of a round hears everybody's score over its first seconds: nobody climbed. */
const WARM_MS = 4_000;
/** Fewer have too few places to climb. */
export const CLIMB_FROM = 5;

export interface Cut {
  slot: number;
  /** Their places, and how long the climb took; `lead`: they have taken the lead. */
  from: number;
  to: number;
  secs: number;
  lead: boolean;
  /** When it began, on the room's clock. */
  at: number;
  /** Everybody's order, best first, each time it changed. */
  trail: readonly { t: number; order: readonly number[] }[];
}

export interface Seen {
  key: string;
  /** The room's clock. */
  now: number;
  /** ms into the round, and left of it (null: no end is known). */
  since: number;
  left: number | null;
  /** What everyone has, as the stacks stand. */
  totals: ReadonlyMap<number, number>;
  /** What the best of them has made in this round. */
  best: number;
  /** Whether a player's game is still being made ready for the look: it is waited for a little. */
  making?: (slot: number) => boolean;
}

const placeOf = (totals: ReadonlyMap<number, number>, slot: number): number => 1 + [...totals.values()].filter((v) => v > (totals.get(slot) ?? 0)).length;
const soleLeader = (totals: ReadonlyMap<number, number>): number | null => {
  const top = Math.max(...totals.values());
  const first = [...totals].filter(([, v]) => v === top);
  return first.length === 1 && top > 0 ? first[0]![0] : null;
};

export class RoundWatch {
  private key = "";
  private cameAt = 0;
  private samples: { t: number; order: number[]; places: Map<number, number> }[] = [];
  private leader: number | null = null;
  private pending: { slot: number; lead: boolean; from: number; secs: number; at: number } | null = null;
  private cuts: Cut[] = [];
  /** Who climbed last, and how often first place has changed hands. */
  climber: number | null = null;
  leads = 0;
  /** Whose game is wanted first: whoever a look is about to be at, else who climbed last. */
  get looking(): number | null {
    return this.pending?.slot ?? this.climber;
  }
  /** Somebody passed sixty while this TV looked on. */
  moved = false;
  private under = false;

  /** The round as it stands now. Returns what to cut to, while it is on. */
  see(s: Seen): Cut | null {
    if (s.key !== this.key) {
      Object.assign(this, { key: s.key, cameAt: s.since > 3_000 ? s.now + WARM_MS : s.now, samples: [], leader: soleLeader(s.totals), pending: null, cuts: [], climber: null, leads: 0, moved: false, under: false });
    }
    const { totals, now } = s;
    const was = this.samples.at(-1);
    const order = [...totals.keys()].sort((a, b) => totals.get(b)! - totals.get(a)! || (was ? was.order.indexOf(a) - was.order.indexOf(b) : 0));
    const places = new Map(order.map((slot) => [slot, placeOf(totals, slot)]));
    if (now < this.cameAt) {
      this.samples = [{ t: now, order, places }];
      this.leader = soleLeader(totals);
      return null;
    }
    if (!was || order.some((slot, i) => was.order[i] !== slot) || order.some((slot) => was.places.get(slot) !== places.get(slot))) this.samples.push({ t: now, order, places });
    while (this.samples.length > 2 && this.samples[1]!.t < now - TRAIL_MS) this.samples.shift();
    if (s.best >= 60 && this.under) this.moved = true;
    this.under = s.best < 60;
    const leads = soleLeader(totals);
    const took = leads !== null && leads !== this.leader && this.leader !== null;
    if (leads !== null) this.leader = leads;
    if (took) this.leads++;
    const on = this.cuts.at(-1);
    if (on && now < on.at + CLIMB.shown) return s.left !== null && s.left <= 10_000 ? null : on;
    const free = totals.size >= CLIMB_FROM && s.since >= CLIMB.from && this.cuts.length < CLIMB.most && (!on || now >= on.at + CLIMB.apart) && (s.left === null || s.left >= CLIMB.left);
    const climb = this.bestClimb(now, places);
    if (climb) this.climber = climb.slot;
    if (!free) {
      this.pending = null;
      return null;
    }
    // It has to last a moment: a place won and lost again in a second is nothing to look at.
    const p = this.pending;
    if (p && (p.lead ? leads !== p.slot : places.get(p.slot)! > p.from - CLIMB.places)) this.pending = null;
    if (!this.pending) {
      if (climb) this.pending = { ...climb, lead: false, at: now };
      else if (took) this.pending = { slot: leads, lead: true, from: 2, secs: 0, at: now };
      return null;
    }
    const late = s.left !== null && s.left < CLIMB.left + 500;
    if (now < this.pending.at + CLIMB.settled || (!late && now < this.pending.at + CLIMB.picture && s.making?.(this.pending.slot))) return null;
    const { slot, lead, from, secs } = this.pending;
    this.pending = null;
    const cut: Cut = { slot, lead, from, to: places.get(slot)!, secs, at: now, trail: this.samples.map(({ t, order: o }) => ({ t, order: o })) };
    this.cuts.push(cut);
    return cut;
  }

  /** Whoever has gone up most in the last seconds, and how long it took them. */
  private bestClimb(now: number, places: ReadonlyMap<number, number>): { slot: number; from: number; secs: number } | null {
    let best: { slot: number; from: number; secs: number; up: number } | null = null;
    const since = this.cuts.at(-1)?.at ?? -Infinity;
    for (const [slot, place] of places) {
      let from = place;
      let at = now;
      this.samples.forEach((sample, i) => {
        // A sample holds until the next one.
        const until = this.samples[i + 1]?.t ?? now;
        if (until < now - CLIMB.within || until <= since) return;
        const then = sample.places.get(slot) ?? place;
        if (then > from || (then === from && then > place)) [from, at] = [then, until];
      });
      const up = from - place;
      if (up >= CLIMB.places && (!best || up > best.up)) best = { slot, from, secs: Math.max(1, Math.round((now - at) / 1000)), up };
    }
    return best && { slot: best.slot, from: best.from, secs: best.secs };
  }
}

export const ordinal = (n: number): string => `${n}${n % 100 >= 11 && n % 100 <= 13 ? "th" : (["th", "st", "nd", "rd"][n % 10] ?? "th")}`;
export const cutFact = (cut: Cut, name: string): string => (cut.lead ? `${name} takes the lead` : `${ordinal(cut.from)} to ${ordinal(cut.to)} in ${cut.secs} ${cut.secs === 1 ? "second" : "seconds"}`);

/** The chart's rows: everybody up to nine, else the nine places round the climber. Each: first place shown, and how many. */
export function chartRows(players: number, place: number): { first: number; rows: number } {
  const rows = Math.min(9, players);
  return { rows, first: Math.max(1, Math.min(players - rows + 1, place - 4)) };
}
