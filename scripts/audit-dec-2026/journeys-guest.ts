/**
 * Journeys audit (Dec 2026), report only: a guest's first session in one sitting, on the LOCAL harness (section 2).
 * Rounds are left to run out (no input), so each reveal is a time-out's. Every new screen is logged and shot.
 *   bun scripts/audit-dec-2026/journeys-guest.ts [phase…]   phases: first, games, daily-arcade, daily-puzzle, pages
 * Not a check.
 */
import { open, closeBrowser, PHONE, writeJson, type J } from "./journeys-lib";

const want = new Set(process.argv.slice(2));
const all = want.size === 0;
const log: { phase: string; t: number; url: string; sig: string; text: string; notes: string[]; shot?: string }[] = [];
let n = 0;

async function snap(j: J, phase: string, force = false): Promise<string> {
  const a = await j.audit(phase);
  const text = (await j.visible()).replace(/\n/g, " / ").slice(0, 400);
  const sig = `${a.url.split("?")[0]}|${a.headings.join(",")}|${a.buttons.slice(0, 8).join(",")}`;
  const last = log.filter((l) => l.phase === phase).at(-1);
  if (force || !last || last.sig !== sig) {
    const shot = await j.shot(`s2-${phase}-${String(n++).padStart(2, "0")}`);
    log.push({ phase, t: Date.now(), url: a.url, sig, text, notes: [...a.notes.map((x) => `${x.kind}: ${x.text}`), ...a.ellipsis.map((e) => `ELLIPSIS: ${e}`), ...a.clipped.map((c) => `CLIP: ${c}`)], shot });
    console.log(`[${phase}] ${a.url} :: ${a.headings.join(" | ")} :: ${a.buttons.slice(0, 10).join(" | ")}\n    ${text.slice(0, 260)}`);
    for (const x of log.at(-1)!.notes) console.log("    !", x);
  }
  return sig;
}

/** Taps whichever of `names` is visible (in order) until `done` is true or `ms` passes, snapping each new screen. */
async function autopilot(j: J, phase: string, names: (string | RegExp)[], done: () => Promise<boolean>, ms: number) {
  const end = Date.now() + ms;
  while (Date.now() < end) {
    await snap(j, phase);
    if (await done()) return true;
    for (const name of names) {
      const loc = j.page.getByRole("button", { name, exact: typeof name === "string" }).first();
      if (await loc.isVisible().catch(() => false)) {
        if (await loc.isEnabled().catch(() => false)) {
          await loc.click({ timeout: 3000 }).catch(() => {});
          console.log(`    tap ${String(name)}`);
          await j.wait(1200);
          break;
        }
      }
    }
    await j.wait(2500);
  }
  return false;
}

const TERMS = "";
const j = await open(PHONE, { init: TERMS });
const revealShown = () => j.page.locator("[data-reveal-screen]").first().isVisible().catch(() => false);

if (all || want.has("first")) {
  await j.go("/");
  await snap(j, "first", true);
  await j.tap("Play", { exact: true });
  await autopilot(j, "first", ["I agree", "Ready"], revealShown, 200_000);
  await j.wait(4000);
  await snap(j, "first", true);
  // Play again from the reveal.
  const again = await j.tap("Play again", { exact: true });
  console.log("play again tapped", again);
  await j.wait(3000);
  await snap(j, "first", true);
  await autopilot(j, "first", ["Ready"], revealShown, 200_000);
  await j.wait(3000);
  await snap(j, "first", true);
  await j.tap("Back", { exact: true });
  await j.wait(2000);
  await snap(j, "first", true);
}

if (all || want.has("games")) {
  await j.go("/practice");
  await snap(j, "games", true);
  await j.page.getByRole("button", { name: /^Flash/ }).first().click().catch(() => {});
  await j.wait(2000);
  await snap(j, "games", true);
  await j.tap("Got it", { exact: true });
  await j.page.getByRole("button", { name: "Expert", exact: true }).first().click().catch(() => {});
  await j.wait(1000);
  await snap(j, "games", true);
  await j.page.getByRole("button", { name: /^Play Expert/ }).first().click().catch(() => {});
  await j.wait(3000);
  await snap(j, "games", true);
  await j.page.goBack();
  await j.wait(2000);
  await snap(j, "games", true);
}

for (const kind of ["arcade", "puzzle"] as const) {
  const phase = `daily-${kind}`;
  if (!(all || want.has(phase))) continue;
  await j.go(`/daily?kind=${kind}`);
  await snap(j, phase, true);
  const input = j.page.locator("#daily-name");
  const before = await input.inputValue().catch(() => "?");
  console.log(`    prefilled name "${before}" (${[...before].length})`);
  await input.fill("Sam").catch(() => {});
  await j.page.getByRole("button", { name: "Play", exact: true }).nth(1).click().catch(() => {});
  await j.wait(2000);
  const finished = async () => (await j.visible()).includes("Share") && !(await j.page.locator("[data-game-stage]").first().isVisible().catch(() => false));
  await autopilot(j, phase, ["I agree", "Ready", "Next", "Next round", "Continue", "See results", "See the results"], finished, kind === "arcade" ? 420_000 : 900_000);
  await j.wait(2000);
  await snap(j, phase, true);
  await j.page.context().grantPermissions(["clipboard-read", "clipboard-write"]).catch(() => {});
  const shared = await j.tap("Share", { exact: true });
  await j.wait(1500);
  await snap(j, phase, true);
  console.log("    share tapped", shared);
}

if (all || want.has("pages")) {
  for (const path of ["/", "/profile", "/customise", "/tournaments", "/more", "/settings", "/friends", "/challenges", "/badges", "/leaderboards", "/shop", "/rated", "/tiers", "/card"]) {
    await j.go(path);
    await j.wait(1500);
    await snap(j, "pages", true);
  }
}

writeJson("guest-session", log);
await closeBrowser();
