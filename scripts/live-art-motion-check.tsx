/**
 * live-art-motion-check (stage 12 A3 step 2; headless Chromium, ~30 s). The live card arts (step 2's Galaxy-standard
 * redraws, V3_LIVE_ARTS in scripts/cosmetic-redraws/v3/showpieces.ts) animate their own light as the showpieces do;
 * this proves, on PlayerCard and the mini card:
 *  1. every piece they draw is published (public/cosmetics/redrawn/) and listed in REDRAWN_PIECES;
 *  2. the light layers add to the art alone (an isolated group, plus-lighter or screen) and the current runs only
 *     through its layer's own light (masked by that layer), all under the name side's shade;
 *  3. with motion allowed, their light and their current are animating;
 *  4. under prefers-reduced-motion and under Battery saver (html[data-battery-saver]), nothing in the art animates,
 *     every light layer is fully on (a cross-faded art: its first phase on, the others off), and no current shows.
 *
 *   bun scripts/live-art-motion-check.tsx
 */
import { existsSync } from "node:fs";
import { join } from "node:path";

import { chromium } from "playwright";

import { MiniPlayerCard, type CardPlayer } from "../src/design/identity/card";
import { PlayerCard } from "../src/design/identity/PlayerCard";
import { CARD_ARTS } from "../src/design/identity/liveArt";
import * as R from "../src/design/identity/redrawnArt.data";
import { V3_LIVE_ARTS } from "./cosmetic-redraws/v3/showpieces";
import { CHROMIUM, harnessPage, startHarnessServer, TEST_PLAYERS } from "./player-card-lib";

let passed = 0;
const failures: string[] = [];
const check = (ok: boolean, msg: string) => {
  if (ok) passed++;
  else failures.push(msg);
};

if (!CHROMIUM) {
  console.log("FAIL live-art-motion-check: environment: no Chromium (set PLAYWRIGHT_CHROMIUM)");
  process.exit(1);
}

const ids = Object.keys(V3_LIVE_ARTS);
check(ids.length >= 4, `the live arts are listed (${ids.join(", ")})`);
const keys = new Set(ids.map((id) => V3_LIVE_ARTS[id]!.key));
check(keys.size === ids.length, "each live art has its own class key");

/* 1–2. pieces and structure */
const ROOT = join(import.meta.dir, "..");
for (const id of ids) {
  const s = V3_LIVE_ARTS[id]!;
  const markup = R.REDRAWN_CARD_ARTS[id] ?? "";
  check(markup.length > 0, `${id}: has a redraw`);
  const pieces = [...new Set([...markup.matchAll(/\/cosmetics\/redrawn\/([^"]+)\.webp/g)].map((m) => m[1]!))];
  check(pieces.length >= 1 + s.layers.length, `${id}: draws its base and ${s.layers.length} light layer(s)`);
  for (const p of pieces) {
    check(existsSync(join(ROOT, "public/cosmetics/redrawn", `${p}.webp`)), `${id}: ${p}.webp is published`);
    check(R.REDRAWN_PIECES.includes(p), `${id}: ${p} is in REDRAWN_PIECES`);
  }
  check(/<g clip-path="url\(#\{\{p\}\}c\)" style="isolation:isolate">/.test(markup), `${id}: the art's group is isolated`);
  for (const l of s.layers) check(new RegExp(`class="sp-${s.key}-${l}" style="mix-blend-mode:screen;mix-blend-mode:plus-lighter(;opacity:0)?"`).test(markup), `${id}: layer ${l} adds its light`);
  for (const l of s.run?.layers ?? []) {
    check(new RegExp(`<mask id="\\{\\{p\\}\\}rm${l}"[^>]*><image href="/cosmetics/redrawn/[^"]+\\.${l}\\.webp"`).test(markup), `${id}: the current on ${l} is masked by that layer's own light`);
  }
  const shadeAt = markup.indexOf('fill="url(#{{p}}sh)"');
  const lastLight = Math.max(...s.layers.map((l) => markup.indexOf(`sp-${s.key}-${l}"`)), markup.lastIndexOf(`sp-${s.key}-run`));
  check(shadeAt > lastLight, `${id}: the name side's shade lies over every light`);
}

/* 3–4. motion */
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
    const s = V3_LIVE_ARTS[id]!;
    const cycle = s.motion === "cycle";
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
      page.evaluate(
        ({ key, layers }) => {
          const q = (sel: string) => [...document.querySelectorAll(sel)];
          const running = (el: Element) => el.getAnimations({ subtree: true }).filter((a) => a.playState === "running").length;
          const cards = q(".jzcard-art, .pcard svg").filter((el) => el.querySelector(`[class^="sp-${key}-"]`));
          return {
            cards: cards.length,
            running: cards.reduce((n, el) => n + running(el), 0),
            layers: Object.fromEntries(layers.map((l) => [l, q(`.sp-${key}-${l}`).map((el) => Number(getComputedStyle(el).opacity))])),
            layerRunning: layers.reduce((n, l) => n + q(`.sp-${key}-${l}`).reduce((m, el) => m + running(el), 0), 0),
            runRunning: q(`.sp-${key}-run`).reduce((n, el) => n + running(el), 0),
            runs: q(`.sp-${key}-run`).map((el) => getComputedStyle(el).opacity !== "0" && getComputedStyle(el).display !== "none"),
          };
        },
        { key: s.key, layers: s.layers },
      );
    // Motion allowed.
    const live = await browser.newPage({ viewport: { width: 390, height: 360 } });
    await live.goto(`${server.url}/`, { waitUntil: "networkidle" });
    await live.waitForTimeout(2600);
    const m = await read(live);
    check(m.cards >= 2, `${id}: drawn on PlayerCard and the mini card (${m.cards})`);
    check(m.layerRunning >= 2, `${id} motion: its light animates (${m.layerRunning} running)`);
    if (s.run) check(m.runRunning >= 2 * s.run.layers.length, `${id} motion: its current runs (${m.runRunning} running)`);
    await live.close();
    // Reduce Motion, then Battery saver.
    for (const mode of ["reduced motion", "battery saver"] as const) {
      const page = await browser.newPage({ viewport: { width: 390, height: 360 } });
      if (mode === "reduced motion") await page.emulateMedia({ reducedMotion: "reduce" });
      await page.goto(`${server.url}/`, { waitUntil: "networkidle" });
      if (mode === "battery saver") await page.evaluate(() => document.documentElement.setAttribute("data-battery-saver", ""));
      await page.waitForTimeout(400);
      const r = await read(page);
      check(r.running === 0, `${id} ${mode}: nothing animates (${r.running} running)`);
      s.layers.forEach((l, i) => {
        const want = cycle && i > 0 ? 0 : 1;
        check(r.layers[l]!.length >= 2 && r.layers[l]!.every((o) => o === want), `${id} ${mode}: layer ${l} at ${want} (${r.layers[l]!.join(", ")})`);
      });
      check(r.runs.every((v) => !v), `${id} ${mode}: no current shows`);
      await page.close();
    }
  }
} finally {
  await browser.close();
  server.stop();
}

if (failures.length) {
  for (const f of failures) console.log(`FAIL ${f}`);
  console.log(`FAIL live-art-motion-check: ${failures.length} failed, ${passed} passed`);
  process.exit(1);
}
console.log(`PASS live-art-motion-check: ${passed} passed`);
