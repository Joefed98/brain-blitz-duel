/**
 * The race strip's racers in a room's arcade round (stage 3 PR 2, 1 Dec 2026): this phone's own live run score, and every other
 * player's from the room's live channel (PR 1), put into Lane A's strip through its store (`setRaceStripFeed`,
 * src/lib/gameFrame/raceStripFeed.ts). Every arcade game races on its live score as a share of the game's own maximum
 * (`liveScoreMax`); course distance comes with the ghosts (PR 4). Display only: nothing here reaches a sim, an input log, a
 * grade or a stored score, and the strip snaps to nothing when the round ends.
 *
 *  - Sends at the room's budget (`liveHz`: 1 a second each up to 4 players, then 4 ÷ players), coalesced by the channel.
 *  - Keeps a rival's packet only if it decodes (its seat in the room, inside the round's clock, within the game's maximum) and is
 *    newer than that seat's last; a rival not heard from for STALE_MS leaves the strip.
 *  - The final round is dark (finalRound.ts): no channel is opened and the strip holds your own dot alone.
 *  - A rated or tournament game's hidden final 20 % (`quietFromMs`): nothing more is sent or shown about rivals from then on.
 *
 *  - Course games (stage 3 PR 4, ghosts.ts): the packet also carries this player's position (`gx` / `gy`, the sim's own
 *    units) and progress along the course (`pr`), which the stage publishes (liveGhost.ts); the others' positions become
 *    their ghosts, and on the strip every course racer, this phone's own dot included, races on progress, not score.
 *  - The event ticker (ticker/) is handed every packet kept, and this phone's packet says when its own stored result ended
 *    early (`o`).
 *
 * The opener, the clock and the score source are injected, so live-feed-check drives it with no network.
 */
import { setRaceStripFeed } from "@/lib/gameFrame/raceStripFeed";
import type { RaceStripRacer } from "@/lib/gameFrame/raceStrip";

import { liveHz, RANKED_RACE_HZ, STALE_MS } from "./budget";
import { liveDark } from "./finalRound";
import { createLiveChannel, type ChannelOpener, type LiveChannel, type LiveClock } from "./liveChannel";
import { GhostBook, type GhostNow } from "./ghosts";
import type { GhostReading } from "./liveGhost";
import { decodePacket, newerThan, PROGRESS_MAX, type LivePacket, type PacketContext } from "./packet";
import { setLiveSeats, type LiveSeats } from "./liveSeats";
import { readFollowing, setWatchedBy } from "./follow/state";
import { FOLLOW_LINGER_MS } from "./budget";
import { hearRivalTrail, readRivalTrail } from "./rival/live";
import { readTickerOut, tickerHear } from "./ticker/store";
import { liveTopic } from "./topics";

export interface RaceSeat {
  /** The seat's key on the wire (its player slot as text). */
  key: string;
  colour: string;
  /** The seat's room name (a live ghost's name tag); not sent anywhere. */
  name?: string;
  /** Who the seat plays as (its stored character, a catalogue item id; a live ghost's figure); not sent anywhere. */
  character?: string | null | undefined;
}

export interface RaceFeedInput {
  roomId: string;
  round: number;
  roundCount: number;
  me: RaceSeat;
  /** Every seat still in the room (not left), this phone's included. */
  seats: readonly RaceSeat[];
  /** The round's game's maximum score (liveScoreMax). */
  scoreMax: number;
  /** The round's clock on the server, ms. */
  roundStartMs: number;
  roundEndMs: number;
  /** A rated or tournament game's hidden final 20 % starts here (server ms); null in an ordinary room. */
  quietFromMs: number | null;
  /** A course game's round: positions are sent and the others drawn as ghosts; `snap` is the game's jump distance (ghosts.ts). */
  ghosts?: { snap: number } | null;
  /** A race without ghosts (courseProgress.ts): its racers go on progress along the course, and no position is sent. */
  progress?: boolean;
  /** Whether nobody may look on in this round (lastRound.ts); left out: the last round. */
  dark?: boolean;
  /** A ranked race between two (rival/, 2 Jan 2027): each packet carries this run's last second and a half, at twice the rate. */
  rival?: boolean;
}

export interface RaceFeedDeps {
  opener: ChannelOpener | null;
  clock: LiveClock;
  /** Server-clock time, ms (the room's shared clock). */
  serverNow(): number;
  /** This phone's live run score, or null before the first reading (liveScore.ts). */
  readScore(): number | null;
  /** The points this phone's run is holding at risk, when its game has any (liveScore.ts); only the TV shows them. */
  readRisk?(): number | null;
  /** Asks the stage to publish its live score; returns the release. */
  wantScore(): () => void;
  /** This phone's own ghost position, when the stage publishes one (liveGhost.ts); course rounds only. */
  readGhost?(): GhostReading | null;
  /** Asks the stage to publish its position; returns the release. */
  wantGhost?(): () => void;
  /** Where the other players' ghosts go (ghosts.ts's live source by default). */
  publishGhosts?(source: ((nowMs: number) => GhostNow[]) | null): void;
  /** A ranked race: this phone's last second of places for a packet, and where the opponent's go (rival/live.ts by default). */
  readTrail?(): readonly number[] | null;
  hearTrail?(trail: readonly number[]): void;
  /** Where the racers go (Lane A's store by default). */
  publish?(racers: readonly RaceStripRacer[] | null): void;
  /** Where the rivals' readings go for the live standings (liveSeats.ts by default; stage 3 PR 5). */
  publishSeats?(seats: LiveSeats | null): void;
  /** The seat this phone follows, sent in its packet (follow/state.ts by default; stage 3 PR 8). */
  readFollowing?(): number | null;
  /** Every packet kept, for the event ticker (ticker/store.ts by default). */
  onPacket?(packet: LivePacket, nowMs: number): void;
  /** Whether this phone's own stored result says its run ended early (ticker/store.ts by default). */
  readOut?(): boolean;
  /** Where the seats following this phone go, for its Follow stream (follow/state.ts by default; stage 3 PR 8). */
  publishWatchers?(seats: readonly string[]): void;
}

/** How often the strip is redrawn and this phone's packet offered to the channel (the channel sends at the room's rate). */
export const RACE_TICK_MS = 250;

const share = (score: number | undefined | null, max: number) => (score == null || !(max > 0) ? 0 : Math.min(1, Math.max(0, score / max)));

/** Racers from this phone's score and the kept packets (rivals left out when `dark`). Pure, for the check. */
export function raceRacers(
  input: Pick<RaceFeedInput, "me" | "seats" | "scoreMax">,
  myScore: number | null,
  heard: ReadonlyMap<string, { packet: LivePacket; at: number }>,
  nowMs: number,
  dark: boolean,
  myProgress: number | null = null,
): RaceStripRacer[] {
  const mine = myProgress !== null ? Math.min(1, Math.max(0, myProgress / PROGRESS_MAX)) : share(myScore, input.scoreMax);
  const out: RaceStripRacer[] = [{ id: input.me.key, colour: input.me.colour, progress: mine, me: true }];
  if (dark) return out;
  for (const seat of input.seats) {
    if (seat.key === input.me.key) continue;
    const got = heard.get(seat.key);
    if (!got || nowMs - got.at >= STALE_MS) continue;
    const progress = got.packet.pr !== undefined ? got.packet.pr / 1000 : share(got.packet.sc, input.scoreMax);
    out.push({ id: seat.key, colour: seat.colour, progress });
  }
  return out;
}

/** The rivals heard within STALE_MS, for the live standings (none when `dark`; `hidden` in the hidden finish). Pure. */
export function liveSeatsOf(
  input: Pick<RaceFeedInput, "me" | "seats">,
  heard: ReadonlyMap<string, { packet: LivePacket; at: number }>,
  nowMs: number,
  dark: boolean,
  hidden: boolean,
): LiveSeats | null {
  if (dark) return null;
  if (hidden) return { readings: [], hidden: true };
  const readings = [];
  for (const seat of input.seats) {
    if (seat.key === input.me.key) continue;
    const got = heard.get(seat.key);
    if (!got || nowMs - got.at >= STALE_MS) continue;
    readings.push({ key: seat.key, ...(got.packet.sc !== undefined ? { sc: got.packet.sc } : {}), ...(got.packet.pr !== undefined ? { pr: got.packet.pr } : {}) });
  }
  return { readings, hidden: false };
}

/**
 * The seats following `mySeat` (stage 3 PR 8): those whose latest packet names it (`f`), heard within FOLLOW_LINGER_MS, so
 * the stream runs on for a moment after the last watcher goes. None when `dark` or in the hidden finish. Pure.
 */
export function watchersOf(
  mySeat: string,
  heard: ReadonlyMap<string, { packet: LivePacket; at: number }>,
  nowMs: number,
  dark: boolean,
): string[] {
  if (dark) return [];
  const out: string[] = [];
  for (const [seat, got] of heard) if (String(got.packet.f) === mySeat && nowMs - got.at < FOLLOW_LINGER_MS) out.push(seat);
  return out.sort();
}

const withTrail = (packet: LivePacket, tr: readonly number[] | null): LivePacket => (tr?.length ? { ...packet, tr } : packet);

/** Starts feeding the strip for one round. Returns the stop (clears the strip). */
export function startRaceFeed(input: RaceFeedInput, deps: RaceFeedDeps): () => void {
  const publish = deps.publish ?? ((racers) => setRaceStripFeed(racers ? { racers } : null));
  const publishSeats = deps.publishSeats ?? setLiveSeats;
  const readFollow = deps.readFollowing ?? readFollowing;
  const publishWatchers = deps.publishWatchers ?? setWatchedBy;
  const onPacket = deps.onPacket ?? tickerHear;
  const readOut = deps.readOut ?? readTickerOut;
  const dark = input.dark ?? liveDark(input.round, input.roundCount);
  const release = deps.wantScore();
  const heard = new Map<string, { packet: LivePacket; at: number }>();
  // Course games: this phone's position out, the others' as ghosts (none in the dark final round: no channel opens).
  const course = input.ghosts ?? null;
  const reads = !!course || !!input.progress;
  const releaseGhost = reads && deps.wantGhost ? deps.wantGhost() : null;
  const book = course ? new GhostBook(course.snap) : null;
  const seatOf = new Map(input.seats.map((s) => [s.key, s]));
  const publishGhosts = deps.publishGhosts ?? (() => undefined);
  if (book && !dark) publishGhosts((nowMs) => book.now(nowMs));
  const ctx: PacketContext = {
    seats: new Set(input.seats.map((s) => s.key)),
    mySeat: input.me.key,
    roundStartMs: input.roundStartMs,
    roundEndMs: input.roundEndMs,
    scoreMax: input.scoreMax,
  };
  const pair = input.rival === true && input.seats.length === 2;
  const quiet = () => input.quietFromMs !== null && deps.serverNow() >= input.quietFromMs;
  const topic = dark ? null : liveTopic(input.roomId, input.round, false);
  let channel: LiveChannel | null =
    topic && deps.opener
      ? createLiveChannel({
          topic,
          event: "live",
          hz: pair ? RANKED_RACE_HZ : liveHz(input.seats.length),
          ...(pair ? { fill: (packet) => withTrail(packet, deps.readTrail?.() ?? readRivalTrail()) } : {}),
          scoreMax: input.scoreMax,
          opener: deps.opener,
          clock: deps.clock,
          onMessage: (raw) => {
            if (quiet()) return;
            const packet = decodePacket(raw, ctx);
            if (!packet || !newerThan(heard.get(packet.k)?.packet, packet)) return;
            heard.set(packet.k, { packet, at: deps.clock.now() });
            if (pair && packet.tr) (deps.hearTrail ?? hearRivalTrail)(packet.tr);
            onPacket(packet, deps.clock.now());
            const seat = seatOf.get(packet.k);
            if (book && seat && packet.gx !== undefined && packet.gy !== undefined) {
              book.hear({ key: seat.key, name: seat.name ?? "", colour: seat.colour, character: seat.character ?? null }, packet.gx, packet.gy, deps.clock.now());
            }
          },
        })
      : null;
  let stopped = false;
  let timer: unknown = null;
  const tick = () => {
    timer = null;
    if (stopped) return;
    const score = deps.readScore();
    const ghost = reads && deps.readGhost ? deps.readGhost() : null;
    const hushed = quiet();
    if (hushed && channel) {
      // The hidden finish: nothing more about rivals leaves or arrives, and their ghosts go.
      channel.stop();
      channel = null;
      heard.clear();
      book?.clear();
      publishGhosts(null);
    }
    const out = readOut();
    if (channel && (score !== null || ghost || out)) {
      const packet: LivePacket = { k: input.me.key, t: deps.serverNow() };
      if (score !== null) packet.sc = score;
      const atRisk = deps.readRisk?.() ?? null;
      if (score !== null && atRisk !== null) packet.rk = atRisk;
      if (out) packet.o = 1;
      if (ghost) {
        if (course) {
          packet.gx = ghost.gx;
          packet.gy = ghost.gy;
        }
        if (ghost.pr !== undefined) packet.pr = ghost.pr;
      }
      // Stage 3 PR 8: the seat this phone follows travels in its packet, so that seat streams its inputs.
      const following = readFollow();
      if (following !== null && String(following) !== input.me.key) packet.f = following;
      channel.send(packet);
    }
    publishWatchers(watchersOf(input.me.key, heard, deps.clock.now(), dark || hushed));
    publish(raceRacers(input, score, heard, deps.clock.now(), dark || hushed, ghost?.pr ?? null));
    publishSeats(liveSeatsOf(input, heard, deps.clock.now(), dark, hushed));
    timer = deps.clock.setTimeout(tick, RACE_TICK_MS);
  };
  tick();
  return () => {
    if (stopped) return;
    stopped = true;
    if (timer !== null) deps.clock.clearTimeout(timer);
    channel?.stop();
    channel = null;
    heard.clear();
    book?.clear();
    if (book) publishGhosts(null);
    releaseGhost?.();
    release();
    publish(null);
    publishSeats(null);
    publishWatchers([]);
  };
}
