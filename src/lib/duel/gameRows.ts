/**
 * One arcade game's rows of the shared per-game tables (its diagnostics snapshot, score bands and success effects), asked
 * for beside its own code (gameLoader.ts). Here, on the server, in dev and in the checks, the tables are whole and there is
 * nothing to fetch. In the phone build src/lib/build/splitShared.ts writes this module instead: each game's rows are a small
 * file, put in the tables a playing game reads before it can draw, so opening one game doesn't load every other.
 */
export function loadGameRows(_type: string): Promise<void> {
  return Promise.resolve();
}
