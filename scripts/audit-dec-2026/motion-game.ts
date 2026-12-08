/**
 * Motion audit (Dec 2026), section 5 (into a game and out), report only. Needs motion-env.ts running.
 * For each game: its page → Play → 3-2-1 → GO → first frame (recorded); then the round runs out untouched while a
 * rolling buffer keeps the last seconds; the buzzer → the reveal's whole sequence (recorded); then Play again and Back.
 *   bun scripts/audit-dec-2026/motion-game.ts [games…] [--cpu=4] [--reduced] [--battery]
 */
import { animSummary, filmstrip, open, ORIGIN, pixelTimeline, settle, writeJson, type Frame, type Opened } from "./motion-lib";

const arg = (k: string, d?: string) => process.argv.find((a) => a.startsWith(`--${k}=`))?.split("=")[1] ?? d;
const cpu = Number(arg("cpu", "1"));
const flags = { reduced: process.argv.includes("--reduced"), battery: process.argv.includes("--battery") };
const games = process.argv.slice(2).filter((a) => !a.startsWith("--"));
const GAMES = games.length ? games : ["reaction", "unblock", "sudoku", "snake", "matchup", "skyline"];
const tag = `${cpu}x${flags.reduced ? "-reduced" : ""}${flags.battery ? "-battery" : ""}`;

class Rolling {
  frames: Frame[] = [];
  keep = Infinity;
  private h = (e: { data: string; metadata: { timestamp?: number }; sessionId: number }) => {
    const t = (e.metadata.timestamp ?? Date.now() / 1000) * 1000;
    this.frames.push({ t, data: Buffer.from(e.data, "base64") });
    if (this.keep !== Infinity) while (this.frames.length && this.frames[0].t < t - this.keep) this.frames.shift();
    this.o.cdp.send("Page.screencastFrameAck", { sessionId: e.sessionId }).catch(() => {});
  };
  constructor(private o: Opened) {}
  async start() {
    await this.o.cdp.send("Page.stopScreencast").catch(() => {});
    this.o.cdp.on("Page.screencastFrame", this.h);
    await this.o.cdp.send("Page.startScreencast", { format: "jpeg", quality: 75, maxWidth: 780, maxHeight: 1688, everyNthFrame: 1 });
  }
  async stop() {
    await this.o.cdp.send("Page.stopScreencast").catch(() => {});
    this.o.cdp.off("Page.screencastFrame", this.h);
  }
  since(epoch: number): Frame[] {
    return this.frames.map((f) => ({ t: f.t - epoch, data: f.data }));
  }
}

async function anims(o: Opened, on: boolean) {
  return o.page.evaluate((on) => {
    const ml = (window as any).__ml;
    if (on) {
      ml.frames = [];
      ml.anims = new Map();
      ml.shifts = [];
      ml.t0 = performance.now();
      ml.on = true;
      return null;
    }
    ml.on = false;
    return Array.from(ml.anims.values()).filter(Boolean);
  }, on);
}

const o = await open({ cpu, ...flags });
const out: unknown[] = [];
for (const g of GAMES) {
  const res: Record<string, unknown> = { game: g, tag };
  try {
    await o.page.goto(ORIGIN + `/practice?page=${g}`);
    await settle(o.page, 2000);
    const roll = new Rolling(o);
    await roll.start();
    await anims(o, true);
    const t0 = Date.now();
    await o.page.locator('[data-game-page] button[data-variant="gold"]').first().click();
    // Start: until the stage is live and 2 s more.
    const marks: Record<string, number> = {};
    const deadline = Date.now() + (cpu > 1 ? 30000 : 15000);
    while (Date.now() < deadline) {
      const st = await o.page.evaluate(() => ({
        intro: !!document.querySelector(".round-instructions, [data-intro-header]"),
        countdown: (document.querySelector(".intro-countdown-number")?.textContent ?? "").trim(),
        stage: !!document.querySelector("[data-game-stage], [data-game-arena]"),
        timer: !!document.querySelector('[role="timer"]'),
      }));
      const now = Date.now() - t0;
      if (st.intro && marks.intro === undefined) marks.intro = now;
      if (st.countdown && marks[`count ${st.countdown}`] === undefined) marks[`count ${st.countdown}`] = now;
      if (st.stage && st.timer && marks.stage === undefined) marks.stage = now;
      if (marks.stage !== undefined && now > marks.stage + 2000) break;
      await o.page.waitForTimeout(40);
    }
    res.startMarks = marks;
    res.startAnims = animSummary((await anims(o, false)) as never).slice(0, 30);
    const startFrames = roll.since(t0);
    const px = await pixelTimeline(startFrames);
    res.start = { firstChange: px.firstChange, worstGap: px.worstGap, flashes: px.flashes.slice(0, 5) };
    const stageAt = marks.stage ?? 4000;
    await filmstrip(`.shots/motion/game/${tag}-${g}-start.webp`, `${g}: Play → 3-2-1 → GO → playing (${tag})`, startFrames,
      [-30, 120, 400, Math.round(stageAt * 0.3), Math.round(stageAt * 0.55), Math.round(stageAt * 0.8), stageAt - 150, stageAt + 100, stageAt + 600].sort((a, b) => a - b), { width: 130 });
    // Run out: keep 3 s of frames until the reveal appears.
    roll.keep = 3000;
    roll.frames = [];
    const endDeadline = Date.now() + 200000;
    let revealAt = 0;
    while (Date.now() < endDeadline) {
      const r = await o.page.evaluate(() => !!document.querySelector("[data-reveal-screen]"));
      if (r) {
        revealAt = Date.now();
        break;
      }
      await o.page.waitForTimeout(100);
    }
    roll.keep = Infinity;
    await anims(o, true);
    await o.page.waitForTimeout(cpu > 1 ? 9000 : 6000);
    const revealAnims = (await anims(o, false)) as never;
    res.revealAnims = animSummary(revealAnims).slice(0, 40);
    const endFrames = roll.since(revealAt);
    const pe = await pixelTimeline(endFrames.map((f) => f));
    res.end = { revealSeenAt: revealAt ? 0 : null, lastChange: pe.lastChange, worstGap: pe.worstGap, flashes: pe.flashes.slice(0, 5) };
    await filmstrip(`.shots/motion/game/${tag}-${g}-end.webp`, `${g}: last seconds → buzzer → reveal (${tag}; 0 = reveal in the page)`, endFrames,
      [-2500, -1200, -400, -100, 100, 400, 800, 1300, 2000, 3500], { width: 120 });
    // The reveal's state now.
    res.revealState = await o.page.evaluate(() => ({
      score: document.querySelector("[data-reveal-score]")?.textContent?.trim().slice(0, 20),
      buttons: Array.from(document.querySelectorAll("[data-reveal-screen] button")).map((b) => (b.textContent ?? "").trim().slice(0, 20)).filter(Boolean).slice(0, 8),
    }));
    // Play again.
    roll.frames = [];
    const ta = Date.now();
    const again = o.page.locator('[data-reveal-screen] button:has-text("Play again")').first();
    if (await again.isVisible().catch(() => false)) {
      await again.click();
      await o.page.waitForTimeout(cpu > 1 ? 8000 : 5000);
      const af = roll.since(ta);
      const pa = await pixelTimeline(af);
      res.playAgain = { firstChange: pa.firstChange, worstGap: pa.worstGap, flashes: pa.flashes.slice(0, 5) };
      await filmstrip(`.shots/motion/game/${tag}-${g}-again.webp`, `${g}: Play again (${tag})`, af, [-30, 100, 250, 500, 900, 1500, 2500, 3500, 4500], { width: 120 });
    }
    await roll.stop();
  } catch (e) {
    res.error = String(e).slice(0, 300);
  }
  console.log(JSON.stringify(res));
  out.push(res);
}
writeJson(`.shots/motion/game-${tag}.json`, out);
await o.close();
