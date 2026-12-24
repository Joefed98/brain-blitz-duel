/**
 * The signed Retro performance boxes (Tempo, Fission, Spacewalk, Rally, Wavefront, Pinball) over their settled finishes:
 * empty, half counted and complete, for a win and each loss at both phone sizes. Run looks-retro-b.ts first (its
 * `<outcome>-box` frames are the backgrounds). A tool, not a check: the figures here are examples.
 *
 *   bun scripts/shots/looks-retro-b-box.tsx <game> --in=<dir of looks-retro-b.ts> [--size=390x844]
 */
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { chromium } from "playwright";
import { renderToStaticMarkup } from "react-dom/server";
import { PerformanceBoxContext, type PerformanceBox } from "../../src/components/roundEnd/performanceBox";

const args = process.argv.slice(2);
const opt = (name: string) => args.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3);
const GAME = args.find((a) => !a.startsWith("--")) ?? "beat";
const DIR = opt("in") ?? `.shots/looks-retro-b/${GAME}`;
const SIZES = (opt("size") ? [opt("size")!] : ["390x844", "375x667"]);
interface Example {
  bg: string;
  outcome: PerformanceBox["outcome"];
  score: number;
  parts: [string, number, number][];
  line: string;
}
const { Box, examples } = (await import(`./looks-retro-b/${GAME}.box`)) as { Box: React.ComponentType; examples: Example[] };
const CSS = `*{box-sizing:border-box;margin:0;padding:0}body{font-family:Archivo;line-height:1.5;-webkit-font-smoothing:antialiased}button{border:0;font:inherit;background:none}svg{display:block}
@font-face{font-family:Archivo;src:url(data:font/woff2;base64,${readFileSync("public/fonts/archivo-var-latin.woff2").toString("base64")});font-weight:100 900;font-stretch:62% 125%}
@font-face{font-family:"Press Start 2P";src:url(data:font/woff2;base64,${process.env.RETRO_PIXEL_FONT ? readFileSync(process.env.RETRO_PIXEL_FONT).toString("base64") : ""})}
.absolute{position:absolute}.relative{position:relative}.inset-0{inset:0}.flex{display:flex}.grid{display:grid}.flex-col{flex-direction:column}.items-center{align-items:center}.items-end{align-items:flex-end}.justify-between{justify-content:space-between}.justify-center{justify-content:center}.gap-2{gap:8px}.min-w-0{min-width:0}.flex-1{flex:1 1 0%}.shrink-0{flex-shrink:0}.text-center{text-align:center}.overflow-hidden{overflow:hidden}`;
const browser = await chromium.launch(existsSync("/opt/pw-browsers/chromium") ? { executablePath: "/opt/pw-browsers/chromium" } : {});
for (const size of SIZES) {
  const [W, H] = size.split("x").map(Number) as [number, number];
  const page = await browser.newPage({ viewport: { width: W * 3, height: H }, deviceScaleFactor: 2 });
  for (const e of examples) {
    const frame = (k: number): PerformanceBox => ({
      outcome: e.outcome,
      score: { shown: Math.round(e.score * k), value: e.score, max: 200, text: String(Math.round(e.score * k)), pending: false },
      parts: e.parts.map(([name, value, max]) => ({ name, shown: Math.round(value * k), value, max })),
      line: k === 1 ? e.line : "",
      button: { label: "Continue", onPress: () => {} },
      still: false,
    });
    const file = join(DIR, `${e.bg}-box-${size}.png`);
    const bg = existsSync(file) ? `url(data:image/png;base64,${readFileSync(file).toString("base64")})` : "#111";
    const html = [0, 0.64, 1]
      .map((k) => `<div style="position:relative;width:${W}px;height:${H}px;background:#05050a"><div style="position:absolute;left:0;top:52px;width:${W}px;height:${H - 52}px;background:${bg};background-size:100% 100%;display:flex;align-items:center;justify-content:center">${renderToStaticMarkup(<PerformanceBoxContext.Provider value={frame(k)}><Box /></PerformanceBoxContext.Provider>)}</div></div>`)
      .join("");
    await page.setContent(`<style>${CSS}</style><div style="display:flex">${html}</div>`);
    await page.evaluate(() => document.fonts.ready);
    await page.screenshot({ path: join(DIR, `BOX-${e.bg}-${size}.png`) });
  }
  await page.close();
}
await browser.close();
