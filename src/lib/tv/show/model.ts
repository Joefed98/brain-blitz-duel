/**
 * The TV game show (docs/live/tv-show.md): what its screens say and where everything stands, worked out from the server's
 * view and the room's own clock alone. A TV that joins late, reloads or comes back after a drop therefore draws the same
 * picture as one that was there all along. Pure: nothing here decides anything about the room.
 */
import { arcadeGroupOf } from "@/lib/duel/arcadeGroups";
import { middleRound } from "@/lib/duel/momentTimings";
import { LANE_COUNT_MS } from "@/lib/duel/raceLanes";
import { closeFinish, scenePlan, type ScenePlan } from "@/lib/fx/showTimings";
import type { TvView } from "../tv";
import { awardMs } from "./interval";

export type ShowView = TvView & { show: NonNullable<TvView["show"]> };

/** What is on the screen now. One follows another on the room's clock; none is chosen by the TV. */
export type Beat = "lobby" | "lineup" | "title" | "intro" | "live" | "over" | "lanes" | "board" | "lead" | "standings" | "interval" | "held" | "winner" | "final";

/** The number that fills the screen at the end of a round. */
export const LAST_MS = 10_000;
/** The signed movements, ms. */
export const RISE_MS = 400;
export const SLIDE_MS = 420;
export const FADE_MS = 600;
/** Race lanes: the live blocks sink, then every score climbs from the floor at one pace, so the best lands last. */
export const LANES_FROM_MS = 700;
/** A board whose scores haven't been seen land yet (a match, a room without the lanes): one at a time, the winner's last. */
const BOARD_FROM_MS = 600;
const BOARD_LAND_MS = 340;
const BOARD_PAUSE_MS = 400;
export const boardGapMs = (players: number): number => (players <= 4 ? 260 : players <= 8 ? 200 : 90);
/** The standings: the gains melt in, the stacks slide to their new order, places from last to first, who climbed, the line. */
export const STAND = { slide: 700, places: 1_300, climbs: 2_200, line: 2_500 } as const;
export const placeGapMs = (players: number): number => (players > 8 ? 40 : 60);
/** The line-up: a card every 80 ms, and all at once in the short one. */
export const LINEUP_SHOW = { from: 520, gap: 80, line: 2_600, short: 200 } as const;

export interface Now {
  beat: Beat;
  /** ms into the beat. */
  since: number;
  /** ms until the picture next changes by itself; null while only news can change it. */
  next: number | null;
}

const PHASES = new Set(["starting", "round_title", "intro", "puzzle", "reveal", "result", "standings", "winner_reveal"]);
/** Whether the show has a screen for this view: anything else a room may do is drawn as it always was, and so is a whole room's live field, which has its own. */
export const showDraws = (view: TvView): view is ShowView => !!view.show && !view.race && !view.table && !(view.party && view.phase === "puzzle") && (view.status !== "in_progress" || PHASES.has(view.phase));

const soonest = (since: number, marks: readonly number[]): number | null => {
  const next = marks.filter((m) => m > since);
  return next.length ? Math.min(...next) - since : null;
};

/**
 * Whether this round's board may be the best moment (best.ts): only where the race lanes have already landed every score, so
 * that the board says nothing new; in every other round at most, and never in the same break as the interval. Counted from the
 * room's own length, so every TV of a room says the same.
 */
export const bestRound = (view: ShowView): boolean =>
  view.show.lanesMs > 0 && !view.versus && !view.finalHeld && view.round < view.roundCount && Math.abs(view.round - middleRound(view.roundCount)) % 2 === 1 && !!view.game && arcadeGroupOf(view.game.type) !== null;

export const winnerPlan = (view: TvView): ScenePlan => scenePlan(Math.max(2, view.standings.length), closeFinish(view.standings.slice(0, 2).map((s) => s.total), view.placings));

/** When a board's scores land, with the winner's last: from the beat's start. */
export function boardLanding(players: number): { at: (rankFromLast: number) => number; done: number } {
  const gap = boardGapMs(players);
  const at = (i: number) => BOARD_FROM_MS + i * gap + (i === players - 1 ? BOARD_PAUSE_MS : 0);
  return { at, done: at(players - 1) + BOARD_LAND_MS };
}

export function nowOf(view: ShowView, roomNow: number): Now {
  const { show } = view;
  if (view.status === "finished") return { beat: "final", since: 0, next: null };
  if (view.status !== "in_progress") return { beat: "lobby", since: 0, next: null };
  const t = Math.max(0, roomNow - (view.phaseStartedAtMs ?? roomNow));
  const on = (beat: Beat, from = 0, marks: readonly number[] = []): Now => ({ beat, since: t - from, next: soonest(t - from, marks) });
  switch (view.phase) {
    case "starting":
      return on("lineup", 0, [show.again ? LINEUP_SHOW.short : LINEUP_SHOW.line]);
    case "round_title":
      return on("title");
    case "intro":
      return on("intro");
    case "puzzle":
      return on("live", 0, view.timeLimitMs === null ? [] : [view.timeLimitMs - LAST_MS, view.timeLimitMs]);
    case "reveal":
      if (!show.lanesMs || t < show.holdMs) return on("over", 0, show.lanesMs ? [show.holdMs] : []);
      return on("lanes", show.holdMs, [LANES_FROM_MS, LANES_FROM_MS + LANE_COUNT_MS]);
    case "result":
      if (view.finalHeld || !view.roundScores) return on("held");
      return on("board", 0, show.lanesMs ? [] : [BOARD_FROM_MS, boardLanding(view.roundScores.length).done]);
    case "standings": {
      const lead = show.lead?.ms ?? 0;
      const rest = show.interval;
      if (rest && t >= rest.at) return on("interval", rest.at, rest.awards.map((_, i) => (i + 1) * awardMs(rest.awards.length)).slice(0, -1));
      return t < lead ? on("lead", 0, [lead]) : on("standings", lead, [STAND.slide, STAND.places, STAND.climbs, STAND.line, ...(rest ? [rest.at - lead] : [])]);
    }
    default: {
      const p = winnerPlan(view);
      return on("winner", 0, [...Array.from({ length: p.rowSteps }, (_, i) => p.rows + i * 450), p.podiums, p.third, p.count, p.secondStop, p.goldStop, p.winnerName, p.secondName, p.end]);
    }
  }
}

/* ------------------------------------------------------------------ where everything stands (1920 × 1080) */

/** The signed sizes, by how many play: up to four, up to eight, up to sixteen. */
export type Crowd = 4 | 8 | 16;
export const crowdOf = (players: number): Crowd => (players <= 4 ? 4 : players <= 8 ? 8 : 16);

export interface Place {
  /** The floor's two ends. */
  x0: number;
  x1: number;
  floor: number;
  coin: number;
  /** Type sizes: the total, the gain, the name. */
  total: number;
  gain: number;
  name: number;
  /** How many steps the names stand on. */
  rows: number;
  /** A stack's share of its room on the floor, and its widest. */
  share: number;
  widest: number;
  /** How far past its ends a name may reach. */
  reach?: [number, number];
}

const SIZES: Record<Crowd, Omit<Place, "x0" | "x1" | "floor" | "widest">> = {
  4: { coin: 104, total: 58, gain: 46, name: 38, rows: 1, share: 0.7 },
  8: { coin: 88, total: 46, gain: 36, name: 32, rows: 2, share: 0.8 },
  16: { coin: 62, total: 32, gain: 28, name: 28, rows: 3, share: 0.8 },
};
const LEFT = 52;
const RIGHT = 1868;
/** Beside the Captain. */
export const stageLeft = (players: number): number => (players <= 4 ? 424 : 392);
/** Up to eight players, the round winner's run stands beside the board. */
export const REPLAY_UPTO = 8;

export type Where = "play" | "last" | "stage" | "replay" | "wide" | "dark";
export function placeFor(players: number, where: Where): Place {
  const crowd = crowdOf(players);
  const at = { ...SIZES[crowd], floor: 766, widest: 190 };
  const big = { coin: { 4: 140, 8: 124, 16: 78 }[crowd], name: { 4: 44, 8: 36, 16: 30 }[crowd], total: { 4: 64, 8: 54, 16: 36 }[crowd], widest: 240 };
  switch (where) {
    case "play":
      return { ...at, x0: LEFT, x1: RIGHT };
    case "last":
      return { ...at, x0: LEFT, x1: { 4: 1032, 8: 1136, 16: 1476 }[crowd] };
    case "stage":
      return { ...at, x0: stageLeft(players), x1: RIGHT, ...(crowd === 4 ? { coin: 112 } : {}) };
    case "replay":
      return { ...at, x0: stageLeft(players), x1: 1400 };
    case "wide":
      return { ...at, ...big, x0: LEFT, x1: RIGHT };
    case "dark":
      return { ...at, ...big, coin: { 4: 140, 8: 118, 16: 78 }[crowd], floor: 800, x0: LEFT, x1: RIGHT };
  }
}

/** Two or three players don't stand a room apart: no further from each other than this, in the middle of the floor. */
const WIDEST_PITCH = 480;
export function slotAt(place: Place, players: number, i: number): { cx: number; w: number; pitch: number } {
  const pitch = Math.min((place.x1 - place.x0) / Math.max(1, players), players < 4 ? WIDEST_PITCH : Infinity);
  const from = (place.x0 + place.x1 - pitch * players) / 2;
  return { cx: from + pitch * (i + 0.5), w: Math.min(place.widest, pitch * place.share), pitch };
}

/** How tall the leader would stand with a full round on top, px. */
const TALLEST: Record<Crowd, number> = { 4: 470, 8: 480, 16: 510 };
const ROUND_MOST = 200;

/** Who stood where before this round, and now: the order the stacks stand in. */
export interface Table {
  slots: number[];
  total: ReadonlyMap<number, number>;
  position: ReadonlyMap<number, number>;
}
const tableOf = (rows: readonly { slot: number; total: number; position: number }[], seats: readonly number[]): Table => {
  const here = rows.filter((r) => seats.includes(r.slot));
  const known = new Set(here.map((r) => r.slot));
  return {
    slots: [...here.map((r) => r.slot), ...seats.filter((s) => !known.has(s))],
    total: new Map(here.map((r) => [r.slot, r.total])),
    position: new Map(here.map((r) => [r.slot, r.position])),
  };
};
export function tablesOf(view: TvView): { before: Table; now: Table } {
  const seats = view.players.map((p) => p.slot);
  const closed = view.standingsThrough >= view.round && view.round > 0;
  return { before: tableOf(closed ? view.previousStandings : view.standings, seats), now: tableOf(view.standings, seats) };
}

/** What each player has this round as far as the TV has been told, kept when they finish: their stack locks at it. */
export type Locked = ReadonlyMap<number, number>;
export function lockScores(was: { key: string; scores: Locked }, view: TvView, live: Readonly<Record<number, number>>): { key: string; scores: Locked } {
  const key = `${view.roomCode}:${view.round}`;
  const kept = was.key === key ? was.scores : new Map<number, number>();
  const news = Object.entries(live).filter(([slot, score]) => kept.get(Number(slot)) !== score);
  if (!news.length) return was.key === key ? was : { key, scores: kept };
  return { key, scores: new Map([...kept, ...news.map(([slot, score]) => [Number(slot), score] as const)]) };
}

export interface Column {
  slot: number;
  name: string;
  /** Points under the round's block, and the block: null where a round's points aren't shown as one. */
  base: number;
  gain: number | null;
  /** The figure at the foot; null: none. */
  total: number | null;
  /** A thin line across the stack where the round's points begin. */
  line: number | null;
  place: number | null;
  climb: number;
  /** Points they could still lose: drawn above the block, never as a number. */
  risk: number;
  /** 0 lit, to 1 out. */
  dim: number;
  /** Finished: marked, and their stack stays as it is. */
  home: boolean;
  /** How far through a puzzle; null: no ring. */
  ring: number | null;
  away: boolean;
  /** When this stack starts to rise, and for how long, ms. */
  delay: number;
  rise: number;
  steady: boolean;
}

export interface Board {
  columns: Column[];
  place: Place;
  /** px a point, the same for everyone on the screen. */
  scale: number;
}

/** The stacks, in every beat that has them. */
export function boardOf(view: ShowView, now: Now, locked: Locked, far: Readonly<Record<number, number>>, replay: boolean, left: number | null, risks: Readonly<Record<number, number>> = {}, /** How many live pictures stand beside the stacks. */ pictures = 0): Board {
  const { show } = view;
  const { before, now: after } = tablesOf(view);
  const n = view.players.length;
  const crowd = crowdOf(n);
  const placings = view.placings === true;
  const { beat, since } = now;
  const dark = beat === "held" || (show.dark && (beat === "live" || beat === "over"));
  const standing = beat === "lead" || beat === "standings";
  // A room that counts places has nothing to put a round's points on: they stand alone until the standings.
  const alone = placings && !standing;
  const best = Math.max(0, ...before.total.values());
  const top = alone ? ROUND_MOST : best + (placings ? (show.firstPoints ?? 1) : ROUND_MOST);
  const scale = TALLEST[crowd] / Math.max(1, top);
  const slid = beat === "standings" && since >= STAND.slide;
  const order = slid ? after.slots : before.slots;
  const scored = view.live !== null || locked.size > 0;
  const puzzle = beat === "live" && !dark && !scored;
  const last = beat === "live" && !dark && left !== null && left <= LAST_MS;
  const stored = new Map((beat === "lanes" ? show.lanes : beat === "board" ? view.roundScores : null)?.map((r) => [r.slot, r]) ?? []);
  const leader = Math.max(1, ...[...stored.values()].map((r) => r.score));
  const seenLand = show.lanesMs > 0;
  const fromLast = new Map([...(view.roundScores ?? [])].reverse().map((r, i) => [r.slot, i]));
  const landing = boardLanding(stored.size);
  const landed = beat === "lanes" ? since >= LANES_FROM_MS : seenLand || since >= BOARD_FROM_MS;
  const lit = beat === "board" && (seenLand || since >= landing.done);
  const columns = order.map((slot): Column => {
    const p = view.players.find((x) => x.slot === slot)!;
    const was = before.total.get(slot) ?? 0;
    const is = after.total.get(slot) ?? was;
    const row = stored.get(slot);
    const col: Column = { slot, name: p.name, base: alone ? 0 : was, gain: null, total: null, line: null, place: null, climb: 0, risk: 0, dim: 0, home: false, ring: null, away: p.away, delay: 0, rise: RISE_MS, steady: false };
    if (dark) {
      const home = p.finished || beat === "held" || beat === "over";
      return { ...col, base: 0, home, dim: home ? 0 : 0.84 };
    }
    if (beat === "live" || beat === "over") {
      const got = locked.get(slot);
      // A TV that came after somebody finished was never told their score: their stack waits at where it was, marked.
      if (got !== undefined || (scored && !puzzle && !p.finished)) col.gain = got ?? 0;
      if (beat === "live" && got !== undefined && !p.finished) col.risk = Math.min(ROUND_MOST - got, risks[slot] ?? 0);
      col.home = p.finished;
      if (puzzle) col.ring = p.finished ? 1 : Math.min(0.99, far[slot] ?? 0);
      if (last && p.finished) col.dim = 0.55;
    }
    if (beat === "lanes") {
      col.gain = landed && row ? row.score : landed ? (locked.get(slot) ?? 0) : 0;
      // A TV that comes in once they have landed finds them there.
      if (landed && row) Object.assign(col, { rise: since >= LANES_FROM_MS + LANE_COUNT_MS ? 1 : Math.max(1, Math.round((LANE_COUNT_MS * row.score) / leader)), steady: true });
    }
    if (beat === "board") {
      col.gain = landed ? (row?.score ?? 0) : 0;
      if (!seenLand) Object.assign(col, since >= landing.done ? { rise: 1 } : { rise: BOARD_LAND_MS, delay: landed ? landing.at(fromLast.get(slot) ?? 0) - BOARD_FROM_MS : 0 });
      if (lit && row?.place !== 1) col.dim = 0.3;
    }
    if (beat === "lead") {
      col.gain = is - was;
      const leads = show.lead?.level != null ? show.lead.level === slot : show.lead?.slots.includes(slot);
      Object.assign(col, leads ? { place: 1 } : { dim: 0.3 });
    }
    if (beat === "standings") {
      Object.assign(col, { base: is, line: is - was, total: is });
      if (since >= STAND.places) col.place = after.position.get(slot) ?? null;
      if (since >= STAND.climbs) col.climb = Math.max(0, (before.position.get(slot) ?? 0) - (after.position.get(slot) ?? 0));
      return col;
    }
    // A room that counts places: the round's points are the whole stack, so the figure at its foot says them once.
    if (alone && col.gain !== null) return { ...col, base: col.gain, gain: null, total: col.gain };
    return { ...col, total: alone ? null : col.base + (col.gain ?? 0) };
  });
  const where: Where = dark ? "dark" : last || (beat === "live" && pictures > 0 && !puzzle) ? "last" : puzzle || (beat === "over" && !scored) ? "wide" : beat === "live" || beat === "over" ? "play" : beat === "board" && replay ? "replay" : "stage";
  const fits = placeFor(n, where);
  // One picture where there is room for two: the stacks have the other's.
  const place = where === "last" && !last && pictures === 1 && n <= 8 ? { ...fits, x1: n > 4 ? 1_490 : 1_432 } : fits;
  // The Captain's stage has the bigger badges only in the standings (signed).
  return { columns, place: where === "stage" && !standing ? { ...place, coin: SIZES[crowd].coin } : place, scale };
}

/* ------------------------------------------------------------------ the words */

const WORDS = ["No", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten", "Eleven", "Twelve", "Thirteen", "Fourteen", "Fifteen", "Sixteen"];
export const inWords = (n: number): string => WORDS[n] ?? String(n);
const points = (n: number): string => `${n} ${n === 1 ? "point" : "points"}`;
const between = (figures: readonly number[]): string => {
  const [a = 0, b = 0] = [...figures].sort((x, y) => y - x);
  return a === b ? "Level at the top" : `${points(a - b)} between first and second`;
};

/** What the bar at the top says about where the evening is. */
export function contextOf(view: ShowView, now: Now): string {
  if (now.beat === "lobby") return view.show.host ? `${view.show.host}’s room` : "The lobby";
  if (now.beat === "lineup") return "Tonight’s line-up";
  if (now.beat === "winner" || now.beat === "final") return "Tonight’s winner";
  if (now.beat === "interval") return "The interval";
  if (now.beat === "standings" || now.beat === "lead") return `After round ${view.round} of ${view.roundCount}`;
  const round = view.round >= view.roundCount && view.roundCount > 1 ? "The final" : `Round ${view.round} of ${view.roundCount}`;
  return view.game && now.beat !== "title" && now.beat !== "intro" ? `${round} / ${view.game.name}` : round;
}

/** The Captain's line: one fact, or nothing. `null` says he is quiet. */
export function factOf(view: ShowView, now: Now, board: Board | null, left: number | null): string | null {
  const { show } = view;
  const n = view.players.length;
  const { before, now: after } = tablesOf(view);
  const totals = (t: Table) => view.players.map((p) => t.total.get(p.slot) ?? 0);
  const done = view.players.filter((p) => p.finished).length;
  switch (now.beat) {
    case "lobby": {
      // Nobody has said yet: how many are here. The host says it by starting.
      const ready = view.players.filter((p) => show.ready?.includes(p.slot)).length;
      return ready > 1 && ready < n ? `${ready} in, ${n - ready} to come` : ready > 1 ? `${n} in, everybody’s ready` : `${n} in`;
    }
    case "lineup": {
      if (now.since < (show.again ? LINEUP_SHOW.short : LINEUP_SHOW.line)) return null;
      const rounds = `${inWords(view.roundCount).toLowerCase()} ${view.roundCount === 1 ? "round" : "rounds"}`;
      return `${inWords(n)} players, ${rounds}, ${show.firstPoints !== null ? `${points(show.firstPoints)} for first` : `${ROUND_MOST} points in each`}`;
    }
    case "title":
    case "intro": {
      const prize = show.firstPoints !== null ? `${points(show.firstPoints)} for first` : `${ROUND_MOST} to play for`;
      return view.round <= 1 || n < 2 ? prize : `${between(totals(before))}, ${prize}`;
    }
    case "live": {
      const going = n - done;
      if (show.dark) return done === 0 ? `${n} still out there` : going ? `${done} home, ${going} still out there` : "Everybody’s home";
      if (left !== null && left <= LAST_MS) return n > 8 && going ? `${going} still ${board?.columns.some((c) => c.ring !== null) ? "solving" : "running"}` : null;
      if (board?.columns.some((c) => c.ring !== null)) return going ? `${done} finished, ${going} still solving` : "Everybody’s finished";
      if (!going) return "Everybody’s finished";
      if (going === 1 && n > 1) return `${done} finished, 1 still running`;
      const figures = board?.columns.map((c) => c.total ?? 0) ?? [];
      return n > 1 && figures.some((f) => f > 0) ? between(figures) : null;
    }
    case "over":
      return `${done} in. Your answer’s on your phone`;
    case "lanes":
      return null;
    case "board": {
      const scores = view.roundScores ?? [];
      const top = Math.max(0, ...scores.map((s) => s.score));
      if (!show.lanesMs && now.since < boardLanding(scores.length).done) return null;
      if (!top) return "Nobody got that one";
      const same = scores.filter((s) => s.score === top).length;
      if (same > 1) return `${inWords(same)} on ${top}, the round’s best`;
      const next = Math.max(0, ...scores.filter((s) => s.score !== top).map((s) => s.score));
      return scores.length > 1 ? `${top}, the round’s best by ${top - next}` : `${top}, the round’s best`;
    }
    case "lead": {
      const name = (slot: number | undefined) => view.players.find((p) => p.slot === slot)?.name ?? "";
      if (!show.lead) return null;
      if (show.lead.level !== null) return `${name(show.lead.level)} draws level`;
      const [a = 0, b = 0] = [...totals(after)].sort((x, y) => y - x);
      return a > b ? `${name(show.lead.slots[0])} leads, by ${a - b}` : `${name(show.lead.slots[0])} leads`;
    }
    case "standings":
      return now.since >= STAND.line && n > 1 ? between(totals(after)) : null;
    case "interval":
      return null;
    case "held":
      return "The winner is next";
    case "winner":
    case "final": {
      const plan = winnerPlan(view);
      if (now.beat === "winner" && now.since < plan.secondName) return null;
      const first = view.standings.filter((s) => s.position === 1);
      const [a, b] = view.standings;
      if (!a) return null;
      if (first.length > 1) return `Level on ${a.total}`;
      if (!b) return null;
      if (a.total === b.total) return `Level on ${a.total}, settled by the tie-break`;
      const behind = Math.max(0, ...view.previousStandings.map((s) => s.total)) - (view.previousStandings.find((s) => s.slot === a.slot)?.total ?? 0);
      return `Won by ${a.total - b.total}${behind > 0 ? `, from ${behind} behind` : ""}`;
    }
  }
}

/** The winner's headline. */
export function winsLine(view: TvView): string {
  const first = view.standings.filter((s) => s.position === 1).map((s) => s.name);
  if (first.length <= 1) return `${first[0] ?? "Nobody"} wins`;
  return first.length === 2 ? `${first[0]} and ${first[1]} draw` : `${inWords(first.length)} share it`;
}

/** The big words over the last ten seconds, where there is room for them beside the number. */
export const stillLine = (going: number, puzzle: boolean): string => (going === 1 ? "One to go" : `${inWords(going)} still ${puzzle ? "solving" : "running"}`);
