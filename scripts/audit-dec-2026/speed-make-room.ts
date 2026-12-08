/**
 * Speed audit (Dec 2026), report only: makes one room on the LOCAL harness (never joulz.uk) through the app's own
 * Create a room, so a room link can be timed. Prints the room code.
 */
import { closeBrowser, newSession, ORIGIN, PHONE_M, sleep } from "./speed-lib";
const s = await newSession({ device: PHONE_M, init: "localStorage.setItem('duelz-terms:v1', JSON.stringify({agreedAt: Date.now(), version: 1}))" });
await s.page.goto(`${ORIGIN}/rooms`);
await s.page.getByLabel("Display name").fill("Host");
await s.page.getByRole("button", { name: "Create a room" }).click();
for (let i = 0; i < 40 && !/\/duel\//.test(s.page.url()); i++) {
  await sleep(500);
  const agree = s.page.getByRole("button", { name: /agree/i });
  if (await agree.isVisible().catch(() => false)) await agree.click();
}
console.log(s.page.url().match(/duel\/([A-Z0-9]+)/)?.[1] ?? `no room: ${s.page.url()}`);
await sleep(1000);
await s.ctx.storageState({ path: "/tmp/speed-host-state.json" });
// Keep the host's heartbeat going so the room is not disbanded as stale while the links are timed.
if (process.argv.includes("--hold")) for (;;) await sleep(10_000);
await closeBrowser();
