/**
 * Films a guide on the real practice intro and lays it out as a sheet: a row a step, its first moment (coming out of the last
 * one), then along it to its last picture. A tool, not a check; the sheets are what Joe looks at.
 *
 *   bun scripts/guides/shots.ts <type ...> [--out=<dir>] [--sizes=375,390] [--at=5] [--jobs=2] [--joins] [--calm]
 *
 * --joins: a second sheet a game of the moments round each change of step, 90 ms apart. Needs Python with Pillow.
 */
import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { spawnSync } from "node:child_process";

import { gameDisplayName } from "../../src/lib/duel/gameNames";
import type { PuzzleType } from "../../src/lib/duel/types";
import type { Guide } from "../../src/lib/guides/types";
import { openGuide, SIZES, startPages } from "./page";

const args = process.argv.slice(2);
const opt = (n: string) => args.find((a) => a.startsWith(`--${n}=`))?.slice(n.length + 3);
const types = args.filter((a) => !a.startsWith("--")) as PuzzleType[];
const out = opt("out") ?? "node_modules/.cache/guide-sheets";
const columns = Number(opt("at") ?? 5);
const widths = (opt("sizes") ?? "375,390").split(",").map(Number);
const calm = args.includes("--calm");
mkdirSync(out, { recursive: true });
const pages = await startPages("guides");

interface Change {
  t: number;
  step: number;
  title: string;
}
async function film(type: PuzzleType, size: readonly [number, number]): Promise<void> {
  const guide = JSON.parse(readFileSync(`public/guides/${type}.json`, "utf8")) as Guide;
  const { page, errors } = await openGuide(pages, guide, { size, calm });
  const dir = `${out}/.${type}-${size[0]}`;
  rmSync(dir, { recursive: true, force: true });
  mkdirSync(dir, { recursive: true });
  await page.locator("[data-guide='alone']").waitFor({ timeout: 90_000 });
  await page.evaluate((parts) => {
    const w = window as unknown as { __changes: Change[]; __parts: number };
    w.__parts = parts;
    w.__changes = [];
    const look = () => {
      const el = document.querySelector("[data-guide]");
      const step = Number(el?.getAttribute("data-guide-step") ?? -1);
      if (el && w.__changes.at(-1)?.step !== step) w.__changes.push({ t: Date.now(), step, title: el.querySelector(".guide-line:not([data-gone]) .guide-title")?.textContent ?? "" });
      requestAnimationFrame(look);
    };
    look();
  }, guide.steps.at(-1)!.parts.length - 1);
  const cdp = await page.context().newCDPSession(page);
  const frames: { t: number; file: string }[] = [];
  cdp.on("Page.screencastFrame", (f: { data: string; metadata: { timestamp?: number }; sessionId: number }) => {
    const file = `${dir}/${String(frames.length).padStart(4, "0")}.jpg`;
    frames.push({ t: (f.metadata.timestamp ?? 0) * 1000, file });
    writeFileSync(file, Buffer.from(f.data, "base64"));
    void cdp.send("Page.screencastFrameAck", { sessionId: f.sessionId }).catch(() => undefined);
  });
  await cdp.send("Page.startScreencast", { format: "jpeg", quality: 82 });
  const last = guide.steps.length - 1;
  if (calm) {
    for (let i = 0; i < last; i++) {
      await page.waitForTimeout(1600);
      await page.getByRole("button", { name: "Next step" }).click();
    }
    await page.waitForTimeout(1600);
  } else {
    // Until the last step has been shown through.
    await page.waitForFunction((n) => {
      const at = document.querySelector("[data-guide-at]")?.getAttribute("data-guide-at") ?? "";
      const [where, wall] = at.split(":");
      const [now, all] = (wall ?? "0/1").split("/").map(Number) as [number, number];
      const el = document.querySelector("[data-guide]");
      return Number(el?.getAttribute("data-guide-step")) === n && Number(where!.split(".")[0]) === n && Number(where!.split(".")[1]) === Number((window as unknown as { __parts: number }).__parts) && now >= all - 20;
    }, last, { timeout: 150_000, polling: 50 }).catch(() => errors.push("it never came to its end"));
  }
  const ended = Date.now();
  await page.waitForTimeout(150);
  await cdp.send("Page.stopScreencast");
  const changes = (await page.evaluate(() => (window as unknown as { __changes: Change[] }).__changes)) as Change[];
  const missed = await page.evaluate(() => document.querySelector("[data-guide-missed]")?.getAttribute("data-guide-missed") ?? "");
  // Words that don't fit: more than two lines, or a title that wraps.
  const words = await page.evaluate((steps) => {
    const box = document.querySelector<HTMLElement>(".guide-line:not([data-gone])")!;
    const said = [box.querySelector<HTMLElement>(".guide-title")!, box.querySelector<HTMLElement>(".guide-say")!] as const;
    return steps.flatMap((s) => {
      const copy = said.map((el, i) => {
        const c = el.cloneNode() as HTMLElement;
        c.textContent = i ? s.words : s.title;
        el.parentElement!.append(c);
        const lines = Math.round(c.getBoundingClientRect().height / parseFloat(getComputedStyle(c).lineHeight));
        c.remove();
        return lines;
      });
      return [...(copy[0]! > 1 ? [`"${s.title}" takes ${copy[0]} lines`] : []), ...(copy[1]! > 2 ? [`"${s.words}" takes ${copy[1]} lines`] : [])];
    });
  }, guide.steps);
  await page.context().close();
  const meta = { name: gameDisplayName(type), size, calm, columns, joins: args.includes("--joins"), ended, changes, frames, out: `${out}/${type}-${size[0]}${calm ? "-calm" : ""}` };
  writeFileSync(`${dir}/meta.json`, JSON.stringify(meta));
  const made = spawnSync("python3", ["scripts/guides/sheet.py", `${dir}/meta.json`], { encoding: "utf8" });
  if (made.status) errors.push(made.stderr.slice(-400));
  rmSync(dir, { recursive: true, force: true });
  console.log(`${type} ${size.join("x")}: ${frames.length} frames, steps ${changes.map((c, i) => (((changes[i + 1]?.t ?? ended) - c.t) / 1000).toFixed(1)).join(" ")} s${missed ? `; presses that met nothing:${missed}` : ""}${[...errors, ...words].map((e) => `\n  PROBLEM ${e}`).join("")}`);
}

const jobs = types.flatMap((type) => SIZES.filter((s) => widths.includes(s[0])).map((size) => ({ type, size })));
const one = async () => {
  for (let job = jobs.shift(); job; job = jobs.shift()) await film(job.type, job.size).catch((e: Error) => console.log(`${job!.type}: FAILED ${e.message.split("\n")[0]}`));
};
await Promise.all(Array.from({ length: Number(opt("jobs") ?? 2) }, one));
await pages.close();
process.exit(0);
