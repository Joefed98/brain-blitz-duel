/**
 * bun scripts/ranked-review/arcade-look.ts <type> [--part=none,good,beginner,levels] [--size=375x667] : look.ts's pictures for an arcade game in one browser: nobody
 * playing (10 s), the good computer player's whole round on Normal, the first half minute of the beginner's and of Expert, and 15 s of Hard. Writes to
 * look.ts's folder as <level>-<shot>-<who>.jpg and prints text sizes, faults and frame gaps (software drawing: not a phone's).
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
import { mkdirSync } from "node:fs";
import { join } from "node:path";
import { hashText } from "../puzzle-fairness/kit";
import { probePage } from "../shots/playthrough/probe";
import { dealFor, eventsOf, makeRng, PICTURES, playersFile, type Level, type Players } from "./lib";
import { launch, openRound, targets, tickNow } from "./look";

const args = process.argv.slice(2), opt = (k: string) => args.find((a) => a.startsWith(`--${k}=`))?.slice(k.length + 3);
const type = args.find((a) => !a.startsWith("--"))!;
if (!process.env["RR_SLOT"]) process.exit(await Bun.spawn([join(import.meta.dir, "slot.sh"), "browser", "2", "bun", import.meta.path, ...args], { stdout: "inherit", stderr: "inherit" }).exited);
const dir = join(opt("out") ?? PICTURES, type);
mkdirSync(dir, { recursive: true });
const P = (await import(playersFile(type))).default as Players;
const rest = (ms: number) => new Promise((f) => setTimeout(f, ms));
const browser = await launch();
const deal = Number(opt("deal") ?? 0);
const size = (opt("size") ?? "390x844").split("x").map(Number) as [number, number], small = opt("size") ? `-${opt("size")}` : "";
async function play(level: Level, who: string | null, at: number[], toEnd: boolean) {
  const puzzle = dealFor(type, level, deal), tag = (who ?? "none").replace(/\W+/g, "_").slice(0, 24);
  const run = who ? await ((P as any)[who] ?? P.rules![who])(puzzle, makeRng(hashText(`${type}:${level}:${deal}:${who}`)), level) : null;
  for (let i = 0; i < 60 && !(await fetch("http://127.0.0.1:5190/").then((r) => r.ok, () => false)); i++) await rest(3000);
  const o = await openRound(browser, type, puzzle, level, size), { page } = o;
  const fonts: string[] = [], faults = new Set<string>();
  const shot = async (name: string) => {
    await page.screenshot({ path: join(dir, `${level}-${name}-${tag}${small}.jpg`), type: "jpeg", quality: 86 });
    const p = await page.evaluate(probePage);
    fonts.push(`${name}:${p.minFont}`);
    p.faults.forEach((f: string) => faults.add(`[${name}] ${f}`));
  };
  let note = "";
  try {
    await rest(700);
    await shot("intro");
    if (run) await page.evaluate((l) => void ((window as any).__DUELZ_AUDIT_INPUT__ = l), eventsOf(run.answer));
    await page.evaluate(() => { (window as any).__rr.gaps.length = 0; });
    await page.getByRole("button", { name: /^Ready/ }).first().click();
    await page.locator("[data-game-stage]").first().waitFor({ timeout: 40_000 });
    const over = () => page.evaluate(() => !!document.querySelector("[data-round-end-box],[data-reveal-score],[data-arcade-reveal]") || (!document.querySelector("[data-game-stage]") && /Play again/.test(document.body.innerText)));
    for (const s of at) {
      const until = Date.now() + 120_000;
      while ((await tickNow(page)) < s * 60 && !(await over()) && Date.now() < until) await rest(20);
      if (await over()) break;
      await shot(`${s}s`);
      if (s === at[0]) note = `targets ${JSON.stringify(await targets(page))}`;
    }
    if (toEnd) {
      const until = Date.now() + 110_000;
      while (!(await over()) && Date.now() < until) await rest(60);
      await shot("end0"); await rest(1200); await shot("end1"); await rest(2600); await shot("end2");
    }
  } catch (e) { note += ` STOPPED ${String((e as Error).message ?? e).split("\n")[0]}`; await shot("stopped").catch(() => undefined); }
  const g = (((await page.evaluate(() => (window as any).__rr?.gaps).catch(() => null)) ?? []) as number[]).sort((a, b) => a - b);
  console.log(`${type} ${level} ${tag}: smallest text ${fonts.join(" ")}; frame gaps median ${Math.round(g[g.length >> 1] ?? 0)} p95 ${Math.round(g[Math.floor(g.length * 0.95)] ?? 0)} ms; ${note}`);
  for (const f of [...o.faults, ...faults]) console.log(`   ${f}`);
  await o.close();
}
const parts = (opt("part") ?? "none,good,beginner,levels").split(",");
if (parts.includes("none")) await play("normal", null, [1, 10], false);
if (parts.includes("good")) await play("normal", opt("who") ?? "good", (opt("at") ?? "2,5,8,12,16,20,25,30,40,50,60,70,80").split(",").map(Number), true);
if (parts.includes("beginner")) await play("normal", "beginner", [3, 15, 30], false);
if (parts.includes("levels")) for (const l of ["hard", "expert"] as const) await play(l, "good", l === "expert" ? [5, 15, 28] : [15], false);
for (const l of ["easy", "hard", "expert"] as const) if (parts.includes(l)) await play(l, "good", [5, 15, 28], false);
await browser.close();
process.exit(0);
