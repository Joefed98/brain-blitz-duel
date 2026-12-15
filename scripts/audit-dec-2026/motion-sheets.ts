/**
 * Motion audit (Dec 2026), section 2 (sheets, dialogs, menus, toasts), report only. Needs motion-env.ts running.
 *   bun scripts/audit-dec-2026/motion-sheets.ts [--cpu=4] [--reduced] [--battery] [--strips]
 */
import { animSummary, filmstrip, open, ORIGIN, pixelTimeline, Recorder, settle, writeJson, type Opened } from "./motion-lib";

const arg = (k: string, d?: string) => process.argv.find((a) => a.startsWith(`--${k}=`))?.split("=")[1] ?? d;
const flag = (k: string) => process.argv.includes(`--${k}`);
const cpu = Number(arg("cpu", "1"));
const tag = `390x844-${cpu}x${flag("reduced") ? "-reduced" : ""}${flag("battery") ? "-battery" : ""}`;
const wait = cpu > 1 ? 2200 : 1100;

type Opener = { name: string; path: string; sel: string };
const OPENERS: Opener[] = [
  { name: "save-progress sheet (You → Customise card)", path: "/profile", sel: 'button:has-text("Customise card")' },
  { name: "board picker (Leaderboards)", path: "/leaderboards", sel: 'button:has-text("Joulz Rating")' },
  { name: "How to play (game page ?)", path: "/practice?page=reaction", sel: "[data-game-page-help]" },
  { name: "Search (Games)", path: "/practice", sel: 'button[aria-label="Search games"]' },
  { name: "Join (Home)", path: "/", sel: 'button:has-text("Join")' },
  { name: "Save your progress row (You)", path: "/profile", sel: 'button:has-text("Save your progress")' },
];

const SHEET = '.jz-sheet, [role="dialog"], [role="alertdialog"], [data-help-sheet]';

async function sheetBox(o: Opened) {
  return o.page.evaluate((sel) => {
    const el = Array.from(document.querySelectorAll(sel)).find((e) => (e as HTMLElement).getBoundingClientRect().height > 20) as HTMLElement | undefined;
    if (!el) return null;
    const r = el.getBoundingClientRect();
    return { top: Math.round(r.top), h: Math.round(r.height), desc: (window as any).__ml.desc(el).slice(0, 120) };
  }, SHEET);
}

async function measure(o: Opened, name: string, act: () => Promise<void>, strip?: string) {
  const rec = new Recorder(o);
  await rec.start();
  await rec.mark();
  await act();
  await o.page.waitForTimeout(wait);
  const cap = await rec.stop();
  const px = await pixelTimeline(cap.frames);
  const r = { name, firstChange: px.firstChange, lastChange: px.lastChange, drawnFrames: px.frames, worstGap: px.worstGap, flashes: px.flashes, jump: cap.jump, sheet: await sheetBox(o), anims: animSummary(cap.anims).filter((a) => !a.includes("pc-sp-jn") && !a.includes("skel")).slice(0, 14) };
  console.log(JSON.stringify(r));
  if (strip && px.firstChange !== null) {
    const end = Math.max((px.lastChange ?? 0) + 80, 420);
    const times = [-30, ...Array.from({ length: 7 }, (_, i) => Math.round(((px.firstChange ?? 0) - 20) + ((end - (px.firstChange ?? 0)) * i) / 6))];
    await filmstrip(`.shots/motion/sheets/${tag}-${strip}.webp`, `${name} (${tag})`, cap.frames, times, { width: 150 });
  }
  return r;
}

const out: unknown[] = [];
const o = await open({ cpu, reduced: flag("reduced"), battery: flag("battery") });
for (const p of ["/", "/practice", "/profile", "/leaderboards", "/practice?page=reaction"]) {
  await o.page.goto(ORIGIN + p);
  await settle(o.page, 600);
}
const slug = (s: string) => s.replace(/[^a-z0-9]+/gi, "-").toLowerCase().slice(0, 40);
for (const op of OPENERS) {
  const go = async () => {
    await o.page.goto(ORIGIN + op.path);
    await settle(o.page, 1200);
  };
  try {
    await go();
    const res: Record<string, unknown> = { opener: op.name };
    res.open = await measure(o, `${op.name}: open`, () => o.page.locator(op.sel).first().click(), flag("strips") ? `${slug(op.name)}-open` : undefined);
    // Close by tapping the scrim (top of the screen).
    res.closeScrim = await measure(o, `${op.name}: close by scrim`, () => o.page.mouse.click(195, 60), flag("strips") ? `${slug(op.name)}-close` : undefined);
    // Close by Escape.
    await go();
    await o.page.locator(op.sel).first().click();
    await o.page.waitForTimeout(wait);
    res.closeEscape = await measure(o, `${op.name}: close by Escape`, () => o.page.keyboard.press("Escape"));
    // Drag the sheet down.
    await go();
    await o.page.locator(op.sel).first().click();
    await o.page.waitForTimeout(wait);
    const box = await sheetBox(o);
    if (box) {
      res.drag = await measure(o, `${op.name}: drag down`, async () => {
        const x = 195;
        const y = box.top + 14;
        await o.page.mouse.move(x, y);
        await o.page.mouse.down();
        for (let i = 1; i <= 10; i++) {
          await o.page.mouse.move(x, y + i * 30);
          await o.page.waitForTimeout(16);
        }
        await o.page.mouse.up();
      }, flag("strips") ? `${slug(op.name)}-drag` : undefined);
    }
    // Close while still opening (scrim at 80 ms).
    await go();
    res.closeWhileOpening = await measure(o, `${op.name}: scrim tap 80 ms into opening`, async () => {
      await o.page.locator(op.sel).first().click();
      await o.page.waitForTimeout(80);
      await o.page.mouse.click(195, 60);
    }, flag("strips") ? `${slug(op.name)}-interrupt` : undefined);
    res.afterInterrupt = await sheetBox(o);
    // Opener tapped twice quickly.
    await go();
    res.doubleTap = await measure(o, `${op.name}: opener tapped twice in 60 ms`, async () => {
      const l = o.page.locator(op.sel).first();
      await l.click();
      await o.page.waitForTimeout(60);
      await l.click({ force: true }).catch(() => {});
    }, flag("strips") ? `${slug(op.name)}-double` : undefined);
    res.afterDouble = await sheetBox(o);
    out.push(res);
  } catch (e) {
    console.log(JSON.stringify({ opener: op.name, error: String(e).slice(0, 200) }));
    out.push({ opener: op.name, error: String(e).slice(0, 300) });
  }
}
writeJson(`.shots/motion/sheets-${tag}.json`, out);
await o.close();
