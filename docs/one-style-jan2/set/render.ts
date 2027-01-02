/** Draws the proposed set, dark and light, to set.png: bun docs/one-style-jan2/set/render.ts */
import { existsSync } from "node:fs";
import { chromium } from "playwright";

const tokens = await Bun.file("src/design/tokens.css").text();
const css = await Bun.file("docs/one-style-jan2/set/set.css").text();
// The light values sit on <html data-theme="light">; the sheet's right half needs them on a box of its own.
const scoped = tokens.replaceAll(/:root\[data-theme="light"\]|html\[data-theme="light"\]/g, '.half[data-theme="light"]').replaceAll('url("/fonts/', 'url("http://127.0.0.1:4791/fonts/');
const chevron = `<svg width="44" height="44" viewBox="0 0 44 44" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M25 15l-7 7 7 7"/></svg>`;
const half = (theme: string) => `<div class="half" data-theme="${theme}">
<div class="head">${chevron}<h1>One style</h1><span class="cap meta">${theme === "light" ? "Light" : "Dark"}</span></div>
<h2>Type: seven sizes, four weights</h2><div class="type">
<span style="font:800 48px/52px var(--jz-font);font-stretch:120%">1,482</span><span class="cap">Moment 48, 800</span>
<span style="font:800 32px/38px var(--jz-font);font-stretch:115%">You win</span><span class="cap">Display 32, 800</span>
<h1>Page title</h1><span class="cap">Title 24, 800</span>
<span style="font:800 20px/26px var(--jz-font);font-stretch:115%">Section and card title</span><span class="cap">Heading 20, 800</span>
<span style="font:700 17px/22px var(--jz-font)">Button and lead line</span><span class="cap">Body 17, 700</span>
<span style="font:600 15px/20px var(--jz-font)">Rows, names, secondary lines</span><span class="cap">Label 15, 600 or 700</span>
<span class="cap">Meta, counts, captions</span><span class="cap">Caption 13, 600</span></div>
<h2>Shape and space</h2><div class="sw">${[["4", "bars"], ["8", "segment"], ["12", "control"], ["16", "card"], ["20", "sheet"], ["99", "pill"]].map(([r, n]) => `<div><div class="box" style="border-radius:${r}px"></div><span class="cap">${r === "99" ? "" : `${r} `}${n}</span></div>`).join("")}</div>
<div class="sw" style="margin-top:16px">${[4, 8, 12, 16, 20, 24, 32, 48].map((s) => `<div><div class="sp" style="width:${s}px;margin-inline:auto"></div><span class="cap">${s}</span></div>`).join("")}</div>
<h2>Buttons: 60, 52 and 44 high</h2><div class="g"><div class="row"><span class="btn gold l">Find a match</span></div>
<div class="row"><span class="btn gold">Play</span><span class="btn sec">Create room</span><span class="btn quiet">See all</span></div>
<div class="row"><span class="btn gold s">Accept</span><span class="btn sec s">Decline</span><span class="btn sec s press">Pressed</span><span class="btn sec s focus">Focus</span><span class="btn sec s off">Off</span></div></div>
<div class="two g"><div><h2>Card</h2><div class="card"><span style="font:800 20px/26px var(--jz-font);font-stretch:115%">Tournaments</span><p class="cap" style="margin:4px 0 12px">Lit face, light top edge, one shadow</p><div class="bar"><i></i></div></div></div>
<div><h2>Feature card</h2><div class="card feature"><span style="font:700 15px/20px var(--jz-font);color:${theme === "light" ? "#0A6C80" : "var(--jz-cyan)"}">This week</span><br><span style="font:800 20px/26px var(--jz-font);font-stretch:115%">City Lights</span><p class="cap" style="margin-top:4px">The same card, cut and lit in one colour</p></div></div></div>
<div class="two g"><div><h2>List row</h2><div class="card list">${[["Maya", "520", "#8FD3FF", ""], ["Sol", "492", "#B38CFF", " me"], ["Bea", "486", "#7BE0A0", ""]].map(([n, s, c, me]) => `<div class="li${me}"><span class="disc" style="background:${c}"></span><span><b>${n}</b><span class="cap">${me ? "You" : "+172"}</span></span><span class="n">${s}</span></div>`).join("")}</div></div>
<div><h2>Input</h2><div class="g"><span class="in ph">Display name</span><span class="in f">Polar Cheetah</span><span class="in e">Name taken</span></div></div></div>
<h2>Switch and chips</h2><div class="g"><div class="seg"><span class="on">Puzzles</span><span>Arcade</span><span>Both</span></div><div class="row"><span class="chip on">Everything</span><span class="chip">Friends</span><span class="chip tint" style="--c:var(--category-logic)"><i></i>Logic</span><span class="chip tint" style="--c:var(--category-speed)"><i></i>Speed</span><span class="chip" style="color:var(--jz-text-3);--c:var(--jz-lit-line)"><i></i>Word</span></div></div>
<h2>Sheet and tab bar</h2><div class="sheet"><div class="grab"></div><div class="head"><svg width="44" height="44" viewBox="0 0 44 44" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M16 16l12 12M28 16L16 28"/></svg><span style="font:800 20px/26px var(--jz-font);font-stretch:115%">Room settings</span></div><div class="row" style="margin-top:8px"><span class="btn gold">Save settings</span></div></div>
<div class="tabs">${["Home", "Games", "Compete", "Shop", "You"].map((t, i) => `<span class="${i === 0 ? "cur" : ""}"><svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor"><rect x="4" y="4" width="16" height="16" rx="5"/></svg>${t}</span>`).join("")}</div></div>`;
const server = Bun.serve({ port: 4791, hostname: "127.0.0.1", fetch: (r) => {
  const path = new URL(r.url).pathname;
  if (path === "/") return new Response(`<!doctype html><meta charset=utf-8><style>${scoped}${css}</style>${half("dark")}${half("light")}`, { headers: { "content-type": "text/html" } });
  return new Response(Bun.file(`public${path}`), { headers: { "access-control-allow-origin": "*" } });
} });
const browser = await chromium.launch(existsSync("/opt/pw-browsers/chromium") ? { executablePath: "/opt/pw-browsers/chromium" } : {});
const page = await browser.newPage({ viewport: { width: 1640, height: 900 }, deviceScaleFactor: 2 });
await page.goto("http://127.0.0.1:4791/");
await page.evaluate(() => document.fonts.ready.then(() => undefined));
await page.screenshot({ path: "docs/one-style-jan2/set/set.png", fullPage: true });
await browser.close();
server.stop(true);
