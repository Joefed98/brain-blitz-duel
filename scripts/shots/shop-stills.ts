/**
 * The shop pictures of the rebuilt items that aren't game skins (24 Dec 2026, the shop art build): each is drawn by the
 * app's own code from the art a player gets (src/design/identity/), large and still, on a plain dark ground: a card art,
 * frame or name colour on a player's card, a finish or pin on the Captain, a celebration's scene, a pack's own emotes.
 *
 *   bun scripts/shots/shop-stills.ts [ids…] [--out=docs/design/shop-art-dec24/stills]
 *
 * Then `bun scripts/shop-previews.ts` cuts the shop's files from them.
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

import { createCanvas, loadImage } from "@napi-rs/canvas";
import { chromium } from "playwright";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";

import { COSMETICS_MOTION_CSS, FRAMES, NAME_COLOURS } from "../../src/design/identity/liveArt";
import { REDRAWN_CARD_CSS, REDRAWN_FRAMES } from "../../src/design/identity/redrawnArt.data";
import { avatarMarkup, type AvatarLook } from "../../src/design/identity/avatars";
import { celebrationScene, reactionEmotes, tileStyleArt } from "../../src/design/identity/cosmetics";
import { PlayerCard } from "../../src/design/identity/PlayerCard";
import { SHOP_CARD_ARTS, SHOP_FRAMES, SHOP_NAMES } from "../cosmetic-redraws/v3/shop-dec24";
import { CHROMIUM, harnessPage, startHarnessServer } from "../player-card-lib";
import { HELD_DIR, STILLS_DIR } from "../shop-art-stills";

const OUT = process.argv.find((a) => a.startsWith("--out="))?.slice(6);
/** An item whose built look the app does not wear (docs/design/shop-art-dec24/fallback) keeps its still beside that list. */
const outOf = (id: string) => OUT ?? (id === "frame.championship" ? HELD_DIR : STILLS_DIR);

interface Still {
  w: number;
  h: number;
  /** Markup on the ground. */
  html: () => string;
}
const GROUND = "radial-gradient(120% 90% at 50% 38%, #1a2350 0%, #0c1230 55%, #070a1c 100%)";
const face = (look: Partial<AvatarLook>, size: number, dy = 0) =>
  `<div style="width:${size}px;height:${size}px;transform:translateY(${dy}px)">${avatarMarkup({ id: "captain-joulz", colour: -1, gem: null, ...look }, "s-")}</div>`;

/** A player's card wearing the item (PlayerCard, as Shop's try-on draws it): the rest of the look plain. */
const card = (look: { cardArt?: string; frame?: string }): Still => ({
  w: 720,
  h: 312,
  html: () =>
    `<div style="width:640px">${renderToStaticMarkup(
      createElement(PlayerCard, {
        look: { cardArt: "card-art.joulz-navy", frame: "frame.plain", nameColour: null, avatar: { id: "captain-joulz", colour: 3, gem: null }, ...look },
        name: "SkyRacer",
        playerNumber: 2046,
        title: null,
      }),
    )}</div>`,
});

/** A name colour is worn by the letters alone, so it is shown as the letters, large. */
const name = (id: string) => {
  const s = NAME_COLOURS[id]!;
  const css = Object.entries(s.style ?? {}).map(([k, v]) => `${k.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`)}:${String(v)}`).join(";").replaceAll('"', "'");
  return `<span class="pcard" style="position:relative;display:block;width:590px;height:150px;background:none;box-shadow:none"><span class="pcard-in" style="--u:5.6px"><span class="pcard-name ${s.className}" style="${css};font-size:112px;line-height:1.3;max-width:none;overflow:visible">SkyRacer</span></span></span>`;
};

const CELEBRATIONS = ["spotlight", "fireworks", "shockwave", "circuit-overload"];
const emotes = (id: string) => reactionEmotes(id).map((e) => `<div style="width:300px">${e.svg.replaceAll("{{p}}", "e-")}</div>`).join("");

// Championship's switch is off (config/cosmeticRedraws.ts): its still shows the built frame all the same.
FRAMES["frame.championship"] = REDRAWN_FRAMES["frame.championship"]!;

export const STILLS: Readonly<Record<string, Still>> = {
  ...Object.fromEntries(Object.keys(SHOP_CARD_ARTS).map((id) => [id, card({ cardArt: id })])),
  ...Object.fromEntries(Object.keys(SHOP_FRAMES).map((id) => [id, card({ frame: id })])),
  ...Object.fromEntries(SHOP_NAMES.map((id) => [id, { w: 720, h: 312, html: () => name(id) } satisfies Still])),
  "avatar-finish.carbon": { w: 720, h: 564, html: () => face({ finish: "avatar-finish.carbon" }, 500) },
  "avatar-finish.neon-glow": { w: 720, h: 564, html: () => face({ finish: "avatar-finish.neon-glow" }, 500) },
  "avatar-accessory.neon-bolt": { w: 720, h: 564, html: () => face({ accessory: "avatar-accessory.neon-bolt" }, 380, 66) },
  "reaction.captains-calls": { w: 720, h: 452, html: () => `<style>.calls svg{width:300px;height:auto;display:block}</style><div class="calls" style="display:grid;grid-template-columns:300px 300px;gap:44px 30px;align-items:center">${emotes("reaction.captains-calls")}</div>` },
  "tile-style.circuit-trace": {
    w: 720,
    h: 602,
    html: () => {
      const t = tileStyleArt("tile-style.circuit-trace", "t-")!;
      const scene = `<svg x="20" y="20" width="50" height="50" viewBox="0 0 24 24"><path d="M13.2 2.5 5.5 13.4h5l-1.2 8.1 8.2-11.6h-5.3z" fill="#EDB43E"></path></svg>`;
      return `<svg width="540" height="540" viewBox="0 0 90 90">${t.back}${scene}${t.front}</svg>`;
    },
  },
  "card-back.twin-currents": { w: 720, h: 550, html: () => `<img src="/cosmetics/redrawn/card-back.twin-currents.webp" style="height:500px;border-radius:32px;transform:rotate(-7deg);box-shadow:0 22px 44px rgba(0,0,0,.65)">` },
  ...Object.fromEntries(
    CELEBRATIONS.map((n) => [
      `celebration.${n}`,
      { w: 720, h: 516, html: () => `<div class="jzc" data-rest style="width:720px;height:450px">${celebrationScene(`celebration.${n}`, "c-", avatarMarkup({ id: "captain-joulz", colour: 3, gem: null }, "ca-"), "1st")}</div>` } satisfies Still,
    ]),
  ),
};

if (import.meta.main) {
  const ids = process.argv.slice(2).filter((a) => !a.startsWith("--"));
  const server = startHarnessServer();
  const browser = await chromium.launch(CHROMIUM ? { executablePath: CHROMIUM } : {});
  const page = await (await browser.newContext({ viewport: { width: 800, height: 800 }, deviceScaleFactor: 2, reducedMotion: "reduce" })).newPage();
  for (const id of ids.length ? ids : Object.keys(STILLS)) {
    const s = STILLS[id];
    if (!s) throw new Error(`no still for ${id}`);
    const box = `width:${s.w}px;height:${s.h}px;display:flex;align-items:center;justify-content:center;overflow:hidden;background:${GROUND}`;
    server.setPage(harnessPage(`<style>${COSMETICS_MOTION_CSS}${REDRAWN_CARD_CSS["frame.championship"]}</style><div class="still" style="${box}">${s.html()}</div>`));
    await page.goto(server.url, { waitUntil: "networkidle" });
    const png = await page.locator(".still").first().screenshot();
    const img = await loadImage(png);
    const c = createCanvas(s.w, s.h);
    const g = c.getContext("2d");
    g.imageSmoothingQuality = "high";
    g.drawImage(img, 0, 0, s.w, s.h);
    const file = join(outOf(id), `${id}.webp`);
    mkdirSync(outOf(id), { recursive: true });
    writeFileSync(file, await c.encode("webp", 92));
    console.log(file);
  }
  await browser.close();
  server.stop();
}
