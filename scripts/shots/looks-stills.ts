/**
 * Named moments of a game's play screen, finishes and box, as still pictures (looks build, December 2026; a review tool,
 * not a check). The states come from the game's own sim (scripts/shots/stills/<type>.ts), are placed in the real Stage
 * and drawn once each, so a picture takes a second, not a run. The page is the play area alone, under the 52 px header.
 *
 *   bun scripts/shots/looks-stills.ts <type> --out=<dir> [--sizes=390x844,375x667] [--level=normal] [--only=a,b] [--2d] [--scale=1] [--reveal]
 *
 * --reveal: the game's own reveal of a run (the stills file's `answer`) instead.
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
import { mkdirSync } from "node:fs";
import { join } from "node:path";
import { openPlay } from "./play-lib";

export interface Still {
  state: unknown;
  /** The round's end over it: its outcome and how far the finish has run (box: the performance box is up). */
  end?: { result: "win" } | { result: "loss"; cause: string };
  p?: number;
  /** Frames to draw first, for a view that builds its place over several (the state is then put back). */
  settle?: number;
  /** Apex: the other players' cars. */
  ghosts?: { name: string; colour: string; s: number; x: number }[];
  /** The performance box over the finish's last frame, with a stand-in for the stored score. */
  box?: { score: string; parts: [string, number][]; line: string };
}
const type = process.argv[2]!;
const arg = (k: string) => process.argv.find((a) => a.startsWith(`--${k}=`))?.slice(k.length + 3);
const { stills, puzzle, answer } = (await import(`./stills/${type}.ts`)) as { stills: (level: string) => Record<string, Still>; puzzle: (level: string) => object; answer?: (level: string) => string };
const level = arg("level") ?? "normal";
const only = arg("only")?.split(",");
const all = Object.entries(stills(level)).filter(([k]) => !only || only.includes(k));
const out = arg("out")!;
mkdirSync(out, { recursive: true });
for (const size of (arg("sizes") ?? "390x844,375x667").split(",")) {
  const [w, h] = size.split("x").map(Number) as [number, number];
  if (process.argv.includes("--reveal")) {
    const r = await openPlay({ type: `${type}-reveal`, puzzle: { ...puzzle(level), __answer: answer!(level) }, w, h: h - 52, scale: Number(arg("scale") ?? 1) } as never);
    await r.tick(90);
    await r.frame(join(out, `reveal-${size}.png`));
    await r.close();
    continue;
  }
  const p = await openPlay({ type, puzzle: puzzle(level), w, h: h - 52, three: !process.argv.includes("--2d"), scale: Number(arg("scale") ?? 1) });
  for (const [name, s] of all) {
    const place = () => p.page.evaluate(
      async ({ type, state, end, p, box, ghosts }) => {
        if (type === "racing") (await import(/* @vite-ignore */ `${location.origin}/src/lib/arcade/racing.renderer.ts`)).setRacingGhosts(ghosts ?? []);
        const { setRoundEndMoment } = await import(/* @vite-ignore */ `${location.origin}/src/lib/roundEnd/moment.ts`);
        setRoundEndMoment(end ? { type, phase: "finish", outcome: end, startedAt: performance.now() - p * 1e6, ms: 1e6, still: false } : null);
        (window as any).__play.box?.(box ? { ...box, end } : null);
        const fiber = (k: string) => k.startsWith("__reactFiber$");
        const c = [...document.querySelectorAll("canvas.puzzle-board")].find((q) => Object.keys(q).some(fiber)) as any;
        const key = Object.keys(c).find(fiber)!;
        for (let f = c[key]; f; f = f.return)
          for (let m = f.memoizedState; m && typeof m === "object" && "next" in m; m = m.next) {
            const v = m.memoizedState?.current;
            if (v && typeof v === "object" && typeof v.tick === "number" && ("seed" in v || "plan" in v || "ended" in v)) {
              m.memoizedState.current = state;
              return true;
            }
          }
        return false;
      },
      { type, state: s.state as any, end: s.end, p: s.p ?? 0.95, box: s.box, ghosts: s.ghosts },
    );
    let ok = await place();
    if (ok && s.settle) {
      await p.tick(s.settle);
      ok = await place();
    }
    if (!ok) throw new Error("no sim state on the page");
    await p.tick(s.settle ? 1 : 2);
    await p.frame(join(out, `${name}-${size}.png`));
  }
  await p.close();
}
process.exit(0);
