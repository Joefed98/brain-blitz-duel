/**
 * Journeys audit (Dec 2026), report only (section 3): becoming an account, on the LOCAL harness only (the GoTrue
 * stand-in's "emails" are read from the env's /__j/mail; nothing is sent anywhere). Not a check.
 *   bun scripts/audit-dec-2026/journeys-account.ts [part…]   parts: ways, signup, reloads, under13, taken, signin, delete
 */
import { execFileSync } from "node:child_process";
import { open, closeBrowser, PHONE, ORIGIN, RAW, writeJson, type J } from "./journeys-lib";

const want = new Set(process.argv.slice(2));
const all = want.size === 0;
const q = (sql: string) => execFileSync("/tmp/claude-0/s/324785093332/scratchpad/q.sh", [sql], { encoding: "utf8" }).trim();
const mail = async (to: string) => {
  const list = (await (await fetch(`${ORIGIN}/__j/mail`)).json()) as { to: string; token: string; template: string }[];
  return [...list].reverse().find((m) => m.to === to);
};
const TERMS = "localStorage.setItem('duelz-terms:v1', JSON.stringify({agreedAt: new Date().toISOString(), version: 1}))";
const out: Record<string, unknown> = {};
const RUN = String(Date.now() % 100000).padStart(5, "0");
const LONG_EMAIL = process.env.J_EMAIL ?? `long${RUN}@example.com`;
const LONG_NAME = process.env.J_NAME ?? `Abcdefghijk${RUN}`;
const say = async (j: J, label: string, shot?: string) => {
  const a = await j.audit(label);
  const screen = await j.page.locator("[data-account-screen]").first().getAttribute("data-account-screen").catch(() => null);
  const text = (await j.visible()).replace(/\n/g, " / ").slice(0, 420);
  console.log(`[${label}] ${a.url} screen=${screen}\n    ${text}`);
  for (const n of a.notes) console.log("    !", n.kind, n.text);
  for (const e of [...a.ellipsis, ...a.clipped.filter((c) => !/stars$|games$/.test(c))]) console.log("    CUT", e);
  if (shot) await j.shot(shot);
  out[label] = { url: a.url, screen, text };
};
const ready = (j: J, sel: string) => j.page.locator(sel).first().waitFor({ timeout: 30_000 }).catch(() => console.log(`    (no ${sel})`));

/** Email → username → birthday → inbox, stopping before the code. */
async function toInbox(j: J, email: string, username: string, dob = ["14", "3", "1998"]) {
  await ready(j, "#account-email");
  await j.page.fill("#account-email", email);
  await j.page.click("[data-account-send]");
  await ready(j, "#account-username");
  await j.page.fill("#account-username", username);
  await j.page.locator("[data-username-state='ok'], [data-username-state='refused']").first().waitFor({ timeout: 20_000 }).catch(() => {});
  const state = await j.page.locator("[data-username-state]").first().getAttribute("data-username-state").catch(() => null);
  if (state !== "ok") return state;
  await j.page.click("[data-account-username-continue]");
  await ready(j, "#dob-day");
  await j.page.selectOption("#dob-day", dob[0]);
  await j.page.selectOption("#dob-month", dob[1]);
  await j.page.selectOption("#dob-year", dob[2]);
  await j.page.click("[data-account-dob-continue]");
  await j.wait(2500);
  return "ok";
}

if (all || want.has("ways")) {
  // Each way into sign-up, as a fresh guest.
  for (const [label, path, tap] of [
    ["way-settings", "/settings", "Account"],
    ["way-friends-gate", "/friends", "Sign in"],
    ["way-profile", "/profile", null],
  ] as const) {
    const j = await open(PHONE, { init: TERMS });
    await j.go(path);
    await say(j, `${label}-0`, `s3-${label}-0`);
    if (tap) {
      const ok = await j.tap(tap);
      await j.wait(1500);
      await say(j, `${label}-1 (tap ${tap}: ${ok})`, `s3-${label}-1`);
    }
    await j.ctx.close();
  }
}

if (all || want.has("signup")) {
  // A guest plays one practice round (a best of 0), then signs up from the Friends gate with a 16-letter username.
  const j = await open(PHONE, { init: TERMS });
  await j.go("/practice?game=reaction");
  if (!process.env.J_SKIP_ROUND) {
    await j.wait(70_000);
    await j.page.locator("[data-reveal-screen]").first().waitFor({ timeout: 60_000 }).catch(() => {});
    await say(j, "signup-guest-reveal");
  }
  await j.go("/friends");
  await j.tap("Sign in");
  await j.wait(1200);
  await say(j, "signup-0 from gate", "s3-signup-0");
  // The gate opens sign-in; find the sign-up route on it.
  const create = j.page.getByRole("button", { name: /create|sign up|new account|use email/i }).first();
  if (await create.isVisible().catch(() => false)) await create.click();
  await j.page.click("[data-account-email]").catch(() => {});
  await j.wait(1000);
  await say(j, "signup-1 email", "s3-signup-1");
  const state = await toInbox(j, LONG_EMAIL, LONG_NAME);
  await say(j, `signup-2 inbox (username ${state})`, "s3-signup-2");
  await j.page.fill("#account-code", "000000").catch(() => {});
  await j.wait(3000);
  await say(j, "signup-3 wrong code", "s3-signup-3");
  if (!process.env.J_NO_RELOAD) {
    await j.page.reload();
    await j.wait(3000);
    await say(j, "signup-4 reload at inbox", "s3-signup-4");
    // Start again with the same address after the reload.
    await j.page.click("[data-account-email]").catch(() => {});
    const again = await toInbox(j, LONG_EMAIL, LONG_NAME);
    await say(j, `signup-4b same email again (${again})`, "s3-signup-4b");
  }
  const m = await mail(LONG_EMAIL);
  if (await j.page.locator("#account-code").isVisible().catch(() => false)) {
    await j.page.fill("#account-code", m?.token ?? "");
    await j.wait(4000);
    await say(j, "signup-5 right code", "s3-signup-5");
    await j.page.click("[data-account-done]").catch(() => {});
    await j.wait(2500);
    await say(j, "signup-6 done → lands", "s3-signup-6");
  }
  await j.go("/practice?page=reaction");
  await say(j, "signup-7 best kept?", "s3-signup-7");
  await j.go("/daily");
  await j.page.getByRole("button", { name: "Play", exact: true }).nth(1).click().catch(() => {});
  await j.wait(5000);
  await say(j, "signup-8 daily with a 16-letter username", "s3-signup-8");
  await j.ctx.storageState({ path: `${RAW}/account-long.json` });
  console.log("profile:", q(`select username, player_number from public.profiles where username='${LONG_NAME}'`));
  await j.ctx.close();
}

if (all || want.has("reloads")) {
  // Reload at each step and browser Back halfway.
  for (const step of ["email", "username", "birthday"] as const) {
    const j = await open(PHONE, { init: TERMS });
    await j.go("/account?start=email&from=/");
    await ready(j, "#account-email");
    await j.page.fill("#account-email", `r-${step}@example.com`);
    if (step !== "email") {
      await j.page.click("[data-account-send]");
      await ready(j, "#account-username");
      if (step === "birthday") {
        await j.page.fill("#account-username", `Rel_${step}`);
        await j.page.locator("[data-username-state='ok']").waitFor({ timeout: 20_000 }).catch(() => {});
        await j.page.click("[data-account-username-continue]");
        await ready(j, "#dob-day");
      }
    }
    await j.page.reload();
    await j.wait(3000);
    await say(j, `reload at ${step}`, `s3-reload-${step}`);
    await j.ctx.close();
  }
  const j = await open(PHONE, { init: TERMS });
  await j.go("/");
  await j.go("/account?start=email&from=/");
  await ready(j, "#account-email");
  await j.page.fill("#account-email", "back@example.com");
  await j.page.click("[data-account-send]");
  await ready(j, "#account-username");
  await j.page.goBack();
  await j.wait(2500);
  await say(j, "browser back at username", "s3-back-username");
  const appBack = j.page.getByRole("button", { name: /^back/i }).first();
  await j.go("/account?start=email&from=/");
  await ready(j, "#account-email");
  await j.page.fill("#account-email", "back2@example.com");
  await j.page.click("[data-account-send]");
  await ready(j, "#account-username");
  if (await appBack.isVisible().catch(() => false)) await appBack.click();
  await j.wait(2000);
  await say(j, "app back at username", "s3-appback-username");
  await j.ctx.close();
}

if (all || want.has("under13")) {
  const j = await open(PHONE, { init: TERMS });
  await j.go("/account?start=email&from=/");
  const state = await toInbox(j, "kid@example.com", "Kiddo_9", ["1", "1", "2018"]);
  await say(j, `under13 (${state})`, "s3-under13");
  await j.ctx.close();
}

if (all || want.has("taken")) {
  const j = await open(PHONE, { init: TERMS });
  await j.go("/account?start=email&from=/");
  const state = await toInbox(j, "taken@example.com", process.env.J_TAKEN ?? "abcdefghijk00000");
  await say(j, `taken username (${state})`, "s3-taken");
  await j.ctx.close();
}

if (all || want.has("signin")) {
  // Sign out on the long account; sign in on a fresh browser; and on a browser holding guest progress.
  const a = await open(PHONE, { storageState: `${RAW}/account-long.json`, init: TERMS });
  await a.go("/settings");
  await a.tap("Account");
  await a.wait(1500);
  await say(a, "signin-0 settings account", "s3-signin-0");
  const out1 = await a.tap("Sign out", { exact: true });
  await a.wait(1500);
  await say(a, `signin-1 after Sign out (${out1})`, "s3-signin-1");
  const confirm = await a.tap(/sign out/i);
  await a.wait(2500);
  await say(a, `signin-2 after confirm (${confirm})`, "s3-signin-2");
  await a.ctx.close();

  for (const withGuest of [false, true]) {
    const j = await open(PHONE, { init: TERMS });
    if (withGuest) {
      await j.go("/practice?game=reaction");
      await j.wait(70_000);
      await j.page.locator("[data-reveal-screen]").first().waitFor({ timeout: 60_000 }).catch(() => {});
    }
    await j.go("/account?from=/profile");
    await j.page.click("[data-account-email]").catch(() => {});
    await ready(j, "#account-email");
    await j.page.fill("#account-email", process.env.J_EMAIL ?? LONG_EMAIL);
    await j.page.click("[data-account-send]");
    await j.wait(3000);
    await say(j, `signin-${withGuest ? "guest" : "fresh"}-a`, `s3-signin-${withGuest ? "guest" : "fresh"}-a`);
    await j.page.click("[data-account-warn-continue]").catch(() => {});
    await ready(j, "#account-code");
    const m = await mail(LONG_EMAIL);
    await j.page.fill("#account-code", m?.token ?? "");
    await j.wait(4000);
    await say(j, `signin-${withGuest ? "guest" : "fresh"}-b`, `s3-signin-${withGuest ? "guest" : "fresh"}-b`);
    await j.page.click("[data-account-done]").catch(() => {});
    await j.go("/practice?page=reaction");
    await say(j, `signin-${withGuest ? "guest" : "fresh"}-c best`, `s3-signin-${withGuest ? "guest" : "fresh"}-c`);
    if (withGuest) await j.ctx.storageState({ path: `${RAW}/account-long.json` });
    await j.ctx.close();
  }
}

if (all || want.has("delete")) {
  const j = await open(PHONE, { storageState: `${RAW}/account-long.json`, init: TERMS });
  await j.go("/settings");
  await j.tap("Account");
  await j.wait(1500);
  const del = await j.tap(/delete/i);
  await j.wait(1500);
  await say(j, `delete-0 (${del})`, "s3-delete-0");
  const del2 = await j.tap(/delete/i);
  await j.wait(3000);
  await say(j, `delete-1 (${del2})`, "s3-delete-1");
  console.log("deletion_requested_at:", q(`select deletion_requested_at from public.profiles where username='${LONG_NAME}'`));
  await j.go("/");
  await say(j, "delete-2 home after", "s3-delete-2");
  await j.ctx.close();
}

writeJson("account", out);
await closeBrowser();
