/** Journeys audit (Dec 2026), report only (section 9, part 2): accept, the friend's profile, Invite to room, a
 *  challenge, block. LOCAL harness, the two accounts of journeys-friends.ts. Not a check. */
import { open, closeBrowser, PHONE, ORIGIN, type J } from "./journeys-lib";
const TERMS = "localStorage.setItem('duelz-terms:v1', JSON.stringify({agreedAt: new Date().toISOString(), version: 1}));";
const say = async (j: J, label: string, shot?: string) => {
  const a = await j.audit(label);
  console.log(`[${label}] ${j.page.url().replace(ORIGIN, "")}\n    ${(await j.visible()).replace(/\n/g, " / ").slice(0, 360)}\n    buttons: ${a.buttons.slice(0, 14).join(" | ")}`);
  for (const n of a.notes.filter((x) => !/AudioContext|vibrate/.test(x.text))) console.log("    !", n.kind, n.text);
  if (shot) await j.shot(shot);
};
const a = await open(PHONE, { storageState: process.env.J_A, init: TERMS });
const b = await open(PHONE, { storageState: process.env.J_B, init: TERMS });
await a.go("/friends");
await a.tap("Accept", { exact: true });
await a.wait(2500);
await say(a, "A accepted", "s9-a-accepted");
await b.go("/friends");
await b.wait(2000);
await say(b, "B friends", "s9-b-friends");
await a.page.getByRole("button", { name: /Friend_fb/ }).first().click().catch(() => {});
await a.wait(2500);
await say(a, "A opens B", "s9-a-b-profile2");
const invite = a.page.getByRole("button", { name: /invite/i }).first();
if (await invite.isVisible().catch(() => false)) {
  await invite.click();
  await a.wait(6000);
  await say(a, "A after Invite to room", "s9-a-invite-room");
  for (const p of ["/", "/friends", "/profile"]) {
    await b.go(p);
    await b.wait(3000);
    await say(b, `B ${p} after the room invite`, `s9-b-after-invite${p.replace(/\//g, "-")}`);
  }
}
await a.go("/friends");
await a.page.getByRole("button", { name: /Friend_fb/ }).first().click().catch(() => {});
await a.wait(2000);
const challenge = a.page.getByRole("button", { name: /challenge/i }).first();
if (await challenge.isVisible().catch(() => false)) {
  await challenge.click();
  await a.wait(4000);
  await say(a, "A after Challenge", "s9-a-challenge");
}
await a.go("/friends");
await a.page.getByRole("button", { name: /Friend_fb/ }).first().click().catch(() => {});
await a.wait(2000);
const more = a.page.getByRole("button", { name: /block|more|report/i }).first();
if (await more.isVisible().catch(() => false)) { await more.click(); await a.wait(1500); await say(a, "A block/more", "s9-a-block-menu"); }
const block = a.page.getByRole("button", { name: /^block/i }).last();
if (await block.isVisible().catch(() => false)) { await block.click(); await a.wait(2500); await say(a, "A blocked B", "s9-a-blocked"); }
await b.go("/friends");
await b.wait(2500);
await say(b, "B after being blocked", "s9-b-blocked");
await closeBrowser();
