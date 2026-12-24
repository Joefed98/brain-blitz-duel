/**
 * What a round can't start without goes first (24 Dec 2026): a game's own code (gameLoader.ts), the round's screens
 * (practiceRound.tsx) and the sounds its first moments play (sound.ts) say here that they are on their way, and music,
 * which a round never needs in order to start, is fetched once they have arrived. A slow phone's connection used to be
 * shared with up to 4 MB of music while the player waited for the game.
 */

/** Music never waits longer than this for any one load. */
export const MUSIC_WAIT_MAX_MS = 10_000;

const first = new Set<Promise<unknown>>();
let waiting: (() => void)[] = [];

const code = new Set<Promise<unknown>>();

/** Marks a load a round can't start without: its code, or (`sounds`) its first sounds. The promise is returned, untouched. */
export function loadsFirst<T>(load: Promise<T>, what: "code" | "sounds" = "code"): Promise<T> {
  first.add(load);
  if (what === "code") code.add(load);
  const done = () => {
    clearTimeout(timer);
    code.delete(load);
    if (!first.delete(load) || first.size > 0) return;
    const ready = waiting;
    waiting = [];
    for (const go of ready) go();
  };
  const timer = setTimeout(done, MUSIC_WAIT_MAX_MS);
  load.then(done, done);
  return load;
}

/** Whether a round's code is on its way (its sounds then leave the line to it: sound.ts). */
export const codeLoading = () => code.size > 0;

/** Null when nothing a round needs is on its way; otherwise settles once it has all arrived or had its longest wait. */
export function roundLoadsDone(): Promise<void> | null {
  return first.size === 0 ? null : new Promise((resolve) => void waiting.push(resolve));
}
