/**
 * Rounds played on this phone that the server hasn't got, asked for before a guest signs in to another account
 * (E10, 26 Dec 2026): the server's own count of what stays behind can't know of them.
 */
import { flushQueue, readMyRuns } from "@/lib/offline/queue";

/** How long the sign-in waits for them to be sent. */
export const SEND_WAIT_MS = 6_000;

/**
 * Sends this player's waiting rounds while they are still signed in as who played them, and answers how many couldn't
 * be, for the warning. Never throws: nothing here keeps anyone from signing in. They stay queued for this player.
 */
export async function unsentRounds(send: () => Promise<void> = flushQueue, waitMs: number = SEND_WAIT_MS): Promise<number> {
  try {
    const waiting = async () => (await readMyRuns()).filter((r) => r.status === "queued").length;
    if ((await waiting()) === 0) return 0;
    let timer: ReturnType<typeof setTimeout> | undefined;
    await Promise.race([send().catch(() => undefined), new Promise((r) => (timer = setTimeout(r, waitMs)))]);
    clearTimeout(timer);
    return await waiting();
  } catch {
    return 0;
  }
}
