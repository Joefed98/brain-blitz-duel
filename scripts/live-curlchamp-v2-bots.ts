/**
 * Scripted players for live Curl Champ's rev 2 (curlchamp@2, curlRev 9's stone): they ask for a place on the ice, throw the
 * call for it with a hand's error, and hold to sweep while the stone would stop short of it. Not a check.
 *
 *   bun scripts/live-curlchamp-v2-bots.ts [matches] [part/of]   how long matches take, and how they end
 */
import {
  CU, CURL9_BROOM_MAX, CURL9_TRAVEL_CAP, CURL_INPUT_TAP, CURL_INPUT_THROW, CURL_TRAVEL, curlCall, curlDist, curlIceUnder, curlInHouse, curlMotionTick, curlRelease, HOG_FAR, HOG_NEAR, type CurlingState,
} from "../src/lib/arcade/curling";
import { rngBelow, type ArcadeInputEvent } from "../src/lib/arcade/engine";
import type { Level } from "../src/lib/levels/levels";
import { FieldPhone } from "../src/lib/live/field/phone";
import type { FieldClientMessage } from "../src/lib/live/field/protocol";
import { curlChampLiveGame2, type CurlChampLiveState } from "../src/lib/live/games/curlchamp/game";
import { CURL_CHAMP_INPUT_ORDER } from "../src/lib/live/games/curlchamp/opener";
import { curlCount } from "../src/lib/live/games/curlchamp/sheet";
import { unguessed } from "../src/lib/live/games/curlchamp/look";
import { curlChampCamera } from "../src/lib/live/games/curlchamp/view";
import { CURL_CHAMP_LIVE_TUNING_V2 } from "../src/lib/live/games/curlchamp/tuning";
import { opened } from "../src/lib/live/games/opener";
import type { SimBot } from "./live-field-sim";

export interface Curl2Skill {
  /** The furthest the target is out, cm, and the throw, weights (about 2 cm of ice each); most are well inside it. */
  aim: number;
  weight: number;
  /** Ticks of looking before the throw, the camera's way back included. */
  think: number;
  /** How often the broom is thought about, ticks. */
  look: number;
}
export const CURL2_SKILLS: Readonly<Record<"casual" | "club" | "expert", Curl2Skill>> = {
  casual: { aim: 38, weight: 70, think: 420, look: 40 },
  club: { aim: 18, weight: 32, think: 340, look: 24 },
  expert: { aim: 7, weight: 12, think: 260, look: 12 },
};

interface Shot {
  bx: number;
  w: number;
  turn: number;
  /** Where it is meant to stop, cm; null for a stone thrown to hit. */
  stop: number | null;
}
const calls = new Map<string, Shot>();
function draw(x: number, y: number, turn: number): Shot {
  const key = `${x}:${y}:${turn}`;
  let t = calls.get(key);
  if (!t) {
    const { broomX, weight } = curlCall(0, x, y, turn);
    calls.set(key, (t = { bx: broomX, w: weight, turn, stop: y }));
  }
  return t;
}
/** The target that brings a hard stone over a spot, on clean ice. */
function through(tx: number, ty: number, w: number, turn: number): Shot {
  let bx = Math.round(tx);
  for (let it = 0; it < 4; it++) {
    const v = curlRelease(bx, 0, w, 0, 9);
    const s = { x: [0], y: [HOG_NEAR * CU], vx: [v.vx], vy: [v.vy], live: [1], curl: [turn === 0 ? 1 : -1] };
    for (let i = 0; i < CURL9_TRAVEL_CAP && s.y[0]! > ty * CU; i++) if (!curlMotionTick(s, 0).moving) break;
    bx = Math.max(-CURL9_BROOM_MAX, Math.min(CURL9_BROOM_MAX, bx + Math.round(tx - s.x[0]! / CU)));
  }
  return { bx, w, turn, stop: null };
}
/** The sheet once this stone has stopped, its frost swept clean. */
function after(ice: Pick<CurlingState, "x" | "y" | "live">, t: Shot): Pick<CurlingState, "x" | "y" | "live"> {
  const v = curlRelease(t.bx, 0, t.w, 0, 9);
  const none = ice.x.map(() => 0);
  const s = { x: [...ice.x, 0], y: [...ice.y, HOG_NEAR * CU], vx: [...none, v.vx], vy: [...none, v.vy], live: [...ice.live, 1], curl: [...none, t.turn === 0 ? 1 : -1] };
  for (let i = 0; i < CURL9_TRAVEL_CAP; i++) if (!curlMotionTick(s, 0).moving) break;
  const last = s.x.length - 1;
  if (s.y[last]! > HOG_FAR * CU) s.live[last] = 0;
  return s;
}

export interface Press {
  k: number;
  p: number[];
}

export class Curl2Bot {
  private rng: number;
  private done = "";
  private stop: number | null = 0;
  private swept = false;
  constructor(seed: number, readonly seat: number, readonly skill: Curl2Skill) {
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
      if (o.winner !== null) return o.winner === this.seat && s.tick - o.wonAt >= 90 ? { k: CURL_CHAMP_INPUT_ORDER, p: [1] } : null;
      if (o.stage[this.seat] === 1) return this.sweep(o.sheets[this.seat]!);
      if (o.stage[this.seat] !== 0 || s.tick - o.since < this.skill.think) return null;
      return this.once(`o${o.retakes}`, () => draw(0, 0, 0));
    }
    const { play } = s;
    if (!opened(s) || play.turn !== this.seat || play.table.clearAt) return null;
    if (play.moving) return this.sweep(play.table.sheet);
    if (play.tick - play.since < this.skill.think) return null;
    return this.once(`t${play.turns}`, () => this.best(play.table.sheet, play.table.owner));
  }

  private once(name: string, pick: () => Shot): Press | null {
    if (this.done === name) return null;
    this.done = name;
    const t = pick();
    this.stop = t.stop;
    this.swept = false;
    const bx = Math.max(-CURL9_BROOM_MAX, Math.min(CURL9_BROOM_MAX, Math.round(t.bx + this.off(this.skill.aim))));
    const w = Math.max(1, Math.min(1000, Math.round(t.w + this.off(this.skill.weight))));
    return { k: CURL_INPUT_THROW, p: [bx, 0, w * 2 + t.turn, 0] };
  }

  private best(ice: Pick<CurlingState, "x" | "y" | "live">, owner: readonly number[]): Shot {
    const theirs = ice.x.flatMap((x, i) => (owner[i] !== this.seat && ice.live[i] && curlInHouse(x, ice.y[i]!) ? [{ x: x / CU, y: ice.y[i]! / CU, d: curlDist(x, ice.y[i]!) }] : [])).sort((a, b) => a.d - b.d).slice(0, 2);
    const tries = [0, 1].flatMap((turn) => [
      ...[[0, 0], [-60, 0], [60, 0], [0, 70]].map(([x, y]) => draw(x!, y!, turn)),
      ...theirs.flatMap((r) => [through(r.x, r.y, 560, turn), through(r.x, r.y, 800, turn)]),
    ]);
    const worth = (t: Shot): number => {
      const end = after(ice, t);
      const { points } = curlCount(end, [...owner, this.seat]);
      const last = end.x.length - 1;
      return 200 * (points[this.seat]! - points[1 - this.seat]!) - (end.live[last] ? Math.min(400, curlDist(end.x[last]!, end.y[last]!) / CU) : 400);
    };
    return tries.map((t) => ({ t, v: worth(t) })).reduce((a, b) => (b.v > a.v ? b : a)).t;
  }

  /** Holds the broom on the ice while the stone would stop short of its place, looking again now and then. */
  private sweep(s: CurlingState): Press | null {
    if (s.phase !== CURL_TRAVEL || s.active < 0 || !s.live[s.active] || s.travelTicks % this.skill.look !== 1 || this.stop === null) return null;
    const i = s.active;
    const ahead = { x: [s.x[i]!], y: [s.y[i]!], vx: [s.vx[i]!], vy: [s.vy[i]!], live: [1], curl: [s.curl[i]!] };
    for (let n = 0; n < CURL9_TRAVEL_CAP; n++) if (!curlMotionTick(ahead, 0, { ...curlIceUnder(s, i, ahead.y[0]!, false), i: 0 }).moving) break;
    const want = ahead.y[0]! / CU > this.stop + 10;
    if (want === this.swept) return null;
    this.swept = want;
    return { k: CURL_INPUT_TAP, p: [want ? 1 : 0] };
  }
}

/** The same player on a phone: it plays what its camera draws. */
export class Curl2SimBot implements SimBot<CurlChampLiveState> {
  readonly phone = new FieldPhone(curlChampLiveGame2);
  readonly camera = curlChampCamera(this.phone, CURL_CHAMP_LIVE_TUNING_V2);
  private readonly hand: Curl2Bot;
  private frames = 0;
  constructor(readonly seat: 0 | 1, seed: number, skill: Curl2Skill = CURL2_SKILLS.club) {
    this.hand = new Curl2Bot(seed, seat, skill);
  }
  frame(now: number): FieldClientMessage | null {
    const { phone } = this;
    const v = phone.phase === "playing" ? this.camera.view(now) : null;
    if (!v) return null;
    const live = unguessed(phone.at(Infinity, now)!, phone.settled);
    const mine = live.play.turn === phone.seat && opened(live);
    const may = !opened(live) ? live.openedAt === 0 : live.play.moving ? mine : v.mine && !live.play.table.clearAt;
    const press = may ? this.hand.press(live) : null;
    if (press) phone.input(press.k, press.p, now);
    return ++this.frames % 6 === 0 && v.mine ? phone.show([live.play.turns, 0, 0, 0, 0], now) : null;
  }
}

export interface Curl2Match {
  state: CurlChampLiveState;
  logs: ArcadeInputEvent[][];
  /** Every stone that left a hand in the match itself: whose, which of theirs in the end, and the frost it crossed. */
  stones: { seat: number; end: number; extras: number; nth: number; frost: string }[];
}
/** A whole match with no network between them. `bots`: null for a player who never does anything. */
export function playCurl2(seed: number, skills: readonly (Curl2Skill | null)[], level: Level = "normal", decider = false, game = curlChampLiveGame2): Curl2Match {
  const bots = skills.map((skill, seat) => skill && new Curl2Bot(seed, seat, skill));
  let s = game.init(seed, { level, decider });
  const logs: ArcadeInputEvent[][] = [[], []];
  const stones: Curl2Match["stones"] = [];
  while (!game.isOver(s)) {
    const was = s;
    s = game.step(s, bots.map((bot, seat): ArcadeInputEvent | null => {
      const press = bot?.press(was);
      if (!press) return null;
      const [a = 0, b = 0, c = 0, d = 0] = press.p;
      const e = { t: was.tick + 1, k: press.k, a, b, c, d };
      logs[seat]!.push(e);
      return e;
    }));
    const { table, turn } = s.play;
    if (table.owner.length > was.play.table.owner.length) stones.push({ seat: turn, end: table.ends, extras: table.extras, nth: (table.extras ? 1 : CURL_CHAMP_LIVE_TUNING_V2.stones) - table.left[turn]!, frost: JSON.stringify(table.sheet.frost?.[table.sheet.active]) });
  }
  return { state: s, logs, stones };
}

if (import.meta.main) {
  const n = Number(process.argv[2] ?? 60);
  const pairs = [["casual", "casual"], ["club", "club"], ["expert", "expert"], ["club", "casual"]] as const;
  const only = process.argv[3] ? [pairs[Number(process.argv[3])]!] : pairs;
  for (const [a, b] of only) {
    const games = Array.from({ length: n }, (_, i) => playCurl2(i + 1, [CURL2_SKILLS[a], CURL2_SKILLS[b]]));
    const over = games.map((m) => ({ ...curlChampLiveGame2.standing(m.state), first: m.state.opener.first!, extras: m.state.play.table.extras }));
    const count = (f: (o: (typeof over)[number]) => boolean) => over.filter(f).length;
    const secs = games.map((m) => m.state.tick / 60).sort((x, y) => x - y);
    console.log(`${a} v ${b}: ${Math.round(secs[n >> 1]!)} s in the middle, ${Math.round(secs[Math.floor(n * 0.9)]!)} s at 9 in 10, ${Math.round(secs.at(-1)!)} s the longest; to extra stones ${count((o) => o.extras > 0)}, drawn ${count((o) => o.winner === null)}; ` +
      `seat 1 won ${count((o) => o.winner === 0)}, the first end's last stone ${count((o) => o.winner !== null && o.winner !== o.first)}; won by 1 to 6: ${[1, 2, 3, 4, 5, 6].map((p) => count((o) => Math.abs(o.points[0]! - o.points[1]!) === p)).join(" ")}`);
  }
  console.log(`the longest one can be: ${Math.round(curlChampLiveGame2.runTicks / 60)} s`);
}
