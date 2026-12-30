/**
 * What this phone can play live: the games it has a screen for that the live server, asked by this phone just now, says it is
 * running. The app's own server can't ask (Cloudflare lets no Worker call another on its own site's route), and a phone's
 * answer says more: that this phone reaches the live server. It goes with the heartbeat while the room isn't playing
 * (duel/api.ts), and the deal needs it from every phone (deal.server.ts). It is never waited for, and any doubt is an empty list.
 */
import { APP_URL } from "@/config/appUrl";
import { liveDealing, type LiveDealing } from "./dealing";
import { liveSupport } from "./gate";

/** How often the live server is asked again. */
const ASK_MS = 15_000;
/** An answer older than this is no answer. */
const HOLD_MS = 40_000;

export async function liveGamesHere({ field, crowd, stages }: LiveDealing, origin: string = APP_URL, ask: typeof fetch = fetch): Promise<string[]> {
  const words = await Promise.all([field ? liveSupport("field", origin, ask) : null, crowd ? liveSupport("crowd", origin, ask) : null]);
  const running = words.flatMap((word) => (word?.on ? word.games : []));
  return stages.filter((game) => running.includes(game));
}

let heard: { games: string[]; at: number } | null = null;
let asking: Promise<void> | null = null;
let askedAt = -Infinity;

/** This phone's word now, or null when there is nothing to say (always, while live games are off). Asks again on its own. */
export function liveWord(now: number = Date.now()): string[] | null {
  const dealing = liveDealing();
  if (!dealing) return null;
  if (!asking && now - askedAt >= ASK_MS) {
    askedAt = now;
    asking = liveGamesHere(dealing)
      .then((games) => void (heard = { games, at: now }))
      .finally(() => (asking = null));
  }
  return heard && now - heard.at < HOLD_MS ? heard.games : [];
}

let dueIn: string | null = null;
/** The room this phone is in, and whether it is one still to be dealt: only there is the word said. */
export function liveWordFor(roomId: string, due: boolean): void {
  dueIn = due ? roomId : null;
}
/** What to say with this room's heartbeat, or null. */
export const liveWordIn = (roomId: string): string[] | null => (dueIn === roomId ? liveWord() : null);

/** Once the first answer is in: true when there is something to say, so a room that starts at once isn't dealt without it. */
export async function liveWordReady(): Promise<boolean> {
  if (!liveWord()) return false;
  await asking;
  return !!liveWord()?.length;
}
