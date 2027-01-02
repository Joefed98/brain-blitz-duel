/** The browser behind live-versus-screen-check and its sheets (live-versus-harness.tsx; the server is live-rally-bench.ts's). Not a check. */
import type { Browser, BrowserContext, Page } from "playwright";
import { generatePuzzle } from "../src/lib/duel/generate.server";
import { withSeededRandom } from "../src/lib/duel/random";
import { splitPuzzle } from "../src/lib/duel/secrets";
import type { PuzzleData } from "../src/lib/duel/types";
import { dealOneLive } from "../src/lib/live/match/deal.server";
import type { VersusScene } from "./live-versus-harness";
import { versusKit } from "./live-versus-bots";
import { openThemeScreen, room } from "./theme-screens";

/** The app's own puzzle dealt live, as the deal stamps it, and as a phone gets it. */
export const versusPuzzle = (key: string, seed: number): PuzzleData => {
  const plain = withSeededRandom(seed, () => generatePuzzle(versusKit(key).type as never, { bankSeed: seed })) as PuzzleData;
  return splitPuzzle(dealOneLive(plain, [[key], [key]], { field: true, crowd: false, stages: [key] })).pub as unknown as PuzzleData;
};

const look = (avatarId: string, colour: number, cardArt: string, frame: string) => ({ avatarId, colour, gem: null, cardArt, frame, nameColour: null, badges: [], title: "rookie" });
const CARDS = { cards: { p1: { card: look("captain-joulz", 7, "card-art.joulz-navy", "frame.plain"), playerNumber: 42, tier: null }, p2: { card: look("flightpath", 16, "card-art.galaxy", "frame.diamond"), playerNumber: 44, tier: null } }, hiddenOutside: [] };

export async function openVersus(browser: Browser, origin: string, asked: Omit<VersusScene, "type" | "seed"> & { seed: number }, size: { w: number; h: number; scale?: number; reducedMotion?: boolean }, opts: { rival?: string; first?: string } = {}): Promise<{ context: BrowserContext; page: Page; errors: string[] }> {
  const errors: string[] = [];
  const { type } = versusKit(asked.key);
  const live = versusPuzzle(asked.key, asked.seed);
  const scene: VersusScene = { ...asked, type, seed: (live as unknown as { seed: number }).seed };
  const { context, page } = await openThemeScreen(
    browser,
    origin,
    {
      name: "versus live",
      mode: "room",
      room: () => {
        const r = room("in_progress", "round_title", { arcade: true, arcadeType: type as never, arcadePuzzle: live, players: 2 })();
        r.duel = { ...r.duel, round_count: 3, current_round: 1, round_order: Array(3).fill(type), puzzles_public: Array(3).fill(live) } as typeof r.duel;
        r.revealed = Array(3).fill(live);
        r.players[1]!.display_name = opts.rival ?? "Marlowe";
        return r;
      },
      globals: { __versus: { scene }, __harnessRoomCards: CARDS },
      waitMs: 0,
    },
    { name: `${size.w}x${size.h}`, ...size } as never,
    async (c) => {
      if (opts.first) await c.addInitScript(opts.first);
      c.on("page", (p) => p.on("pageerror", (e) => errors.push(e.message)));
      c.on("console", (m) => m.type() === "error" && !/Failed to load resource|ERR_|403|404/.test(m.text()) && errors.push(m.text().slice(0, 300)));
    },
  );
  return { context, page, errors };
}
