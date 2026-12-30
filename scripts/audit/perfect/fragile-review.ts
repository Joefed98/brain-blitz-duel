/** Exercise the game's own answer panel with complete server replays.
 * The local room harness here supplies the narrowest version of the frame.
 * Fragile itself stays Practice-only. No room is created. */
import { equal, ok } from "node:assert";
import { chromium } from "playwright";
import { serveHarness } from "../../harness-bundle";
import { room, openThemeScreen } from "../../theme-screens";

import { fragileOracle, fragilePlay, fragileServerRun } from "../../fragile-player";
import { generateFragile } from "../../../src/lib/duel/fragileDeal.server";
import { fragileReview } from "../../../src/puzzles/fragileReview";
import { LEVELS } from "../../../src/lib/levels/levels";

let reviewed = 0;
for (const level of LEVELS) {
  for (let i = 0; i < 8; i++) {
    const p = generateFragile(i, level);
    for (const hand of ["beginner", "good", "great"] as const) {
      const { raw, result: r } = fragileServerRun(p.seed, level, fragilePlay(p.seed, level, hand));
      const { flights, most, left } = fragileReview(p, raw);
      equal(flights.length, r.state.next);
      equal(flights.filter((f) => f.outcome === "marked").length, r.juggled);
      equal(flights.filter((f) => f.outcome === "marked" || f.outcome === "home").length, r.banked);
      equal(flights.filter((f) => f.outcome === "drop" || f.outcome === "knock").length, r.broken);
      equal(flights.filter((f) => f.outcome === "air").length, r.state.up.length);
      equal(most, r.most);
      equal(left + flights.length, r.globes);
      ok(flights.every((f) => f.start <= f.end && f.end <= r.state.tick));
      reviewed++;
    }
  }
}
console.log(reviewed, "flight reviews agree with the server");
const option = (k: string) =>
  process.argv.find((a) => a.startsWith("--" + k + "="))?.slice(k.length + 3);
const bundle = option("bundle");
if (bundle) {
  const server = serveHarness(bundle);
  const b = await chromium.launch({
    executablePath: process.env.PLAYWRIGHT_CHROMIUM ?? "/usr/bin/chromium",
  });
  try {
    const puzzle = generateFragile(0, "expert");
    const perfect = fragileOracle(puzzle.seed, "expert")!;
    const mixed = fragileServerRun(
      puzzle.seed,
      "expert",
      fragilePlay(puzzle.seed, "expert", "good"),
    );
    for (const { raw: answer, result } of [perfect, mixed]) {
      for (const [w, h] of [
        [375, 667],
        [390, 844],
        [1280, 800],
      ] as const) {
        const { context, page } = await openThemeScreen(
          b,
          server.originFor("review"),
          {
            name: "Expert flight review",
            mode: "room",
            plain: true,
            room: room("in_progress", "reveal", {
              arcade: true,
              arcadeType: "fragile",
              arcadeRun: { puzzle, answer },
              scores: () => result.score,
              players: 2,
            }),
            // The puzzle's own panel is visible on entry.
            waitMs: 1000,
          },
          { name: w + "x" + h, w, h, scale: 1, desktop: w > 900 },
        );
        const root = page.locator("[data-fragile-reveal]");
        await root.waitFor({ timeout: 6000 });
        const choices = root.locator("[data-flight]");
        equal(await choices.count(), 25);
        await choices.last().click();
        await root.getByText(/Globe 25 /).waitFor({ timeout: 3000 });
        await choices.first().focus();
        await page.keyboard.press("Enter");
        await root.getByText(/Globe 1 /).waitFor({ timeout: 3000 });
        if (result.broken) {
          await root.locator('[data-flight="drop"],[data-flight="knock"]').first().click();
          await root.getByText(/Hit the spikes|Broke on a second knock/).waitFor({ timeout: 3000 });
          await page.waitForTimeout(280);
        }
        const size = await root.evaluate((el) => [
          el.clientWidth,
          el.scrollWidth,
          el.clientHeight,
          el.scrollHeight,
        ]);
        console.log(w, h, "Expert", result.score, size);
        await page.screenshot({
          path:
            (option("out") ?? ".shots") +
            "/fragile-expert-" +
            w +
            "-" +
            result.score +
            "-review.png",
        });
        equal(size[0], size[1]);
        equal(size[2], size[3]);
        await context.close();
      }
    }
  } finally {
    await b.close();
    server.stop();
  }
}
