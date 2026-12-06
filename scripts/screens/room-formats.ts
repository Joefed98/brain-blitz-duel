/**
 * Stage 9 PRs 1–3's screens (docs/stage9-rooms-tournaments/README.md) for theme-check and no-wrap-check: the room
 * settings sheet's Format and Extras (drawn only while room formats are on, stood in here by
 * `__DUELZ_ROOM_FORMATS__`; off for real players, so their sheet is unchanged) and a format room's lobby summary.
 * Every size. Drawn after the core list (scripts/area-screens.ts finds this file).
 */
import type { Page } from "playwright";

import { vetoOutcome } from "../../src/lib/duel/roomFormats/rules";
import { VETO_WHEEL_SPIN_MS, vetoWheelAt, type VetoState } from "../../src/lib/duel/roomFormats/veto";
import { WHEEL_SPIN_MS, familyOf, type MysteryState, type UnderdogState } from "../../src/lib/duel/roomFormats/extras";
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

/** PR 3: the underdog's options (Sam, slot 3, last; or me, slot 1) and the Mystery round's game. */
const FINALS = ["kakuro", "racing", "strikeout"] as PuzzleType[];
const ROUNDS_BEFORE = ["matchup", "sudoku", "fences", "reaction"] as PuzzleType[];
const X_SETTINGS = ["word", "pattern", "logic", "retro", "action", "rounds:5", "groups:2", "extra:underdog", "extra:mystery"];

/** A room between rounds on one of PR 3's screens, begun `offsetMs` from now, everyone here. */
const extraRoom = (
  phase: "underdog" | "underdog_reveal" | "mystery_reveal",
  state: { underdog?: UnderdogState; mystery?: MysteryState },
  round: number,
  offsetMs: number,
) => () => {
  const r = room("in_progress", phase, { players: 7, settings: X_SETTINGS })();
  const at = new Date(Date.now() + offsetMs).toISOString();
  for (const p of r.players) Object.assign(p, { status: "active", last_seen_at: new Date(Date.now() + 60_000).toISOString() });
  const order = state.underdog?.chosen ? [...ROUNDS_BEFORE, state.underdog.chosen] : ROUNDS_BEFORE;
  Object.assign(r.duel, {
    format_state: state,
    current_round: round,
    round_order: order,
    round_count: 5,
    puzzles_public: [],
    phase_started_at: at,
    round_started_at: at,
  });
  return r;
};
const BACKS = FINALS.map(familyOf);

/**
 * PR 4: a knockout room of seven over four rounds (2, 2, 1 and 1 out). `out` the drops so far; the room otherwise as the
 * shared fixture draws it (round scores from `scores`).
 */
/** A name at the 16-character limit (GUEST_NAME_MAX), wide letters, for slot 2 on PR 4's and PR 5's screens. */
const NAME16 = "Maximilian Wolfe";
/** This phone's player (slot 1), also at the limit. */
const MY_NAME16 = "Isabella Fitzroy";
if (NAME16.length !== 16 || MY_NAME16.length !== 16) throw new Error("the long names must be 16 characters");
const longName = (r: { players: { player_slot: number; display_name?: string }[] }) => {
  for (const p of r.players) {
    if (p.player_slot === 1) p.display_name = MY_NAME16;
    if (p.player_slot === 2) p.display_name = NAME16;
  }
};
const KO_SETTINGS = ["word", "pattern", "logic", "retro", "action", "rounds:4", "groups:2", "format:knockout"];
const koRoom =
  (phase: string, rounds: number, out: { slot: number; round: number }[], scores?: (slot: number, round: number) => number, then?: (r: ReturnType<ReturnType<typeof room>>) => void) =>
  () => {
    const r = room("in_progress", phase, { players: 7, rounds, settings: KO_SETTINGS, ...(scores ? { scores } : {}) })();
    for (const p of r.players) Object.assign(p, { status: "active", last_seen_at: new Date(Date.now() + 60_000).toISOString() });
    Object.assign(r.duel, { format_state: { knockout: { out } } });
    longName(r);
    then?.(r);
    return r;
  };
/** Round 3's scores: Sam (slot 3) and slot 2 level on 90 at the line; slot 2 used more time (the fixture's 0 ms left). */
const KO_SCORES = (slot: number, round: number) => (round === 3 ? ({ 1: 150, 2: 90, 3: 90 } as Record<number, number>)[slot] ?? 0 : 160 - slot * 12 - round);
const KO_OUT_BEFORE = [
  { slot: 7, round: 1 },
  { slot: 6, round: 1 },
  { slot: 5, round: 2 },
  { slot: 4, round: 2 },
];

/**
 * Joe's rule (6 Dec 2026): no "…" on these screens. Every fitted name or label ([data-fit-names]' names, [data-fit]) is
 * whole: nothing clipped, never under 10 px, at most two lines.
 */
async function namesWhole(page: Page): Promise<void> {
  const bad = await page.evaluate(() => {
    const out: string[] = [];
    for (const el of document.querySelectorAll<HTMLElement>("[data-fit-names] .nameplate-name, [data-fit-names] .pcard-name, [data-fit]")) {
        const r = el.getBoundingClientRect();
        if (r.width < 1) continue;
        const range = document.createRange();
        range.selectNodeContents(el);
        const lines = new Set([...range.getClientRects()].filter((x) => x.width > 0.5).map((x) => Math.round(x.top / 4)));
        const size = parseFloat(getComputedStyle(el).fontSize);
        if (el.scrollWidth > el.clientWidth + 1 || range.getBoundingClientRect().width > r.width + 1)
          out.push(`"${el.textContent}" is cut off`);
        if (size < 10) out.push(`"${el.textContent}" is ${size}px`);
        if (lines.size > 2) out.push(`"${el.textContent}" runs to ${lines.size} lines`);
    }
    return out;
  });
  if (bad.length) throw new Error(`names not whole: ${bad.join("; ")}`);
}

/**
 * PR 5: a room of two's draft. Me (slot 1) and the long-named player (slot 2); the pool of six, `banned` / `picked`
 * so far, the room's fill marked in `filled`; the phase begun `offsetMs` from now.
 */
const POOL = ["matchup", "strikeout", "freecell", "skyline", "kakuro", "reaction"] as PuzzleType[];
const DRAFT_SETTINGS = ["word", "pattern", "logic", "retro", "action", "rounds:6", "groups:2", "extra:draft"];
const draftRoom =
  (phase: "draft" | "draft_reveal" | "mystery_reveal", draft: Record<string, unknown>, offsetMs: number, extra?: Record<string, unknown>) => () => {
    const r = room("in_progress", phase, { players: 2, settings: DRAFT_SETTINGS })();
    const at = new Date(Date.now() + offsetMs).toISOString();
    for (const p of r.players) Object.assign(p, { status: "active", last_seen_at: new Date(Date.now() + 60_000).toISOString() });
    longName(r);
    const picked = (draft["picked"] as PuzzleType[] | undefined) ?? [];
    const closed = picked.length === 2;
    Object.assign(r.duel, {
      format_state: { draft: { pool: POOL, banned: [], picked: [], seats: [1, 2], filled: [], ...draft }, ...extra },
      current_round: phase === "mystery_reveal" ? 3 : 1,
      round_order: closed ? [...picked, phase === "mystery_reveal" ? "kakuro" : "mystery"] : POOL,
      round_count: closed ? 3 : 6,
      puzzles_public: [],
      phase_started_at: at,
      round_started_at: at,
    });
    return r;
  };
/** Two bans in (the second the room's: the other player's 15 s ran out), my pick to make. */
const DRAFT_BANS = { banned: ["strikeout", "skyline"], filled: [false, true] };
const DRAFT_DONE = { ...DRAFT_BANS, picked: ["freecell", "matchup"], filled: [false, true, false, false], left: ["kakuro", "reaction"] };

/** The reveals held just after the wheel stops (the check-only clock). */
const STOPPED = { __DUELZ_VETO_AT__: WHEEL_SPIN_MS + 400 };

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
      await namesWhole(page);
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
      await namesWhole(page);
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
      await namesWhole(page);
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
  },  {
    name: "room formats: settings sheet, underdog and mystery",
    mode: "room",
    room: room("waiting", "starting", { players: 3 }),
    globals: FORMATS_ON,
    sizes: ALL_SIZES,
    go: openFormat(async (page) => {
      await page.locator("[data-room-extra='underdog']").click();
      await page.locator("[data-room-extra='mystery']").click();
    }),
  },
  {
    name: "room formats: lobby, underdog and mystery",
    mode: "room",
    room: room("waiting", "starting", { host: "u2", players: 3, settings: X_SETTINGS }),
    globals: FORMATS_ON,
    sizes: ALL_SIZES,
  },
  {
    name: "room formats: underdog's pick, choosing",
    mode: "room",
    room: extraRoom("underdog", { underdog: { backs: BACKS, chooser: 1 } }, 5, 12_000),
    globals: { __harnessUnderdogOptions: FINALS },
    sizes: ALL_SIZES,
    go: async (page) => {
      await page.locator("[data-underdog-game='racing']").click();
      await page.locator("[data-underdog-choose]").getByText("Choose Apex").waitFor({ timeout: 10_000 });
      await namesWhole(page);
    },
  },
  {
    name: "room formats: underdog's pick, waiting",
    mode: "room",
    room: extraRoom("underdog", { underdog: { backs: BACKS, chooser: 3 } }, 5, 12_000),
    sizes: ALL_SIZES,
    go: async (page) => {
      await page.locator("[data-underdog-wait]").waitFor({ timeout: 10_000 });
      await namesWhole(page);
    },
  },
  {
    name: "room formats: underdog's pick, the wheel",
    // A show moment: the wheel stands on the stage backdrop, not in a card.
    plain: true,
    mode: "room",
    room: extraRoom("underdog_reveal", { underdog: { backs: BACKS, chooser: 3, chosen: "racing", by: "player", wheel: FINALS } }, 5, 0),
    globals: STOPPED,
    sizes: ALL_SIZES,
    go: async (page) => {
      await page.locator("[data-format-wheel][data-stopped]").waitFor({ timeout: 15_000 });
      await page.getByText("chosen by Sam", { exact: false }).waitFor({ timeout: 10_000 });
    },
  },
  {
    name: "room formats: mystery round, the wheel",
    // A show moment: the wheel stands on the stage backdrop, not in a card.
    plain: true,
    mode: "room",
    room: extraRoom("mystery_reveal", { mystery: { round: 3, revealed: true, game: "fences", wheel: ["kakuro", "fences", "blockfall"] as PuzzleType[] } }, 3, 0),
    globals: STOPPED,
    sizes: ALL_SIZES,
    go: async (page) => {
      await page.locator("[data-format-wheel][data-stopped]").waitFor({ timeout: 15_000 });
      const title = page.locator("[data-format-reveal='mystery'] [data-wheel-result] .xf-show-title");
      await title.waitFor({ timeout: 10_000 });
      // LiveWord draws the name three times (the readable text and two aria-hidden light layers): the readable one
      // must be exactly the dealt game's name.
      const name = (await title.locator(".jz-liveword-text").textContent())?.trim();
      if (name !== "Loopline") throw new Error(`the Mystery wheel's title reads "${name}", not "Loopline"`);
    },
  },
  {
    // Round 3 of 4: three left, one goes; a tie on the drop line settled by time used.
    name: "room formats: knockout standings, a tie on the line",
    mode: "room",
    room: koRoom("standings", 3, [...KO_OUT_BEFORE, { slot: 2, round: 3 }], KO_SCORES),
    sizes: ALL_SIZES,
    go: async (page) => {
      await page.locator("[data-knockout-standings]").waitFor({ timeout: 10_000 });
      const tie = (await page.locator("[data-knockout-tie]").textContent())?.trim();
      if (tie !== `Sam and ${NAME16} were level on 90 points. Sam used less time and stays.`)
        throw new Error(`the knockout tie line reads "${tie}"`);
      await namesWhole(page);
    },
  },
  {
    // Me (slot 1) out in round 2: round 3's intro shows the watcher's screen.
    name: "room formats: knockout, the watcher",
    mode: "room",
    room: koRoom("standings", 2, [{ slot: 7, round: 1 }, { slot: 6, round: 1 }, { slot: 1, round: 2 }, { slot: 5, round: 2 }], undefined, (r) => {
      // Five seconds into the intro (past the round title, which everyone sees first).
      const at = new Date(Date.now() - 5_000).toISOString();
      Object.assign(r.duel, { phase: "intro", current_round: 3, round_count: 4, round_order: [...r.duel.round_order, r.duel.round_order[0]], puzzles_public: [...r.duel.puzzles_public, r.duel.puzzles_public[0]], phase_started_at: at, round_started_at: at });
    }),
    sizes: ALL_SIZES,
    go: async (page) => {
      await page.locator("[data-knockout-watcher]").waitFor({ timeout: 10_000 });
      await namesWhole(page);
    },
  },
  {
    name: "room formats: settings sheet, the 1v1 draft",
    mode: "room",
    room: room("waiting", "starting", { players: 2 }),
    globals: FORMATS_ON,
    sizes: ALL_SIZES,
    go: openFormat(async (page) => {
      await page.locator("[data-room-extra='draft']").click();
    }),
  },
  {
    // My pick after two bans (the second the room's, the other player's time having run out): a game chosen.
    name: "room formats: draft, my pick",
    mode: "room",
    room: draftRoom("draft", DRAFT_BANS, 12_000),
    sizes: ALL_SIZES,
    go: async (page) => {
      await page.locator("[data-draft-game='freecell']").click();
      await page.locator("[data-draft-choose]").getByText("Pick Free Cell").waitFor({ timeout: 10_000 });
      await namesWhole(page);
    },
  },
  {
    name: "room formats: draft, the other player's turn",
    mode: "room",
    room: draftRoom("draft", { ...DRAFT_BANS, picked: ["freecell"], filled: [false, true, false] }, 12_000),
    sizes: ALL_SIZES,
    go: async (page) => {
      await page.locator("[data-draft-turn]").getByText("is picking", { exact: false }).waitFor({ timeout: 10_000 });
      await namesWhole(page);
    },
  },
  {
    name: "room formats: draft, the lineup",
    plain: true,
    mode: "room",
    room: draftRoom("draft_reveal", DRAFT_DONE, -60_000),
    sizes: ALL_SIZES,
    go: async (page) => {
      await page.locator("[data-draft-reveal] [data-decider][data-landed]").waitFor({ timeout: 10_000 });
      await namesWhole(page);
    },
  },
  {
    name: "room formats: draft, the decider's wheel",
    // A show moment: the wheel stands on the stage backdrop, not in a card.
    plain: true,
    mode: "room",
    room: draftRoom("mystery_reveal", DRAFT_DONE, 0, {
      mystery: { round: 3, revealed: true, decider: true, game: "kakuro", wheel: ["kakuro", "reaction"] },
    }),
    globals: STOPPED,
    sizes: ALL_SIZES,
    go: async (page) => {
      await page.locator("[data-format-wheel][data-stopped]").waitFor({ timeout: 15_000 });
      const title = page.locator("[data-format-reveal='decider'] [data-wheel-result] .xf-show-title");
      await title.waitFor({ timeout: 10_000 });
      const name = (await title.locator(".jz-liveword-text").textContent())?.trim();
      if (name !== "Kakuro") throw new Error(`the decider's wheel title reads "${name}", not "Kakuro"`);
    },
  },
];

/** This area's screens for theme-check and no-wrap-check (the area-file shape, scripts/area-screens.ts). */
export default (): ThemeScreen[] => ROOM_FORMAT_SCREENS();
