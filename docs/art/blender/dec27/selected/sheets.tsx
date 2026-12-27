// Compare the actual WebPs with the merged batch. Run from the repo root.
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { renderToStaticMarkup } from "react-dom/server";
import { chromium } from "playwright";
import { Icon } from "@/design/components/Icon";
import { avatarMarkup } from "@/design/identity/avatars";
import { SHOP_KIT_ART } from "@/components/shop/shopKitArt.data";
import badges from "../../../badges/badges.json";
import { avatars, gems } from "../../../avatars/avatars.json";

const baseline = (file: string) => execFileSync("git", ["show", "7f8192d7a:" + file]);
const source = (file: string) => baseline("src/" + file).toString();
const money = (file: string) =>
  source(file)
    .match(/<svg[^]*?<\/svg>/)![0]
    .replaceAll("className", "class")
    .replaceAll("strokeWidth", "stroke-width")
    .replaceAll("{size}", '"100%"');
const shape = source("design/components.css")
  .split(".jz-stars > span {")[1]
  .match(/clip-path: ([^;]+)/)![1];
const tokens = source("design/tokens.css");
const token = (name: string) => tokens.match(new RegExp("--jz-" + name + ": ([^;]+)"))![1];
const before = {
  coin: money("components/app/CoinCounter.tsx"),
  joules: money("components/pass/JoulesBolt.tsx"),
  star: '<div class="star"></div>',
  ticket: renderToStaticMarkup(<Icon name="tournaments" size={22} />),
  freeze: renderToStaticMarkup(<Icon name="streak" size={22} />),
  title: renderToStaticMarkup(<Icon name="rewards" size={22} />),
};
const cache = new Map<string, string>();
function data(file: string, old: boolean) {
  const path = "public" + file.split("?")[0];
  const key = old + path;
  if (!cache.has(key))
    cache.set(
      key,
      "data:image/webp;base64," + (old ? baseline(path) : readFileSync(path)).toString("base64"),
    );
  return cache.get(key)!;
}
let serial = 0;
function picture(id: string, old: boolean, tiny: boolean) {
  const img = (path: string) => '<img src="' + data(path, old) + '">';
  if (id.startsWith("shop-"))
    return img("/shop-art/" + id.slice(5) + (tiny ? "-1x.webp" : "-3x.webp"));
  if (id in before)
    return old
      ? before[id as keyof typeof before]
      : img(SHOP_KIT_ART[id as keyof typeof before].urls[tiny ? 0 : 2]);
  if (badges.some((b) => b.slug === id)) return img("/identity/badges/" + id + ".webp");
  const [head, variant] = id.split("/");
  const markup = avatarMarkup(
    {
      id: head,
      colour: -1,
      gem: variant?.startsWith("gem-") ? variant.slice(4) : null,
      ...(variant && !variant.startsWith("gem-") ? { finish: "avatar-finish." + variant } : {}),
    },
    "sheet" + serial++ + "-",
  );
  // The previous Lightning Core used the whole viewBox for the helmet alone.
  const art =
    old && variant === "lightning-core"
      ? markup
          .replace('<g transform="translate(8 1.5) scale(.84)">', "")
          .replace(/<\/g><\/svg>$/, "</svg>")
      : markup;
  return art.replace(/href="(\/[^"]+)"/g, (_, file) => 'href="' + data(file, old) + '"');
}
const browser = await chromium.launch({ executablePath: "/usr/bin/chromium" });
const page = await browser.newPage();
const font = readFileSync("public/fonts/archivo-var-latin.woff2").toString("base64");
const gallery: string[] = [];
async function sheet(key: string, title: string, rows: string[][], px: number, columns: number) {
  const width = columns * (2 * px + 90) + 60;
  await page.setViewportSize({ width, height: 900 });
  const cards = rows
    .map(
      ([id, label]) =>
        `<article><h2>${label}</h2>${[true, false]
          .map(
            (old) => `<section>
    <div class="art">${picture(id, old, false)}</div><footer><b>${old ? "Before" : "After"}</b>
    <div class="art tiny">${picture(id, old, true)}</div>16 px</footer></section>`,
          )
          .join("")}</article>`,
    )
    .join("");
  gallery.push(
    `<div id="${key}" style="--px:${px}px"><header><h2>${title}</h2><small>${px} PX + 16 PX</small></header><main>${cards}</main></div>`,
  );
  await page.setContent(`<style>
  @font-face{font-family:Archivo;src:url(data:font/woff2;base64,${font})}
  *{box-sizing:border-box}body{margin:0;background:#080d19;color:#eef2ff;font:16px Archivo;padding:32px}
  header,footer{display:flex;align-items:center;gap:10px}header{justify-content:space-between;margin-bottom:24px}
  small{letter-spacing:2px;font-weight:800}h1{margin:0;font-size:29px}
  main{display:grid;grid-template-columns:repeat(${columns},1fr);gap:14px}
  article{border-radius:14px;background:#141c2d;display:grid;grid-template-columns:1fr 1fr;gap:14px;padding:18px}
  section{display:grid;justify-items:center}h2{grid-column:1/-1;font-size:18px;margin:0}
  .art{width:${px}px;height:${px}px;display:grid;place-items:center;color:#b5c6dd}
  .art>img,.art>svg,.star{width:100%!important;height:100%!important;display:block;object-fit:contain}
  .tiny{width:16px;height:16px}footer{margin-top:14px;font-size:13px;color:#b5c6dd}
  section:last-child b,small{color:#22e4ff}
  .jz-coin-face{fill:${token("gold")}}.jz-coin-ring{fill:none;stroke:${token("gold-ledge")};stroke-width:1.2}
  .jz-coin-bolt{fill:${token("on-gold")}}.joules-bolt{color:${token("joules")}}
  .star{background:${token("gold-metal")};clip-path:${shape}}
  </style><header><h1>${title}</h1><small>JOULZ &nbsp; / &nbsp; ${px} PX + 16 PX</small></header><main>${cards}</main>`);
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
  await page.screenshot({
    path: import.meta.dir + "/" + key + ".png",
    fullPage: true,
    animations: "disabled",
  });
}
await sheet(
  "balances",
  "Balances, stars and pass rewards",
  [
    ["coin", "Joulz · Sunburst"],
    ["joules", "Joules · Peridot Cell"],
    ["star", "Earned star · Cut Gold"],
    ["ticket", "Ticket · Brass"],
    ["freeze", "Streak freeze · Sapphire"],
    ["title", "Title · Ice and Silver"],
    ["shop-coin", "Shop · Joulz"],
    ["shop-joules", "Pass · Joules"],
  ],
  132,
  3,
);
await sheet(
  "competition",
  "Competitive badges",
  badges.filter((b) => b.group === "competitive").map((b) => [b.slug, b.name + " · " + b.rarity]),
  128,
  3,
);
for (let i = 0; i < 4; i++)
  await sheet(
    "crew-" + (i + 1),
    "Race crew   /   0" + (i + 1),
    avatars.slice(i * 8, i * 8 + 8).map((a) => [a.slug, a.name]),
    280,
    2,
  );
await sheet(
  "finishes",
  "Captain Joulz   /   Equipment",
  ["chrome", "carbon", "comic-ink", "wireframe", "holographic", "lightning-core", "neon-glow"].map(
    (v) => ["captain-joulz/" + v, v],
  ),
  280,
  2,
);
await sheet(
  "gems",
  "Captain Joulz   /   Gems",
  Object.keys(gems).map((v) => ["captain-joulz/gem-" + v.toLowerCase().replaceAll(" ", "-"), v]),
  280,
  2,
);
// The review file is a portable copy of the same comparisons with a native-size strip.
if (process.env.REVIEW_FILE) {
  const shop = [
    "avatar-finish.chrome",
    "avatar-finish.carbon",
    "avatar-finish.comic-ink",
    "avatar-finish.neon-glow",
    "avatar-finish.holographic",
    "avatar-finish.lightning-core",
    "avatar-finish.wireframe",
    "avatar-accessory.neon-bolt",
    "frame.diamond",
    "frame.gold",
    "frame.obsidian",
    "celebration.circuit-overload",
    "celebration.confetti-pop",
    "celebration.fireworks",
    "celebration.gold-rush",
    "celebration.power-surge",
    "celebration.shockwave",
    "celebration.spotlight",
  ];
  const previews = shop
    .map(
      (id) =>
        `<article><h2>${id.split(".")[1].replaceAll("-", " ")}</h2>${[true, false].map((old) => `<section><img width="560" height="350" src="${data("/shop/" + id + ".webp", old)}"><footer><b>${old ? "Before" : "After"}</b></footer></section>`).join("")}</article>`,
    )
    .join("");
  const style = await page.locator("style").first().textContent();
  const review = `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Joulz • Selected art</title><style>${style}
 body{max-width:1536px;margin:auto}nav{display:flex;gap:8px;flex-wrap:wrap;padding:14px 0;position:sticky;top:0;z-index:1;background:#080d19}
 a,button{font:600 15px Archivo;border:0;border-radius:8px;padding:11px 15px;color:#eef2ff;background:#1d2941;text-decoration:none;cursor:pointer}
 button[aria-pressed=true],a:hover{color:#080d19;background:#22e4ff}
 body>div{scroll-margin:100px;padding-top:20px}header h2{font-size:22px}
 main{grid-template-columns:repeat(auto-fit,minmax(min(100%,calc(2 * var(--px) + 60px)),1fr))}
 .art:not(.tiny){width:min(var(--px),100%);height:auto;aspect-ratio:1}section{min-width:0}
 .compact main{grid-template-columns:repeat(auto-fit,minmax(min(100%,295px),1fr))}
 .compact section>.art,.compact small,.compact #shop{display:none}
 #shop main{grid-template-columns:1fr}#shop img{max-width:100%;height:auto}#shop h2{text-transform:capitalize}
 @media(max-width:660px){body{padding:12px}nav{position:static}article{padding:12px;gap:6px}footer{gap:5px;font-size:12px}header small{display:none}}
 </style><body><h1>Joulz &nbsp; / &nbsp; Selected art</h1>
 <nav><button aria-pressed="false" onclick="this.setAttribute('aria-pressed',document.body.classList.toggle('compact'))">16 px only</button>
 <a href="#balances">Rewards</a><a href="#competition">Badges</a><a href="#crew-1">Race crew</a><a href="#finishes">Finishes</a><a href="#gems">Gems</a><a href="#shop" onclick="document.body.classList.remove('compact');document.querySelector('button').setAttribute('aria-pressed','false')">Shop</a></nav>
 ${gallery.join("")}<div id="shop"><header><h2>Shop previews</h2><small>560 × 350 PX</small></header><main>${previews}</main></div></body></html>`;
  await Bun.write(process.env.REVIEW_FILE, review);
}
await browser.close();
