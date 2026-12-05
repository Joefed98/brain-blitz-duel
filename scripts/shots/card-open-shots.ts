/**
 * Review shots for stage 6 PR 8 (everywhere else, motion and sound): the opened card (OpenedCard) at the start of its
 * open, settled, and with the light pass a third and two thirds of the way across a Legendary (Diamond) and a Founding
 * frame, beside a Gold frame, which takes no pass. Animations are paused at those moments (document.getAnimations), so
 * each frame is exactly what a phone shows then. 375 × 667 and 390 × 844, dark and light. A design tool, not a check.
 * The app's screens that PR 8 changed (tournament rows, Friends, the rated discs, the welcome) are drawn by theme-check:
 *
 *   bun scripts/shots/card-open-shots.ts [--out=screenshots/card-open-dec-2026]
 *   bun scripts/theme-check.tsx friends tournament "rated, header" "account, welcome" --shots=<dir>
 */
import { mkdirSync } from "node:fs";

import { CHROMIUM, clientPage, startHarnessServer, TEST_PLAYERS, type CardSpec } from "../player-card-lib";

const arg = (name: string) => process.argv.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3);
const OUT = arg("out") ?? "screenshots/card-open-dec-2026";
mkdirSync(OUT, { recursive: true });

const SIZES = [
  { name: "375x667", w: 375, h: 667 },
  { name: "390x844", w: 390, h: 844 },
];
const CSS = `body{padding:16px}.cap{font:700 13px/1.3 var(--jz-font);color:var(--jz-text-2);margin:14px 0 6px}.cap:first-child{margin-top:0}.row{display:flex;gap:10px;align-items:flex-start}`;
const cap = (text: string): CardSpec => ({ kind: "html", className: "cap", html: text });

const withFrame = (frame: string, name: string) => ({ ...TEST_PLAYERS.nova, name, look: { ...TEST_PLAYERS.nova.look!, frame } });
const DIAMOND = withFrame("frame.diamond", "Diamond_Dee");
const FOUNDING = withFrame("frame.founding", "Founder_Fi");
const GOLD = withFrame("frame.gold", "Gold_Gus");

/** The moments (ms after the card mounts): the open's first frame, settled, and the pass a third and two thirds across. */
const MOMENTS = [
  { name: "opening", ms: 80 },
  { name: "settled", ms: 400 },
  { name: "pass-a", ms: 1_200 },
  { name: "pass-b", ms: 1_500 },
];

function page(w: number): CardSpec[] {
  const col = w - 32;
  const half = Math.floor((col - 10) / 2);
  return [
    cap(`Diamond (Legendary): the light pass`),
    { kind: "opened", player: DIAMOND, width: col },
    cap(`Founding and Gold side by side (Gold takes no pass)`),
    { kind: "group", className: "row", items: [{ kind: "opened", player: FOUNDING, width: half }, { kind: "opened", player: GOLD, width: half }] },
  ];
}

const server = startHarnessServer();
const { chromium } = await import("playwright");
const browser = await chromium.launch({ executablePath: CHROMIUM });
let n = 0;
try {
  for (const size of SIZES)
    for (const theme of ["dark", "light"] as const)
      for (const moment of MOMENTS) {
        const p = await browser.newPage({ viewport: { width: size.w, height: size.h }, deviceScaleFactor: 2 });
        server.setPage(clientPage(page(size.w), { theme, extraCss: CSS }));
        await p.goto(`${server.url}/`);
        await p.waitForSelector("html[data-ready]", { timeout: 120_000 });
        await p.waitForLoadState("networkidle");
        await p.evaluate((ms) => {
          for (const a of document.getAnimations()) {
            a.pause();
            a.currentTime = ms;
          }
        }, moment.ms);
        await p.screenshot({ path: `${OUT}/opened-${moment.name}-${size.name}-${theme}.jpg`, type: "jpeg", quality: 88, fullPage: true });
        await p.close();
        n++;
      }
} finally {
  await browser.close();
  server.stop();
}
console.log(`${n} shots in ${OUT}`);
