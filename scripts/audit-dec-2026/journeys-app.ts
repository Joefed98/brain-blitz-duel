/**
 * Journeys audit (Dec 2026), report only (section 8): the installed iPhone app as far as emulation goes (414×848
 * laid out, 48/34 px insets, navigator.standalone and display-mode standalone from the first paint), on the LOCAL
 * build. First launch frames, Home, a game, and coming back with the session gone. Not a check.
 */
import { open, closeBrowser, ORIGIN, type Device } from "./journeys-lib";
import { DEVICE_INIT, IPHONE11_APP, emulateDevice } from "../device-emulation";

const APP: Device = { w: 414, h: 848, dpr: 2, mobile: true, name: "app" };
const INIT = `${DEVICE_INIT}; window.__device = { standalone: true, w: 414, h: 896 };`;
const j = await open(APP, { init: INIT });
const cdp = await j.ctx.newCDPSession(j.page);
await cdp.send("Emulation.setSafeAreaInsetsOverride" as never, { insets: { top: 48, bottom: 34, left: 0, right: 0 } } as never).catch(() => {});
await cdp.send("Emulation.setEmulatedMedia" as never, { features: [{ name: "display-mode", value: "standalone" }] } as never).catch(() => {});
void j.page.goto(`${ORIGIN}/`).catch(() => {});
for (const t of [150, 400, 900, 2000, 4000]) {
  await j.wait(t === 150 ? 150 : t - [150, 400, 900, 2000, 4000][[150, 400, 900, 2000, 4000].indexOf(t) - 1]);
  const splash = await j.page.locator("[data-launch-splash]").count().catch(() => -1);
  const txt = (await j.page.evaluate(() => document.body?.innerText ?? "").catch(() => "")).replace(/\n/g, " / ").slice(0, 160);
  console.log(`launch +${t}ms splash=${splash} :: ${txt}`);
  await j.shot(`s8-launch-${t}ms`);
}
await emulateDevice(j.page, IPHONE11_APP);
const hint = await j.page.getByText("Add to Home Screen").count();
console.log("add-to-home hint inside the app:", hint);
await j.tap("Play", { exact: true });
await j.wait(6000);
await j.shot("s8-app-first-game");
// The session gone (as after iOS clears an app's storage, or a refresh token that expired): what does the player see?
const keys = await j.page.evaluate(() => Object.keys(localStorage).filter((k) => /auth|sb-|supabase/i.test(k)));
console.log("auth keys:", keys);
await j.page.evaluate((ks) => ks.forEach((k) => localStorage.removeItem(k)), keys);
await j.page.goto(`${ORIGIN}/profile`).catch(() => {});
await j.wait(4000);
console.log("after session gone:", (await j.visible()).replace(/\n/g, " / ").slice(0, 300));
await j.shot("s8-app-session-gone");
for (const n of j.notes.filter((x) => !/AudioContext|vibrate/.test(x.text))) console.log("!", n.kind, n.text);
await closeBrowser();
