/**
 * Stage 12 A4's closing contact sheet: every card art, every frame and every name colour as the studio redrew them,
 * on the real cards (PlayerCard at 358 px and the mini card at 112 px; name colours on PlayerCard over Joulz Navy),
 * through the player-card harness over public/, dark and light pages, device scale 2, motion still (Reduce Motion draws
 * every light on). Each piece draws its redraw whatever its switch (shots only), and its label says when the switch is
 * still off, so the sheet is the final position once Joe has said yes to the rest. A review tool, not a check.
 *
 *   bun scripts/shots/a4-contact-sheet.tsx [--out=screenshots/stage12-a4-dec-2026/contact-sheet]
 */
import { mkdirSync } from "node:fs";
import { join } from "node:path";
import type { ReactElement } from "react";

import { chromium } from "playwright";

import { redrawnArtOn } from "../../src/config/cosmeticRedraws";
import { MiniPlayerCard, type CardPlayer } from "../../src/design/identity/card";
import { PlayerCard } from "../../src/design/identity/PlayerCard";
import { CARD_ARTS, FRAMES, NAME_COLOURS } from "../../src/design/identity/liveArt";
import * as R from "../../src/design/identity/redrawnArt.data";
import { catalogueItems } from "../catalogue-files";
import { CHROMIUM, harnessPage, startHarnessServer, TEST_PLAYERS } from "../player-card-lib";

const ROOT = join(import.meta.dir, "../..");
const out = process.argv.find((a) => a.startsWith("--out="))?.slice(6) ?? join(ROOT, "screenshots/stage12-a4-dec-2026/contact-sheet");
mkdirSync(out, { recursive: true });

const NAME = new Map(catalogueItems<{ id: string; name: string }>(ROOT).map((i) => [i.id, i.name]));
NAME.set("frame.founding-supporter", "Founding Supporter");
const label = (id: string) => `${NAME.get(id) ?? id}${redrawnArtOn(id) ? "" : " · switch off, waiting for Joe"}`;

// Shots only: every piece draws its redraw.
(Object.assign as (t: object, s: object) => void)(CARD_ARTS, R.REDRAWN_CARD_ARTS);
(Object.assign as (t: object, s: object) => void)(FRAMES, R.REDRAWN_FRAMES);
(Object.assign as (t: object, s: object) => void)(NAME_COLOURS, R.REDRAWN_NAME_COLOURS);
const extraCss = Object.values(R.REDRAWN_CARD_CSS).join("\n");

const ARTS = Object.keys(R.REDRAWN_CARD_ARTS);
const FRAME_IDS = Object.keys(R.REDRAWN_FRAMES);
const NAMES = Object.keys(R.REDRAWN_NAME_COLOURS);

const base = TEST_PLAYERS.long;
type Look = { cardArt: string; frame: string; nameColour: string | null };
const lookOf = (l: Look) => (base.kind === "card" ? { ...base.look, ...l } : { ...l, avatar: null });
const player = (l: Look): CardPlayer => (base.kind === "card" ? { ...base, name: "Valkyrie", look: lookOf(l) } : base);
const CSS = `body{padding:16px}h1{font:800 22px/1.3 var(--jz-font);margin:0 0 4px}h2{font:800 18px/1.3 var(--jz-font);margin:26px 0 8px}
.lede{font:600 13px/1.4 var(--jz-font);color:var(--jz-text-3);margin:0 0 6px}
.grid{display:grid;grid-template-columns:repeat(3,358px);gap:22px 18px}
.cell h3{font:700 13px/1.3 var(--jz-font);margin:0 0 6px;color:var(--jz-text-2)}`;

function cell(id: string, l: Look, mini = true): ReactElement {
  return (
    <div className="cell" key={id}>
      <h3>{label(id)}</h3>
      <PlayerCard look={lookOf(l)} name="Valkyrie" playerNumber={420} title="Night Owl" />
      {mini && (
        <div style={{ marginTop: 8 }}>
          <MiniPlayerCard player={player(l)} height={112} />
        </div>
      )}
    </div>
  );
}

function sheet(theme: string, part: "arts" | "frames" | "names"): ReactElement {
  const plain = { frame: "frame.plain", nameColour: null };
  return (
    <main>
      <h1>Stage 12 A4 · the final position · {part === "arts" ? "card arts" : part === "frames" ? "frames" : "name colours"}</h1>
      <p className="lede">
        Every piece as the studio redrew it, on PlayerCard (358 px){part === "names" ? " over Joulz Navy" : " and the mini card (112 px)"} · {theme} page · motion still
      </p>
      <div className="grid">
        {part === "arts"
          ? ARTS.map((id) => cell(id, { cardArt: id, ...plain }))
          : part === "frames"
            ? FRAME_IDS.map((id) => cell(id, { cardArt: "card-art.joulz-navy", frame: id, nameColour: null }))
            : NAMES.map((id) => cell(id, { cardArt: "card-art.joulz-navy", frame: "frame.plain", nameColour: id }, false))}
      </div>
    </main>
  );
}

const server = startHarnessServer();
const browser = await chromium.launch({ executablePath: CHROMIUM });
const page = await browser.newPage({ viewport: { width: 16 * 2 + 3 * 358 + 2 * 18, height: 900 }, deviceScaleFactor: 2 });
await page.emulateMedia({ reducedMotion: "reduce" });
for (const theme of ["dark", "light"] as const)
  for (const part of ["arts", "frames", "names"] as const) {
    server.setPage(harnessPage(sheet(theme, part), { theme, extraCss: `${CSS}\n${extraCss}` }));
    await page.goto(`${server.url}/`, { waitUntil: "networkidle" });
    await page.waitForTimeout(400);
    await page.screenshot({ path: join(out, `${part}-${theme}.png`), fullPage: true });
  }
await browser.close();
server.stop();
console.log(`a4-contact-sheet → ${out} (${ARTS.length} card arts, ${FRAME_IDS.length} frames, ${NAMES.length} name colours)`);
