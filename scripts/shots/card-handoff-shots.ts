/**
 * Review shots for stage 6 PR 9 (stage 8's hand-off): CardInBox in the slots stage 8 will give it (a full card's box,
 * the winner's and the podium's mini slots, blank and landed) and paintCard's card at 1080 (the share canvas, shown
 * scaled to the phone), beside the DOM card it must match. 375 × 667 and 390 × 844, dark and light. A design tool, not
 * a check (card-art-fit-check proves the paint). Whole pages at the phone's width.
 *
 *   bun scripts/shots/card-handoff-shots.ts [--out=screenshots/card-handoff-dec-2026]
 */
import { mkdirSync } from "node:fs";

import { CHROMIUM, clientPage, startHarnessServer, TEST_PLAYERS, type CardSpec } from "../player-card-lib";

const arg = (name: string) => process.argv.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3);
const OUT = arg("out") ?? "screenshots/card-handoff-dec-2026";
mkdirSync(OUT, { recursive: true });

const SIZES = [
  { name: "375x667", w: 375, h: 667 },
  { name: "390x844", w: 390, h: 844 },
];
const CSS = `body{padding:16px}.cap{font:700 13px/1.3 var(--jz-font);color:var(--jz-text-2);margin:14px 0 6px}.cap:first-child{margin-top:0}.row{display:flex;gap:10px;align-items:flex-start;flex-wrap:wrap}`;
const cap = (text: string): CardSpec => ({ kind: "html", className: "cap", html: text });

function boxesPage(w: number): CardSpec[] {
  const col = w - 32;
  const half = Math.floor((col - 10) / 2);
  return [
    cap(`A ${col} × 150 slot: the winner’s mini card, landed`),
    { kind: "box", player: TEST_PLAYERS.decorated, width: col, height: 150 },
    cap("The same slot blank, before the name lands"),
    { kind: "box", player: TEST_PLAYERS.decorated, width: col, height: 150, blank: true },
    cap(`Two ${half} × 72 podium slots: landed and blank`),
    { kind: "group", className: "row", items: [{ kind: "box", player: TEST_PLAYERS.nova, width: half, height: 72 }, { kind: "box", player: TEST_PLAYERS.nova, width: half, height: 72, blank: true }] },
    cap(`A ${col} × 500 box: the full card, landed and blank`),
    { kind: "box", player: TEST_PLAYERS.nova, width: col, height: 500 },
    { kind: "box", player: TEST_PLAYERS.nova, width: col, height: 500, blank: true },
  ];
}

function paintPage(w: number): CardSpec[] {
  const col = w - 32;
  const miniH = Math.min(150, Math.floor((col * 112) / 300));
  const fullW = 300;
  // The share canvas is 1080 wide: each card painted at 1080 / its width pixels per CSS px, shown at the phone's size.
  return [
    cap(`The DOM mini card, ${miniH} px`),
    { kind: "mini", player: TEST_PLAYERS.decorated, height: miniH },
    cap("Painted for the share card at 1080 wide (paintCard)"),
    { kind: "paint", player: TEST_PLAYERS.decorated, width: col, height: miniH, size: "mini", scale: 1080 / col },
    cap(`The DOM full card, ${fullW} px`),
    { kind: "full", player: TEST_PLAYERS.nova, width: fullW },
    cap("Painted at 1080 wide (paintCard)"),
    { kind: "paint", player: TEST_PLAYERS.nova, width: fullW, height: fullW * 1.5, size: "full", scale: 1080 / fullW },
  ];
}

const server = startHarnessServer();
const { chromium } = await import("playwright");
const browser = await chromium.launch({ executablePath: CHROMIUM });
let n = 0;
try {
  for (const size of SIZES)
    for (const theme of ["dark", "light"] as const)
      for (const [name, spec] of [["boxes", boxesPage(size.w)], ["painted", paintPage(size.w)]] as const) {
        const page = await browser.newPage({ viewport: { width: size.w, height: size.h }, deviceScaleFactor: 2 });
        server.setPage(clientPage(spec, { theme, extraCss: CSS }));
        await page.goto(`${server.url}/`);
        await page.waitForSelector("html[data-ready]", { timeout: 120_000 });
        await page.waitForLoadState("networkidle");
        await page.screenshot({ path: `${OUT}/${name}-${size.name}-${theme}.jpg`, type: "jpeg", quality: 88, fullPage: true });
        await page.close();
        n++;
      }
} finally {
  await browser.close();
  server.stop();
}
console.log(`${n} shots in ${OUT}`);
