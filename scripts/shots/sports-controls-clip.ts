/**
 * A clip of real play on one of the natural-controls stamps (23 Dec 2026): the game's own stage, played by real touches
 * in Chromium (play-lib.ts). A review tool, not a check.
 *
 *   bun scripts/shots/sports-controls-clip.ts <type> --out=<file.mp4> [--level=normal] [--from=0] [--secs=10] [--fps=20]
 *     [--size=390x844] [--2d] [--tilt] [--player=<file in players/>] [--stills=<dir>]
 *
 * `--from` skips ahead that many seconds of play before filming. The player is scripts/shots/players/<type>.ts, or --player=<name>.
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
import { film, openPlay, type Play } from "./play-lib";

export interface ClipPlayer {
  puzzle(level: string): unknown;
  /** Called before each sim tick with the state the stage has reached; moves the fingers. */
  play(p: Play, state: any, box: { x: number; y: number; w: number; h: number }): Promise<void>;
  over(state: any): boolean;
  start?(p: Play): Promise<void>;
}

const type = process.argv[2]!;
const arg = (k: string) => process.argv.find((a) => a.startsWith(`--${k}=`))?.slice(k.length + 3);
const [w, h] = (arg("size") ?? "390x844").split("x").map(Number) as [number, number];
const fps = Number(arg("fps") ?? 20);
const every = Math.round(60 / fps);
const { player } = (await import(`./players/${arg("player") ?? type}.ts`)) as { player: ClipPlayer };
const p = await openPlay({ type, puzzle: player.puzzle(arg("level") ?? "normal"), w, h, three: !process.argv.includes("--2d") });
await player.start?.(p);
const reel = film(arg("out")!, fps);
const box = await p.box();
const from = Number(arg("from") ?? 0) * 60;
const to = from + Number(arg("secs") ?? 10) * 60;
const base = (await p.state()).tick;
let filmed = 0;
let after = 0;
for (let n = 0; n < 60 * 200 && filmed < (to - from) / every; n++) {
  const s = await p.state();
  if (!s) break;
  if (!player.over(s)) await player.play(p, s, box);
  else if (++after > 200) break;
  await p.tick();
  if (n >= from && n % every === 0) {
    const f = reel.next();
    await p.frame(f);
    filmed++;
  }
}
reel.done();
const end = await p.state();
console.log(`played from tick ${base} to ${end?.tick}: ${JSON.stringify({ ended: end?.ended, passed: end?.passed, missed: end?.missed, score: (await p.answer())?.split("|").slice(1, 2)[0], throws: end?.throws?.map((t: { in: number; called: number; call: number }) => `${t.call}${t.called ? "called" : t.in ? "in" : "miss"}`).join(" ") })}`);
await p.close();
process.exit(0);
