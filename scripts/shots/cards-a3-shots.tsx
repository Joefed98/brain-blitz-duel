/**
 * Review sheets for stage 12 A3 (card arts and name colours on the studio): every A3 card art on PlayerCard (358 px)
 * and the mini card (112 px), then the four name colours on a card, through the player-card harness over public/,
 * 390 px wide, dark and light pages, device scale 2, motion still. The withdrawn items draw their new art here whatever
 * their switches (shots only); `--tag=before` draws what the app draws today.
 *
 *   bun scripts/shots/cards-a3-shots.tsx [--tag=after|before] [--out=screenshots/stage12-a3-dec-2026]
 */
import { existsSync, mkdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import type { ReactElement } from "react";

import { chromium } from "playwright";

import { MiniPlayerCard, type CardPlayer } from "../../src/design/identity/card";
import { PlayerCard } from "../../src/design/identity/PlayerCard";
import { CARD_ARTS, NAME_COLOURS } from "../../src/design/identity/liveArt";
import * as R from "../../src/design/identity/redrawnArt.data";
import { CHROMIUM, harnessPage, startHarnessServer, TEST_PLAYERS } from "../player-card-lib";
import { v2ArtMarkup } from "../cosmetic-redraws/v2/compose";

const out = process.argv.find((a) => a.startsWith("--out="))?.slice(6) ?? "screenshots/stage12-a3-dec-2026";
const tag = process.argv.find((a) => a.startsWith("--tag="))?.slice(6) ?? "after";
mkdirSync(out, { recursive: true });

const W = " · withdrawn until A4";
export const A3_CARD_ARTS: Record<string, string> = {
  "card-art.diamond-plate": `Diamond Plate${W}`,
  "card-art.frost": `Frost${W}`,
  "card-art.joulz-navy": `Joulz Navy${W}`,
  "card-art.neon-skyline": `Neon Skyline${W}`,
  "card-art.royal": `Royal${W}`,
  "card-art.static": `Static${W}`,
  "card-art.tier.top-500": `Top 500${W}`,
  "card-art.circuit": "Circuit · rendered, placed once Joe answers on cosmetic-redraws-check",
  "card-art.sunset": "Sunset",
  "card-art.neon-city": "Neon City",
  "card-art.gold-circuit": "Gold Circuit",
  "card-art.aurora": "Aurora",
  "card-art.neon-wave": "Neon Wave",
  "card-art.grid-runner": "Grid Runner",
  "card-art.neon-pulse": "Neon Pulse",
  "card-art.neon-circuit": "Neon Circuit",
};
export const A3_NAME_COLOURS: Record<string, string> = {
  "name-colour.electric-orange": `Electric Orange${W}`,
  "name-colour.neon-cyan": `Neon Cyan${W}`,
  "name-colour.neon-pink": `Neon Pink${W}`,
  "name-colour.neon-red": `Neon Red${W}`,
};

// Shots only (after): every A3 piece draws its new art whatever its switch.
let extraCss = "";
if (tag !== "before") {
  const arts = CARD_ARTS as Record<string, string>;
  const names = NAME_COLOURS as Record<string, { className: string; style: Record<string, string> }>;
  for (const id of Object.keys(A3_CARD_ARTS)) if (R.REDRAWN_CARD_ARTS[id]) arts[id] = R.REDRAWN_CARD_ARTS[id]!;
  // Circuit is rendered but not placed yet (its master only): drawn here from the master, as the composer would.
  const master = join(import.meta.dir, "../../docs/art/blender/card-arts/card-art.circuit.webp");
  if (existsSync(master))
    arts["card-art.circuit"] = v2ArtMarkup("card-art.circuit", { shade: 0.55 }, "x").replace(
      "/cosmetics/redrawn/x.webp",
      `data:image/webp;base64,${readFileSync(master).toString("base64")}`,
    );
  for (const id of Object.keys(A3_NAME_COLOURS)) if (R.REDRAWN_NAME_COLOURS[id]) names[id] = R.REDRAWN_NAME_COLOURS[id]!;
  extraCss = [...Object.keys(A3_CARD_ARTS), ...Object.keys(A3_NAME_COLOURS)].map((id) => R.REDRAWN_CARD_CSS[id] ?? "").join("\n");
}

const base = TEST_PLAYERS.long;
const lookOf = (cardArt: string, nameColour: string | null = null) =>
  base.kind === "card" ? { ...base.look, cardArt, frame: "frame.plain", nameColour } : { cardArt, frame: "frame.plain", nameColour, avatar: null };
const player = (cardArt: string): CardPlayer => (base.kind === "card" ? { ...base, name: "Valkyrie", look: lookOf(cardArt) } : base);
const CSS = `body{padding:16px}h2{font:800 15px/1.3 var(--jz-font);margin:18px 0 8px}.lede{font:600 13px/1.4 var(--jz-font);color:var(--jz-text-3);margin:0 0 6px}`;

function sheet(theme: string, part: "arts" | "names"): ReactElement {
  const list = part === "arts" ? A3_CARD_ARTS : A3_NAME_COLOURS;
  return (
    <main>
      <h2 style={{ fontSize: 20, marginTop: 0 }}>{part === "arts" ? "Card arts on the studio" : "Name colours on the studio"}</h2>
      <p className="lede">
        Stage 12 A3 · {tag} · {part === "arts" ? "PlayerCard (358 px) and the mini card (112 px)" : "on Joulz Navy and Gold Circuit, PlayerCard (358 px)"} · {theme} page
      </p>
      {Object.keys(list).map((id) => (
        <section key={id}>
          <h2>{list[id]}</h2>
          {part === "arts" ? (
            <>
              <div style={{ width: 358 }}>
                <PlayerCard look={lookOf(id)} name="Valkyrie" playerNumber={420} title="Night Owl" />
              </div>
              <div style={{ marginTop: 8 }}>
                <MiniPlayerCard player={player(id)} height={112} />
              </div>
            </>
          ) : (
            ["card-art.joulz-navy", "card-art.gold-circuit"].map((art) => (
              <div key={art} style={{ width: 358, marginTop: 8 }}>
                <PlayerCard look={lookOf(art, id)} name="Valkyrie" playerNumber={420} title="Night Owl" />
              </div>
            ))
          )}
        </section>
      ))}
    </main>
  );
}

if (import.meta.main) {
  const server = startHarnessServer();
  const browser = await chromium.launch({ executablePath: CHROMIUM });
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  for (const theme of ["dark", "light"] as const)
    for (const part of ["arts", "names"] as const) {
      server.setPage(harnessPage(sheet(theme, part), { theme, extraCss: `${CSS}\n${extraCss}` }));
      await page.goto(`${server.url}/`, { waitUntil: "networkidle" });
      await page.waitForTimeout(300);
      await page.screenshot({ path: join(out, `${part}-${theme}-${tag}.png`), fullPage: true });
    }
  await browser.close();
  server.stop();
  console.log(`cards-a3-shots → ${out}`);
}
