/**
 * Frame-by-frame captures of a practice round's start and end (24 Dec 2026, the practice and countdown flow fixes): a quick
 * start (a game page's Play) and Play again, at 375x667 and 390x844, at normal speed and with the CPU slowed 4x. Writes the
 * millisecond trace (scripts/round-flow/trace.ts) and, around each change of screen, the painted frames. A tool, not a check.
 *
 *   bun scripts/shots/round-flow-frames.ts --url=http://127.0.0.1:5301 --out=<dir> [--game=flip] [--only=375x1,390x4]
 */
import { mkdirSync, writeFileSync } from "node:fs";

import { hydrated, launch, openPhone, PHONES } from "../round-flow/session";
import { clearFlow, flowFrames, printFlow, startCast } from "../round-flow/trace";

const arg = (n: string) => process.argv.find((a) => a.startsWith(`--${n}=`))?.slice(n.length + 3);
const url = arg("url")!;
const out = arg("out")!;
const game = arg("game") ?? "flip";
const only = arg("only")?.split(",");
mkdirSync(out, { recursive: true });
const browser = await launch();
try {
  for (const phone of PHONES)
    for (const cpu of [1, 4]) {
      const name = `${phone.width}x${cpu}`;
      if (only && !only.includes(name)) continue;
      const { page, cdp, context, slow } = await openPhone(browser, `${url}/practice?page=${game}`, phone);
      const play = `[data-game-page-play="${game}"]`;
      await hydrated(page, play);
      await page.waitForTimeout(1500);
      await slow(cpu);
      const lines: string[] = [];
      for (const run of ["first"]) {
        await clearFlow(page);
        const origin = await page.evaluate(() => performance.timeOrigin);
        const cast = await startCast(cdp, phone.width, phone.height);
        const from = await page.evaluate((s) => {
          document.querySelector<HTMLElement>(s)!.click();
          return performance.now();
        }, play);
        await page.waitForFunction(() => (window as never as { __flow: { frames: { drawn: boolean; held?: boolean }[] } }).__flow.frames.some((f) => f.drawn), undefined, { timeout: 90_000 });
        await page.waitForTimeout(cpu > 1 ? 5_000 : 2_500);
        await cast.stop();
        const frames = await flowFrames(page);
        lines.push(`${game} ${phone.width}x${phone.height} CPU ${cpu}x, ${run} run (ms from the tap)`, printFlow(frames, Math.round(from)), "");
        const edges = frames.slice(1).map((f) => f.at + origin);
        for (const s of cast.shots) {
          const near = edges.some((e) => s.at >= e - 60 && s.at <= e + 900);
          if (near) writeFileSync(`${out}/${game}-${name}-${String(Math.round(s.at - origin - from)).padStart(6, "0")}.jpg`, Buffer.from(s.data, "base64"));
        }
      }
      writeFileSync(`${out}/${game}-${name}.txt`, lines.join("\n"));
      console.log(lines.join("\n"));
      await context.close();
    }
} finally {
  await browser.close();
}
