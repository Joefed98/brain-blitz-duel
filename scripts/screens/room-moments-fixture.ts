/**
 * The signed room moments (24 Dec 2026) in the real room screen, each stopped at one time of its phase: the room's
 * phase is set to begin so many ms before the page's clock, and the clock stands still from then on.
 */
import type { Page } from "playwright";

import { room, type ThemeScreen } from "../theme-screens";

const ART = ["neon-skyline", "neon-city", "sunset", "galaxy", "neon-pulse", "aurora", "lava", "joulz-navy"];
const FRAMES = ["gold", "neon-circuit", "bronze", "silver", "obsidian", "diamond", "plain"];
const TIERS = ["volt", null, "storm", "charge", "surge", "spark", null];
/** Every seat but the last with their own card. */
export const momentCards = (n: number) => ({
  __harnessRoomCards: {
    cards: Object.fromEntries(
      Array.from({ length: n > 2 ? n - 1 : n }, (_, i) => [
        `p${i + 1}`,
        {
          card: { avatarId: "captain-joulz", colour: (i * 5 + 7) % 32, gem: null, cardArt: `card-art.${ART[i % ART.length]}`, frame: `frame.${FRAMES[i % FRAMES.length]}`, nameColour: null, badges: i === 0 ? ["friendly", "first-star"] : [], title: "rookie" },
          playerNumber: 42 + i,
          tier: TIERS[i % TIERS.length],
        },
      ]),
    ),
    hiddenOutside: [],
  },
});

export interface MomentShot {
  id: string;
  /** The room's phase and how many ms into it (from phase_started_at) the clock stands. */
  phase: string;
  at: number;
  players?: number;
  rounds?: number;
  final?: boolean;
  settings?: string[];
  /** The phase the room is seen in first: the round being played, or the standings the Captain is got ready on. */
  from?: { phase: string; round?: number; ms: number };
  scores?: (slot: number, round: number) => number;
  /** It starts from this phone's own finish: the clock stands at the phase's start until it is up, then walks on. */
  walks?: boolean;
}
/** Slot 2 takes the lead from slot 1 in the last round played. */
const turned = (last: number) => (slot: number, round: number) => (round === last ? (slot === 2 ? 196 : 90 - slot) : slot === 1 ? 180 : 150 - slot * 4);

export const MOMENT_SHOTS: MomentShot[] = [
  { id: "start", phase: "starting", at: -500, players: 8 },
  { id: "prepare, 2 players", phase: "starting", at: 3_600, players: 2 },
  { id: "prepare, 8 players", phase: "starting", at: 4_200, players: 8 },
  { id: "prepare, 16 players", phase: "starting", at: 4_200, players: 16 },
  { id: "prepare again", phase: "starting", at: 1_500, players: 4, settings: ["moments:1:again"] },
  { id: "round title", phase: "round_title", at: 1_700, players: 4 },
  { id: "round title, short", phase: "round_title", at: 800, players: 4, rounds: 2 },
  { id: "final round", phase: "round_title", at: 3_200, players: 2, rounds: 3, final: true, from: { phase: "standings", round: 2, ms: 2_500 } },
  { id: "final round, 8 players", phase: "round_title", at: 3_200, players: 8, rounds: 3, final: true, from: { phase: "standings", round: 2, ms: 2_500 } },
  { id: "game to result", phase: "reveal", at: 520, players: 4, from: { phase: "puzzle", ms: 1_200 }, walks: true },
  { id: "game to result, opening", phase: "reveal", at: 690, players: 4, from: { phase: "puzzle", ms: 1_200 }, walks: true },
  { id: "lead change", phase: "standings", at: 1_500, players: 4, rounds: 2, scores: turned(2), from: { phase: "result", ms: 300 } },
  { id: "scores sealed", phase: "result", at: 1_900, players: 8, rounds: 3, final: true, from: { phase: "reveal", ms: 300 } },
  { id: "scores sealed, 16 players", phase: "result", at: 1_900, players: 16, rounds: 3, final: true, from: { phase: "reveal", ms: 300 } },
];

/** Stands the page's clock at `at` ms into the phase and lets the screen draw it. */
export async function standAt(page: Page, at: number, phase: string, round?: number): Promise<void> {
  await page.evaluate(({ into, phase, round }) => {
    const w = window as unknown as { __stand?: number; __harness: { update(f: (r: { duel: { phase: string; current_round: number; phase_started_at: string; round_started_at: string } }) => void): void } };
    w.__stand = undefined;
    const now = Date.now();
    w.__harness.update((r) => {
      r.duel = { ...r.duel, phase, ...(round ? { current_round: round } : {}), phase_started_at: new Date(now - into).toISOString(), round_started_at: new Date(now - into).toISOString() };
    });
    const real = Date.now;
    if (!(real as { stands?: true }).stands) {
      const stands = Object.assign(() => w.__stand ?? real(), { stands: true });
      Date.now = stands;
    }
    w.__stand = now;
  }, { into: at, phase, round });
}

/**
 * What the two checks read on a moment's page: the moment. Its stage is game art (data-skin-off), which both pass over, so
 * it is marked as a skinned screen; the screen it covers in the dark (the lobby, the puzzle) has its own entries, so what
 * stands beside the stage is passed over instead.
 */
export function judgeMoment(): void {
  const stage = document.querySelector(".mstage");
  if (!stage) return;
  for (let el: Element = stage; el.parentElement && el !== document.body; el = el.parentElement)
    for (const beside of el.parentElement.children)
      if (beside !== el) for (const covered of [beside, ...beside.querySelectorAll("[data-skin]")]) {
        covered.removeAttribute("data-skin");
        covered.setAttribute("data-skin-off", "");
      }
  stage.removeAttribute("data-skin-off");
  stage.setAttribute("data-skin", "room");
  stage.classList.add("game-screen");
}

export const momentScreen = (shot: MomentShot, theme: "dark" | "light", sizes?: ThemeScreen["sizes"]): ThemeScreen => ({
  name: `room moments${theme === "light" ? ", light" : ""}: ${shot.id}`,
  mode: "room",
  plain: true,
  room: room("in_progress", shot.from?.phase ?? shot.phase, {
    players: shot.players ?? 2,
    rounds: shot.rounds ?? 1,
    ...(shot.final ? { finalRound: true } : {}),
    ...(shot.scores ? { scores: shot.scores } : {}),
    settings: shot.settings ?? ["moments:1"],
  }),
  globals: { ...momentCards(shot.players ?? 2), ...(theme === "light" ? { __harnessTheme: "light" } : {}) },
  ...(sizes ? { sizes } : {}),
  go: async (page) => {
    if (shot.from) {
      await standAt(page, 1_000, shot.from.phase, shot.from.round);
      await page.waitForTimeout(shot.from.ms);
    }
    await standAt(page, shot.walks ? 0 : shot.at, shot.phase, shot.rounds ?? 1);
    await page.locator("[data-moment]").first().waitFor({ timeout: 20_000 });
    if (shot.walks) await page.evaluate((ms) => void ((window as unknown as { __stand: number }).__stand += ms), shot.at);
    await page.evaluate(judgeMoment);
  },
  waitMs: 1_200,
});
