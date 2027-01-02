/** The TV's own page (/tv) on the safe-area harness, for connect-tv-check and its pictures: the server stood in, the address moving as the router would. */
import type { Browser, Page } from "playwright";

import type { PairPoll } from "../../src/lib/tv/pair/pair";
import type { TvAnswer } from "../../src/lib/tv/tv";
import { DEVICE_INIT } from "../device-emulation";

export const TV_SIX = ["Sam", "AlexandriaRiver1", "Kit", "Bartholomew_Smit", "Priya", "Jo"];
const COLOURS = [26, 4, 16, 8, 3, 24];

/** The signed sheets' room: Sam's, six in its lobby. */
export function tvLobby(names: readonly string[] = TV_SIX): TvAnswer {
  return {
    ok: true,
    roomCode: "ZK4P",
    status: "waiting",
    phase: "starting",
    round: 0,
    roundCount: 6,
    game: null,
    category: null,
    phaseStartedAtMs: null,
    phaseDueAtMs: null,
    timeLimitMs: null,
    serverNowMs: Date.now(),
    players: names.map((name, i) => ({ slot: i + 1, name, colour: COLOURS[i] ?? null, icon: null, finished: false, away: false })),
    standings: [],
    standingsThrough: 0,
    roundScores: null,
    finalHeld: false,
    live: null,
    previousStandings: [],
  } as unknown as TvAnswer;
}

export interface TvStand {
  open?: unknown;
  poll?: PairPoll | { state: "busy" };
}

export async function openTvPage(browser: Browser, origin: string, { w = 1920, h = 1080, stand = {}, letIn = true, built = true, reduced = false }: { w?: number; h?: number; stand?: TvStand; letIn?: boolean; built?: boolean; reduced?: boolean } = {}): Promise<Page> {
  const context = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, ...(reduced ? { reducedMotion: "reduce" as const } : {}) });
  await context.addInitScript(DEVICE_INIT);
  await context.addInitScript(
    (r) => {
      const win = window as unknown as Record<string, unknown>;
      const harness: Record<string, unknown> = { puzzles: {}, verdict: { isCorrect: true, score: 0 }, latencyMs: 0, submissions: [], verdictAt: null, search: r.letIn ? { new: 1 } : {} };
      harness["navigations"] = { push: (to: { search?: unknown }) => void (harness["search"] = to.search ?? {}) };
      win["__harness"] = harness;
      if (r.built) win["__DUELZ_ROOM_FEATURES__"] = ["kinds", "tv", "watch"];
      win["__harnessTvPair"] = r.stand;
    },
    { stand: { open: { ok: true, code: "K7R4MX", secret: "s".repeat(48), expiresInMs: 600_000 }, ...stand }, letIn, built },
  );
  const page = await context.newPage();
  await page.goto(`${origin}/safe-area.html?mode=tv`, { timeout: 180_000 });
  return page;
}

/** A phone gives the waiting TV its room. */
export const giveRoom = (page: Page, view: TvAnswer, tvCode = "B4T9WH", kind: string | null = "party") =>
  page.evaluate(
    (r) => {
      const win = window as unknown as Record<string, unknown>;
      win["__harnessTv"] = r.view;
      (win["__harnessTvPair"] as Record<string, unknown>)["poll"] = { state: "room", tvCode: r.tvCode, host: "Sam", kind: r.kind };
    },
    { view, tvCode, kind },
  );
