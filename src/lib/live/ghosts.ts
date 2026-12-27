/**
 * The other players' ghosts in a course game's room round (stage 3 PR 4, 4 Dec 2026): live ghosts from the room's live
 * channel (raceFeed.ts hands each kept packet's `gx` / `gy` here) and, in a rated match against a recorded run, the recorded
 * run's ghost (its position track from the server, useRecordedGhost.ts). Display only: nothing here reaches a sim, an input
 * log, a grade or a stored score, and nothing collides with a ghost.
 *
 *  - Live ghosts are named (the player's room name); a recorded one is called "Ghost".
 *  - Packets come at the room's budget (1 a second up to 4 players, then 4 ÷ players), so a live ghost glides from where it
 *    is drawn to its newest position over the gap between packets, and snaps when it jumps further than the game's
 *    `snap` distance (a restart, a respawn, a new crossing).
 *  - The final round is dark (finalRound.ts) and a rated game's hidden final 20 % is quiet: the feed opens no channel or
 *    closes it, and the recorded track stops where the server stops it.
 *
 * Pure but for one module-level store, read by the stages (`ghostsNow`) and handed to the renderers through
 * courseGhosts.renderer.ts, which never imports this module.
 */

export interface GhostSeat {
  key: string;
  name: string;
  colour: string;
  /** Who they play as in the Captain's place (a catalogue item id; absent: him). */
  character?: string | null;
}

export interface GhostNow {
  key: string;
  name: string;
  colour: string;
  character?: string | null;
  gx: number;
  gy: number;
  /** A recorded run's ghost (labelled "Ghost"), not a live player. */
  recorded: boolean;
}

/** What a recorded ghost is called, wherever it shows. */
export const RECORDED_GHOST_NAME = "Ghost";
/** A live ghost not heard from for this long is no longer drawn (the strip's own stale rule, budget.ts). */
export const GHOST_DRAW_STALE_MS = 2_500;
/** The longest glide between two packets; a longer gap (a lost packet) glides no slower than this. */
export const GHOST_GLIDE_MAX_MS = 4_000;

interface Held {
  seat: GhostSeat;
  fromX: number;
  fromY: number;
  toX: number;
  toY: number;
  /** When the glide to `to` began and how long it takes (ms, this phone's clock). */
  at: number;
  glide: number;
  heardAt: number;
}

/** Where a held ghost is drawn at `nowMs`: along its glide from where it was to its newest position. */
export function glideAt(h: Pick<Held, "fromX" | "fromY" | "toX" | "toY" | "at" | "glide">, nowMs: number): { gx: number; gy: number } {
  const k = h.glide <= 0 ? 1 : Math.min(1, Math.max(0, (nowMs - h.at) / h.glide));
  return { gx: h.fromX + (h.toX - h.fromX) * k, gy: h.fromY + (h.toY - h.fromY) * k };
}

export class GhostBook {
  private held = new Map<string, Held>();
  constructor(private snap: number) {}

  /** A packet's position from `seat`, heard at `nowMs`. */
  hear(seat: GhostSeat, gx: number, gy: number, nowMs: number): void {
    const was = this.held.get(seat.key);
    if (!was) {
      this.held.set(seat.key, { seat, fromX: gx, fromY: gy, toX: gx, toY: gy, at: nowMs, glide: 0, heardAt: nowMs });
      return;
    }
    const here = glideAt(was, nowMs);
    const jump = Math.abs(gx - here.gx) > this.snap || Math.abs(gy - here.gy) > this.snap;
    const gap = Math.min(GHOST_GLIDE_MAX_MS, Math.max(0, nowMs - was.heardAt));
    this.held.set(seat.key, {
      seat,
      fromX: jump ? gx : here.gx,
      fromY: jump ? gy : here.gy,
      toX: gx,
      toY: gy,
      at: nowMs,
      glide: jump ? 0 : gap,
      heardAt: nowMs,
    });
  }

  /** The ghosts to draw at `nowMs` (stale ones left out). */
  now(nowMs: number): GhostNow[] {
    const out: GhostNow[] = [];
    for (const h of this.held.values()) {
      if (nowMs - h.heardAt >= GHOST_DRAW_STALE_MS) continue;
      const p = glideAt(h, nowMs);
      out.push({ key: h.seat.key, name: h.seat.name, colour: h.seat.colour, character: h.seat.character ?? null, gx: p.gx, gy: p.gy, recorded: false });
    }
    return out;
  }

  clear(): void {
    this.held.clear();
  }
}

/** A recorded run's position track from the server: [ms since the game's puzzle phase began, gx, gy], rising in time. */
export type GhostTrack = readonly (readonly [number, number, number])[];

/**
 * A recorded ghost's position `elapsedMs` into the game, between the track's points; null before its first point or past
 * its last (the server sends the track only up to a little ahead of now and never into the hidden final 20 %).
 */
export function trackAt(track: GhostTrack, elapsedMs: number, snap: number): { gx: number; gy: number } | null {
  if (!track.length || elapsedMs < track[0]![0] || elapsedMs > track[track.length - 1]![0]) return null;
  let i = 0;
  while (i + 1 < track.length && track[i + 1]![0] <= elapsedMs) i += 1;
  const a = track[i]!;
  const b = track[i + 1];
  if (!b || b[0] === a[0]) return { gx: a[1], gy: a[2] };
  // A jump between two points (a restart or a respawn) is drawn as a jump, never a slide across the course.
  if (Math.abs(b[1] - a[1]) > snap || Math.abs(b[2] - a[2]) > snap) return { gx: a[1], gy: a[2] };
  const k = (elapsedMs - a[0]) / (b[0] - a[0]);
  return { gx: a[1] + (b[1] - a[1]) * k, gy: a[2] + (b[2] - a[2]) * k };
}

/* ------------------------------------------------------------------ the store the stages read */

let liveSource: ((nowMs: number) => GhostNow[]) | null = null;
let recordedSource: ((nowMs: number) => GhostNow | null) | null = null;

/** The live feed hands over its ghosts (null when it stops). */
export function setLiveGhostSource(fn: ((nowMs: number) => GhostNow[]) | null): void {
  liveSource = fn;
}

/** The recorded run's ghost (rated matches against a recorded run; null otherwise). */
export function setRecordedGhostSource(fn: ((nowMs: number) => GhostNow | null) | null): void {
  recordedSource = fn;
}

/** Every ghost to draw now: the live ones, then the recorded one. Empty outside a room's course round. */
export function ghostsNow(nowMs: number = Date.now()): GhostNow[] {
  const out = liveSource ? liveSource(nowMs) : [];
  const rec = recordedSource ? recordedSource(nowMs) : null;
  if (rec) out.push(rec);
  return out;
}
