/** Journeys audit (Dec 2026), report only: Settings → Delete account on the LOCAL harness. Not a check. */
import { open, closeBrowser, PHONE, RAW } from "./journeys-lib";
const j = await open(PHONE, { storageState: `${RAW}/account-long.json` });
await j.go("/settings");
for (const step of ["[data-account-delete]", "text=Continue", "role=button[name='Delete account']"]) {
  await j.page.locator(step).last().click({ timeout: 5000 }).catch((e) => console.log("miss", step));
  await j.wait(2500);
  console.log(step, "→", j.page.url(), (await j.visible()).replace(/\n/g, " / ").slice(0, 300));
  await j.shot(`s3-delete-${step.replace(/[^a-z]/gi, "").slice(0, 12)}`);
}
await j.ctx.storageState({ path: `${RAW}/account-deleting.json` });
await j.go("/account");
console.log("account page →", (await j.visible()).replace(/\n/g, " / ").slice(0, 300));
await closeBrowser();
