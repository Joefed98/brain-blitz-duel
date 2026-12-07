/**
 * Clips of the showpieces and the live arts (stage 12 A3, Joe's updates of 4 Dec 2026): any of them moving on
 * PlayerCard (358 px) and the mini card (112 px), dark page, 390 px wide, through the player-card harness over
 * public/. Each clip starts at the animations' time 0 (Neon Circuit's tubes flicker on) and is drawn frame by frame
 * at 30 fps on the animations' own clock, then written as MP4 by ffmpeg, beside a still of the same page under
 * Reduce Motion.
 *
 *   bun scripts/shots/showpiece-clips.tsx [--out=screenshots/stage12-a3-dec-2026/showpieces] [--seconds=12] [ids…]
 *       [--name=<name-colour id> [--style=<json file with {className, style}>] [--css=<css file>] [--tag=<file name suffix>]]
 *
 * --name draws the cards' names in that name colour (a moving one, such as Prism's slide, moves in the clip);
 * --style stands in a candidate style for it, as scripts/shots/name-colour-measure.tsx takes, and --css adds its motion.
 */
import { mkdirSync, readFileSync, rmSync } from "node:fs";
import { join } from "node:path";
import type { ReactElement } from "react";

import { chromium } from "playwright";

import { MiniPlayerCard, type CardPlayer } from "../../src/design/identity/card";
import { PlayerCard } from "../../src/design/identity/PlayerCard";
import { CARD_ARTS, NAME_COLOURS } from "../../src/design/identity/liveArt";
import * as R from "../../src/design/identity/redrawnArt.data";
import { CHROMIUM, harnessPage, startHarnessServer, TEST_PLAYERS } from "../player-card-lib";

const out = process.argv.find((a) => a.startsWith("--out="))?.slice(6) ?? "screenshots/stage12-a3-dec-2026/showpieces";
const FPS = 30;
const seconds = Number(process.argv.find((a) => a.startsWith("--seconds="))?.slice(10) ?? 12);
const NAMES: Record<string, string> = {
  "card-art.neon-circuit": "Neon Circuit",
  "card-art.gold-circuit": "Gold Circuit",
  "card-art.aurora": "Aurora",
  "card-art.galaxy": "Galaxy (the reference)",
  "card-art.neon-wave": "Neon Wave",
  "card-art.neon-pulse": "Neon Pulse",
  "card-art.sunset": "Sunset",
  "card-art.grid-runner": "Grid Runner",
  "card-art.neon-skyline": "Neon Skyline",
  "card-art.neon-city": "Neon City",
  "card-art.static": "Static",
  "card-art.frost": "Frost",
  "card-art.diamond-plate": "Diamond Plate",
  "card-art.royal": "Royal",
  "card-art.joulz-navy": "Joulz Navy",
  "card-art.circuit": "Circuit",
  "card-art.tier.top-500": "Top 500",
  "card-art.bolt-stripes": "Bolt Stripes",
  "card-art.grid": "Grid",
  "card-art.waves": "Waves",
  "card-art.hexes": "Hexes",
  "card-art.dots": "Dots",
  "card-art.sunburst": "Sunburst",
  "card-art.crimson": "Crimson",
  "card-art.emerald": "Emerald",
  "card-art.lava": "Lava",
  "card-art.tier.spark": "Spark",
  "card-art.tier.charge": "Charge",
  "card-art.tier.volt": "Volt",
  "card-art.tier.surge": "Surge",
  "card-art.tier.storm": "Storm",
  "card-art.tier.lightning": "Lightning",
};
const ids = process.argv.slice(2).filter((a) => !a.startsWith("--"));
const opt = (k: string) => process.argv.find((a) => a.startsWith(`--${k}=`))?.slice(k.length + 3);
const nameColour = opt("name") ?? null;
const styleFile = opt("style");
if (nameColour && styleFile) (NAME_COLOURS as Record<string, unknown>)[nameColour] = JSON.parse(readFileSync(styleFile, "utf8"));
const tag = opt("tag") ? `-${opt("tag")}` : "";
const items = ids.length ? ids : ["card-art.neon-circuit", "card-art.gold-circuit", "card-art.aurora"];
mkdirSync(out, { recursive: true });

// Shots only: each showpiece draws its redraw whatever its switch.
const arts = CARD_ARTS as Record<string, string>;
for (const id of items) if (R.REDRAWN_CARD_ARTS[id]) arts[id] = R.REDRAWN_CARD_ARTS[id]!;
const extraCss = [...items.map((id) => R.REDRAWN_CARD_CSS[id] ?? ""), opt("css") ? readFileSync(opt("css")!, "utf8") : ""].join("\n");

const base = TEST_PLAYERS.long;
const lookOf = (cardArt: string) =>
  base.kind === "card" ? { ...base.look, cardArt, frame: "frame.plain", nameColour } : { cardArt, frame: "frame.plain", nameColour, avatar: null };
const player = (cardArt: string): CardPlayer => (base.kind === "card" ? { ...base, name: "Valkyrie", look: lookOf(cardArt) } : base);
const CSS = `body{padding:16px}h2{font:800 15px/1.3 var(--jz-font);margin:0 0 10px}`;

const page = (id: string): ReactElement => (
  <main>
    <h2>{NAMES[id] ?? id}</h2>
    <div style={{ width: 358 }}>
      <PlayerCard look={lookOf(id)} name="Valkyrie" playerNumber={420} title="Night Owl" />
    </div>
    <div style={{ marginTop: 10 }}>
      <MiniPlayerCard player={player(id)} height={112} />
    </div>
  </main>
);

if (import.meta.main) {
  const server = startHarnessServer();
  const browser = await chromium.launch({ executablePath: CHROMIUM });
  const size = { width: 390, height: 310 };
  // (ffmpeg: the system one; Playwright's own video recorder needs a download.)
  for (const id of items) {
    const slug = id.replace(/^card-art\./, "") + tag;
    server.setPage(harnessPage(page(id), { theme: "dark", extraCss: `${CSS}\n${extraCss}` }));
    // Warm the images first, so the clip opens on the card, not on its loading.
    const warm = await browser.newPage({ viewport: size });
    await warm.goto(`${server.url}/`, { waitUntil: "networkidle" });
    await warm.close();
    // Frame by frame on the animations' own clock (every CSS animation paused and set to t), then ffmpeg: the same
    // clip every run, whatever the machine's speed.
    const frames = join(out, `.frames-${slug}`);
    rmSync(frames, { recursive: true, force: true });
    mkdirSync(frames, { recursive: true });
    const p = await browser.newPage({ viewport: size, deviceScaleFactor: 2 });
    await p.goto(`${server.url}/`, { waitUntil: "networkidle" });
    await p.waitForTimeout(300);
    const n = Math.round(seconds * FPS);
    for (let i = 0; i < n; i++) {
      await p.evaluate((t) => {
        for (const a of document.getAnimations()) {
          a.pause();
          a.currentTime = t;
        }
      }, (i * 1000) / FPS);
      await p.screenshot({ path: join(frames, `${String(i).padStart(4, "0")}.png`) });
    }
    await p.close();
    const ff = Bun.spawnSync(["ffmpeg", "-y", "-loglevel", "error", "-framerate", String(FPS), "-i", join(frames, "%04d.png"), "-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", "18", "-movflags", "+faststart", join(out, `${slug}.mp4`)]);
    if (ff.exitCode !== 0) throw new Error(`ffmpeg: ${ff.stderr.toString()}`);
    rmSync(frames, { recursive: true, force: true });
    // The still: Reduce Motion (every light on, nothing moving).
    const still = await browser.newPage({ viewport: size, deviceScaleFactor: 2 });
    await still.emulateMedia({ reducedMotion: "reduce" });
    await still.goto(`${server.url}/`, { waitUntil: "networkidle" });
    await still.waitForTimeout(300);
    await still.screenshot({ path: join(out, `${slug}-still.png`) });
    await still.close();
    console.log(`${slug}: ${join(out, `${slug}.mp4`)}`);
  }
  await browser.close();
  server.stop();
}
