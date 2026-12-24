/**
 * Motion audit (Dec 2026), section 1 (page transitions), report only. Needs motion-env.ts running.
 *   bun scripts/audit-dec-2026/motion-pages.ts [--cpu=4] [--w=390 --h=844] [--reduced] [--battery] [--tag=x] [--strips]
 * Writes .shots/motion/pages-<tag>.json (and filmstrips with --strips).
 */
import { animSummary, filmstrip, open, ORIGIN, pixelTimeline, Recorder, settle, SHOTS, writeJson, type Opened } from "./motion-lib";

const arg = (k: string, d?: string) => process.argv.find((a) => a.startsWith(`--${k}=`))?.split("=")[1] ?? d;
const flag = (k: string) => process.argv.includes(`--${k}`);
const cpu = Number(arg("cpu", "1"));
const w = Number(arg("w", "390"));
const h = Number(arg("h", "844"));
const tag = arg("tag", `${w}x${h}-${cpu}x${flag("reduced") ? "-reduced" : ""}${flag("battery") ? "-battery" : ""}`);
const strips = flag("strips");
const only = arg("only");

type Step = { name: string; from: string; prep?: (o: Opened) => Promise<void>; act: (o: Opened) => Promise<void>; wait?: number };

const tab = (label: string) => async (o: Opened) => {
  await o.page.locator(`nav a:has-text("${label}"), aside a:has-text("${label}")`).first().click();
};
const click = (sel: string) => async (o: Opened) => {
  await o.page.locator(sel).first().click();
};
const back = async (o: Opened) => {
  const b = o.page.locator('[data-game-page-back], button[aria-label="Back"], button[aria-label^="Back to"]').first();
  if (await b.isVisible().catch(() => false)) await b.click();
  else await o.page.goBack();
};
const historyBack = async (o: Opened) => {
  await o.page.goBack({ waitUntil: "commit" });
};

const STEPS: Step[] = [
  { name: "tab Home → Games", from: "/", act: tab("Games") },
  { name: "tab Games → Compete", from: "/practice", act: tab("Compete") },
  { name: "tab Compete → You", from: "/tournaments", act: tab("You") },
  { name: "tab You → Home", from: "/profile", act: tab("Home") },
  { name: "tab Games → Home", from: "/practice", act: tab("Home") },
  { name: "avatar → You", from: "/", act: click('a[aria-label="Your profile"]') },
  { name: "Games: tile → game page", from: "/practice", act: click('[data-practice-game="reaction"]') },
  {
    name: "Games: game page → Back (app button)",
    from: "/practice",
    prep: async (o) => {
      await o.page.locator('[data-practice-game="reaction"]').first().click();
      await o.page.waitForTimeout(1500);
    },
    act: back,
  },
  {
    name: "Games: game page → browser Back",
    from: "/practice",
    prep: async (o) => {
      await o.page.locator('[data-practice-game="reaction"]').first().click();
      await o.page.waitForTimeout(1500);
    },
    act: historyBack,
  },
  {
    name: "Games scrolled 1200 px: tile → page → Back (scroll kept?)",
    from: "/practice",
    prep: async (o) => {
      await o.page.mouse.wheel(0, 1200);
      await o.page.waitForTimeout(600);
      const tile = o.page.locator("[data-practice-game]").filter({ has: o.page.locator(":visible") });
      const ids = await o.page.$$eval("[data-practice-game]", (els) =>
        els.filter((e) => { const r = e.getBoundingClientRect(); return r.top > 120 && r.bottom < innerHeight - 120; }).map((e) => e.getAttribute("data-practice-game")),
      );
      await o.page.locator(`[data-practice-game="${ids[0]}"]`).first().click();
      void tile;
      await o.page.waitForTimeout(1500);
    },
    act: back,
  },
  {
    name: "Games scrolled 1200 px: tile → page → browser Back",
    from: "/practice",
    prep: async (o) => {
      await o.page.mouse.wheel(0, 1200);
      await o.page.waitForTimeout(600);
      const ids = await o.page.$$eval("[data-practice-game]", (els) =>
        els.filter((e) => { const r = e.getBoundingClientRect(); return r.top > 120 && r.bottom < innerHeight - 120; }).map((e) => e.getAttribute("data-practice-game")),
      );
      await o.page.locator(`[data-practice-game="${ids[0]}"]`).first().click();
      await o.page.waitForTimeout(1500);
    },
    act: historyBack,
  },
  { name: "Games: game of the week card → page", from: "/practice", act: click('button:has-text("game of the week"), [aria-label*="game of the week"]') },
  { name: "Compete → Leaderboards", from: "/tournaments", act: click('text="See the Rating board"') },
  {
    name: "Leaderboards → Back",
    from: "/tournaments",
    prep: async (o) => {
      await o.page.locator('text="See the Rating board"').first().click();
      await o.page.waitForTimeout(1500);
    },
    act: back,
  },
  { name: "You → Settings", from: "/profile", act: click('button:has-text("Settings"), a:has-text("Settings")') },
  {
    name: "Settings → Back",
    from: "/profile",
    prep: async (o) => {
      await o.page.locator('button:has-text("Settings"), a:has-text("Settings")').first().click();
      await o.page.waitForTimeout(1500);
    },
    act: back,
  },
  { name: "Home → Daily Puzzle card", from: "/", act: click('[aria-label="Play: Daily Puzzle"]') },
  { name: "Home → today's pick card", from: "/", act: click('[aria-label^="Open: "]') },
  { name: "Challenges → Back", from: "/challenges", act: back },
  { name: "Daily → Back (browser)", from: "/daily", act: historyBack },
];

const results: unknown[] = [];
const o = await open({ w, h, dpr: w > 1000 ? 1 : 2, cpu, reduced: flag("reduced"), battery: flag("battery") });
// Warm the pages once (the first visit's code loading is the speed lane's), unmeasured.
for (const p of ["/", "/practice", "/tournaments", "/profile", "/leaderboards", "/settings", "/daily", "/challenges"]) {
  await o.page.goto(ORIGIN + p);
  await settle(o.page, 800);
}
for (const step of STEPS) {
  if (only && !step.name.includes(only)) continue;
  try {
    await o.page.goto(ORIGIN + "/");
    await settle(o.page, 600);
    if (step.from !== "/") {
      // Arrive in-app where possible (a client-side visit), so history holds a page to go back to.
      await o.page.goto(ORIGIN + step.from);
      await settle(o.page, 1200);
    }
    if (step.prep) await step.prep(o);
    const urlBefore = o.page.url();
    const rec = new Recorder(o);
    await rec.start();
    await rec.mark();
    await step.act(o);
    await o.page.waitForTimeout(step.wait ?? (cpu > 1 ? 3000 : 1600));
    const cap = await rec.stop();
    const px = await pixelTimeline(cap.frames);
    const r = {
      step: step.name,
      urlBefore: urlBefore.replace(ORIGIN, ""),
      urlAfter: o.page.url().replace(ORIGIN, ""),
      firstChange: px.firstChange,
      lastChange: px.lastChange,
      drawnFrames: px.frames,
      worstGap: px.worstGap,
      flashes: px.flashes,
      jump: cap.jump,
      dips: cap.dips.slice(0, 5),
      settledAt: cap.settledAt,
      scroll: cap.scroll,
      shifts: cap.shifts.filter((s) => s.v > 0.001).slice(0, 5),
      anims: animSummary(cap.anims).slice(0, 25),
    };
    results.push(r);
    console.log(JSON.stringify(r));
    if (strips && px.firstChange !== null) {
      const end = Math.max((px.lastChange ?? 0) + 120, 500);
      const start = Math.max(0, (px.firstChange ?? 0) - 40);
      const n = 8;
      const times = [-30, ...Array.from({ length: n - 1 }, (_, i) => Math.round(start + ((end - start) * i) / (n - 2)))];
      const file = `.shots/motion/pages/${tag}-${step.name.replace(/[^a-z0-9]+/gi, "-").toLowerCase()}.webp`;
      await filmstrip(file, `${step.name} (${tag})`, cap.frames, times, { width: w > 1000 ? 300 : 150 });
    }
  } catch (e) {
    console.log(JSON.stringify({ step: step.name, error: String(e).slice(0, 200) }));
    results.push({ step: step.name, error: String(e).slice(0, 300) });
  }
}
writeJson(`.shots/motion/pages-${tag}.json`, results);
void SHOTS;
await o.close();
