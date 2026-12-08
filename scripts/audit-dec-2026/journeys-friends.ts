/**
 * Journeys audit (Dec 2026), report only (section 9): two players (two browser profiles, two local accounts made by
 * journeys-account.ts) through friends: invite link, request by username, accept, decline, block, challenge, Invite
 * to room as far as the lobby. LOCAL harness only. Not a check.
 *   J_A=<storageState A> J_B=<storageState B> bun scripts/audit-dec-2026/journeys-friends.ts
 */
import { open, closeBrowser, PHONE, ORIGIN, type J } from "./journeys-lib";

const TERMS = "localStorage.setItem('duelz-terms:v1', JSON.stringify({agreedAt: new Date().toISOString(), version: 1}));";
const say = async (j: J, label: string, shot?: string) => {
  const text = (await j.visible()).replace(/\n/g, " / ").slice(0, 360);
  console.log(`[${label}] ${j.page.url().replace(ORIGIN, "")}\n    ${text}`);
  const a = await j.audit(label);
  for (const n of a.notes.filter((x) => !/AudioContext|vibrate/.test(x.text))) console.log("    !", n.kind, n.text);
  if (shot) await j.shot(shot);
};
const a = await open(PHONE, { storageState: process.env.J_A, init: TERMS });
const b = await open(PHONE, { storageState: process.env.J_B, init: TERMS });
await a.ctx.grantPermissions(["clipboard-read", "clipboard-write"]);

// 1. A makes an invite link; B opens it.
await a.go("/friends");
await say(a, "A friends", "s9-a-friends");
await a.tap("Add a friend", { exact: true });
await a.wait(1500);
await say(a, "A add a friend", "s9-a-add");
const linkText = await a.page.evaluate(() => {
  const el = Array.from(document.querySelectorAll("input, [data-invite-link], code, p, span")).find((e) => /\/friends\?invite=/.test((e as HTMLInputElement).value ?? e.textContent ?? ""));
  return el ? ((el as HTMLInputElement).value || el.textContent || "") : "";
});
let link = linkText.match(/https?:\/\/\S+invite=[\w%-]+/)?.[0] ?? "";
if (!link) {
  const copy = a.page.getByRole("button", { name: /copy|share/i }).first();
  if (await copy.isVisible().catch(() => false)) {
    await copy.click().catch(() => {});
    await a.wait(800);
    link = (await a.page.evaluate(() => navigator.clipboard.readText().catch(() => ""))) ?? "";
  }
}
console.log("invite link:", link || "(not found)");
if (link) {
  await b.go(new URL(link).pathname + new URL(link).search);
  await b.wait(2000);
  await say(b, "B opens A's invite link", "s9-b-invite");
  const add = b.page.getByRole("button", { name: /add|accept|friend/i }).first();
  if (await add.isVisible().catch(() => false)) {
    await add.click().catch(() => {});
    await b.wait(2500);
    await say(b, "B after the invite's button", "s9-b-invite-done");
  }
}
await a.go("/friends");
await a.wait(2000);
await say(a, "A friends after B used the link", "s9-a-after-link");

// 2. A challenges B (a friend) from B's row, if offered; B sees it.
const row = a.page.getByRole("button", { name: /Friend_fb/ }).first();
if (await row.isVisible().catch(() => false)) {
  await row.click().catch(() => {});
  await a.wait(2000);
  await say(a, "A opens B's profile", "s9-a-b-profile");
  for (const label of ["Challenge", "Invite to room"]) {
    const btn = a.page.getByRole("button", { name: new RegExp(label, "i") }).first();
    console.log(`  ${label} offered: ${await btn.isVisible().catch(() => false)}`);
  }
  const inv = a.page.getByRole("button", { name: /Invite to room/i }).first();
  if (await inv.isVisible().catch(() => false)) {
    await inv.click().catch(() => {});
    await a.wait(5000);
    await say(a, "A after Invite to room", "s9-a-invite-room");
    await b.go("/friends");
    await b.wait(3000);
    await say(b, "B friends after the room invite", "s9-b-after-room-invite");
    await b.go("/");
    await b.wait(3000);
    await say(b, "B home after the room invite", "s9-b-home-after-invite");
  }
  // 3. Remove, then a request by username, which B declines; then block.
  await a.go("/friends");
  await a.page.getByRole("button", { name: /Friend_fb/ }).first().click().catch(() => {});
  await a.wait(1500);
  await a.page.getByRole("button", { name: /Remove friend/ }).first().click().catch(() => {});
  await a.wait(1500);
  await a.page.getByRole("button", { name: /^Remove/ }).last().click().catch(() => {});
  await a.wait(2000);
  await say(a, "A after Remove friend", "s9-a-removed");
}
await a.go("/friends");
await a.tap("Add a friend", { exact: true });
await a.wait(1000);
await a.page.getByRole("button", { name: /Find by username/ }).first().click().catch(() => {});
await a.wait(800);
await a.page.locator("input").first().fill("Friend_fb").catch(() => {});
await a.page.keyboard.press("Enter").catch(() => {});
await a.wait(2500);
await say(a, "A searches Friend_fb", "s9-a-search");
await a.page.getByRole("button", { name: /add|request|send/i }).first().click().catch(() => {});
await a.wait(2500);
await say(a, "A sent a request", "s9-a-request");
await b.go("/friends");
await b.wait(2500);
await say(b, "B sees the request", "s9-b-request");
await b.page.getByRole("button", { name: /decline/i }).first().click().catch(() => console.log("  no decline button"));
await b.wait(2500);
await say(b, "B declined", "s9-b-declined");
await a.go("/friends");
await a.wait(2500);
await say(a, "A after the decline", "s9-a-after-decline");
await closeBrowser();
