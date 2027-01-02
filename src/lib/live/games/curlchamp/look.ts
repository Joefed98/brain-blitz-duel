/**
 * Curl Champ live, rev 2, as curlRev 9's own state, so that Practice's hall, its cameras and its guide draw the match as they are
 * (src/lib/arcade/curlingHall.renderer.ts, src/lib/three/games/curling3dHall.ts). A player's own stones are the gold ones and the other's
 * the red, whoever threw first. The screen, the replay and the TV all draw from here. It only looks at the match.
 */
import { CU, CURL_AIM, CURL_OPP_SHOW, CURL_START_MAX, CURL_TRAVEL, TEAM_MINE, TEAM_THEIRS, type CurlingState } from "@/lib/arcade/curling";
import { TICKS_PER_SECOND } from "@/lib/arcade/engine";
import type { CurlAim } from "@/lib/arcade/curling.renderer";
import { curlChampSheet, curlCounting } from "./view";
import type { CurlChampLiveState } from "./game";
import { curlCount, curlNearest } from "./sheet";

export interface CurlLook {
  /** What to draw. */
  s: CurlingState;
  /** The first stones; this player's has stopped and the other's hasn't; the order being picked, and picked; a throw; the stones counted. */
  kind: "first" | "waiting" | "picked" | "throw" | "count";
  /** Names the throw (or the count): a change is a new one. */
  key: string;
  /** Whose stone it is; null while nobody throws. */
  seat: number | null;
  /** It is the other player's. */
  rival: boolean;
  /** The stones that score, or the nearer of two extra ones, cm. */
  counting: readonly { x: number; y: number }[];
}

/** So far ahead of a sheet's own ticks that none of them is ever before the match began. */
const AHEAD = 2_000;
const LONG = 1e6;
const cm = (sheet: Pick<CurlingState, "x" | "y">, i: number) => ({ x: sheet.x[i]! / CU, y: sheet.y[i]! / CU });

/** What lies on the ice while it is looked at: an end's stones, the first of a pair of extra ones, or the pair. Null while one is played. */
export interface CurlCounted {
  what: "end" | "first" | "pair";
  /** What the end came to, by seat. */
  gain: readonly [number, number];
  /** The pair: whose is nearer; null for level (or neither in play). */
  near: number | null;
  stones: readonly { x: number; y: number }[];
}
export function countedOf({ play: { table } }: CurlChampLiveState): CurlCounted | null {
  if (!curlCounting(table)) return null;
  const { sheet, owner, mark, left, extras } = table;
  const first = !table.over && left[0]! + left[1]! === 1;
  const pair = table.over ? extras > 0 : table.call?.what === "extra" && extras > 1;
  if (!first && !pair) {
    const { points, counting } = curlCount(sheet, owner);
    return { what: "end", gain: points, near: null, stones: counting.map((i) => cm(sheet, i)) };
  }
  const near = first ? null : curlNearest(sheet, owner, mark);
  const i = near === null ? -1 : owner.indexOf(near);
  return { what: first ? "first" : "pair", gain: [near === 0 ? 1 : 0, near === 1 ? 1 : 0], near, stones: near === null ? [] : mark?.seat === near ? [{ x: mark.x / CU, y: mark.y / CU }] : i >= 0 ? [cm(sheet, i)] : [] };
}

/**
 * The server keeps the other player's first stone to itself until both have stopped, so until then this phone only guesses that they never
 * threw. `settled`: what the server has said. Who was nearer is shown from that alone; till then this player's stone lies there, waiting.
 */
export function unguessed(state: CurlChampLiveState, settled: CurlChampLiveState | null): CurlChampLiveState {
  const { opener: o } = state;
  if (o.winner === null || state.openedAt || !settled || settled.openedAt || settled.opener.winner !== null) return state;
  return { ...state, opener: { ...o, winner: null, first: null, stage: [2, 2] } };
}

/** The match has ended, and the picture has come to its end too: the other player's last stone is let finish first. */
export const isLast = (phone: { phase: string; settled: { tick: number } | null }, state: { tick: number }): boolean => phone.phase === "done" && state.tick >= (phone.settled?.tick ?? 0);

export class CurlScene {
  private key = "";
  private since = -Infinity;
  private house = false;
  private fromHouse = false;

  /** Forgets what came before: the picture goes straight to where the match is. */
  jump(): void {
    this.key = "";
  }

  /** `me`: the seat whose stones are gold. `over`: the match has ended, so what is there is looked at from above. `above`: so is everything (a replay). */
  frame(state: CurlChampLiveState, me: number, now: number, { over = false, above = false }: { over?: boolean; above?: boolean } = {}): CurlLook {
    const { opener: o, play } = state;
    const { table } = play;
    let kind: CurlLook["kind"];
    let sheet: CurlingState;
    if (!state.openedAt && o.winner === null) {
      sheet = { ...o.sheets[me]!, team: o.sheets[me]!.x.map(() => TEAM_MINE) };
      kind = o.stage[me] === 2 ? "waiting" : "first";
    } else if (!state.openedAt || state.tick < state.openedAt) {
      const all = <K extends "x" | "y" | "vx" | "vy" | "live" | "curl">(k: K): number[] => o.sheets.flatMap((s) => s[k]);
      sheet = { ...o.sheets[me]!, x: all("x"), y: all("y"), vx: all("vx"), vy: all("vy"), live: all("live"), curl: all("curl"), team: o.sheets.flatMap((s, seat) => s.x.map(() => (seat === me ? TEAM_MINE : TEAM_THEIRS))), active: -1 };
      kind = "picked";
    } else if (over || curlCounting(table)) {
      sheet = { ...curlChampSheet(table, me, play.turn, 0), over: 0, active: -1 };
      kind = "count";
    } else {
      sheet = { ...table.sheet, team: table.owner.map((seat) => (seat === me ? TEAM_MINE : TEAM_THEIRS)) };
      kind = "throw";
    }
    const key = above ? "above" : kind === "first" ? `f${o.retakes}` : kind === "waiting" ? `w${o.retakes}` : kind === "picked" ? "p" : kind === "count" ? `c${play.turns}` : `t${play.turns}`;
    const house = above || (kind !== "first" && kind !== "throw");
    if (key !== this.key) {
      this.fromHouse = this.key !== "" && this.house;
      this.since = this.key === "" ? -Infinity : now;
      this.key = key;
      this.house = house;
    }
    const gone = Math.min(LONG, Math.max(0, ((now - this.since) * TICKS_PER_SECOND) / 1000));
    const tick = AHEAD + state.tick;
    const n = sheet.x.length;
    const running = sheet.phase === CURL_TRAVEL && !house;
    const frost = sheet.frost?.[running ? sheet.active : n] ?? [];
    const thrown = this.fromHouse && !running && !house ? Math.max(1, n) : n;
    const s: CurlingState = {
      ...sheet,
      seed: o.seed,
      tick,
      // Practice keeps one frost a stone; here the one that matters now lies under all of them.
      frost: Array.from({ length: 8 }, () => (house ? [] : frost)),
      // The camera goes by the last stone thrown, whoever threw it, and back from the house where that is where it was.
      theirs: n - thrown,
      thrown,
      redPlan: (this.fromHouse && !house ? [[0, thrown]] : []) as never,
      redNext: this.fromHouse && !house ? 1 : 0,
      hitTick: tick - (sheet.tick - sheet.hitTick),
      restTick: tick - gone,
      over: 0,
      ...(house ? { phase: CURL_OPP_SHOW, redShow: gone, active: -1 } : {}),
    };
    const seat = kind === "first" ? me : kind === "throw" ? play.turn : null;
    return { s, kind, key, seat, rival: seat !== null && seat !== me, counting: kind === "count" ? (countedOf(state)?.stones ?? []) : kind === "picked" && o.winner !== null && o.sheets[o.winner]!.live[0] ? [cm(o.sheets[o.winner]!, 0)] : [] };
  }
}

/**
 * The same ice as the guide reads it (src/lib/arcade/curlingGuide.ts): the reds first, then this player's own. `map` turns an index of
 * it into the drawing's. Only for a stone of this player's.
 */
export function guideSheet({ s }: CurlLook): { s: CurlingState; map: readonly number[] } {
  const ix = s.x.map((_, i) => i);
  const map = [...ix.filter((i) => s.team[i] !== TEAM_MINE), ...ix.filter((i) => s.team[i] === TEAM_MINE)];
  const reds = s.team.filter((t) => t !== TEAM_MINE).length;
  const pick = (a: readonly number[]): number[] => map.map((i) => a[i] ?? 0);
  const aiming = s.phase === CURL_AIM;
  return {
    map,
    s: {
      ...s, x: pick(s.x), y: pick(s.y), vx: pick(s.vx), vy: pick(s.vy), team: pick(s.team), live: pick(s.live), curl: pick(s.curl),
      theirs: reds, thrown: map.length - reds, active: s.active < 0 ? -1 : map.indexOf(s.active), redPlan: [], redNext: 0,
      // While aiming, one ice has one name, and how the last stone did is the match's to say.
      ...(aiming ? { restTick: map.length, tick: map.length + LONG } : {}),
    },
  };
}

/** What a phone shows of its aim to the other (`FieldPhone.show`), and back again: the turn, the start, where the stone is asked to stop, the curl. */
export interface CurlGhost {
  startX: number;
  x: number;
  y: number;
  turn: number;
}
const clamp = (v: number, least: number, most: number): number => Math.max(least, Math.min(most, v));
export const ghostShow = (turns: number, g: CurlGhost): number[] => [turns, Math.round(g.startX), Math.round(g.x), Math.round(g.y), g.turn];
export function ghostShown(d: readonly number[] | undefined, turns: number): CurlGhost | null {
  if (!d || d.length !== 5 || d[0] !== turns) return null;
  return { startX: clamp(d[1]!, -CURL_START_MAX, CURL_START_MAX), x: clamp(d[2]!, -170, 170), y: clamp(d[3]!, -150, 260), turn: d[4] === 1 ? 1 : 0 };
}

/** An aim with nothing asked of it: what the renderers need to draw a stone in a hand. */
export const plainAim = (over: Partial<CurlAim> = {}): CurlAim => ({ broomX: 0, broomY: 0, turn: 0, startX: 0, swipe: null, path: null, keyWeight: null, ...over });
