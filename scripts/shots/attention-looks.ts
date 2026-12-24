/**
 * The Attention looks build's own pictures (December 2026): real deals played in the real play screen, then the finish and
 * the performance box, at 375x667 and 390x844. A review tool, not a check; the shared compare tool
 * (scripts/shots/signed-compare.ts) lays the build beside the signed pictures.
 *
 *   bun scripts/shots/attention-looks.ts serve                 (once, left running: the page server)
 *   bun scripts/shots/attention-looks.ts <game> [scene…] [--out=<dir>] [--dpr=2] [--size=390x844]
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";

import { closeBrowser, ORIGIN_FILE, SIZES, type Size } from "./attention-looks/lib";

/** One picture: plays to its moment at one size and shoots it. */
export type Scene = (o: { size: Size; out: string; dpr: number }) => Promise<void>;

const args = process.argv.slice(2);
const opt = (name: string) => args.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3);
const [game, ...scenes] = args.filter((a) => !a.startsWith("--"));

if (game === "serve") {
  const { newGamesPage } = await import("./new-games-page");
  const { origin } = await newGamesPage("/attention-looks.html", "scripts/shots/attention-looks-page.tsx");
  mkdirSync(dirname(ORIGIN_FILE), { recursive: true });
  writeFileSync(ORIGIN_FILE, origin);
  console.log(`serving ${origin}/attention-looks.html`);
} else {
  if (!game) throw new Error("name a game, or serve");
  const { SCENES } = (await import(`./attention-looks/${game}`)) as { SCENES: Record<string, Scene> };
  const out = opt("out") ?? `.shots/attention-looks/${game}`;
  const dpr = Number(opt("dpr") ?? 2);
  const sizes = opt("size") ? [opt("size")!.split("x").map(Number) as unknown as Size] : SIZES;
  const picked = scenes.length ? scenes : Object.keys(SCENES);
  for (const name of picked) if (!SCENES[name]) throw new Error(`no scene ${name} (has ${Object.keys(SCENES).join(", ")})`);
  // A few at a time: each is its own page.
  const jobs = picked.flatMap((name) => sizes.map((size) => async () => {
    try {
      await SCENES[name]!({ size, out, dpr });
    } catch (e) {
      console.log(`${name} ${size.join("x")}: ${String(e).slice(0, 500)}`);
      process.exitCode = 1;
    }
  }));
  await Promise.all(Array.from({ length: 4 }, async () => {
    for (let job = jobs.shift(); job; job = jobs.shift()) await job();
  }));
  await closeBrowser();
  console.log(`${picked.length} scenes at ${sizes.map((s) => s.join("x")).join(", ")} in ${out}`);
  process.exit();
}
