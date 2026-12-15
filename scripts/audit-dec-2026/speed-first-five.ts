/**
 * Speed audit (Dec 2026), report only: a stranger's first five minutes, timed step by step. Fresh browser, opens
 * Home, taps the hero's gold button, then whatever single button leads on (Play, Ready), until a game is live; plays
 * it out with no input to the reveal. Screenshots each step (--shots=<dir>).
 *   bun scripts/audit-dec-2026/speed-first-five.ts [--cpu=4] [--net=fast|3g] [--runs=5] [--shots=<dir>]
 */
import { closeBrowser, newSession, ORIGIN, PHONE_M, sleep, speedState, settledAt, type Net } from "./speed-lib";

const arg = (n: string) => process.argv.find((a) => a.startsWith(`--${n}=`))?.slice(n.length + 3);
const cpu = Number(arg("cpu") ?? 4);
const net = (arg("net") ?? "fast") as Net;
const runs = Number(arg("runs") ?? 5);
const shots = arg("shots");
const all: Record<string, number | string>[] = [];
for (let r = 0; r < runs; r++) {
  const s = await newSession({ device: PHONE_M, cpu, net });
  const t: Record<string, number | string> = {};
  const now = () => s.page.evaluate(() => performance.now());
  const shot = async (name: string) => { if (shots && r === 0) await s.page.screenshot({ path: `${shots}/${name}.png` }); };
  try {
    await s.page.goto(`${ORIGIN}/`, { waitUntil: "commit" });
    // Home usable: hydrated.
    for (let i = 0; i < 400; i++) { const st = await speedState(s.page).catch(() => null); if (st?.hydratedAt) { t.homeUsable = st.hydratedAt; t.homePaint = Math.round(st.fcp ?? 0); break; } await sleep(50); }
    await sleep(300);
    const st0 = await speedState(s.page);
    t.homeSettled = settledAt(st0.muts, 0, 800) ?? 0;
    await shot("1-home");
    const hero = s.page.locator("[data-home] button, main button").filter({ hasText: /^(Play|Start|Try|Let)/i }).first();
    t.heroLabel = (await hero.textContent())?.trim() ?? "";
    const tap1 = await now();
    await hero.click();
    let steps = 1;
    let stage: number | null = null;
    let lastTap = tap1;
    for (let i = 0; i < 1200 && stage == null; i++) {
      const st = await s.page.evaluate(() => ({ now: performance.now(), stage: !!document.querySelector("[data-game-stage]"), cd: !!document.querySelector(".intro-countdown-number"), url: location.pathname + location.search }));
      if (st.cd && t.countdown == null) { t.countdown = Math.round(st.now - tap1); await shot("3-countdown"); }
      if (st.stage) { stage = st.now; break; }
      // A single obvious button to go on (Play on a game page, Ready on an intro).
      const next = s.page.locator("button[data-game-page-play], button:has-text('Ready')").first();
      if (await next.isVisible().catch(() => false) && await next.isEnabled().catch(() => false) && st.now - lastTap > 400) {
        if (t[`step${steps}`] == null) { t[`step${steps}`] = `${st.url} at ${Math.round(st.now - tap1)}`; await shot(`2-step${steps}`); }
        lastTap = await now();
        await next.click().catch(() => {});
        steps++;
      }
      await sleep(50);
    }
    t.taps = steps;
    t.toLive = stage ? Math.round(stage - tap1) : -1;
    t.game = await s.page.evaluate(() => new URLSearchParams(location.search).get("page") ?? new URLSearchParams(location.search).get("game") ?? location.pathname);
    await sleep(800);
    await shot("4-live");
    // Play out with no input to the reveal (cap 140 s).
    const reveal = s.page.locator("[data-reveal-screen], [data-practice-reveal-actions]").first();
    const liveAt = await now();
    try { await reveal.waitFor({ timeout: 140_000 }); t.toReveal = Math.round((await now()) - liveAt); } catch { t.toReveal = -1; }
    await sleep(2500);
    await shot("5-reveal");
  } catch (e) {
    t.error = (e as Error).message.slice(0, 120);
  } finally {
    await s.ctx.close();
  }
  all.push(t);
  console.log(JSON.stringify(t));
}
await closeBrowser();
