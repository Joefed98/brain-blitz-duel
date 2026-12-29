/**
 * Saves the staged intro demos (scripts/fixtures/staged-demos/, recorded by scripts/staged-demos-record.ts) through the
 * app's own save: for each game, a sealed practice deal from `practiceGenerateFn` (`example: true`, the intro example),
 * then `saveStagedDemoFn` with that deal and the stored clips, then `getIntroDemoFn` reads it back through its own rule.
 * It never writes the database itself, and refuses a game whose server deals another example or other stamps than the
 * clips were recorded on.
 *
 *   DEMOS_URL=<server origin> INTRO_DEMO_KEY=<key> [DEMOS_GAMES=pool,rally] [DEMOS_DRY=1] bun scripts/staged-demos-save.ts [games…] [--dry]
 *
 * Joe runs it through scripts/save-demos-local.sh (docs/build-dec-2026/intro-guide/SAVE.md). The server must be a dev
 * server on the live project's environment. The key is never printed. A line a game, "OK" or "FAIL" first. Exit codes: 0 all
 * OK, 1 any game failed, 2 missing URL or key. `--dry` deals and compares only.
 */
import { existsSync, readdirSync, readFileSync } from "node:fs";

import { isStagedDemo } from "../src/lib/demo/staged";
import { dealtSignature } from "../src/lib/duel/dealSignature";
import type { PuzzleData } from "../src/lib/duel/types";
import { devServerCall, type DemoCall } from "./staged-demos/call";
import { digestOf, FIXTURE_DIR, fixturePath, type StagedFixture } from "./staged-demos/lib";

export interface SaveOutcome {
  game: string;
  ok: boolean;
  text: string;
}

export const stagedGames = (): string[] =>
  readdirSync(FIXTURE_DIR)
    .filter((f) => f.endsWith(".json"))
    .map((f) => f.slice(0, -5))
    .sort();

export async function saveStagedDemos(call: DemoCall, opts: { key: string; games?: readonly string[]; dry?: boolean; each?: (o: SaveOutcome) => void }): Promise<SaveOutcome[]> {
  const out: SaveOutcome[] = [];
  for (const game of opts.games?.length ? opts.games : stagedGames()) {
    const say = (ok: boolean, text: string) => {
      out.push({ game, ok, text });
      opts.each?.(out[out.length - 1]!);
    };
    if (!existsSync(fixturePath(game))) {
      say(false, "no recorded demo");
      continue;
    }
    const f = JSON.parse(readFileSync(fixturePath(game), "utf8")) as StagedFixture;
    if (f.stamps !== dealtSignature(game)) {
      say(false, `recorded on ${f.stamps || "no stamp"}, but the game deals ${dealtSignature(game) || "none"} today: record it again`);
      continue;
    }
    try {
      const deal = (await call("practiceGenerateFn", { type: game, example: true })) as { puzzle: PuzzleData; sealed: string };
      const digest = digestOf(deal.puzzle);
      if (digest !== f.digest) {
        say(false, `the server's intro example (${digest}) is not the one it was recorded on (${f.digest}): record it again`);
        continue;
      }
      const seconds = (f.log.clips.reduce((s, c) => s + c.ms, 0) / 1000).toFixed(0);
      if (opts.dry) {
        say(true, `would save ${f.log.clips.length} stages, ${seconds} s`);
        continue;
      }
      await call("saveStagedDemoFn", { puzzle: deal.puzzle, sealed: deal.sealed, log: f.log, dev: true, key: opts.key });
      const back = (await call("getIntroDemoFn", { type: game })) as { puzzle: PuzzleData; input_log: unknown } | null;
      if (!back) say(false, "saved, but the read back returned no demo (its rule refused it)");
      else if (!isStagedDemo(back.input_log) || back.input_log.clips.length !== f.log.clips.length || digestOf(back.puzzle) !== f.digest) say(false, "saved, but the read back is another demo");
      else say(true, `saved ${f.log.clips.length} stages, ${seconds} s, plays`);
    } catch (error) {
      say(false, error instanceof Error ? error.message : String(error));
    }
  }
  return out;
}

if (import.meta.main) {
  const args = process.argv.slice(2);
  const env = (name: string) => (process.env[name] ?? "").trim();
  const url = (args.find((a) => a.startsWith("--url="))?.slice(6) ?? env("DEMOS_URL")).replace(/\/+$/, "");
  const key = env("INTRO_DEMO_KEY");
  const dry = args.includes("--dry") || /^(1|true|yes)$/i.test(env("DEMOS_DRY"));
  const named = args.filter((a) => !a.startsWith("--"));
  const games = named.length ? named : env("DEMOS_GAMES").split(/[\s,]+/).filter(Boolean);
  if (!url || (!key && !dry)) {
    console.log("usage: DEMOS_URL=<server origin> INTRO_DEMO_KEY=<key> bun scripts/staged-demos-save.ts [games…] [--dry]");
    process.exit(2);
  }
  const results = await saveStagedDemos(await devServerCall(url), { key, games, dry, each: (r) => console.log(`${r.ok ? "OK  " : "FAIL"} ${r.game}: ${r.text}`) });
  console.log(`${results.filter((r) => r.ok).length} of ${results.length} OK`);
  process.exit(results.length && results.every((r) => r.ok) ? 0 : 1);
}
