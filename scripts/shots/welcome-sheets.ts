/**
 * The first-time welcome's build sheets (a tool, not a check): the running app walked as a brand new phone, each step under
 * the signed frame it was built from, at 390 x 844 and 375 x 667. The signed frames are read from their own branch.
 *
 *   bun scripts/shots/welcome-sheets.ts [--url=http://127.0.0.1:5301] [--only=puzzle-390,…] [--out=docs/build-dec-2026/welcome]
 */
import { execFileSync } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import type { Browser, Page } from "playwright";

import { startServer } from "../arcade-perf";
import { launch, PHONES } from "../round-flow/session";
import { at, climb, go, guide, makeMove, newPhone, pick, toChoice, type FirstKind } from "../round-flow/welcome";

const arg = (n: string) => process.argv.find((a) => a.startsWith(`--${n}=`))?.slice(n.length + 3);
const only = arg("only")?.split(",");
const out = arg("out") ?? "docs/build-dec-2026/welcome";
const SIGNED = "origin/claude/rooms-practice-mockups-dec25:docs/design/mockups-dec-2026/rooms-practice/frames";
const signed = (name: string, size: string) => execFileSync("git", ["show", `${SIGNED}/${name}-${size}.webp`], { maxBuffer: 1 << 26 });
mkdirSync(out, { recursive: true });

type Step = { title: string; signed: string; shot: Buffer };

async function walk(page: Page, origin: string, kind: FirstKind): Promise<{ run: Step[]; more: Step[] }> {
  const g = kind === "puzzle" ? "ascend" : "blockzone";
  const run: Step[] = [];
  const more: Step[] = [];
  const shot = async (title: string, name: string, list = run) => void list.push({ title, signed: name, shot: await page.screenshot() });
  await toChoice(page, origin);
  await page.waitForTimeout(600);
  await shot("The choice", "r2-we-1-choice-a");
  await pick(page, kind);
  await page.waitForTimeout(700);
  await shot("Your go", `r2-we-2-tut-b1-${g}`);
  await makeMove(page, kind);
  await page.waitForSelector(guide("ready"));
  await page.waitForTimeout(300);
  await shot("That’s it", `r2-we-2-tut-b2-${g}`);
  await go(page);
  if (kind === "puzzle") {
    await page.waitForTimeout(500);
    await climb(page, 6);
    await shot("Playing", `r2-we-3-play-${g}`);
    await page.waitForTimeout(3000);
    await climb(page);
  } else {
    await page.waitForTimeout(3600);
    await shot("Playing", `r2-we-3-play-${g}`);
    for (const column of [-4, 4, -2, 2, 0, -4, 4]) {
      for (let i = 0; i < Math.abs(column); i++) await page.keyboard.press(column < 0 ? "ArrowLeft" : "ArrowRight");
      await page.keyboard.press("Space");
      await page.waitForTimeout(600);
    }
  }
  const box = page.locator("[data-round-end-box] button:not([disabled])").first();
  await box.waitFor({ timeout: 110_000 });
  await page.waitForTimeout(1800);
  await shot("The result", `r2-we-4-result-${g}`);
  await box.click();
  await page.waitForSelector(at("name"));
  await page.waitForTimeout(500);
  await shot("The name", `r4-we-1-name-${g}`);
  const name = page.locator("[data-welcome-name-input]");
  await name.fill("TheInventor_2026");
  await name.focus();
  await page.waitForTimeout(200);
  if (kind === "puzzle") await shot("Typing (the phone’s own keyboard is not drawn here)", "r4-we-2-typing", more);
  await name.fill("Thunderous Comet");
  await page.locator("[data-welcome-keep]").click();
  await page.waitForSelector(at("next"));
  await page.waitForTimeout(700);
  await shot("What next?", "r3-we-1-cards-no-ranked");
  return { run, more };
}

async function sheet(browser: Browser, file: string, heading: string, size: string, steps: Step[]): Promise<void> {
  const [w, h] = size.split("x").map(Number) as [number, number];
  const url = (b: Buffer, type: string) => `data:image/${type};base64,${b.toString("base64")}`;
  const row = (label: string, pics: string[]) => `<b class="row">${label}</b><div class="pics">${pics.map((p) => `<img src="${p}" width="${w}" height="${h}">`).join("")}</div>`;
  const page = await browser.newPage({ viewport: { width: steps.length * (w + 16) + 16, height: 2 * h + 190 } });
  await page.setContent(
    `<style>body{margin:0;padding:16px;background:#e9ecf3;font:700 18px sans-serif;color:#1a2238}h1{font-size:26px;margin:0 0 8px}.pics{display:flex;gap:16px;margin-bottom:10px}.t{display:flex;gap:16px}.t span{width:${w}px}.row{display:block;margin:6px 0}</style>` +
      `<h1>${heading}, ${size}</h1><div class="t">${steps.map((s) => `<span>${s.title}</span>`).join("")}</div>` +
      row("Signed", steps.map((s) => url(signed(s.signed, size), "webp"))) +
      row("Build", steps.map((s) => url(s.shot, "png"))),
  );
  await page.evaluate(() => Promise.all([...document.images].map((i) => i.decode())));
  const png = await page.screenshot({ fullPage: true });
  const webp = await page.evaluate(async (src) => {
    const img = new Image();
    img.src = src;
    await img.decode();
    const c = document.createElement("canvas");
    [c.width, c.height] = [img.width, img.height];
    c.getContext("2d")!.drawImage(img, 0, 0);
    return c.toDataURL("image/webp", 0.86).split(",")[1]!;
  }, url(png, "png"));
  writeFileSync(`${out}/${file}.webp`, Buffer.from(webp, "base64"));
  await page.close();
  console.log(`${out}/${file}.webp`);
}

const server = await startServer(arg("url"), 5338, 6144);
const browser = await launch();
try {
  const jobs = PHONES.flatMap((p) => (["puzzle", "arcade"] as const).map((kind) => ({ ...p, kind, id: `${kind}-${p.width}` }))).filter((j) => !only || only.includes(j.id));
  await Promise.all(
    jobs.map(async (j) => {
      const size = `${j.width}x${j.height}`;
      const page = await newPhone(browser, { width: j.width, height: j.height, scale: 2 });
      const { run, more } = await walk(page, server.origin, j.kind);
      await page.context().close();
      await sheet(browser, `${j.kind}-${size}`, j.kind === "puzzle" ? "Puzzle: Ascend" : "Arcade: Blockzone", size, run);
      if (more.length) await sheet(browser, `typing-${size}`, "Typing a name", size, more);
    }),
  );
} finally {
  await browser.close();
  // The server is its own process group: stopping only the launcher would leave it running.
  if (server.proc?.pid) try { process.kill(-server.proc.pid); } catch { /* gone */ }
}
process.exit(0);
