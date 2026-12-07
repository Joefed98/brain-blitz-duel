/**
 * showpiece-motion-check (stage 12 A3; headless Chromium, ~20 s). The showpiece card arts (Neon Circuit, Gold Circuit,
 * Aurora: scripts/cosmetic-redraws/v3/showpieces.ts) animate their own light; this proves, on PlayerCard and the
 * mini card:
 *  1. every piece they draw is published (public/cosmetics/redrawn/) and listed in REDRAWN_PIECES;
 *  2. with motion allowed, each light layer, current pulse and shine sweep is animating;
 *  3. under prefers-reduced-motion and under Battery saver (html[data-battery-saver]), nothing in the art animates,
 *     every light layer is fully on (Aurora: its first phase on, the other two off), and no pulse or shine shows;
 *  4. the light layers add to the art alone (an isolated group, plus-lighter or screen), under the name side's shade.
 *
 *   bun scripts/showpiece-motion-check.tsx
 */
import { existsSync } from "node:fs";
import { join } from "node:path";

import { chromium } from "playwright";

import { MiniPlayerCard, type CardPlayer } from "../src/design/identity/card";
import { PlayerCard } from "../src/design/identity/PlayerCard";
import { CARD_ARTS } from "../src/design/identity/liveArt";
import * as R from "../src/design/identity/redrawnArt.data";
import { V3_SHOWPIECES } from "./cosmetic-redraws/v3/showpieces";
import { CHROMIUM, harnessPage, startHarnessServer, TEST_PLAYERS } from "./player-card-lib";

let passed = 0;
const failures: string[] = [];
const check = (ok: boolean, msg: string) => {
  if (ok) passed++;
  else failures.push(msg);
};

if (!CHROMIUM) {
  console.log("FAIL showpiece-motion-check: environment: no Chromium (set PLAYWRIGHT_CHROMIUM)");
  process.exit(1);
}

const ids = Object.keys(V3_SHOWPIECES);
check(ids.length === 3, `three showpieces (${ids.join(", ")})`);

/* 1. pieces */
const ROOT = join(import.meta.dir, "..");
for (const id of ids) {
  const markup = R.REDRAWN_CARD_ARTS[id] ?? "";
  check(markup.length > 0, `${id}: has a redraw`);
  const pieces = [...markup.matchAll(/\/cosmetics\/redrawn\/([^"]+)\.webp/g)].map((m) => m[1]!);
  const s = V3_SHOWPIECES[id]!;
  check(pieces.length >= 1 + s.layers.length + (s.shine ? 1 : 0), `${id}: draws its base, ${s.layers.length} layer(s)${s.shine ? " and its shine mask" : ""}`);
  for (const p of pieces) {
    check(existsSync(join(ROOT, "public/cosmetics/redrawn", `${p}.webp`)), `${id}: ${p}.webp is published`);
    check(R.REDRAWN_PIECES.includes(p), `${id}: ${p} is in REDRAWN_PIECES`);
  }
  /* 4. structure */
  check(/<g clip-path="url\(#\{\{p\}\}c\)" style="isolation:isolate">/.test(markup), `${id}: the art's group is isolated`);
  for (const l of s.layers) check(new RegExp(`class="sp-${s.key}-${l}" style="mix-blend-mode:screen;mix-blend-mode:plus-lighter(;opacity:0)?"`).test(markup), `${id}: layer ${l} adds its light`);
  const shadeAt = markup.indexOf('fill="url(#{{p}}sh)"');
  const lastLight = Math.max(...s.layers.map((l) => markup.indexOf(`sp-${s.key}-${l}"`)), markup.indexOf(`sp-${s.key}-pulses`), markup.indexOf(`sp-${s.key}-shine`));
  check(shadeAt > lastLight, `${id}: the name side's shade lies over every light`);
}

/* 2–3. motion */
const arts = CARD_ARTS as Record<string, string>;
for (const id of ids) arts[id] = R.REDRAWN_CARD_ARTS[id]!;
const css = ids.map((id) => R.REDRAWN_CARD_CSS[id] ?? "").join("\n");
const base = TEST_PLAYERS.long;
const lookOf = (cardArt: string) =>
  base.kind === "card" ? { ...base.look, cardArt, frame: "frame.plain", nameColour: null } : { cardArt, frame: "frame.plain", nameColour: null, avatar: null };
const player = (cardArt: string): CardPlayer => (base.kind === "card" ? { ...base, name: "Valkyrie", look: lookOf(cardArt) } : base);

const server = startHarnessServer();
const browser = await chromium.launch({ executablePath: CHROMIUM });
try {
  for (const id of ids) {
    const s = V3_SHOWPIECES[id]!;
    server.setPage(
      harnessPage(
        <main>
          <div style={{ width: 358 }}>
            <PlayerCard look={lookOf(id)} name="Valkyrie" playerNumber={420} title="Night Owl" />
          </div>
          <MiniPlayerCard player={player(id)} height={112} />
        </main>,
        { theme: "dark", extraCss: css },
      ),
    );
    const read = (page: import("playwright").Page) =>
      page.evaluate((key) => {
        const q = (sel: string) => [...document.querySelectorAll(sel)];
        const running = (el: Element) => el.getAnimations({ subtree: true }).filter((a) => a.playState === "running").length;
        const arts = q(".jzcard-art, .pcard svg").filter((el) => el.querySelector(`[class^="sp-${key}-"]`));
        const layer = (l: string) => q(`.sp-${key}-${l}`).map((el) => Number(getComputedStyle(el).opacity));
        const shown = (sel: string) => q(sel).map((el) => getComputedStyle(el).opacity !== "0" && getComputedStyle(el).display !== "none");
        return {
          cards: arts.length,
          running: arts.reduce((n, el) => n + running(el), 0),
          layers: Object.fromEntries(["cyan", "mag", "lit", "a", "b", "c"].map((l) => [l, layer(l)])),
          layerRunning: q(`[class^="sp-${key}-"]`).reduce((n, el) => n + running(el), 0),
          pulses: shown(`.sp-${key}-pulses`),
          shine: shown(`.sp-${key}-shine`),
        };
      }, s.key);
    // Motion allowed.
    const live = await browser.newPage({ viewport: { width: 390, height: 360 } });
    await live.goto(`${server.url}/`, { waitUntil: "networkidle" });
    await live.waitForTimeout(2600);
    const m = await read(live);
    check(m.cards >= 2, `${id}: drawn on PlayerCard and the mini card (${m.cards})`);
    check(m.layerRunning >= s.layers.length * 2, `${id} motion: its lights animate (${m.layerRunning} running)`);
    await live.close();
    // Reduce Motion, then Battery saver.
    for (const mode of ["reduced motion", "battery saver"] as const) {
      const page = await browser.newPage({ viewport: { width: 390, height: 360 } });
      if (mode === "reduced motion") await page.emulateMedia({ reducedMotion: "reduce" });
      await page.goto(`${server.url}/`, { waitUntil: "networkidle" });
      if (mode === "battery saver") await page.evaluate(() => document.documentElement.setAttribute("data-battery-saver", ""));
      await page.waitForTimeout(400);
      const r = await read(page);
      check(r.running === 0 && r.layerRunning === 0, `${id} ${mode}: nothing animates (${r.running}/${r.layerRunning} running)`);
      for (const l of s.layers) {
        const want = s.key === "au" && l !== "a" ? 0 : 1;
        check(r.layers[l]!.length >= 2 && r.layers[l]!.every((o) => o === want), `${id} ${mode}: layer ${l} at ${want} (${r.layers[l]!.join(", ")})`);
      }
      check(r.pulses.every((v) => !v), `${id} ${mode}: no current pulse`);
      check(r.shine.every((v) => !v), `${id} ${mode}: no shine`);
      await page.close();
    }
  }
} finally {
  await browser.close();
  server.stop();
}

if (failures.length) {
  for (const f of failures) console.log(`FAIL ${f}`);
  console.log(`FAIL showpiece-motion-check: ${failures.length} failed, ${passed} passed`);
  process.exit(1);
}
console.log(`PASS showpiece-motion-check: ${passed} passed`);
