/**
 * Walks the built pages and photographs every step, and reports what a picture can hide: an error, a file that did not
 * load, a press that met nothing, words cut or under 13 px.
 *
 *   bun docs/design/intro-guides-jan2/tools/shots.ts <out dir> <shots dir> [--t=board,ladder] [--g=breaker,...] [--size=375x667] [--at=0.15,0.5,0.9] [--mode=first] [--files]
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { chromium } from "playwright";

const arg = (name: string, or: string) => process.argv.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3) ?? or;
const [out, shots] = process.argv.slice(2).filter((a) => !a.startsWith("--")).map((p) => resolve(p)) as [string, string];
const pub = resolve(import.meta.dir, "../../../../public");
const list = join(import.meta.dir, "../page/public-files.json");
const files = new Set<string>(existsSync(list) ? (JSON.parse(readFileSync(list, "utf8")) as string[]) : []);
const keep = process.argv.includes("--files");
// (--files needs a build whose pictures are not packed: run it after adding a game, with the page's art.js emptied.)
mkdirSync(shots, { recursive: true });
const server = Bun.serve({
  port: 0,
  async fetch(req) {
    let path = decodeURIComponent(new URL(req.url).pathname);
    if (path.endsWith("/")) path += "index.html";
    const own = Bun.file(join(out, path));
    if (await own.exists()) return new Response(own);
    if (path === "/favicon.ico") return new Response("");
    const rel = path.replace(/^\/(board|ladder)\//, "");
    if (rel.startsWith("/")) return new Response("asked for from the root", { status: 404 });
    if (keep && (await Bun.file(join(pub, rel)).exists())) {
      files.add(rel);
      return new Response(Bun.file(join(pub, rel)));
    }
    return new Response("none", { status: 404 });
  },
});
const [w, h] = arg("size", "375x667").split("x").map(Number) as [number, number];
const at = arg("at", "0.15,0.5,0.9").split(",").map(Number);
const mode = arg("mode", "first");
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM ?? "/opt/pw-browsers/chromium", args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
const jobs = arg("t", "board,ladder").split(",").flatMap((t) => arg("g", "breaker,hover,curling,shikaku,swapword,commonground").split(",").map((g) => [t, g] as const));
const say = (line: string) => console.log(line);
await Promise.all(
  Array.from({ length: 3 }, async () => {
    for (let job = jobs.shift(); job; job = jobs.shift()) {
      const [t, g] = job;
      const page = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 1, hasTouch: true, isMobile: true });
      const seen = new Set<string>();
      const note = (line: string) => void (seen.has(line) || (seen.add(line), say(`${t} ${g}: ${line}`)));
      page.on("console", (m) => (m.type() === "error" || m.text().includes("[guide]")) && note(m.text().slice(0, 260)));
      page.on("pageerror", (e) => note(`ERROR ${e.message.slice(0, 300)}`));
      page.on("requestfailed", (r) => note(`failed ${r.url().slice(0, 160)}`));
      page.on("response", (r) => r.status() >= 400 && note(`${r.status()} ${r.url().slice(0, 160)}`));
      await page.goto(`http://127.0.0.1:${server.port}/${t}/index.html#game=${g}&mode=${mode}&bare=1`);
      try {
        await page.locator(".g-film").waitFor({ timeout: 30_000 });
        const wait = (want: string) => page.waitForFunction(({ want }) => {
          const a = document.querySelector(".g-film")?.getAttribute("data-at")?.match(/^(\d+)\.(\d+):(\d+)\/(\d+)/);
          const [s, p, k] = want.split(":").map(Number);
          return a && +a[1] === s && (+a[2] > p! || (+a[2] === p && +a[3] / +a[4] >= k!));
        }, { want }, { timeout: 30_000, polling: 16 });
        const steps = await page.evaluate(() => (window as unknown as { __steps?: number[] }).__steps ?? []);
        for (let s = 0; s < steps.length; s++) {
          if (t === "ladder" && s) await page.locator(".g-rung").nth(s).click();
          if (!steps[s]) {
            await page.locator(".g-score").waitFor({ timeout: 30_000 });
            await page.waitForTimeout(3600);
            await page.screenshot({ path: join(shots, `${t}-${g}-${s + 1}-a.png`) });
          } else
            for (let p = 0; p < steps[s]!; p++)
              for (const [i, k] of at.entries()) {
                await wait(`${s}:${p}:${k}`);
                await page.screenshot({ path: join(shots, `${t}-${g}-${s + 1}-${"abcdefghijkl"[p * at.length + i]}.png`) });
              }
          for (const bad of await page.evaluate(() => {
            const out: string[] = [];
            for (const el of document.querySelectorAll<HTMLElement>(".g-screen .jz-title, .g-screen .jz-heading, .g-screen .jz-body, .g-screen .jz-label, .g-screen .jz-caption, .g-screen button, .g-points")) {
              if (el.closest(".g-film") || !el.textContent?.trim()) continue;
              const size = parseFloat(getComputedStyle(el).fontSize);
              if (size < 13) out.push(`${size}px "${el.textContent.trim().slice(0, 30)}"`);
              if (el.scrollWidth > el.clientWidth + 1 && getComputedStyle(el).display !== "inline") out.push(`cut "${el.textContent.trim().slice(0, 30)}"`);
              const r = el.getBoundingClientRect();
              if (r.left < -0.5 || r.right > innerWidth + 0.5 || r.bottom > innerHeight + 0.5) out.push(`off the phone "${el.textContent.trim().slice(0, 30)}"`);
              if (/…|\.\.\./.test(el.textContent)) out.push(`ellipsis "${el.textContent.trim().slice(0, 30)}"`);
            }
            const words = document.querySelector(".g-words .jz-body, .g-open .jz-body")?.getBoundingClientRect().height ?? 0;
            const title = document.querySelector(".g-words .jz-title, .g-step[data-open] .jz-heading")?.getBoundingClientRect().height ?? 0;
            const pic = document.querySelector(".g-film")!.getBoundingClientRect();
            if (words > 46) out.push(`${Math.round(words / 22)} lines of words`);
            if (title > 32) out.push("a title on two lines");
            if (pic.height < 200) out.push(`picture ${Math.round(pic.width)}x${Math.round(pic.height)}`);
            return out;
          })) note(`step ${s + 1}: ${bad}`);
        }
      } catch (e) {
        note(`STOPPED ${(e as Error).message.split("\n")[0]}; at ${await page.locator(".g-film").getAttribute("data-at").catch(() => "nothing")}`);
        await page.screenshot({ path: join(shots, `${t}-${g}-stopped.png`) });
      }
      await page.close();
      say(`${t} ${g} done`);
    }
  }),
);
await browser.close();
server.stop(true);
if (keep) writeFileSync(list, `${JSON.stringify([...files].sort(), null, 1)}\n`);
process.exit(0);
