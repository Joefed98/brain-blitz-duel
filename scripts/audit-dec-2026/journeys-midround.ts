/**
 * Journeys audit (Dec 2026), report only (section 4, second half): reload and Back in the middle of a round, at its
 * reveal and at its result, in practice, a Daily and a one-game challenge, on the LOCAL harness. Not a check.
 *   bun scripts/audit-dec-2026/journeys-midround.ts [practice|daily|challenge]…
 */
import { execFileSync } from "node:child_process";
import { open, closeBrowser, PHONE, type J } from "./journeys-lib";

const want = new Set(process.argv.slice(2));
const all = want.size === 0;
const q = (sql: string) => execFileSync("/tmp/claude-0/s/324785093332/scratchpad/q.sh", [sql], { encoding: "utf8" }).trim();
const TERMS = "localStorage.setItem('duelz-terms:v1', JSON.stringify({agreedAt: new Date().toISOString(), version: 1})); localStorage.setItem('duelz-name', 'Sam');";
const stage = (j: J) => j.page.locator("[data-game-stage]").first().isVisible().catch(() => false);
const reveal = (j: J) => j.page.locator("[data-reveal-screen]").first().isVisible().catch(() => false);
const until = async (j: J, f: () => Promise<boolean>, ms: number) => {
  const end = Date.now() + ms;
  while (Date.now() < end) {
    if (await f()) return true;
    for (const n of ["Ready", "I agree", "Next"]) {
      const b = j.page.getByRole("button", { name: n, exact: true }).first();
      if (await b.isVisible().catch(() => false)) await b.click().catch(() => {});
    }
    await j.wait(1000);
  }
  return false;
};
const say = async (j: J, label: string, shot?: string) => {
  const text = (await j.visible()).replace(/\n/g, " / ").slice(0, 300);
  const a = await j.audit(label);
  console.log(`[${label}] ${a.url} stage=${await stage(j)} reveal=${await reveal(j)}\n    ${text}`);
  for (const n of a.notes.filter((x) => !/AudioContext|vibrate/.test(x.text))) console.log("    !", n.kind, n.text);
  if (shot) await j.shot(shot);
};

if (all || want.has("practice")) {
  // F19: Back during a round. Then reload mid-round, at the reveal.
  const j = await open(PHONE, { init: TERMS });
  await j.go("/practice");
  await j.page.getByRole("button", { name: /^Gridlock/ }).first().click().catch(() => {});
  await j.wait(1500);
  await j.page.getByRole("button", { name: /^Play Normal/ }).first().click().catch(() => {});
  await until(j, () => stage(j), 30_000);
  await j.wait(2000);
  await say(j, "practice in round");
  await j.page.goBack();
  await j.wait(2500);
  await say(j, "practice after browser Back mid-round", "s4-practice-back-midround");
  await j.page.goBack();
  await j.wait(2500);
  await say(j, "practice after a second browser Back", "s4-practice-back2-midround");
  await j.ctx.close();

  const k = await open(PHONE, { init: TERMS });
  await k.go("/practice?page=unblock");
  await k.page.getByRole("button", { name: /^Play Normal/ }).first().click().catch(() => {});
  await until(k, () => stage(k), 30_000);
  await k.wait(3000);
  await k.page.reload();
  await k.wait(4000);
  await say(k, "practice reload mid-round", "s4-practice-reload-midround");
  await k.page.getByRole("button", { name: /^Play Normal/ }).first().click().catch(() => {});
  await until(k, () => reveal(k), 150_000);
  await say(k, "practice reveal");
  await k.page.reload();
  await k.wait(4000);
  await say(k, "practice reload at reveal", "s4-practice-reload-reveal");
  await k.ctx.close();
}

if (all || want.has("daily")) {
  const j = await open(PHONE, { init: TERMS });
  await j.go("/daily?kind=arcade");
  await j.page.locator("#daily-name").fill("Sam").catch(() => {});
  await j.page.getByRole("button", { name: "Play", exact: true }).nth(1).click().catch(() => {});
  await until(j, () => stage(j), 40_000);
  await j.wait(5000);
  await say(j, "daily in round 1");
  await j.page.reload();
  await j.wait(5000);
  await say(j, "daily reload mid-round 1", "s4-daily-reload-midround");
  await j.tap("Continue", { exact: true });
  await j.wait(3000);
  await say(j, "daily Continue after reload", "s4-daily-continue");
  await until(j, () => reveal(j), 150_000);
  await say(j, "daily reveal 1");
  await j.page.reload();
  await j.wait(5000);
  await say(j, "daily reload at reveal 1", "s4-daily-reload-reveal");
  await j.page.goBack();
  await j.wait(3000);
  await say(j, "daily browser Back", "s4-daily-back");
  await j.page.goForward().catch(() => {});
  await j.wait(4000);
  await say(j, "daily forward again", "s4-daily-forward");
  await j.ctx.close();
}

if (all || want.has("challenge")) {
  // A one-game challenge (/c/CODE) made from a practice reveal, then played by a second guest with a reload.
  const a = await open(PHONE, { init: TERMS });
  await a.go("/practice?page=reaction");
  await a.page.getByRole("button", { name: /^Play Normal/ }).first().click().catch(() => {});
  await until(a, () => reveal(a), 150_000);
  await a.tap("Challenge a friend");
  await a.wait(4000);
  await say(a, "challenge made", "s4-challenge-made");
  const code = q("select code from public.challenges order by created_at desc limit 1");
  console.log("challenge code", code);
  const b = await open(PHONE, { init: TERMS });
  await b.go(`/c/${code}`);
  await say(b, "challenge link", "s4-challenge-link");
  await b.page.getByRole("button", { name: /^Play / }).first().click().catch(() => {});
  await until(b, () => stage(b), 40_000);
  await b.wait(5000);
  await b.page.reload();
  await b.wait(5000);
  await say(b, "challenge reload mid-round", "s4-challenge-reload-midround");
  await until(b, () => reveal(b), 150_000);
  await b.wait(3000);
  await say(b, "challenge result", "s4-challenge-result");
  await b.page.reload();
  await b.wait(5000);
  await say(b, "challenge reload at result", "s4-challenge-reload-result");
  // The same device opens the link again.
  await b.go(`/c/${code}`);
  await say(b, "challenge link again, same device", "s4-challenge-again");
}
await closeBrowser();
