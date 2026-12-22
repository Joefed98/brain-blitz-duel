// node header.mjs <out dir> [game …] : photographs the app's own header (vite on port 5190) for each frame of the mockups. Only its state is set: time left, place on the race line, score.
import { createRequire } from "node:module";
import { mkdirSync } from "node:fs";
const { chromium } = createRequire(import.meta.url)("playwright");
const [out, ...only] = process.argv.slice(2);
mkdirSync(out, { recursive: true });
// frame: [seconds left, place on the line 0 to 1, score]
const G = {
  flip: [60, { start: [60, 0, 0], mid: [41, 0.28, 41], crash: [43, 0.25, 37], win: [9, 1, 187], loss: [0, 0.93, 139] }],
  ricochet: [60, { start: [60, 0, 0], mid: [33, 0.46, 68], hit: [31, 0.46, 68], win: [22, 1, 191], loss: [0, 0.92, 137] }],
  swing: [90, { start: [90, 0, 0], mid: [58, 0.37, 55], tunnel: [47, 0.52, 77], chase: [24, 0.80, 119], fall: [51, 0.44, 65], win: [13, 1, 184], loss: [0, 0.95, 141] }],
  nightshift: [105, { start: [105, null, 0], mid: [71, null, 45], after: [64, null, 55], spotted: [52, null, 45], win: [38, null, 200], loss: [0, null, 100] }],
};
const b = await chromium.launch({ executablePath: "/opt/pw-browsers/chromium", args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
for (const [game, [limit, frames]] of Object.entries(G)) {
  if (only.length && !only.includes(game)) continue;
  const p = await (await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 })).newPage();
  await p.goto(`http://127.0.0.1:5190/practice?game=${game}`, { timeout: 120000, waitUntil: "commit" });
  const ready = p.getByRole("button", { name: /ready/i }).first();
  await ready.waitFor({ timeout: 240000 });
  await ready.click();
  await p.locator(".game-frame-header .game-timer").first().waitFor({ timeout: 60000 });
  await p.waitForTimeout(7000);
  await p.screenshot({ path: `${out}/today-${game}.png` });
  for (const [n, [left, at, score]] of Object.entries(frames)) for (const [width, height] of [[390, 844], [375, 667]]) {
    await p.setViewportSize({ width, height });
    await p.waitForTimeout(250);
    const clip = await p.evaluate(({ left, limit, at, score }) => {
      const h = document.querySelector(".game-frame-header"), t = h.querySelector(".game-timer"), q = left / limit;
      h.querySelectorAll("[data-mock]").forEach((e) => e.remove());
      t.dataset.timerStep = left <= 10 ? 5 : Math.min(3, Math.floor(((limit - left) * 4) / (limit - 10))) + 1;
      const f = t.querySelector(".timer-ring-fill"); f.classList.remove("is-smooth"); f.style.transition = "none"; f.setAttribute("stroke-dashoffset", 100 - q * 100); q <= 0 ? f.setAttribute("data-empty", "") : f.removeAttribute("data-empty");
      const m = t.querySelector("[data-timer-motif]"); if (m) m.style.display = left <= 10 ? "none" : "";
      if (left <= 10) { t.dataset.timerDigits = left; t.insertAdjacentHTML("beforeend", `<span data-mock data-countdown-digit class="game-timer-digit">${left}</span>`); } else delete t.dataset.timerDigits;
      const v = h.querySelector(".game-frame-score-value"); if (v) v.textContent = score;
      if (at !== null) {
        const cell = (r, c) => `<rect class="${(r + c) % 2 ? "race-flag-light" : "race-flag-dark"}" x="${3 + c * 5}" y="${2 + r * 4.5}" width="5" height="4.5"/>`;
        const flag = `<svg class="race-strip-flag" viewBox="0 0 16 22" width="16" height="22"><rect class="race-flag-pole" x="1" y="2" width="1.6" height="19"/>${[0, 1, 2].flatMap((r) => [0, 1].map((c) => cell(r, c))).join("")}</svg>`;
        h.querySelector(".game-frame-left").insertAdjacentHTML("beforeend", `<div data-mock class="game-frame-line"><div class="game-frame-line-slot"><div class="race-strip"><span class="race-strip-track"><span class="race-strip-dot" data-me style="--racer-at:${at};--racer-colour:#3E68C9"></span></span>${flag}</div></div></div>`);
      }
      const r = h.getBoundingClientRect(); return { x: 0, y: r.y, height: r.height };
    }, { left, limit, at, score });
    await p.waitForTimeout(120);
    await p.screenshot({ path: `${out}/${game}-${n}-${width}.png`, clip: { x: 0, y: 0, width, height: 52 } });
    if (n === "start") console.log(game, width, JSON.stringify(clip));
  }
  await p.context().close();
}
await b.close();
console.log("headers done");
