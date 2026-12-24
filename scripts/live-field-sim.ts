/**
 * Two scripted players for the shared-field prototype (docs/live/server-plan.md): used by live-field-check on a simulated
 * network and by live-field-worker-check on real WebSockets. Each player is the phone's own code (FieldPhone and the
 * camera) with a bot's thumb: it steers by what is drawn, at a human's speed, and aims badly now and then. A tool, not a check.
 */
import { ARCADE_INPUT_DRAG, rngBelow } from "../src/lib/arcade/engine";
import { fieldGameFor } from "../src/lib/live/field/games";
import { FieldHost, fieldMatchName, type FieldOut, type FieldRow, type FieldStore } from "../src/lib/live/field/host";
import { FieldPhone } from "../src/lib/live/field/phone";
import { FIELD_SEND_MS, type FieldClientMessage } from "../src/lib/live/field/protocol";
import { RALLY_LIVE_W, rallyLiveGame, rallyLiveTurn, type RallyLiveState } from "../src/lib/live/field/rallyLive";
import { RallyLiveCamera } from "../src/lib/live/field/rallyLiveView";
import { signLiveTicket, type LiveTicket } from "../src/lib/live/match/ticket";

export const SIM_SECRET = "live-field-check-secret-0123456789abcdef";
export const SIM_ROOM = "3f0f4c1e-5a52-4f0e-9f55-0d7f6a1b2c3d";

export function simTicket(over: Partial<LiveTicket> = {}, secret = SIM_SECRET): Promise<string> {
  return signLiveTicket({ room: SIM_ROOM, gi: 0, round: 1, seat: 1, role: "player", type: "rallylive", seed: 1, rev: 1, level: "normal", t0: 0, dark: false, quiet: 1000, exp: 8e15, ...over }, secret);
}

/** A bot's thumb: px it moves a tick at most, and how far off centre it aims at worst (past 55 it misses). */
export interface Skill {
  speed: number;
  error: number;
}

export class ScriptedPlayer {
  readonly phone = new FieldPhone<RallyLiveState>(rallyLiveGame);
  readonly camera = new RallyLiveCamera(this.phone);
  /** Moves of the drawn ball over twice its own speed: how many, and the longest, px. The same for a drawing without the camera. */
  jumps = { drawn: 0, worst: 0, plainDrawn: 0, plainWorst: 0, frames: 0 };
  /** How often the score shown went down (a point undone). */
  undone = 0;
  private shown = 0;
  private rng: number;
  private at = 210;
  private aim = 0;
  private rally = -1;
  private last: { x: number; y: number; px: number; py: number; points: number; resting: boolean } | null = null;

  constructor(seed: number, private readonly skill: Skill) {
    this.rng = seed | 0;
  }

  /** One drawn frame, `dt` ms after the last. */
  frame(now: number, dt = 1000 / 60): void {
    const { phone, skill } = this;
    const frames = phone.frames(now);
    const v = phone.phase === "playing" ? this.camera.view(now, frames) : null;
    if (!v) return void (this.last = null);
    const total = v.points[0] + v.points[1];
    if (total < this.shown) this.undone++;
    this.shown = total;
    const raw = frames[frames.length - 1]!;
    const s = phone.seat === 1 ? rallyLiveTurn(raw) : raw;
    this.measure(v, s);
    if (s.rally !== this.rally) {
      this.rally = s.rally;
      const r = rngBelow(this.rng, 2 * skill.error + 1);
      this.rng = r.state;
      this.aim = r.value - skill.error;
    }
    // A human watches the ball drawn, and only moves for one that is coming.
    const target = s.vy > 0 ? v.x + this.aim : 210;
    const reach = (skill.speed * dt * 60) / 1000;
    const next = Math.round(this.at + Math.max(-reach, Math.min(reach, target - this.at)));
    if (next !== this.at) phone.input(ARCADE_INPUT_DRAG, phone.seat === 1 ? RALLY_LIVE_W - next : next, now);
    this.at = next;
  }

  private measure(v: { x: number; y: number; resting: boolean }, s: RallyLiveState): void {
    const now = { x: v.x, y: v.y, px: s.x / 256, py: s.y / 256, points: s.points[0] + s.points[1], resting: v.resting || s.serveAt > 0 };
    const was = this.last;
    this.last = now;
    if (!was || was.resting || now.resting || was.points !== now.points) return;
    this.jumps.frames++;
    const fair = (2 * s.speed) / 256;
    const drawn = Math.hypot(now.x - was.x, now.y - was.y);
    const plain = Math.hypot(now.px - was.px, now.py - was.py);
    if (drawn > fair) this.jumps.drawn++;
    if (plain > fair) this.jumps.plainDrawn++;
    this.jumps.worst = Math.max(this.jumps.worst, drawn);
    this.jumps.plainWorst = Math.max(this.jumps.plainWorst, plain);
  }
}

/** A match row in memory, serialised as SQLite would keep it. */
export class MemoryRow implements FieldStore {
  body: string | null = null;
  saves = 0;
  load(): FieldRow | null {
    return this.body === null ? null : (JSON.parse(this.body) as FieldRow);
  }
  save(row: FieldRow): void {
    this.body = JSON.stringify(row);
    this.saves++;
  }
}

/** One player's line: ms each way, extra at random, and now and then a stall that holds everything behind it up. */
export interface Link {
  ms: number;
  jitter?: number;
  /** One message in this many is held `stallMs`. */
  stallEvery?: number;
  stallMs?: number;
}

export interface SimMatch {
  seed: number;
  links: [Link, Link];
  skills: [Skill, Skill];
  /** At server ms `at` (from the first hello): seat `seat` drops for `forMs`, or the server restarts (no seat). */
  events?: { at: number; seat?: number; forMs: number }[];
  /** This seat never arrives. */
  absent?: number;
  /** What a phone's message becomes on the way up (a tampering client). */
  tamper?: (seat: number, msg: FieldClientMessage, now: number) => FieldClientMessage;
}

export interface SimResult {
  row: FieldRow;
  players: [ScriptedPlayer, ScriptedPlayer];
  store: MemoryRow;
  /** Messages in and out, alarms run, connections made, and ms from the first hello to the end. */
  counts: { in: number; out: number; outChars: number; alarms: number; joins: number; ms: number };
}

/** Plays one match, 1 ms a step, on a clock of its own. */
export async function playSim(m: SimMatch): Promise<SimResult> {
  const T0 = 1_800_000_000_000;
  const skew = [4_321_987, -98_765] as const;
  const store = new MemoryRow();
  let host = new FieldHost(SIM_SECRET, store);
  let rng = (m.seed ^ 0x5bd1e995) | 0;
  const below = (n: number): number => {
    const r = rngBelow(rng, Math.max(1, Math.floor(n)));
    rng = r.state;
    return r.value;
  };
  const players: [ScriptedPlayer, ScriptedPlayer] = [new ScriptedPlayer(m.seed * 7 + 1, m.skills[0]), new ScriptedPlayer(m.seed * 13 + 5, m.skills[1])];
  const tickets = await Promise.all([1, 2].map((seat) => simTicket({ seat, seed: m.seed })));
  const counts = { in: 0, out: 0, outChars: 0, alarms: 0, joins: 0, ms: 0 };
  /** Each seat's connection number (0: none), and when it may next connect. */
  const conn = [0, 0];
  const openAt = [0, 400];
  if (m.absent !== undefined) openAt[m.absent] = Infinity;
  type Mail = { at: number; seat: number; conn: number; body: string };
  const up: Mail[][] = [[], []];
  const down: Mail[][] = [[], []];
  const post = (box: Mail[], seat: number, body: string, now: number): void => {
    const link = m.links[seat]!;
    const stall = link.stallEvery && below(link.stallEvery) === 0 ? (link.stallMs ?? 300) : 0;
    // One ordered line, as TCP is: a held message holds the ones behind it.
    box.push({ at: Math.max(now + link.ms + below(link.jitter ?? 1) + stall, box[box.length - 1]?.at ?? 0), seat, conn: conn[seat]!, body });
  };
  const deliver = (out: readonly FieldOut[], now: number): void => {
    for (const { seat, msg } of out) {
      if (!conn[seat]) continue;
      const body = JSON.stringify(msg);
      counts.out++;
      counts.outChars += body.length;
      post(down[seat]!, seat, body, now);
    }
  };
  const drop = (seat: number): void => {
    conn[seat] = 0;
    up[seat]!.length = down[seat]!.length = 0;
  };
  const sayUp = (seat: number, msg: FieldClientMessage | null, now: number): void => {
    if (msg) post(up[seat]!, seat, JSON.stringify(m.tamper && msg.m === "in" ? m.tamper(seat, msg, now) : msg), now);
  };

  let ms = 0;
  const events = [...(m.events ?? [])];
  let downUntil = 0;
  for (; ms < 200_000; ms++) {
    const now = T0 + ms;
    while (events[0] && events[0].at <= ms) {
      const e = events.shift()!;
      for (const seat of e.seat === undefined ? [0, 1] : [e.seat]) {
        if (conn[seat] && e.seat !== undefined) host.leave(seat);
        drop(seat);
        openAt[seat] = ms + e.forMs + seat * 150;
      }
      if (e.seat === undefined) downUntil = ms + e.forMs;
      if (e.seat === undefined) host = new FieldHost(SIM_SECRET, store);
    }
    for (const seat of [0, 1]) {
      const local = now + skew[seat]!;
      const player = players[seat]!;
      if (!conn[seat] && ms >= openAt[seat]! && player.phone.phase !== "done") {
        conn[seat] = ++counts.joins;
        sayUp(seat, player.phone.hello(tickets[seat]!, local), now);
      }
      for (let mail = up[seat]![0]; mail && mail.at <= now; mail = up[seat]![0]) {
        up[seat]!.shift();
        counts.in++;
        const msg = JSON.parse(mail.body) as FieldClientMessage;
        if (msg.m === "hello") {
          const a = await host.admit(msg.ticket, fieldMatchName(SIM_ROOM, 0, 1), now);
          if (!a.ok) throw new Error(a.why);
          deliver(host.join(a.seat, msg.c, now), now);
        } else {
          const out = host.receive(seat, mail.body, now);
          if (out === "flood") throw new Error("flood");
          deliver(out, now);
        }
      }
      for (let mail = down[seat]![0]; mail && mail.at <= now; mail = down[seat]![0]) {
        down[seat]!.shift();
        sayUp(seat, player.phone.receive(mail.body, local), now);
      }
      // Drawing is 60 frames a second, and the two phones' frames and sends don't line up.
      if ((ms + seat * 7) % 50 % 17 === 0) player.frame(local, 50 / 3);
      if (conn[seat] && (ms + seat * 23) % FIELD_SEND_MS === 0) sayUp(seat, player.phone.outgoing(local), now);
    }
    const wake = host.nextWake();
    if (ms >= downUntil && wake !== null && wake <= now) {
      counts.alarms++;
      deliver(host.wake(now), now);
    }
    if (host.done && down.every((box) => !box.length) && events.length === 0 && (conn.every(Boolean) || openAt.every((t) => t < ms || t === Infinity))) break;
  }
  counts.ms = ms;
  return { row: store.load()!, players, store, counts };
}

export const rallyFieldGame = fieldGameFor("rallylive", 1)!;
