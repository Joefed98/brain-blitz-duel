/** Hands for any game: real touches on the play area until the round ends. Nobody here knows the answers. */
import { sleep, type Phone } from "./kit";

/** Which part of a round is up, as the room playthrough names it. */
export const roundScreen = (p: Phone) =>
  p.page.evaluate(() => {
    const seen = (sel: string) => Array.from(document.querySelectorAll(sel)).some((el) => el.getClientRects().length > 0);
    if (seen("[data-round-end-box]")) return "box";
    if (seen("[data-answer-reveal]")) return "reveal";
    if (seen("[data-results-head], [data-podium], [data-podium-step]")) return "podium";
    if (seen(".winner-reveal-text")) return "winner reveal";
    if (seen("[data-scores-in]")) return "scores are in";
    if (seen("[data-round-title]")) return "round results";
    if (seen(".rsx")) return "standings";
    if (seen("[data-intro-stage]")) return "intro";
    if (seen("[data-game-stage]")) return "game";
    if (seen(".duel-lineup")) return "prepare";
    if (seen("[data-lobby-grid]")) return "lobby";
    return "other";
  }).catch(() => "gone");

const AREA = "[data-arcade-play] canvas, [data-arcade-play] svg, [data-arcade-play]";

/** Taps and drags over the board, and the game's own buttons, for up to `ms` or until the round ends. Returns what came after. */
export async function playByHand(p: Phone, ms: number, seed = 7): Promise<string> {
  let s = seed * 7919 + 13;
  const rand = () => ((s = (s * 1103515245 + 12345) % 2147483648), s / 2147483648);
  const end = Date.now() + ms;
  let screen = await roundScreen(p);
  while (Date.now() < end) {
    screen = await roundScreen(p);
    if (screen !== "game") break;
    const arcade = p.page.locator(AREA).filter({ visible: true }).first();
    const isArcade = await arcade.isVisible().catch(() => false);
    const area = isArcade ? arcade : p.page.locator("[data-game-stage]").filter({ visible: true }).first();
    const b = await area.boundingBox({ timeout: 1000 }).catch(() => null);
    if (!b) { await sleep(150); continue; }
    if (!isArcade && rand() < 0.6) {
      // A button on the board, never the ones in the header or a menu.
      const buttons = p.page.locator("[data-game-stage] button:not([disabled])").filter({ visible: true });
      const n = await buttons.count().catch(() => 0);
      if (n) { await buttons.nth(Math.floor(rand() * n)).tap({ timeout: 400, force: true }).catch(() => undefined); await sleep(120 + rand() * 250); continue; }
    }
    const x = b.x + b.width * (0.12 + rand() * 0.76), y = b.y + b.height * (0.25 + rand() * 0.65);
    await p.page.mouse.move(x, y).catch(() => undefined);
    await p.page.mouse.down().catch(() => undefined);
    if (rand() < 0.45) await p.page.mouse.move(b.x + b.width * (0.12 + rand() * 0.76), b.y + b.height * (0.25 + rand() * 0.65), { steps: 4 }).catch(() => undefined);
    await sleep(40 + rand() * 120);
    await p.page.mouse.up().catch(() => undefined);
    await sleep(100 + rand() * 250);
  }
  return screen;
}
