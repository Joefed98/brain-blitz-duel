/** Every clip, as what is dealt and who plays it: `bun clips.ts <out dir> [name ...]` writes one film a panel. */
import { LEVELS } from "./sim"; import { dealPlay, type Kind } from "./plays";
import { BEGINNER, GOOD, MASTER, playOut, type Ask, type Player, type Run, type Tell } from "./play"; import { cut, type Cut, type Film } from "./films";
const N = LEVELS.normal!;
export const run = (kind: Kind, seed: number, o: Partial<Ask> = {}): Run => playOut({ spec: dealPlay(kind, seed), level: N, player: MASTER, seed, ...o });
const say = (n: string, r: Run) => { console.log(n, r.over, `${(r.overT / 60).toFixed(1)}s`, r.touches, "touches", r.first ? "first time" : "", r.corner ? "corner" : ""); return r; };
export const CLIPS: Record<string, () => Film[]> = {};
export const film = (n: string, runs: Run[], o: Cut = {}): Film => { runs.forEach((r) => say(n, r)); return cut(n, runs, o); };
void BEGINNER; void GOOD; void ({} as Player); void ({} as Tell);
if (import.meta.main) {
  const { all } = await import("./clip-list"); const [dir, ...names] = process.argv.slice(2);
  for (const n of names.length ? names : Object.keys(all)) for (const f of all[n]!()) await Bun.write(`${dir}/${f.name}.json`, JSON.stringify(f));
}
