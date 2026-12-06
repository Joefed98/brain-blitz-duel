/**
 * Stage 9 PR 1's screens (docs/stage9-rooms-tournaments/README.md) for theme-check and no-wrap-check: the room
 * settings sheet's Format and Extras (drawn only while room formats are on, stood in here by
 * `__DUELZ_ROOM_FORMATS__`; off for real players, so their sheet is unchanged) and a format room's lobby summary.
 * Every size. Drawn after the core list (scripts/area-screens.ts finds this file).
 */
import type { Page } from "playwright";

import { vetoOutcome } from "../../src/lib/duel/roomFormats/rules";
import { VETO_WHEEL_SPIN_MS, vetoWheelAt, type VetoState } from "../../src/lib/duel/roomFormats/veto";
import type { PuzzleType } from "../../src/lib/duel/types";
import { ALL_SIZES, room, type ThemeScreen } from "../theme-screens";

const FORMATS_ON = { __DUELZ_ROOM_FORMATS__: true };

/** Opens the sheet and scrolls its Format section into view. */
const openFormat = (then?: (page: Page) => Promise<void>) => async (page: Page) => {
  await page.locator("[data-room-settings]").click();
  await page.locator("[data-room-settings-sheet]").waitFor({ timeout: 10_000 });
  await page.locator("[data-room-format]").waitFor({ timeout: 10_000 });
  if (then) await then(page);
  await page.locator("[data-room-extras]").scrollIntoViewIfNeeded();
  await page.waitForTimeout(250);
};

/** PR 2's veto: 8 games shown, 5 rounds, 7 players. */
const SHOWN = ["matchup", "sudoku", "strikeout", "racing", "reaction", "fences", "kakuro", "blockfall"] as PuzzleType[];
const DROPS = 3;
/** Box Six and Flash out on 3 and 2 vetoes; Apex, Loopline and Kakuro tied on one each, so the wheel keeps two. */
function closedVeto(): VetoState {
  const out = vetoOutcome(SHOWN, ["sudoku", "sudoku", "sudoku", "reaction", "reaction", "kakuro", "racing", "fences"] as PuzzleType[], DROPS, 7);
  return { shown: SHOWN, drops: DROPS, locked: 7, counts: out.counts, dropped: out.dropped, tie: out.tie };
}

/**
 * A room in its veto (or reveal), the phase begun `offsetMs` from now (negative: already running). The veto's screens
 * start a few seconds ahead, so a slow first page load still lands inside the 15 s window.
 */
const vetoRoom = (phase: "veto" | "veto_reveal", state: VetoState, offsetMs: number) => () => {
  const r = room("in_progress", phase, { players: 7, settings: ["word", "pattern", "logic", "retro", "action", "rounds:5", "groups:2", "extra:veto"] })();
  const at = new Date(Date.now() + offsetMs).toISOString();
  // Everyone here and seen just now (no dropout banner over the veto).
  for (const p of r.players) Object.assign(p, { status: "active", last_seen_at: new Date(Date.now() + 60_000).toISOString() });
  const kept = phase === "veto" ? SHOWN : SHOWN.filter((t) => !state.dropped?.includes(t));
  Object.assign(r.duel, {
    format_state: { veto: state },
    current_round: 1,
    round_order: kept,
    round_count: kept.length,
    puzzles_public: [],
    phase_started_at: at,
    round_started_at: at,
  });
  return r;
};

/** Nobody vetoed: no wheel, the room's draw shown at once (Joe's review of #612). */
function quietVeto(): VetoState {
  const out = vetoOutcome(SHOWN, [], DROPS, 7);
  return { shown: SHOWN, drops: DROPS, locked: 0, counts: out.counts, dropped: out.dropped, tie: out.tie };
}

const VETO_OPEN: VetoState = { shown: SHOWN, drops: DROPS, locked: 5 };

export const ROOM_FORMAT_SCREENS = (): ThemeScreen[] => [
  {
    name: "room formats: settings sheet, veto and underdog’s pick",
    mode: "room",
    room: room("waiting", "starting", { players: 3 }),
    globals: FORMATS_ON,
    sizes: ALL_SIZES,
    go: openFormat(async (page) => {
      await page.locator("[data-room-extra='veto']").click();
      await page.locator("[data-room-extra='underdog']").click();
    }),
  },
  {
    name: "room formats: settings sheet, knockout",
    mode: "room",
    room: room("waiting", "starting", { players: 3 }),
    globals: FORMATS_ON,
    sizes: ALL_SIZES,
    go: openFormat(async (page) => {
      await page.locator("[data-room-mode='knockout']").click();
      await page.locator("[data-room-extra='mystery']").click();
    }),
  },
  {
    name: "room formats: lobby, a knockout room",
    mode: "room",
    room: room("waiting", "starting", {
      host: "u2",
      players: 3,
      settings: ["word", "pattern", "logic", "retro", "action", "rounds:6", "groups:2", "format:knockout", "extra:veto", "extra:mystery"],
    }),
    globals: FORMATS_ON,
    sizes: ALL_SIZES,
  },
  {
    name: "room formats: veto, one game picked",
    mode: "room",
    room: vetoRoom("veto", VETO_OPEN, 12_000),
    sizes: ALL_SIZES,
    go: async (page) => {
      await page.locator("[data-veto-game='sudoku']").click();
      await page.getByText("Your veto", { exact: true }).waitFor({ timeout: 10_000 });
    },
  },
  {
    name: "room formats: veto, locked in",
    mode: "room",
    room: vetoRoom("veto", { ...VETO_OPEN, locked: 6 }, 12_000),
    sizes: ALL_SIZES,
    go: async (page) => {
      await page.locator("[data-veto-game='reaction']").click();
      await page.locator("[data-veto-lock]").click();
      await page.getByText("Locked in", { exact: true }).waitFor({ timeout: 10_000 });
    },
  },
  {
    // Two spins (three tied, two kept): the reveal held, by the check-only stand-in, on the first spin just stopped.
    name: "room formats: veto reveal, the tie wheel",
    mode: "room",
    room: vetoRoom("veto_reveal", closedVeto(), 0),
    globals: { __DUELZ_VETO_AT__: vetoWheelAt(closedVeto()) + VETO_WHEEL_SPIN_MS + 400 },
    sizes: ALL_SIZES,
    go: async (page) => {
      await page.locator("[data-format-wheel][data-stopped]").waitFor({ timeout: 15_000 });
    },
  },
  {
    name: "room formats: veto reveal, the outcome",
    mode: "room",
    room: vetoRoom("veto_reveal", closedVeto(), -60_000),
    sizes: ALL_SIZES,
    go: async (page) => {
      await page.locator("[data-veto-outcome]").waitFor({ timeout: 10_000 });
    },
  },
  {
    name: "room formats: veto reveal, no vetoes",
    mode: "room",
    room: vetoRoom("veto_reveal", quietVeto(), -60_000),
    sizes: ALL_SIZES,
    go: async (page) => {
      await page.getByText("No vetoes, so the room picked.", { exact: false }).waitFor({ timeout: 10_000 });
    },
  },
];

/** This area's screens for theme-check and no-wrap-check (the area-file shape, scripts/area-screens.ts). */
export default (): ThemeScreen[] => ROOM_FORMAT_SCREENS();
