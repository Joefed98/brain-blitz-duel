/** Journeys audit (Dec 2026), report only: the Daily's start with the prefilled guest name, then with a short one,
 *  on the LOCAL harness. Not a check. */
import { open, closeBrowser, PHONE } from "./journeys-lib";
const TERMS = "localStorage.setItem('duelz-terms:v1', JSON.stringify({agreedAt: new Date().toISOString(), version: 1}))";
for (const name of [null, "Sam"]) {
  const j = await open(PHONE, { init: TERMS });
  await j.go("/daily");
  const input = j.page.locator("#daily-name");
  if (name) await input.fill(name);
  const value = await input.inputValue().catch(() => "?");
  await j.page.getByRole("button", { name: "Play", exact: true }).nth(1).click();
  await j.wait(5000);
  const text = (await j.visible()).replace(/\n/g, " / ").slice(0, 300);
  console.log(`name "${value}" (${[...value].length} chars): ${text}`);
  await j.shot(name ? "b-daily-shortname" : "b-daily-longname");
  await j.ctx.close();
}
await closeBrowser();
