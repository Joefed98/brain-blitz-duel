// Run from the repository root after go.py. Chromium rasterises the existing markup and the Cycles plates.
import { renderToStaticMarkup as html } from "react-dom/server";
import { readFileSync as read } from "node:fs";
import { chromium } from "playwright";
import { JoulesBolt } from "@/components/pass/JoulesBolt";
import { Icon } from "@/design/components/Icon";
import { avatarMarkup } from "@/design/identity/avatars";
import badges from "../../../badges/badges.json";
const dir = import.meta.dir;
const output = process.env.OUTPUT || "/tmp/Joulz-round-2.html";
const inline = (path: string, mime = "image/webp") =>
  "data:" + mime + ";base64," + read(path).toString("base64");
const source = (file: string) => read("src/" + file, "utf8");
const coin = source("components/app/CoinCounter.tsx")
  .match(/<svg[^]*?<\/svg>/)![0]
  .replaceAll("className", "class")
  .replaceAll("{size}", '"100%"');
const starShape = source("design/components.css")
  .split(".jz-stars > span {")[1]
  .match(/clip-path: ([^;]+)/)![1];
const colors = source("design/tokens.css");
const token = (name: string) => colors.match(new RegExp("--jz-" + name + ": ([^;]+)"))![1];
const font = inline("public/fonts/archivo-var-latin.woff2", "font/woff2");
const skins = ["captain-joulz", "moon-climb", "coral-pop", "spacewalk", "apex"];
let serial = 0;
const glyphs = { ticket: "tournaments", freeze: "streak", title: "rewards" } as const;
function current(id: string) {
  if (id === "coin") return coin;
  if (id === "joules") return html(<JoulesBolt />);
  if (id === "star") return '<div class="star"></div>';
  if (id in glyphs) return html(<Icon name={glyphs[id as keyof typeof glyphs]} size={22} />);
  if (skins.includes(id))
    return avatarMarkup({ id, colour: -1, gem: null }, "face" + serial++ + "-").replace(
      /href="\/([^"?]+)(?:\?[^"]*)?"/g,
      (_, file) => 'href="' + inline("public/" + file) + '"',
    );
  return '<img alt="" src="' + inline("public/identity/badges/" + id + ".webp") + '">';
}
type Row = [string, string, string[], string[]];
const people: Row[] = skins.map((id, i) => [
  id,
  ["Captain Joulz", "Moon Climb", "Coral Pop", "Spacewalk", "Apex"][i],
  ["A", "C"],
  ["Race crew", "Night masks"],
]);
const forms = [
  "Shield",
  "Medallion",
  "Ribbon medal",
  "Orbit",
  "Hexagon",
  "Ribbon medal",
  "Orbit",
  "Winged shield",
  "Prism",
  "Crowned shield",
  "Crowned medallion",
];
const competitive: Row[] = badges
  .filter((d) => d.group === "competitive")
  .map((d, i) => [d.slug, d.name, [""], [d.rarity + " · " + forms[i]]]);
const sections: { id: string; name: string; description: string; rows: Row[] }[] = [
  {
    id: "mint",
    name: "Currencies and stars",
    description: "Gold for the coin and the earned star. Electric lime for Joules.",
    rows: [
      ["coin", "Joulz", ["A", "B"], ["Sunburst", "Midnight enamel"]],
      ["joules", "Joules", ["B", "C"], ["Peridot cell", "Split ring"]],
      ["star", "Earned star", ["A", "B"], ["Cut gold", "Inset diamond"]],
    ],
  },
  {
    id: "crew",
    name: "Avatars",
    description: "A keeps the racing helmets. C uses angular masks and narrow visors.",
    rows: people,
  },
  {
    id: "badges",
    name: "Competitive badges",
    description:
      "Copper, jade, red, violet and gold mark the five rarities. Each step adds a light below the symbol.",
    rows: competitive,
  },
  {
    id: "pass",
    name: "Pass rewards",
    description: "A brass ticket, a sapphire freeze and two settings for the title jewel.",
    rows: [
      ["ticket", "Ticket", ["A"], ["Brass"]],
      ["freeze", "Streak freeze", ["B"], ["Sapphire"]],
      ["title", "Title", ["A", "B"], ["Ruby and gold", "Ice and silver"]],
    ],
  },
];
const style = `
@font-face{font-family:Archivo;src:url(${font})}
*{box-sizing:border-box}
:root{color-scheme:dark;--slot:264px;--slate:#141c2d;--fg:#eef2ff;--muted:#b5c6dd;--cyan:#22e4ff}
body{margin:0;background:#080d19;color:var(--fg);font:16px Archivo}
header,nav,section{margin:auto;max-width:1750px}
header,section{padding:32px 36px}
header{display:flex;align-items:center;justify-content:space-between;gap:20px;flex-wrap:wrap}
nav{padding:12px 36px;display:flex;gap:10px;flex-wrap:wrap;position:sticky;top:0;z-index:2;background:#0e1423}
a,button{font:700 15px Archivo;background:#1e2b46;border:0;padding:12px 16px;color:var(--fg);text-decoration:none;border-radius:7px;cursor:pointer}
button[aria-pressed=true],a:hover{color:#070a10;background:var(--cyan)}
small{font-size:13px;font-weight:800;color:var(--cyan);letter-spacing:2px}
h1,h2,p{margin:0}h1,h2{font-weight:850;font-stretch:115%}h1{font-size:34px}h2{margin:10px 0 6px;font-size:30px}
p{color:var(--muted);line-height:1.4}section{scroll-margin-top:72px}
.rows{display:grid;gap:12px;margin-top:22px}
article{display:grid;grid-template-columns:166px 1fr;align-items:center;gap:8px;break-inside:avoid}
h3{font-size:19px;margin:0 0 5px}
.label{color:var(--muted);font-size:14px}
.options{display:grid;grid-template-columns:repeat(var(--n),minmax(0,1fr));gap:8px}
figure{display:flex;flex-direction:column;align-items:center;background:var(--slate);padding:14px 0 16px;gap:10px;border-radius:12px;margin:0}
figure:first-child{background:#101625}
figcaption{font-weight:700;font-size:16px;text-align:center}
figure:first-child figcaption{color:var(--muted)}
strong{color:var(--cyan);padding-right:9px}
.art{width:min(100%,var(--slot));aspect-ratio:1;display:grid;place-items:center;flex:none;color:#b5c6dd}
.art>img,.art>svg,.star{width:100%!important;height:100%!important;display:block;object-fit:contain}
.art.tiny{width:16px;height:16px}
.mini{display:flex;align-items:center;gap:10px;font-size:13px;color:var(--muted)}
.jz-coin-face{fill:${token("gold")}}.jz-coin-ring{fill:none;stroke:${token("gold-ledge")};stroke-width:1.2}.jz-coin-bolt{fill:${token("on-gold")}}.joules-bolt{color:${token("joules")}}
.star{background:${token("gold-metal")};clip-path:${starShape}}
#badges .rows{grid-template-columns:repeat(2,minmax(0,1fr))}
#badges article{grid-template-columns:1fr;gap:12px;margin-bottom:8px;background:#101625;padding:16px;border-radius:12px}
#badges figure:first-child{background:#0b1020}
#badges .caption{display:flex;align-items:center;justify-content:space-between;gap:4px}
#badges h3{margin:0}
body[data-size=full]{--slot:512px}
body[data-size=full] #badges .rows{grid-template-columns:1fr}
body[data-size=full] article{grid-template-columns:1fr}body[data-size=full] #badges article{padding:16px 0}body[data-size=full] #badges h3{padding-left:16px}
body[data-size=full] .options{grid-template-columns:repeat(var(--n),minmax(512px,1fr));overflow:auto}
body[data-size=tiny] .art:not(.tiny){display:none}
body[data-size=tiny] figure{padding:12px 0}
body[data-size=tiny] .rows{gap:6px}
body[data-size=tiny] section{padding-top:20px;padding-bottom:20px}
@media(max-width:970px){#badges .rows{grid-template-columns:1fr}article{grid-template-columns:1fr}header,section,nav{padding:16px}nav{position:static}figcaption{font-size:13px}#badges article{padding:8px}strong{display:block;padding:0}section{scroll-margin:0}.options{align-items:stretch}figure{justify-content:space-between}.mini{gap:4px}#badges .caption{display:block}}
`;
const sources = new Map<string, string>();
function group(s: (typeof sections)[number], i: number) {
  const rows = s.rows
    .map(([id, title, keys, labels]) => {
      const cells = ["today", ...keys]
        .map((key, j) => {
          const name = key + id;
          if (j) sources.set(name, inline("/tmp/r2/" + name + ".png", "image/png"));
          if (j) sources.set("tiny-" + name, inline("/tmp/r2small/" + name + ".png", "image/png"));
          const draw = (prefix = "") =>
            j ? '<img alt="" data-src="' + prefix + name + '">' : current(id);
          return (
            "<figure><figcaption>" +
            (j ? (key ? "<strong>" + key + "</strong>" : "") + labels[j - 1] : "Today") +
            '</figcaption><div class="art">' +
            draw() +
            '</div><div class="mini"><div class="art tiny">' +
            draw("tiny-") +
            "</div>16 px</div></figure>"
          );
        })
        .join("");
      return (
        '<article><div class="caption"><h3>' +
        title +
        '</h3></div><div class="options" style="--n:' +
        (keys.length + 1) +
        '">' +
        cells +
        "</div></article>"
      );
    })
    .join("");
  return (
    '<section id="' +
    s.id +
    '"><small>JOULZ &nbsp; / &nbsp; ROUND 02 &nbsp; / &nbsp; 0' +
    (i + 1) +
    "</small><h2>" +
    s.name +
    "</h2><p>" +
    s.description +
    '</p><div class="rows">' +
    rows +
    "</div></section>"
  );
}
const content = sections.map(group).join("");
const doc = `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Joulz · Second look</title><style>${style}</style><body data-size="sheet"><header><h1>Joulz / Second look</h1><p>Use 100% zoom for the 16 px studies. Small renders simplify the metalwork and brighten the enamel. Scroll across full-size rows on narrow screens.</p></header><nav>${sections.map((s) => '<a href="#' + s.id + '">' + s.name + "</a>").join("")}<button value="sheet" aria-pressed="true">Compare</button><button value="full" aria-pressed="false">Full size · 512 px</button><button value="tiny" aria-pressed="false">16 px only</button></nav>${content}<script>
const sources=${JSON.stringify(Object.fromEntries(sources))}
for(const img of document.querySelectorAll("img[data-src]"))img.src=sources[img.dataset.src]
for(const button of document.querySelectorAll("button"))button.onclick=()=>{
 const current=[...document.querySelectorAll('section')].find(s=>s.getBoundingClientRect().bottom>100)
 document.body.dataset.size=button.value
 for(const other of document.querySelectorAll("button"))other.setAttribute("aria-pressed",String(button===other))
 current?.scrollIntoView()
}
</script></body></html>`;
await Bun.write(output, doc);
const browser = await chromium.launch({
  executablePath: "/usr/bin/chromium",
  args: ["--no-sandbox"],
});
const page = await browser.newPage({ viewport: { width: 1220, height: 840 } });
await page.setContent(doc);
await page.evaluate(async () => {
  await document.fonts.ready;
  await Promise.all([...document.images].map((i) => i.decode()));
});
const still = await page.addStyleTag({ content: "nav,header{display:none!important}" });
for (const section of sections) {
  await page.locator("#" + section.id).screenshot({ path: dir + "/" + section.id + ".png" });
}
await page.evaluate(() => (document.body.dataset.size = "full"));
await page.setViewportSize({ width: 1656, height: 900 });
for (const section of sections) {
  await page
    .locator("#" + section.id)
    .screenshot({ path: (process.env.FULL || "/tmp/full") + "/" + section.id + ".png" });
}
await page.evaluate(() => (document.body.dataset.size = "tiny"));
await page.setViewportSize({ width: 1024, height: 900 });
const compact = await page.addStyleTag({
  content: `
body{display:grid;grid-template-columns:1fr 1fr;align-content:start}
section{padding:15px 16px;width:100%;margin:0}
section p,small,.mini{font-size:0}
section h2{font-size:21px;margin:0}
section small,section p{display:none}
#badges{grid-column:2;grid-row:1/4}
#badges .rows{grid-template-columns:1fr}
#badges article,article{grid-template-columns:124px 1fr;gap:6px;padding:0;background:none}
#badges h3,h3{font-size:14px}
figcaption{font-size:12px}
.mini{gap:0}
figure{gap:6px}
strong{padding-right:4px}
.rows{margin-top:10px}
`,
});
await page.locator("body").screenshot({ path: dir + "/pixels.png" });
await compact.evaluate((el) => el.remove());
await still.evaluate((el) => el.remove());
for (const [w, h] of [
  [1720, 970],
  [375, 667],
  [390, 844],
]) {
  await page.setViewportSize({ width: w, height: h });
  for (const mode of ["full", "tiny", "sheet"]) {
    await page.locator('button[value="' + mode + '"]').click();
    const dimensions = await page.evaluate(() => {
      const correct = (q: string, px: number) =>
        [...document.querySelectorAll(q)].every((el) => {
          const r = el.getBoundingClientRect();
          return r.width === px && r.height === px;
        });
      return {
        mode: document.body.dataset.size,
        small: correct(".art.tiny", 16),
        large: correct(".art:not(.tiny)", 512),
        fits: document.documentElement.scrollWidth <= innerWidth,
        count: document.querySelectorAll(".tiny").length,
      };
    });
    console.log(w, mode, dimensions);
    if (
      dimensions.count !== 53 ||
      dimensions.mode !== mode ||
      !dimensions.small ||
      !dimensions.fits ||
      (mode === "full" && !dimensions.large)
    )
      throw Error("Review layout");
  }
}
await browser.close();
