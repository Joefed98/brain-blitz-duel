// The app's own live header (real DOM, real CSS), one PNG per frame: score text and clock set for the frame.
import { chromium } from "playwright";
const OUT = process.env.WORK + "/headers";
type F = [string, number, number]; // frame, score, share of the round elapsed
const G: Record<string, F[]> = {
  alleyroll: [
    ["start", 0, 0.02],
    ["mid", 96, 0.45],
    ["win1", 176, 0.8],
    ["win2", 200, 0.82],
    ["win3", 200, 0.84],
    ["loss1", 128, 0.76],
    ["loss2", 128, 0.78],
    ["loss3", 128, 0.8],
  ],
  puckrush: [
    ["start", 0, 0.02],
    ["mid", 85, 0.55],
    ["win1", 162, 0.78],
    ["win2", 191, 0.8],
    ["win3", 191, 0.82],
    ["loss1", 123, 0.985],
    ["loss2", 123, 1],
    ["loss3", 123, 1],
  ],
  bintoss: [
    ["start", 0, 0.02],
    ["mid", 80, 0.48],
    ["in", 105, 0.51], // the two-object call, landed
    ["win1", 175, 0.8],
    ["win2", 200, 0.82],
    ["win3", 200, 0.84],
    ["loss1", 130, 0.76],
    ["loss2", 130, 0.78],
    ["loss3", 130, 0.8],
  ],
  bullseye: [
    ["start", 0, 0.02],
    ["mid", 103, 0.55],
    ["win1", 183, 0.8],
    ["win2", 200, 0.82],
    ["win3", 200, 0.84],
    ["loss1", 144, 0.8],
    ["loss2", 144, 0.82],
    ["loss3", 144, 0.84],
  ],
  freekick: [
    ["start", 0, 0.02],
    ["mid", 84, 0.49],
    ["in", 110, 0.52], // a goal in the top corner
    ["win1", 174, 0.875],
    ["win2", 200, 0.88],
    ["win3", 200, 0.885],
    ["loss1", 106, 0.915],
    ["loss2", 106, 0.915],
    ["loss3", 106, 0.915],
  ],
  curling: [
    ["start", 0, 0.02],
    ["mid", 41, 0.35],
    ["win1", 86, 0.8],
    ["win2", 104, 0.82],
    ["win3", 164, 0.82],
    ["loss1", 88, 0.8],
    ["loss2", 88, 0.8],
    ["loss3", 88, 0.8],
  ],
};
const only = process.argv.slice(2);
const b = await chromium.launch({ executablePath: "/opt/pw-browsers/chromium" });
const jobs = (only.length ? only : Object.keys(G)).flatMap(
  (g) =>
    [
      [g, 390, 844],
      [g, 375, 667],
    ] as const,
);
async function one([g, w, h]: readonly [string, number, number]) {
  const c = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2 });
  const p = await c.newPage();
  await p.goto(`http://127.0.0.1:5190/practice?game=${g}`, { waitUntil: "domcontentloaded" });
  const r = p.getByRole("button", { name: /^Ready/ }).first();
  await r.waitFor({ timeout: 90000 });
  await r.click();
  const hd = p.locator(".game-frame-header").first();
  await hd.waitFor({ timeout: 30000 });
  await p.waitForTimeout(2500);
  // A frozen copy of the live header: the same markup the component draws, with this frame's score, arc and digits.
  await p.evaluate(() => {
    const h = document.querySelector(".game-frame-header") as HTMLElement;
    const c = h.cloneNode(true) as HTMLElement;
    c.id = "hd";
    c.style.position = "fixed";
    c.style.left = "0";
    c.style.top = "0";
    c.style.right = "0";
    c.style.zIndex = "99999";
    h.parentElement!.appendChild(c);
  });
  const total = ({ curling: 120, freekick: 90 } as Record<string, number>)[g] ?? 60;
  for (const [f, score, el] of G[g]!) {
    await p.evaluate(
      ([score, el, total]) => {
        const c = document.getElementById("hd")!;
        const v = c.querySelector(".game-frame-score-value")!;
        v.textContent = String(score);
        c.querySelectorAll("*").forEach((e) => {
          (e as HTMLElement).style.transition = "none";
          (e as HTMLElement).style.animation = "none";
        });
        const t = c.querySelector(".game-timer") as HTMLElement;
        const left = (1 - (el as number)) * (total as number);
        const fill = t.querySelector(".timer-ring-fill")!;
        fill.setAttribute("stroke-dashoffset", String((el as number) * 100));
        const last = left <= 10;
        const frac = 1 - (left - 10) / ((total as number) - 10);
        t.dataset["timerStep"] = String(last ? 5 : Math.min(4, 1 + Math.floor(frac * 4)));
        if (left <= 0) fill.setAttribute("data-empty", "");
        if (last) {
          const m = t.querySelector(".game-timer-motif,.game-timer-digit")!;
          m.className = "game-timer-digit";
          m.textContent = String(Math.ceil(left));
        }
      },
      [score, el, total] as const,
    );
    await p.locator("#hd").screenshot({ path: `${OUT}/${g}-${w}-${f}.png` });
  }
  await c.close();
  console.log(g, w);
}
for (let i = 0; i < jobs.length; i += 3) await Promise.all(jobs.slice(i, i + 3).map(one));
await b.close();
