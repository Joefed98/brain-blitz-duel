/** Builds a guide, playing a puzzle's round once on the real play screen where a clip needs the board it starts from (build.ts). */
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";

import type { PuzzleType } from "../../src/lib/duel/types";
import type { Guide } from "../../src/lib/guides/types";
import { buildGuide, NeedsBake, type Baked } from "./build";
import type { GuideSpec } from "./lib";
import { openGuide, startPages, type Opener } from "./page";

const CACHE = "node_modules/.cache/guide-boards.json";
const cache: Record<string, Baked> = existsSync(CACHE) ? JSON.parse(readFileSync(CACHE, "utf8")) : {};
export const hash = (v: unknown) => createHash("sha256").update(JSON.stringify(v)).digest("hex").slice(0, 10);
let pages: Opener | null = null;
export const pagesNow = async (): Promise<Opener> => (pages ??= await startPages("guides"));
export const closePages = async (): Promise<void> => void (await pages?.close());

/** Plays a puzzle's round once through its clips on the real play screen and keeps the board at the start of each. */
async function bake({ pieces, log, puzzle }: NeedsBake["chains"][number], into: Map<string, Baked>): Promise<void> {
  const id = (i: number) => hash([puzzle, pieces.slice(0, i).map((p) => p.clip), pieces[i]!.key]);
  if (pieces.slice(1).every((_, i) => cache[id(i + 1)])) return pieces.slice(1).forEach((p, i) => into.set(p.key, cache[id(i + 1)]!));
  const at = await pagesNow();
  const parts = pieces.map((_, i) => ({ clip: i, ...(i ? { join: "on" as const } : {}) }));
  const film: Guide = { guide: 1, puzzle, log, score: [], steps: [{ kind: "goal", title: "Playing it once", words: "", parts }] };
  const { page, errors } = await openGuide(at, film);
  await page.evaluate(() => {
    const w = window as unknown as { __baked: unknown[]; __guideBake: (...a: unknown[]) => void };
    w.__baked = [];
    w.__guideBake = (clip, state, at, used) => void (w.__baked[clip as number] ??= { state, at, used });
  });
  await page.waitForFunction((n) => (window as unknown as { __baked: unknown[] }).__baked[n] !== undefined, pieces.length - 1, { timeout: 60_000 + log.clips.reduce((s, c) => s + c.ms, 0) * 2 });
  const got = (await page.evaluate(() => (window as unknown as { __baked: unknown[] }).__baked)) as Baked[];
  await page.context().close();
  if (errors.length) throw new Error(errors.join("\n"));
  for (let i = 1; i < pieces.length; i++) {
    cache[id(i)] = got[i - 1]!;
    into.set(pieces[i]!.key, got[i - 1]!);
  }
  mkdirSync("node_modules/.cache", { recursive: true });
  writeFileSync(CACHE, JSON.stringify(cache));
}

export async function makeGuide(type: PuzzleType, spec: GuideSpec, loose = false): Promise<Guide> {
  const baked = new Map<string, Baked>();
  try {
    return buildGuide(type, spec, baked, loose);
  } catch (e) {
    if (!(e instanceof NeedsBake)) throw e;
    for (const chain of e.chains) await bake(chain, baked);
    return buildGuide(type, spec, baked, loose);
  }
}
