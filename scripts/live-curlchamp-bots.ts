/**
 * Scripted Curl Champ live players (docs/live/games/curl-champ.md): they try a handful of draws and takeouts on the ice as it
 * lies, throw the best one with a human's unsteady hand, and brush a stone that is coming up short. For live-curlchamp-check,
 * the try-it page and the tuning numbers. A tool, not a check: only the throw they send is played.
 *
 *   bun scripts/live-curlchamp-bots.ts [matches=60]     what matches come to, for four pairs of players
 */
import {
  CU, CURL_INPUT_TAP, CURL_INPUT_THROW, CURL_TRAVEL, CURL_TRAVEL_CAP, CURLING_REV, curlDist, curlInHouse, curlMotionTick, curlRedThrow, curlRelease, HOG_FAR, HOG_NEAR, TAP_ADD, TAP_LEAK_SHIFT, TAP_MAX, type CurlingState,
} from "../src/lib/arcade/curling";
import { rngBelow, type ArcadeInputEvent } from "../src/lib/arcade/engine";
import type { Level } from "../src/lib/levels/levels";
import { FieldPhone } from "../src/lib/live/field/phone";
import type { FieldClientMessage } from "../src/lib/live/field/protocol";
import { curlChampLiveGame, curlChampLiveWith, type CurlChampLiveState } from "../src/lib/live/games/curlchamp/game";
import { CURL_CHAMP_INPUT_ORDER } from "../src/lib/live/games/curlchamp/opener";
import { curlCount } from "../src/lib/live/games/curlchamp/sheet";
import { CURL_CHAMP_LIVE_TUNING, type CurlChampLiveTuning } from "../src/lib/live/games/curlchamp/tuning";
import { curlChampCamera } from "../src/lib/live/games/curlchamp/view";
import { opened } from "../src/lib/live/games/opener";
import type { SimBot } from "./live-field-sim";

export interface CurlSkill {
  /** The worst the target is off, cm, and the weight, of 1000. */
  aim: number;
  weight: number;
  /** Ticks taken over a stone. */
  think: number;
}
export const CURL_SKILLS: Readonly<Record<"casual" | "club" | "expert", CurlSkill>> = {
  casual: { aim: 45, weight: 130, think: 330 },
  club: { aim: 20, weight: 60, think: 270 },
  expert: { aim: 7, weight: 20, think: 210 },
};

interface Throw {
  bx: number;
  w: number;
  turn: number;
}
type Ice = Pick<CurlingState, "x" | "y" | "live">;

/** The sheet once this stone has stopped, unbrushed; its own index is the last. */
function thrown(ice: Ice, t: Throw): Ice {
  const v = curlRelease(t.bx, 0, t.w, 0, CURLING_REV);
  const none = ice.x.map(() => 0);
  const s = { x: [...ice.x, 0], y: [...ice.y, HOG_NEAR * CU], vx: [...none, v.vx], vy: [...none, v.vy], live: [...ice.live, 1], curl: [...none, t.turn === 0 ? 1 : -1] };
  for (let i = 0; i < CURL_TRAVEL_CAP; i++) if (!curlMotionTick(s, 0).moving) break;
  const last = s.x.length - 1;
  if (s.y[last]! > HOG_FAR * CU) s.live[last] = 0;
  return s;
}

const draws = new Map<string, Throw>();
/** The draw that stops at a spot on clear ice. */
function draw(tx: number, ty: number, turn: number): Throw {
  const key = `${tx}:${ty}:${turn}`;
  let t = draws.get(key);
  if (!t) {
    const [, bx, , w] = curlRedThrow(tx, ty, turn);
    draws.set(key, (t = { bx, w, turn }));
  }
  return t;
}
/** The target that brings a hard stone over a spot, on clear ice. */
function through(tx: number, ty: number, w: number, turn: number): Throw {
  let bx = Math.round(tx);
  for (let it = 0; it < 4; it++) {
    const v = curlRelease(bx, 0, w, 0, CURLING_REV);
    const s = { x: [0], y: [HOG_NEAR * CU], vx: [v.vx], vy: [v.vy], live: [1], curl: [turn === 0 ? 1 : -1] };
    for (let i = 0; i < CURL_TRAVEL_CAP && s.y[0]! > ty * CU; i++) if (!curlMotionTick(s, 0).moving) break;
    bx = Math.max(-200, Math.min(200, bx + Math.round(tx - s.x[0]! / CU)));
  }
  return { bx, w, turn };
}

type Press = { k: number; p: number[] };

export class CurlBot {
  private rng: number;
  private done = "";
  private toTap = 0;
  constructor(seed: number, readonly seat: number, readonly skill: CurlSkill) {
    this.rng = (seed ^ (0x2c1b + seat * 0x3d4d)) | 0;
  }
  private off(most: number): number {
    let sum = -1000;
    for (let i = 0; i < 2; i++) {
      const r = rngBelow(this.rng, 1001);
      this.rng = r.state;
      sum += r.value;
    }
    return (sum / 1000) * most;
  }

  /** What this player does on the next tick, looking at the state now; null for nothing. */
  press(s: CurlChampLiveState): Press | null {
    if (!s.openedAt) {
      const o = s.opener;
      if (o.winner !== null) return o.winner === this.seat && s.tick - o.wonAt === 90 ? { k: CURL_CHAMP_INPUT_ORDER, p: [1] } : null;
      if (o.stage[this.seat] === 1) return this.brush(o.sheets[this.seat]!, 0);
      if (o.stage[this.seat] !== 0 || s.tick - o.since < this.skill.think) return null;
      return this.once(`o${o.retakes}`, () => draw(0, 0, 0));
    }
    const { play } = s;
    if (!opened(s) || play.turn !== this.seat) return null;
    if (play.table.clearAt) return null;
    if (play.moving) return this.brush(play.table.sheet, 0);
    if (play.tick - play.since < this.skill.think) return null;
    return this.once(`t${play.turns}`, () => this.best(play.table.sheet, play.table.owner));
  }

  private once(name: string, pick: () => Throw): Press | null {
    if (this.done === name) return null;
    this.done = name;
    const t = pick();
    const bx = Math.max(-200, Math.min(200, Math.round(t.bx + this.off(this.skill.aim))));
    const w = Math.max(1, Math.min(1000, Math.round(t.w + this.off(this.skill.weight))));
    return { k: CURL_INPUT_THROW, p: [bx, 0, w * 2 + t.turn, 0] };
  }

  private best(ice: Ice, owner: readonly number[]): Throw {
    const theirs = ice.x.flatMap((x, i) => (owner[i] !== this.seat && ice.live[i] && curlInHouse(x, ice.y[i]!) ? [{ x: x / CU, y: ice.y[i]! / CU, d: curlDist(x, ice.y[i]!) }] : [])).sort((a, b) => a.d - b.d).slice(0, 2);
    const tries = [0, 1].flatMap((turn) => [
      ...[[0, 0], [-60, 0], [60, 0], [0, 70], [0, 300]].map(([x, y]) => draw(x!, y!, turn)),
      ...theirs.flatMap((r) => [through(r.x, r.y, 600, turn), through(r.x, r.y, 900, turn)]),
    ]);
    const worth = (t: Throw): number => {
      const after = thrown(ice, t);
      const { points } = curlCount(after, [...owner, this.seat]);
      const last = after.x.length - 1;
      const near = after.live[last] ? Math.min(400, curlDist(after.x[last]!, after.y[last]!) / CU) : 400;
      return 200 * (points[this.seat]! - points[1 - this.seat]!) - near;
    };
    return tries.map((t) => ({ t, v: worth(t) })).reduce((a, b) => (b.v > a.v ? b : a)).t;
  }

  /** Brushes while the stone would stop well short of the spot, looking again every half second. */
  private brush(s: CurlingState, ty: number): Press | null {
    if (s.phase !== CURL_TRAVEL || s.active < 0 || !s.live[s.active]) return null;
    if (s.travelTicks % 30 === 1) {
      const i = s.active;
      const ahead = { x: [s.x[i]!], y: [s.y[i]!], vx: [s.vx[i]!], vy: [s.vy[i]!], live: [1], curl: [s.curl[i]!] };
      let tap = s.sweep;
      for (let n = 0; n < CURL_TRAVEL_CAP; n++) {
        if (!curlMotionTick(ahead, 0, { i: 0, carry: 0, bend: 0, tap }).moving) break;
        tap = Math.max(0, tap - (tap >> TAP_LEAK_SHIFT) - 1);
      }
      this.toTap = ahead.y[0]! / CU > ty + 40 ? 4 : 0;
    }
    if (this.toTap <= 0 || s.travelTicks % 8 !== 0 || s.sweep + TAP_ADD > TAP_MAX + TAP_ADD / 2) return null;
    this.toTap--;
    return { k: CURL_INPUT_TAP, p: [1] };
  }
}

/** The same player on a phone: it plays what its camera draws, and measures how smoothly the stones are drawn. */
export class CurlSimBot implements SimBot<CurlChampLiveState> {
  readonly phone: FieldPhone<CurlChampLiveState>;
  readonly camera: ReturnType<typeof curlChampCamera>;
  /** The furthest any stone moved between two drawn frames, cm: as drawn, and drawn plainly at this moment. */
  worst = { drawn: 0, plain: 0 };
  sent = 0;
  backwards = 0;
  private readonly hand: CurlBot;
  private last: { drawn: CurlChampLiveState; plain: CurlChampLiveState } | null = null;
  private frames = 0;

  constructor(readonly seat: 0 | 1, seed: number, skill: CurlSkill, tuning: CurlChampLiveTuning = CURL_CHAMP_LIVE_TUNING, private readonly lastMoment = false) {
    this.phone = new FieldPhone(curlChampLiveWith(tuning));
    this.camera = curlChampCamera(this.phone, tuning);
    this.hand = new CurlBot(seed, seat, skill);
  }

  frame(now: number): FieldClientMessage | null {
    const { phone } = this;
    const v = phone.phase === "playing" ? this.camera.view(now) : null;
    if (!v) {
      this.last = null;
      return null;
    }
    const live = phone.at(Infinity, now)!;
    const was = this.last;
    this.last = { drawn: v.state, plain: live };
    if (was) {
      if (v.state.tick < was.drawn.tick) this.backwards++;
      this.worst.drawn = Math.max(this.worst.drawn, moved(was.drawn, v.state));
      this.worst.plain = Math.max(this.worst.plain, moved(was.plain, live));
    }
    const mine = live.play.turn === phone.seat && opened(live);
    const may = !opened(live) ? live.openedAt === 0 : live.play.moving ? mine : v.mine && !live.play.table.clearAt && (!this.lastMoment || v.clock === 1);
    const press = may ? this.hand.press(this.lastMoment && opened(live) ? { ...live, play: { ...live.play, since: live.play.since - 100_000 } } : live) : null;
    if (press) {
      phone.input(press.k, press.p, now);
      if (press.k === CURL_INPUT_THROW && opened(live)) this.sent++;
    }
    return ++this.frames % 6 === 0 && v.mine ? phone.show([live.play.turns, 0, 0, 0, 0], now) : null;
  }
}
/** How far the stone that moved most went between two states of one turn, cm. */
function moved(a: CurlChampLiveState, b: CurlChampLiveState): number {
  const [s, t] = [a.play.table.sheet, b.play.table.sheet];
  if (a.play.turns !== b.play.turns || t.phase !== CURL_TRAVEL || s.x.length !== t.x.length) return 0;
  return Math.max(0, ...t.x.map((x, i) => (t.live[i] ? Math.hypot(x - s.x[i]!, t.y[i]! - s.y[i]!) / CU : 0)));
}

export interface CurlMatch {
  state: CurlChampLiveState;
  logs: ArcadeInputEvent[][];
  taps: number;
  /** Every stone let go in the match itself, in order. */
  throws: { seat: number; tick: number }[];
  ms: number;
}

/** A whole match with no network between them. */
export function playCurlChamp(seed: number, skills: readonly [CurlSkill, CurlSkill], level: Level = "normal", decider = false, game = curlChampLiveGame): CurlMatch {
  const began = performance.now();
  const bots = skills.map((skill, seat) => new CurlBot(seed, seat, skill));
  let s = game.init(seed, { level, decider });
  const logs: ArcadeInputEvent[][] = [[], []];
  const throws: CurlMatch["throws"] = [];
  let taps = 0;
  while (!game.isOver(s)) {
    const inputs = bots.map((bot, seat): ArcadeInputEvent | null => {
      const press = bot.press(s);
      if (!press) return null;
      const [a = 0, b = 0, c = 0, d = 0] = press.p;
      const e = { t: s.tick + 1, k: press.k, a, b, c, d };
      logs[seat]!.push(e);
      if (press.k === CURL_INPUT_TAP) taps++;
      if (press.k === CURL_INPUT_THROW && s.openedAt) throws.push({ seat, tick: s.tick });
      return e;
    });
    s = game.step(s, inputs);
  }
  return { state: s, logs, taps, throws, ms: performance.now() - began };
}

if (import.meta.main) {
  const n = Number(process.argv[2] ?? 60);
  for (const [a, b] of [["casual", "casual"], ["club", "club"], ["expert", "expert"], ["club", "casual"]] as const) {
    const games = Array.from({ length: n }, (_, i) => playCurlChamp(i + 1, [CURL_SKILLS[a], CURL_SKILLS[b]]));
    const over = games.map((m) => ({ ...curlChampLiveGame.standing(m.state), first: m.state.opener.first!, best: m.state.opener.winner! }));
    const count = (f: (o: (typeof over)[number]) => boolean) => over.filter(f).length;
    const secs = games.map((m) => m.state.tick / 60).sort((x, y) => x - y);
    const by = [1, 2, 3, 4, 5, 6].map((p) => count((o) => Math.abs(o.points[0]! - o.points[1]!) === p));
    console.log(`${a} v ${b}: ${Math.round(secs[n >> 1]!)} s in the middle, ${Math.round(secs[Math.floor(n * 0.9)]!)} s at 9 in 10; seat 1 won ${count((o) => o.winner === 0)}, the last stone of the first end ${count((o) => o.winner !== null && o.winner !== o.first)}, the best opening stone ${count((o) => o.winner !== null && o.winner === o.best)}, drawn ${count((o) => o.winner === null)}; ` +
      `won by 1 to 6: ${by.join(" ")}; ${(games.reduce((x, m) => x + m.taps, 0) / n).toFixed(0)} brush strokes; ${(games.reduce((x, m) => x + m.ms, 0) / n).toFixed(0)} ms each`);
  }
}
