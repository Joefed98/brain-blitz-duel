// Run in the repository root. Only the previous artwork comes from the archived revision.
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { chromium } from "playwright";
import { avatarMarkup } from "@/design/identity/avatars";
import { badgeRender } from "@/design/art/rewardArt";
import { avatars, gems } from "../../../avatars/avatars.json";
const dir = import.meta.dir;
const old = "08f25192f";
const cache = new Map<string, string>();
const src = (file: string, before = false) => {
  const path = "public" + file.split("?")[0];
  const key = before + path;
  if (!cache.has(key))
    cache.set(
      key,
      "data:image/webp;base64," +
        (before ? execFileSync("git", ["show", old + ":" + path]) : readFileSync(path)).toString(
          "base64",
        ),
    );
  return cache.get(key)!;
};
let serial = 0;
function avatar(id: string, before: boolean, stone: string | null = null) {
  return avatarMarkup({ id, colour: -1, gem: stone }, "a" + serial++ + "-").replace(
    /href="(\/[^"]+)"/g,
    (_, url) => 'href="' + src(url, before) + '"',
  );
}
const motion = readFileSync("src/design/components.css", "utf8")
  .split("/* Top 500.")[1]
  .split("*/")[1];
const tokens = readFileSync("src/design/tokens.css", "utf8");
const ink = ["category-attention", "category-pattern", "jz-art-sheen", "jz-wl-live"]
  .map((k) => tokens.match(new RegExp("--" + k + ": [^;]+;"))![0])
  .join("");
const css = `
 @font-face{font-family:Archivo;src:url(data:font/woff2;base64,${readFileSync("public/fonts/archivo-var-latin.woff2").toString("base64")})}
 :root{${ink}color-scheme:dark}
 *{box-sizing:border-box}body{margin:0 auto;max-width:1456px;background:#080d19;color:#eef2ff;font:16px Archivo}
 section{padding:30px;scroll-margin:80px}
 h1,h2,h3{margin:0;font-weight:800}h1{font-size:28px}h2{font-size:17px}small,b{color:#41e7fa;font-size:13px;letter-spacing:1px}
 header,nav,footer{display:flex;align-items:center;gap:12px;flex-wrap:wrap}header{justify-content:space-between;margin-bottom:22px}
 main{display:grid;gap:14px;grid-template-columns:repeat(2,minmax(0,1fr))}
 article,.track{background:#131c2d;border-radius:16px;padding:15px}
 .pair{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px;margin-top:12px}
 figure{margin:0;min-width:0;text-align:center}
 footer{justify-content:center;margin-top:10px;font-size:14px;color:#bdc8db}
 .icon{width:var(--w,280px);aspect-ratio:1;max-width:100%;display:inline-block;vertical-align:middle}
 .icon>img,.icon>svg{width:100%;height:100%;display:block;object-fit:contain}
 .track{overflow:auto;margin:14px 0}.rail{display:flex;align-items:center;width:max-content;gap:6px;margin-top:12px}
 .rail>div{display:grid;place-items:center;width:31px}.rail em{font-size:11px;color:#92a4c6;font-style:normal;margin-top:5px}
 .top{grid-template-columns:repeat(4,1fr)}.top figure{padding:20px 0}.top h2{text-align:center}
 nav{position:sticky;top:0;z-index:3;padding:16px 28px;background:#0d1423}nav a,button{font:600 14px Archivo;padding:10px 15px;cursor:pointer;border:0;border-radius:7px;text-decoration:none;color:#eef2ff;background:#23304a}
 button[aria-pressed=true],a:hover{color:#080d19;background:#41e7fa}p{color:#b9c7dc;line-height:1.45;margin:12px 0}
 @media(max-width:1050px){main{grid-template-columns:1fr}.top{grid-template-columns:1fr 1fr}}
 @media(max-width:620px){nav,section{padding:12px}nav{position:static}.top{grid-template-columns:1fr 1fr;gap:6px}.top article{padding:6px}.pair{gap:6px}h2{font-size:14px}footer{gap:6px}.icon{max-width:100%}}
 ${motion.replace('img[src^="/identity/badges/top-500.webp"]', "img.prism")}
`;
const icon = (s: string, w: number) => `<span class="icon" style="--w:${w}px">${s}</span>`;
const title = (name: string, note: string) =>
  `<header><h1>${name}</h1><small>${note}</small></header>`;
const cases = [
  ["Before", "top-500"],
  ["A · Black Prism", "top-500"],
  ["B · Eclipse", "eclipse"],
  ["C · Regent", "regent"],
];
const badge = (i: number) => {
  const key = cases[i][1];
  const url =
    i < 2
      ? src(badgeRender("top-500")!, !i)
      : "data:image/png;base64," +
        readFileSync(dir + "/alternates/" + key + ".png").toString("base64");
  return `<img alt="" class="${i === 1 ? "prism" : ""}" src="${url}">`;
};
const top =
  title("Top 500", "128 PX   /   16 PX   /   28 PX   /   56 PX") +
  `<main class="top">${cases.map(([name], i) => `<article><h2>${name}</h2><figure>${icon(badge(i), 128)}</figure><footer>${[16, 28, 56].map((px) => icon(badge(i), px)).join("")}</footer></article>`).join("")}</main>
<p>A is the build. Light travels between the glass rails. B uses a solar corona and C has a ruby crown.</p>
<footer>Lightning Strikes ${icon('<img src="' + src(badgeRender("lightning-strikes")!) + '">', 56)} ${icon(badge(1), 56)} Top 500</footer>`;
const rails =
  title("Race crew", "ALL 32   /   CATALOGUE ORDER") +
  [16, 28]
    .map(
      (px) =>
        `<div class="track">${[true, false].map((before) => `<h2>${before ? "Before" : "<b>AFTER</b>"} · ${px} px</h2><div class="rail">${avatars.map(({ slug }, i) => `<div>${icon(avatar(slug, before), px)}<em>${i + 1}</em></div>`).join("")}</div><br>`).join("")}</div>`,
    )
    .join("");
const pair = (label: string, head: string, stone: string | null = null) =>
  `<article><h2>${label}</h2><div class="pair">${[true, false].map((before) => `<figure>${icon(avatar(head, before, stone), 280)}<footer>${before ? "Before" : "<b>AFTER</b>"}${[16, 28].map((px) => icon(avatar(head, before, stone), px)).join("")}</footer></figure>`).join("")}</div></article>`;
const groups: Record<string, string> = { badge: top, rows: rails };
for (let k = 0; k < 4; k++)
  groups["crew-" + (k + 1)] =
    title("Race crew   /   0" + (k + 1), "280 PX   /   16 PX   /   28 PX") +
    "<main>" +
    avatars
      .slice(k * 8, k * 8 + 8)
      .map(({ slug, name }, i) => pair(k * 8 + i + 1 + "   ·   " + name, slug))
      .join("") +
    "</main>";
groups.stones =
  title("Gem helmets", "CAPTAIN JOULZ   /   280 PX   /   16 PX   /   28 PX") +
  "<main>" +
  Object.keys(gems)
    .map((name) => pair(name, "captain-joulz", name.toLowerCase().replaceAll(" ", "-")))
    .join("") +
  "</main>";
const doc = `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Joulz • Crew and glass</title><style>${css}</style><body>
<nav><b>JOULZ</b><a href="#badge">Top 500</a><a href="#rows">16 + 28 px</a><a href="#crew-1">Crew</a><a href="#stones">Gems</a>
<button aria-pressed="false" onclick="this.setAttribute('aria-pressed',document.documentElement.toggleAttribute('data-battery-saver'))">Battery saver</button>
<button onclick="document.querySelectorAll('.prism').forEach(i=>{i.style.animation='none';void i.offsetWidth;i.style.animation=''})">Replay light</button></nav>
${Object.entries(groups)
  .map(([k, v]) => `<section id="${k}">${v}</section>`)
  .join("")}</body></html>`;
await Bun.write(process.env.REVIEW_FILE || "/workspace/Joulz-crew-glass.html", doc);
const browser = await chromium.launch({ executablePath: "/usr/bin/chromium" });
const page = await browser.newPage({
  viewport: { width: 1360, height: 860 },
  reducedMotion: "reduce",
});
await page.setContent(doc);
await page.evaluate(async () => {
  await document.fonts.ready;
  await Promise.all([...document.images].map((i) => i.decode()));
  await Promise.all(
    [...document.querySelectorAll("image")].map((el) => {
      const i = new Image();
      i.src = el.getAttribute("href")!;
      return i.decode();
    }),
  );
});
const active = () =>
  page
    .locator(".prism")
    .first()
    .evaluate((i) => i.getAnimations().length);
if (await active()) throw new Error("Light under reduced motion");
await page.emulateMedia({ reducedMotion: "no-preference" });
await page
  .locator(".prism")
  .evaluateAll((list) => list.forEach((i) => i.getAnimations().forEach((a) => a.finish())));
await page.getByText("Replay light").click();
if (!(await active())) throw new Error("Replay failed");
await page.getByText("Battery saver").click();
if (await active()) throw new Error("Light in Battery saver");
await page.emulateMedia({ reducedMotion: "reduce" });
console.log("PASS gallery replay, Reduce Motion and Battery saver");
await page.addStyleTag({ content: "nav{display:none}" });
for (const key of Object.keys(groups))
  await page.locator("#" + key).screenshot({ path: dir + "/" + key + ".png" });
for (const width of [1360, 375, 390]) {
  await page.setViewportSize({ width, height: width === 375 ? 667 : 844 });
  const ok = await page.evaluate(
    () =>
      document.documentElement.scrollWidth === innerWidth &&
      [...document.querySelectorAll(".rail")].every(
        (rail, j) =>
          rail.children.length === 32 &&
          [...rail.querySelectorAll(".icon")].every(
            (s) => s.getBoundingClientRect().width === (j < 2 ? 16 : 28),
          ),
      ),
  );
  if (!ok) throw new Error("Review dimensions " + width);
  console.log("PASS gallery geometry", width);
}
await browser.close();
