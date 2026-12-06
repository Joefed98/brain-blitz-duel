/**
 * The commentator's caption (stage 9 PR 6, components/duel/CommentaryCaption.tsx): Standings and the podium of a
 * ten-player room with a caption up above the footer, naming a 16-character player in their colour, dark and light
 * at every size. The caption is sent as the commentator sends it (its window event) and held for the draw. Found by
 * scripts/area-screens.ts (name order).
 */
import type { Page } from "playwright";

import { ALL_SIZES, room, type ThemeScreen } from "../theme-screens";

const LONG = "Isabella Fitzroy";

const named = (status: "in_progress" | "finished", phase: string, rounds: number) => () => {
  const r = room(status, phase, { players: 10, rounds })();
  return { ...r, players: r.players.map((p) => (p.player_slot === 1 ? { ...p, display_name: LONG } : p)) };
};

const caption = (parts: (string | { slot: number; name: string })[]) => async (page: Page) => {
  await page.evaluate(
    (detail) => window.dispatchEvent(new CustomEvent("duelz-commentary-caption", { detail })),
    { parts, holdMs: 600_000 },
  );
  await page.locator("[data-commentary-caption]").waitFor({ timeout: 10_000 });
  await page.waitForTimeout(500);
};

export default (): ThemeScreen[] =>
  (
    [
      ["dark", {}],
      ["light", { __harnessTheme: "light" }],
    ] as const
  ).flatMap(([theme, globals]) => [
    {
      name: `commentator ${theme}: standings with a caption`,
      mode: "room" as const,
      room: named("in_progress", "standings", 3),
      globals,
      sizes: ALL_SIZES,
      waitMs: 3000,
      go: caption([{ slot: 1, name: LONG }, " scores a perfect 200"]),
    },
    {
      name: `commentator ${theme}: podium with a caption`,
      mode: "room" as const,
      room: named("finished", "result", 6),
      globals,
      sizes: ALL_SIZES,
      waitMs: 3500,
      go: caption([{ slot: 1, name: LONG }, " wins from 4th after round 2"]),
    },
  ]);
