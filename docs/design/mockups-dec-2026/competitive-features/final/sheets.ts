/** Draws the comparison sheets, one for each feature: Claude's round two, Codex's, the final. bun sheets.ts <out folder>; the pictures are then saved as webp. */
import { chromium } from "playwright";
export const SETS: Record<string, { title: string; rows: [string, string, string, string][] }> = {
  seasons: { title: "Seasons", rows: [["When it ends", "1b", "1a", "1b"], ["While it runs", "1a", "1b", "1a"]] },
  rivals: { title: "Rivals", rows: [["Before the match", "2a", "2a", "2a"], ["After it", "2b", "2b", "2b"]] },
  mastery: { title: "Mastery", rows: [["The next goal", "3a", "3a", "3a"], ["The average", "3c", "3b", "3c"]] },
  moment: { title: "Best moment", rows: [["The clip", "4a", "4a", "4a"], ["The collection", "4b", "4b", "4b"]] },
};
if (import.meta.main) {
  const out = process.argv[2]!, here = new URL(".", import.meta.url).pathname, uri = async (f: string, t: string) => `data:${t};base64,${Buffer.from(await Bun.file(here + f).arrayBuffer()).toString("base64")}`;
  const font = await uri("fonts/archivo-var-latin.woff2", "font/woff2"), b = await chromium.launch({ executablePath: "/opt/pw-browsers/chromium" }), page = await b.newPage({ viewport: { width: 1290, height: 900 }, deviceScaleFactor: 1.5 });
  for (const [id, { title, rows }] of Object.entries(SETS)) {
    const row = async ([t, r, c, f]: string[], s: string) => `<h2>${t}<small>${s ? "375 by 667" : "390 by 844"}</small></h2><div>${(await Promise.all([`../round-2/shots/${r}`, `codex/${c}`, `shots/${f}`].map(async (p) => `<img width="${s ? 375 : 390}" src="${await uri(`${p}${s}.webp`, "image/webp")}">`))).join("")}</div>`;
    await page.setContent(`<style>@font-face{font-family:A;src:url(${font});font-weight:100 900;font-stretch:62% 125%}body{margin:0;padding:36px 40px;background:#0B0F1C;color:#F1F4FA;font:700 20px A}h1{margin:0 0 20px;font-size:46px;font-weight:900;font-stretch:118%}h2{margin:34px 0 14px;font-size:26px;font-weight:800}small{margin-left:14px;color:#AEB9D3;font-size:18px;font-weight:600}div{display:grid;grid-template-columns:repeat(3,390px);gap:20px}img{border-radius:18px;box-shadow:0 0 0 1px #ffffff30}.h{font-size:22px}.h span:last-child{color:#E9C46A}</style><h1>${title}</h1><div class="h"><span>Claude, round two</span><span>Codex</span><span>Final</span></div>${(await Promise.all([...rows.map((r) => row(r, "")), ...rows.map((r) => row(r, "-s"))])).join("")}`);
    await page.evaluate(async () => { await document.fonts.ready; await Promise.all([...document.images].map((i) => i.decode())); });
    await page.screenshot({ path: `${out}/${id}.png`, fullPage: true });
  }
  await b.close();
}
