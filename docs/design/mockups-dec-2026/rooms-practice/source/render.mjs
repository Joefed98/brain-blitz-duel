// node render.mjs <out folder> [id filter]: draws every frame in Chromium at 2x (TV 1x), saves WebP, and measures it:
// no "…", no text cut or outside its box or the screen, no text under 13 px (28 px on the TV), no target under 44 px.
import { chromium } from "playwright"; import fs from "fs"; import { spawnSync } from "child_process"; import { frames } from "./kit.mjs";
const [out, want, base = "http://localhost:8770"] = process.argv.slice(2); fs.mkdirSync(out, { recursive: true });
for (const m of ["rooms", "tv", "untimed", "welcome", "r2tv", "r2clock", "r2welcome", "r3welcome", "r4"]) if (fs.existsSync(new URL(`./${m}.mjs`, import.meta.url))) await import(`./${m}.mjs`);
const css = fs.readdirSync(new URL(".", import.meta.url)).filter((f) => f.endsWith(".css")).map((f) => `<link rel=stylesheet href=/src/${f}>`).join("");
const todo = frames.filter((f) => !want || want.split(",").some((x) => `${f.id}-${f.w}`.startsWith(x) || f.id.startsWith(x)));
const b = await chromium.launch({ executablePath: "/opt/pw-browsers/chromium" }); let bad = 0;
const one = async () => { const pages = {}; for (let f; (f = todo.shift());) { const tv = f.w > 1000, k = tv ? 1 : 2;
  const p = (pages[k] ??= await b.newPage({ deviceScaleFactor: k })); await p.setViewportSize({ width: f.w, height: f.h });
  await p.goto(base + "/src/blank.html"); await p.setContent(`<!doctype html><html class="dark" data-theme="dark"><head><meta charset=utf-8><base href="${base}/"><link rel=stylesheet href=/m/app.css>${css}</head><body>${f.html}</body></html>`);
  await p.evaluate(async () => { await document.fonts.ready; await Promise.all([...document.images].map((i) => i.decode().catch(() => console.error("img " + i.src)))); });
  await p.addStyleTag({ content: "*,*::before,*::after{animation:none!important;transition:none!important}" }); await p.waitForTimeout(60);
  await p.evaluate(() => document.querySelectorAll("[data-fit]").forEach((e) => { let k = +(getComputedStyle(e).fontStretch.replace("%", "")) || 100, z = parseFloat(getComputedStyle(e).fontSize); const min = +(e.dataset.fit || 13); e.style.whiteSpace = "nowrap"; while (e.scrollWidth > e.clientWidth && k > 64) e.style.fontStretch = (k -= 2) + "%"; while (e.scrollWidth > e.clientWidth && z > min) e.style.fontSize = (z -= 0.5) + "px"; }));
  const notes = await p.evaluate(([tv]) => { const N = [], W = innerWidth, H = innerHeight, min = tv ? 28 : 13;
    const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); let t;
    while ((t = w.nextNode())) { const s = t.textContent.trim(), e = t.parentElement; if (!s || e.closest("style,script,[data-pic],.sr-only")) continue; const cs = getComputedStyle(e); if (cs.visibility === "hidden" || +cs.opacity === 0) continue;
      if (/…|\.\.\./.test(s)) N.push("dots: " + s); const r = document.createRange(); r.selectNodeContents(t); const q = r.getBoundingClientRect(); if (!q.width) continue;
      const fs = parseFloat(cs.fontSize) * (e.closest("svg") ? 1 : 1); if (fs < min && !e.closest("[data-small]")) N.push(`small ${fs}: ${s}`);
      if (q.left < -0.5 || q.right > W + 0.5 || q.top < -0.5 || q.bottom > H + 0.5) { if (!e.closest("[data-bleed]")) N.push("off screen: " + s); }
      if (tv && !e.closest("[data-bleed]") && (q.left < 36 || q.right > W - 36 || q.top < 30 || q.bottom > H - 24)) N.push("TV edge: " + s);
      for (let a = e; a && a !== document.body; a = a.parentElement) { const c = getComputedStyle(a); if (c.overflowX !== "visible" || c.clipPath !== "none") { const z = a.getBoundingClientRect(); if ((q.left < z.left - 1 || q.right > z.right + 1 || q.top < z.top - 3 || q.bottom > z.bottom + 3) && !e.closest("[data-bleed]")) N.push(`cut by ${a.className || a.tagName}: ${s}`); } if (a.scrollWidth > a.clientWidth + 1 && c.overflowX === "hidden" && a.clientWidth && !a.matches(".ph,.tv,[data-bleed]") && !a.querySelector("img,[data-bleed],[data-pic]")) N.push(`wide ${a.className}: ${s}`); } }
    document.querySelectorAll("button,[data-tap]").forEach((e) => { const r = e.getBoundingClientRect(); if (r.width && (r.height < 43.5 || r.width < 43.5) && !e.closest("[data-pic]")) N.push(`target ${r.width | 0}x${r.height | 0}: ${e.textContent.trim()}`); if (r.bottom > H + 1 && !e.closest("[data-bleed]")) N.push("button off: " + e.textContent.trim()); });
    document.querySelectorAll(".lit,.jz-btn,[data-tap],.spad,.sph").forEach((e) => { const r = e.getBoundingClientRect(); if (r.bottom > H - 6 && !e.closest("[data-bleed]") && !e.classList.contains("sp")) N.push(`too low by ${(r.bottom - H) | 0}: ${e.className}`); });
    return [...new Set(N)]; }, [tv]);
  if (notes.length) { bad += notes.length; console.log(`${f.id}-${f.w}x${f.h}\n   ` + notes.join("\n   ")); }
  const png = `${out}/${f.id}-${f.w}x${f.h}.png`; await p.screenshot({ path: png }); } };
await Promise.all([1, 2, 3, 4].map(one)); await b.close(); console.log(bad ? `${bad} notes` : "all frames measure clean");
