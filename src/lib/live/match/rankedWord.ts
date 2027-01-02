/**
 * What this phone can play live in Ranked (docs/rated/live-ranked.md), said with a search or a rematch. Loaded only once the
 * server has told this account it is let in. It is phoneWord.ts's word with one thing more, because a ranked game counts:
 * **the line itself is tried first.** A phone whose network lets no live line open, or whose answers take too long to count,
 * names no game, so that match is dealt in today's form for both players and nobody starts a game their line can't play.
 */
import { APP_URL } from "@/config/appUrl";
import { LIVE_WORD_MAX } from "./dealing";
import { liveGamesHere } from "./phoneWord";
import { rankedDealing } from "./rankedGames";

/** How often it is asked again while this phone searches, and how long an answer holds. */
const ASK_MS = 15_000;
const HOLD_MS = 40_000;
/** How often the word goes to the server: it holds there for twenty seconds (dealing.ts `LIVE_WORD_MS`). */
const SAY_MS = 5_000;
/** The most a search waits for the first answer. */
const WAIT_MS = 2_500;
/**
 * The slowest line that may play. An input counts when it is in within the match's settling delay, 150 ms in the quickest
 * games, and has half the round trip to get there: at 200 ms there and back a third of that is still spare.
 */
export const RANKED_LINE_MS = 200;
const PINGS = 4;
/** An opened line is taken to open again for this long. */
const LINE_HOLD_MS = 60_000;
/** Where a line is tried: a few made-up rooms that no match ever has, so trying one starts nothing and keeps nothing. */
const TRY_ROOMS = 32;

export interface RankedLine {
  origin: string;
  fetch: typeof fetch;
  socket: new (url: string) => WebSocket;
  now: () => number;
}
const real = (): RankedLine => ({ origin: APP_URL, fetch: (...a) => fetch(...a), socket: WebSocket, now: () => performance.now() });

/** The middle one of a few quick questions to the live server, there and back, ms. Infinity when one isn't answered. */
export async function lineMs({ origin, fetch: ask, now }: RankedLine): Promise<number> {
  const took: number[] = [];
  // The first opens the connection and isn't counted.
  for (let i = 0; i <= PINGS; i++) {
    const from = now();
    const ok = await ask(`${origin}/live/health`, { cache: "no-store", signal: AbortSignal.timeout(1_500) }).then((r) => r.text()).then((t) => t === "ok", () => false);
    if (!ok) return Infinity;
    if (i) took.push(now() - from);
  }
  return took.sort((a, b) => a - b)[Math.floor((PINGS - 1) / 2)]!;
}

/** Whether a live line opens from here at all. Some networks let pages through and no sockets. */
export function lineOpens({ origin, socket: Socket }: RankedLine, room = Math.floor(Math.random() * TRY_ROOMS)): Promise<boolean> {
  return new Promise((resolve) => {
    const query = new URLSearchParams({ room: `00000000-0000-4000-8000-${String(room).padStart(12, "0")}`, gi: "0", round: "0" });
    const say = (ok: boolean, ws?: WebSocket): void => {
      clearTimeout(timer);
      if (ws) {
        ws.onopen = ws.onclose = ws.onerror = null;
        ws.close();
      }
      resolve(ok);
    };
    let ws: WebSocket | undefined;
    const timer = setTimeout(() => say(false, ws), 2_000);
    try {
      ws = new Socket(`${origin.replace(/^http/, "ws")}/live/field/ws?${query}`);
      ws.onopen = () => say(true, ws);
      ws.onclose = ws.onerror = () => say(false, ws);
    } catch {
      say(false);
    }
  });
}

let heard: { games: string[]; at: number } | null = null;
let asking: Promise<void> | null = null;
let askedAt = -Infinity;
let openedAt = -Infinity;
let said: { games: string; at: number } | null = null;

/** The ranked games this phone and its line can play live now: [] on any doubt. `opened`: a line opened here a moment ago. */
export async function rankedGamesHere(line: RankedLine, opened = false): Promise<string[]> {
  const dealing = rankedDealing();
  if (!dealing) return [];
  const games = await liveGamesHere(dealing, line.origin, line.fetch);
  if (!games.length || (await lineMs(line)) > RANKED_LINE_MS || !(opened || (await lineOpens(line)))) return [];
  return games.slice(0, LIVE_WORD_MAX);
}
async function ask(now: number, line: RankedLine): Promise<string[]> {
  const opened = now - openedAt < LINE_HOLD_MS;
  const games = await rankedGamesHere(line, opened);
  if (games.length && !opened) openedAt = now;
  return games;
}

/** This phone's word now: null until it has one. Asks again on its own. */
export function rankedWord(now: number = Date.now(), line: RankedLine = real()): string[] | null {
  if (!asking && now - askedAt >= ASK_MS) {
    askedAt = now;
    asking = ask(now, line)
      .catch(() => [])
      .then((games) => void (heard = { games, at: now }))
      .finally(() => (asking = null));
  }
  return heard && now - heard.at < HOLD_MS ? heard.games : null;
}

/** The word when it is time to say it again, or has changed; else null: nothing to send. */
export function rankedWordDue(now: number = Date.now(), line?: RankedLine): string[] | null {
  const games = rankedWord(now, line);
  if (!games) return null;
  const key = games.join();
  if (said && said.games === key && now - said.at < SAY_MS) return null;
  said = { games: key, at: now };
  return games;
}

/** The word to start a search with: waits a moment for the first one, so a match made at once has it. Null: say nothing. */
export async function rankedWordReady(line?: RankedLine): Promise<string[] | null> {
  if (!rankedWord(Date.now(), line)) await Promise.race([asking, new Promise((r) => setTimeout(r, WAIT_MS))]);
  const games = rankedWord(Date.now(), line);
  if (games) said = { games: games.join(), at: Date.now() };
  return games;
}
