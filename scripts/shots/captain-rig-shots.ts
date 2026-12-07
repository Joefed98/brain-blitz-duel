/**
 * Review sheets for stage 12 A1 (the studio and Captain Joulz on one rig): headless Chromium at 390 px wide, dark and
 * light pages, device scale 2.
 *
 *   bun scripts/shots/captain-rig-shots.ts [--out=screenshots/stage12-a1-dec-2026]
 *
 * - celebrations-<theme>.png: each of the seven, today's art (the approved flat art; for the three withdrawn, the
 *   second pass too) beside the rig's, at the podium's 132 px, then the rig's at full width; the place "1st".
 * - captain-<theme>.png: the approved ready and win beside the rig's, at 36, 56, 96 and 168 px tall; the run cycle,
 *   the dance, the victory pose; the Neon Captain special edition today and on the rig at 36, 56 and 96 px.
 */
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

import { chromium } from "playwright";

import { avatarMarkup } from "../../src/design/identity/avatars";
import * as approved from "../../src/design/identity/cosmeticsArt.data";
import * as R from "../../src/design/identity/redrawnArt.data";

const ROOT = join(import.meta.dir, "../..");
const OUT = join(ROOT, process.argv.find((a) => a.startsWith("--out="))?.slice(6) ?? "screenshots/stage12-a1-dec-2026");
mkdirSync(OUT, { recursive: true });

// Each scene with a real winner's avatar, placed as the app places it (cosmetics.ts celebrationScene(): the box x 102,
// y 56, 36 x 36), a different avatar and colour a scene.
const WINNERS: [string, number][] = [["orbit", 4], ["captain-joulz", 2], ["meteor", 9], ["blockzone", 6], ["apex", 12], ["gemstone", 20], ["tempo", 27]];
let winner = 0;
const avatarIn = (p: string) => {
  const [id, colour] = WINNERS[winner % WINNERS.length]!;
  const svg = avatarMarkup({ id, colour, gem: null }, `${p}v-`);
  return `<svg x="102" y="56" width="36" height="36" viewBox="0 0 100 100" style="overflow: visible">${svg.replace(/^<svg[^>]*>/, "").replace(/<\/svg>$/, "")}</svg>`;
};
const scene = (svg: string, p: string) => svg.replaceAll("{{p}}", p).replace("{{avatar}}", avatarIn(p)).replace("{{place}}", "1st");
// The second pass's three (cel3), from main, for the withdrawn ones' "before".
const cel3: Record<string, string> = {};
try {
  const old = execFileSync("git", ["show", "origin/main:src/design/identity/redrawnArt.data.ts"], { cwd: ROOT, encoding: "utf8", maxBuffer: 1 << 26 });
  const m = /REDRAWN_CELEBRATIONS[^=]*= (\{[\s\S]*?\n\});/.exec(old);
  if (m) for (const [k, v] of Object.entries(JSON.parse(m[1]!) as Record<string, { svg: string }>)) cel3[k] = v.svg;
} catch {
  /* no main to read */
}

const ITEMS: [string, string, string][] = [
  ["celebration.spotlight", "Spotlight", "Elite · withdrawn 13 Nov"],
  ["celebration.shockwave", "Shockwave", "Elite · withdrawn 13 Nov"],
  ["celebration.circuit-overload", "Circuit Overload", "Elite · podium entrance · withdrawn 13 Nov"],
  ["celebration.confetti-pop", "Confetti Pop", "Epic · live, flat"],
  ["celebration.fireworks", "Fireworks", "Elite · live, flat"],
  ["celebration.gold-rush", "Gold Rush", "Legendary, animated · live, flat"],
  ["celebration.power-surge", "Power Surge", "Legendary, animated · live, flat"],
];

const THEMES = { dark: { bg: "#07070A", text: "#F5F5F7", text2: "#BDBDCC", rule: "#1E2333" }, light: { bg: "#F3F4F8", text: "#0B0D14", text2: "#4A5068", rule: "#D9DCE6" } } as const;
const css = (t: (typeof THEMES)[keyof typeof THEMES]) => `
  @font-face { font-family: Archivo; src: url(/fonts/archivo-var-latin.woff2) format("woff2"); font-weight: 100 900; }
  body { margin: 0; background: ${t.bg}; color: ${t.text}; font-family: Archivo, system-ui, sans-serif; width: 390px; }
  .wrap { padding: 16px 12px 24px; }
  h1 { font-size: 18px; font-weight: 800; margin: 0 0 4px; } .lede { font-size: 12px; color: ${t.text2}; margin: 0 0 12px; }
  .item { border-top: 1px solid ${t.rule}; padding: 12px 0; }
  .name { font-size: 14px; font-weight: 800; } .meta { font-size: 11px; color: ${t.text2}; margin-bottom: 8px; }
  .row { display: flex; gap: 8px; align-items: flex-end; flex-wrap: wrap; }
  .cell { display: flex; flex-direction: column; gap: 4px; align-items: center; }
  .cap { font-size: 10px; color: ${t.text2}; }
  .art132 { width: 132px; aspect-ratio: 240 / 150; } .art132 svg, .full svg { width: 100%; height: 100%; display: block; }
  .full { width: 366px; aspect-ratio: 240 / 150; margin-top: 8px; }
  .disc { border-radius: 50%; overflow: hidden; }
`;

async function main(): Promise<void> {
  const browser = await chromium.launch({ executablePath: process.env.PLAYWRIGHT_CHROMIUM ?? "/opt/pw-browsers/chromium" });
  const page = await browser.newPage({ viewport: { width: 390, height: 800 }, deviceScaleFactor: 2 });
  await page.route("http://shots.local/**", async (route) => {
    const path = new URL(route.request().url()).pathname;
    const file = join(ROOT, "public", path);
    if (!existsSync(file)) {
      // The second pass's pieces (cel3) are gone from this branch: serve main's copies for the "before" column.
      try {
        const body = execFileSync("git", ["show", `origin/main:public${path}`], { cwd: ROOT, maxBuffer: 1 << 26 });
        return route.fulfill({ status: 200, body, contentType: "image/webp" });
      } catch {
        return route.fulfill({ status: 404, body: "" });
      }
    }
    const type = path.endsWith(".webp") ? "image/webp" : path.endsWith(".woff2") ? "font/woff2" : path.endsWith(".svg") ? "image/svg+xml" : "application/octet-stream";
    return route.fulfill({ status: 200, body: readFileSync(file), contentType: type });
  });
  for (const [name, t] of Object.entries(THEMES)) {
    let i = 0;
    const id = () => `s${i++}-`;
    const rows = ITEMS.map(([item, label, meta], k) => {
      winner = k;
      const before = scene(approved.CELEBRATIONS[item]!.svg, id());
      const second = cel3[item] ? scene(cel3[item]!, id()) : null;
      const after = scene(R.REDRAWN_CELEBRATIONS[item]!.svg, id());
      return `<div class="item"><div class="name">${label}</div><div class="meta">${meta}</div><div class="row">
        <div class="cell"><div class="art132">${before}</div><div class="cap">Today (flat)</div></div>
        ${second ? `<div class="cell"><div class="art132">${second}</div><div class="cap">2nd pass (not live)</div></div>` : ""}
        <div class="cell"><div class="art132">${after}</div><div class="cap">The winner on the drum</div></div></div>
        <div class="full">${scene(R.REDRAWN_CELEBRATIONS[item]!.svg, id())}</div></div>`;
    }).join("");
    await page.setContent(`<html><head><base href="http://shots.local/"><style>${css(t)}</style></head><body><div class="wrap"><h1>Celebrations: the winner on the drum</h1><p class="lede">Stage 12 · the winner's own avatar on the mount, Captain Joulz cheering beside · the podium's 132 px, then full width · ${name} page</p>${rows}</div></body></html>`, { waitUntil: "networkidle" });
    await page.screenshot({ path: join(OUT, `celebrations-${name}.png`), fullPage: true });

    const heights = [36, 56, 96, 168];
    const fig = (src: string, h: number) => `<img src="${src}" style="height:${h}px; width:${Math.round((h * 180) / 240)}px; object-fit: contain">`;
    const pair = (pose: string) =>
      `<div class="item"><div class="name">${pose === "ready" ? "Ready" : "Win"}</div><div class="meta">Approved render (left of each pair) and the rig (right), at ${heights.join(", ")} px</div><div class="row">${heights
        .map((h) => `<div class="cell"><div class="row">${fig(`/identity/captain/${pose}.webp`, h)}${fig(`/rig/${pose}.webp`, h)}</div><div class="cap">${h} px</div></div>`)
        .join("")}</div></div>`;
    const strip = (label: string, frames: string[], h: number) =>
      `<div class="item"><div class="name">${label}</div><div class="row">${frames.map((f) => fig(`/rig/${f}.webp`, h)).join("")}</div></div>`;
    const neonToday = approved.SPECIAL_EDITIONS["avatar-special-edition.neon-captain-joulz"]!.replaceAll("{{p}}", "n-");
    const neon = `<div class="item"><div class="name">Neon Captain Joulz (special edition)</div><div class="meta">Today (left of each pair) and on the rig, at 36, 56 and 96 px</div><div class="row">${[36, 56, 96]
      .map((h) => `<div class="cell"><div class="row"><div style="width:${h}px;height:${h}px">${neonToday}</div><img class="disc" src="/rig/neon-captain.webp" style="width:${h}px;height:${h}px"></div><div class="cap">${h} px</div></div>`)
      .join("")}</div></div>`;
    await page.route("http://shots.local/rig/**", async (route) => {
      const f = join(ROOT, "docs/art/blender/captain-rig", new URL(route.request().url()).pathname.replace("/rig/", ""));
      return route.fulfill({ status: 200, body: readFileSync(f), contentType: "image/webp" });
    });
    await page.setContent(
      `<html><head><base href="http://shots.local/"><style>${css(t)}</style></head><body><div class="wrap"><h1>Captain Joulz on one rig</h1><p class="lede">Stage 12 A1 · ${name} page</p>${pair("ready")}${pair("win")}${strip("Run cycle (N3's Roofbound runner)", ["run-0", "run-1", "run-2", "run-3", "run-4", "run-5", "run-6", "run-7"], 60)}${strip("Dance and victory", ["dance-0", "dance-1", "dance-2", "dance-3", "victory"], 96)}${neon}</div></body></html>`,
      { waitUntil: "networkidle" },
    );
    await page.screenshot({ path: join(OUT, `captain-${name}.png`), fullPage: true });
  }
  await browser.close();
  console.log(`captain-rig-shots → ${OUT}`);
}
await main();
