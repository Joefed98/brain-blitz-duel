// TB_PREV=<folder> bun sheet4.ts : the last final beside round 4 for Swish, Curl Champ and Top Bins
//   → ../round-4/last-final-vs-round-4.jpg, and one four-frame strip per game → ../round-4/<id>/motion.jpg
// TB_PREV holds Top Bins' last finals as <w>x<h>-<frame>.webp (they are on part B's branch, in its own folders).
import { existsSync, readFileSync } from "node:fs";
import { chromium } from "playwright";
const at = (p: string) => new URL(p, import.meta.url).pathname;
const b64 = (p: string) => readFileSync(p).toString("base64");
const PREV = process.env.TB_PREV;
if (!PREV) throw new Error("set TB_PREV");
const FIN = ["win1", "win2", "win3", "loss1", "loss2", "loss3"];
const NAME: Record<string, string> = {
  start: "Start",
  mid: "Mid-play",
  sweep: "Sweeping",
  win1: "Win 1",
  win2: "Win 2",
  win3: "Win 3",
  loss1: "Loss 1",
  loss2: "Loss 2",
  loss3: "Loss 3",
};
interface G {
  id: string;
  name: string;
  frames: string[];
  last: (f: string, sz: string) => string;
  strip: string[];
}
const GAMES: G[] = [
  {
    id: "bintoss",
    name: "Swish",
    frames: ["start", "mid", ...FIN],
    last: (f, sz) =>
      at(FIN.includes(f) ? `../bintoss/${sz}-${f}.jpg` : `../round-2/bintoss/${sz}-${f}.jpg`),
    strip: ["The swipe sends it", "Off the pad", "Off the boxes", "In"],
  },
  {
    id: "curling",
    name: "Curl Champ",
    frames: ["start", "mid", "sweep", ...FIN],
    last: (f, sz) =>
      at(
        FIN.includes(f)
          ? `../curling/${sz}-${f}.jpg`
          : `../round-${f === "sweep" ? 2 : 3}/curling/${sz}-${f}.jpg`,
      ),
    strip: [
      "Slides out with the stone",
      "Lets go",
      "The camera follows, brushing",
      "Into the house",
    ],
  },
  {
    id: "freekick",
    name: "Top Bins",
    frames: ["start", "mid", ...FIN],
    last: (f, sz) => `${PREV}/${sz}-${f}.webp`,
    strip: ["The strike", "The wall jumps", "The keeper dives", "Top corner"],
  },
];
const img = (p: string, w: number, h: number, cap: string) => {
  if (!existsSync(p)) throw new Error("missing " + p);
  return `<figure style="width:${w}px"><img style="width:${w}px;height:${h}px" src="data:image/${p.endsWith("webp") ? "webp" : "jpeg"};base64,${b64(p)}"><figcaption>${cap}</figcaption></figure>`;
};
const css = `@font-face{font-family:A;src:url(data:font/woff2;base64,${b64(at("../../../../../../public/fonts/archivo-var-latin.woff2"))});font-weight:100 900}
body{margin:0;padding:52px 56px;background:#0b1024;color:#eef2ff;font-family:A;width:max-content}
h1{font-size:60px;margin:0;font-weight:800}h2{font-size:48px;margin:60px 0 0;font-weight:800}
h3{font-size:28px;margin:26px 0 14px;font-weight:800}h3 span{font-weight:500;color:#aab6da;margin-left:12px}
.r{display:flex;gap:22px;align-items:flex-start;margin-bottom:18px}.r>b{width:150px;font-size:26px;line-height:1.2;color:#aab6da;padding-top:10px}.r.new>b{color:#ffc95c}
figure{margin:0}img{border-radius:20px;display:block}
figcaption{font-size:20px;font-weight:600;margin-top:10px;color:#cdd6f2}`;
const br = await chromium.launch({ executablePath: "/opt/pw-browsers/chromium" });
async function page(html: string, out: string, dpr: number) {
  const p = await br.newPage({ viewport: { width: 800, height: 600 }, deviceScaleFactor: dpr });
  await p.setContent(`<style>${css}</style>${html}`);
  await p.evaluate(() => document.fonts.ready);
  await p.waitForTimeout(500);
  const box = (await p.locator("body").boundingBox())!;
  await p.setViewportSize({ width: Math.ceil(box.width), height: Math.ceil(box.height) });
  await p.screenshot({ path: at(out), type: "jpeg", quality: 86 });
  await p.close();
}
const row = (g: G, w: number, h: number) => {
  const sz = `${w}x${h}`,
    s = 0.72;
  const line = (cls: string, l: string, src: (f: string) => string) =>
    `<div class="r ${cls}"><b>${l}</b>${g.frames.map((f) => img(src(f), w * s, h * s, NAME[f]!)).join("")}</div>`;
  return `<h3>${w} × ${h} <span>play area ${w} × ${h - 52} px</span></h3>${line("", "Last final", (f) => g.last(f, sz))}${line("new", "Round 4", (f) => at(`../round-4/${g.id}/${sz}-${f}.jpg`))}`;
};
await page(
  `<h1>Last final beside round 4</h1>${GAMES.map((g) => `<h2>${g.name}</h2>${row(g, 390, 844)}${row(g, 375, 667)}`).join("")}`,
  "../round-4/last-final-vs-round-4.jpg",
  1.25,
);
for (const g of GAMES)
  await page(
    `<h1>${g.name}: ${{ bintoss: "one throw", curling: "one stone", freekick: "one free kick" }[g.id]}</h1>${(
      [
        [390, 844],
        [375, 667],
      ] as const
    )
      .map(
        ([w, h]) =>
          `<h3>${w} × ${h} <span>play area ${w} × ${h - 52} px</span></h3><div class="r">${g.strip.map((c, i) => img(at(`../round-4/${g.id}/${w}x${h}-m${i + 1}.jpg`), w, h, c)).join("")}</div>`,
      )
      .join("")}`,
    `../round-4/${g.id}/motion.jpg`,
    1.5,
  );
await br.close();
