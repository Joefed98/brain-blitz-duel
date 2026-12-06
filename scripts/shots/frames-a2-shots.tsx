/**
 * Review sheets for stage 12 A2 (the frames on the studio): every frame on the real cards that draw frames (PlayerCard,
 * the 300 x 112 card of Customise and profiles, at 358 px; then MiniPlayerCard at 112 px tall), through the player-card
 * harness over public/, 390 px wide, dark and light pages, device scale 2, motion still. The withdrawn
 * frames draw their new art here whatever their switches (shots only), and Founding Supporter, which has no catalogue
 * row until A4, draws its master from docs/art/blender/frames/.
 *
 *   bun scripts/shots/frames-a2-shots.tsx [--out=screenshots/stage12-a2-dec-2026]
 */
import { mkdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import type { ReactElement } from "react";

import { chromium } from "playwright";

import { MiniPlayerCard, type CardPlayer } from "../../src/design/identity/card";
import { PlayerCard } from "../../src/design/identity/PlayerCard";
import { FRAMES } from "../../src/design/identity/liveArt";
import * as R from "../../src/design/identity/redrawnArt.data";
import { CHROMIUM, harnessPage, startHarnessServer, TEST_PLAYERS } from "../player-card-lib";
import { V3_FRAMES } from "../cosmetic-redraws/v3/frames";

const ROOT = join(import.meta.dir, "../..");
const out = process.argv.find((a) => a.startsWith("--out="))?.slice(6) ?? "screenshots/stage12-a2-dec-2026";
mkdirSync(out, { recursive: true });

const NAMES: Record<string, string> = {
  "frame.plain": "Plain · free",
  "frame.gold": "Gold",
  "frame.diamond": "Diamond",
  "frame.neon-circuit": "Neon Circuit",
  "frame.founding": "Founding · withdrawn until A4",
  "frame.top-500": "Top 500 · withdrawn until A4",
  "frame.championship": "Championship · withdrawn until A4",
  "frame.s1-spark": "Season 1 Spark · withdrawn until A4",
  "frame.s1-charge": "Season 1 Charge · withdrawn until A4",
  "frame.s1-volt": "Season 1 Volt · withdrawn until A4",
  "frame.s1-surge": "Season 1 Surge · withdrawn until A4",
  "frame.s1-storm": "Season 1 Storm · withdrawn until A4",
  "frame.s1-lightning": "Season 1 Lightning · withdrawn until A4",
  "frame.s1-top-500": "Season 1 Top 500 · withdrawn until A4",
  "frame.founding-supporter": "Founding Supporter · new, rendered only (its catalogue row comes with A4)",
};

// Shots only: every A2 frame draws its new art, and Founding Supporter its master.
const live = FRAMES as Record<string, { markup: string; style: Record<string, string> }>;
for (const id of Object.keys(V3_FRAMES)) live[id] = R.REDRAWN_FRAMES[id]!;
const fs = readFileSync(join(ROOT, "docs/art/blender/frames/frame.founding-supporter.webp")).toString("base64");
live["frame.founding-supporter"] = { markup: `<image href="data:image/webp;base64,${fs}" x="-10" y="-10" width="320" height="132"></image>`, style: { overflow: "visible" } };
const extraCss = Object.keys(V3_FRAMES)
  .map((id) => R.REDRAWN_CARD_CSS[id] ?? "")
  .join("\n");

const base = TEST_PLAYERS.long;
const player = (frame: string): CardPlayer => (base.kind === "card" ? { ...base, name: "Valkyrie", look: { ...base.look, frame } } : base);
const lookOf = (frame: string) => (base.kind === "card" ? { ...base.look, frame } : { cardArt: "card-art.joulz-navy", frame, nameColour: null, avatar: null });
const CSS = `body{padding:16px}h2{font:800 15px/1.3 var(--jz-font);margin:18px 0 8px}.lede{font:600 13px/1.4 var(--jz-font);color:var(--jz-text-3);margin:0 0 6px}`;

function sheet(theme: string): ReactElement {
  return (
    <main>
      <h2 style={{ fontSize: 20, marginTop: 0 }}>Frames on the studio</h2>
      <p className="lede">Stage 12 A2 · every frame on PlayerCard (358 px) and the mini card (112 px) · {theme} page</p>
      {Object.keys(NAMES).map((id) => (
        <section key={id}>
          <h2>{NAMES[id]}</h2>
          <div style={{ width: 358 }}>
            <PlayerCard look={{ ...lookOf(id) }} name="Valkyrie" playerNumber={420} title="Night Owl" />
          </div>
          <div style={{ marginTop: 8 }}>
            <MiniPlayerCard player={player(id)} height={112} />
          </div>
        </section>
      ))}
    </main>
  );
}

const server = startHarnessServer();
const browser = await chromium.launch({ executablePath: CHROMIUM });
const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
await page.emulateMedia({ reducedMotion: "reduce" });
for (const theme of ["dark", "light"] as const) {
  server.setPage(harnessPage(sheet(theme), { theme, extraCss: `${CSS}\n${extraCss}` }));
  await page.goto(`${server.url}/`, { waitUntil: "networkidle" });
  await page.waitForTimeout(300);
  await page.screenshot({ path: join(out, `frames-${theme}.png`), fullPage: true });
}
await browser.close();
server.stop();
console.log(`frames-a2-shots → ${out}`);
