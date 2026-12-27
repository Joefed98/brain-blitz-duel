/**
 * The Shop's item pictures, drawn from the app's own art (24 Dec 2026, Joe: "an item is shown as the item itself, large,
 * filling its space"). shop-previews.ts calls `renderItems` and writes what it returns to public/shop.
 *
 * Nothing here is drawn by hand: a card art, frame, name colour, avatar finish, reaction, celebration and tile style is
 * its live markup (src/design/identity/liveArt.ts, the same the player's card and the podium use) cropped to fill the
 * picture; a card back, ball, car, stone or cue-ball set is painted by the game's own skin painter on that game's
 * surface, or, for a skin modelled for the 3D view, that view's own photograph (docs/design/shop-art-dec24/stills); a felt and a world theme is a crop of the game's own frame wearing it. Every picture is ART_W x ART_H, opaque,
 * edge to edge, at rest (reduced motion).
 */
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

import { createCanvas, loadImage, type Canvas, type SKRSContext2D } from "@napi-rs/canvas";
import { chromium } from "playwright";

import { CAST, CHARACTER_IDS } from "../src/lib/arcade/cast/cast";
import { avatarMarkup, type AvatarLook } from "../src/design/identity/avatars";
import { celebrationScene, reactionEmotes } from "../src/design/identity/cosmetics";
import { CARD_ARTS, CARD_CHROME_CSS, CARD_MOTION_CSS, COSMETICS_MOTION_CSS, FRAMES, NAME_COLOURS, TILE_STYLES } from "../src/design/identity/liveArt";
import { STILLS_DIR } from "./shop-art-stills";
import { CHROMIUM } from "./player-card-lib";

export const ART_W = 560;
export const ART_H = 350;

const ROOT = join(import.meta.dir, "..");
const REDRAWN = join(ROOT, "public/cosmetics/redrawn");

/* ------------------------------------------------------------------ the game looks (the skins' own painters) */

const C = (ctx: SKRSContext2D) => ctx as unknown as CanvasRenderingContext2D;
type Paint = (ctx: SKRSContext2D) => Promise<void>;

/** A lit surface: one colour, brighter where the light falls, darker at the corners. */
function lit(ctx: SKRSContext2D, light: string, mid: string, dark: string): void {
  const g = ctx.createRadialGradient(ART_W * 0.42, ART_H * 0.3, 0, ART_W * 0.5, ART_H * 0.5, ART_W * 0.68);
  g.addColorStop(0, light);
  g.addColorStop(0.45, mid);
  g.addColorStop(1, dark);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, ART_W, ART_H);
}
async function texture(ctx: SKRSContext2D, name: string, alpha: number, size: number): Promise<void> {
  const img = await loadImage(join(REDRAWN, `${name}.webp`));
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.globalCompositeOperation = "overlay";
  for (let y = 0; y < ART_H; y += size) for (let x = 0; x < ART_W; x += size) ctx.drawImage(img, x, y, size, size);
  ctx.restore();
}
function shadow(ctx: SKRSContext2D, x: number, y: number, rx: number, ry: number): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(1, ry / rx);
  const g = ctx.createRadialGradient(0, 0, rx * 0.4, 0, 0, rx);
  g.addColorStop(0, "rgba(0,0,0,0.6)");
  g.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = g;
  ctx.fillRect(-rx, -rx, rx * 2, rx * 2);
  ctx.restore();
}

function ball(art: string, spin = 0): Paint {
  return async (ctx) => {
    const { paintBallArt } = await import("../src/lib/arcade/skins/ballArt");
    lit(ctx, "#4FB35C", "#24733A", "#0B3320");
    await texture(ctx, "course.turf", 0.55, 256);
    shadow(ctx, 316, 262, 190, 74);
    paintBallArt(C(ctx), art as never, ART_W / 2, ART_H / 2, 146, spin);
  };
}
function poolSet(kind: string, balls: readonly number[]): Paint {
  return async (ctx) => {
    const { paintPoolSkinBall } = await import("../src/lib/arcade/skins/pool.skins");
    lit(ctx, "#2F9A68", "#176044", "#072A20");
    await texture(ctx, "cloth.weave", 0.35, 128);
    const at = balls.length === 1 ? [[280, 175, 146]] : [[128, 126, 104], [432, 126, 104], [280, 218, 118]];
    balls.forEach((id, i) => {
      const [x, y, r] = at[i]! as [number, number, number];
      shadow(ctx, x + 18, y + r * 0.72, r * 1.2, r * 0.55);
      paintPoolSkinBall(C(ctx), kind as never, id, x, y, r, 0, false);
    });
  };
}
function stone(name: string): Paint {
  return async (ctx) => {
    // The stone's own render from above, as it lies on the ice.
    lit(ctx, "#EAF7FF", "#8DB8D6", "#234F78");
    await texture(ctx, "rink.ice", 0.35, 560);
    shadow(ctx, 304, 236, 196, 150);
    ctx.drawImage(await loadImage(join(REDRAWN, `stone.${name}.webp`)), ART_W / 2 - 155, ART_H / 2 - 155, 310, 310);
  };
}
function car(paint: string): Paint {
  return async (ctx) => {
    const { drawRacingCarSprite } = await import("../src/lib/arcade/racingCar.renderer");
    lit(ctx, "#6A7390", "#2B3146", "#0B0E18");
    drawRacingCarSprite(C(ctx), { cx: ART_W / 2, contactY: 316, width: 440, yawDeg: 3.3, braking: true, paint: paint as never });
  };
}
/** A crop of the game's own frame wearing the look, filling the picture. */
function frameCrop(game: string, look: { skin?: string; world?: string }, name: string, x: number, y: number, w: number): Paint {
  return async (ctx) => {
    const { drawFrames } = await import("./skins/frames");
    const frames = await drawFrames(game as never, { skin: look.skin ?? null, world: look.world ?? null } as never);
    const f = frames.find((q) => q.name === name) ?? frames[0]!;
    const c = createCanvas(f.w, f.h);
    const cc = c.getContext("2d");
    const data = cc.createImageData(f.w, f.h);
    data.data.set(f.data);
    cc.putImageData(data, 0, 0);
    const sw = f.w * w;
    const sh = sw * (ART_H / ART_W);
    ctx.drawImage(c, f.w * x, Math.min(f.h - sh, f.h * y), sw, sh, 0, 0, ART_W, ART_H);
  };
}

/** The picture of a skin photographed in its game (scripts/shots/skin-stills.ts), filling the picture; null where it has none. */
const photographOf = (id: string): string | null => {
  const file = join(ROOT, STILLS_DIR, `${id}.webp`);
  return existsSync(file) ? file : null;
};
async function photograph(ctx: SKRSContext2D, file: string): Promise<void> {
  const img = await loadImage(readFileSync(file));
  const k = Math.max(ART_W / img.width, ART_H / img.height);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(img, (ART_W - img.width * k) / 2, (ART_H - img.height * k) / 2, img.width * k, img.height * k);
}

const GAME_LOOKS: Readonly<Record<string, Paint>> = {
  "game-skin.crazy-golf.watermelon": ball("watermelon"),
  "game-skin.crazy-golf.disco": ball("disco"),
  "game-skin.crazy-golf.neon-glow": ball("neon-glow"),
  "game-skin.crazy-golf.plasma": ball("plasma"),
  "game-skin.top-bins.comet": ball("comet"),
  "game-skin.top-bins.retro-leather": ball("retro-leather"),
  "game-skin.top-bins.neon-football": ball("neon-football"),
  "game-skin.cue-ball.pixel-pool": poolSet("pixel", [0, 3, 8]),
  "game-skin.cue-ball.galaxy-set": poolSet("galaxy", [3, 14, 8]),
  "game-skin.cue-ball.neon-ball-set": poolSet("neon", [3, 5, 8]),
  "game-skin.cue-ball.neon-8-ball": poolSet("neon8", [8]),
  "game-skin.curl-champ.glacier": stone("glacier"),
  "game-skin.curl-champ.aurora": stone("aurora"),
  "game-skin.curl-champ.neon-stones": stone("neon-stones"),
  "game-skin.apex.racing-stripes": car("stripes"),
  "game-skin.apex.molten-gold": car("gold"),
  "game-skin.apex.neon-paint": car("neon"),
  "game-skin.full-house.midnight-felt": frameCrop("pokersquares", { skin: "game-skin.full-house.midnight-felt" }, "r2-s21-t150@2", 0, 0.2, 1),
  "game-skin.full-house.crimson-velvet": frameCrop("pokersquares", { skin: "game-skin.full-house.crimson-velvet" }, "r2-s21-t150@2", 0, 0.2, 1),
  "game-skin.full-house.neon-felt": frameCrop("pokersquares", { skin: "game-skin.full-house.neon-felt" }, "r2-s21-t150@2", 0, 0.2, 1),
  "world-theme.apex.neon-night": frameCrop("racing", { world: "world-theme.apex.neon-night" }, "r3-s6-t900", 0, 0.2, 1),
  "world-theme.crazy-golf.neon-course": frameCrop("minigolf", { world: "world-theme.crazy-golf.neon-course" }, "r2-s9-t300@2", 0, 0.3, 1),
  "world-theme.curl-champ.neon-rink": frameCrop("curling", { world: "world-theme.curl-champ.neon-rink" }, "r4-s8-t260@2", 0, 0.17, 1),
  "world-theme.cue-ball.neon-table": frameCrop("pool", { world: "world-theme.cue-ball.neon-table" }, "r4-s3-t0@2", 0, 0.52, 1),
};

/* ------------------------------------------------------------------ the identity items (their live markup) */

/** Half the width of the middle piece kept in a frame's picture (card units), where it is what the frame is known by. */
const FRAME_MIDDLE: Readonly<Record<string, number>> = { "frame.diamond": 30, "frame.obsidian": 32, "frame.gold": 39 };

const fill = (s: string, p: string) => s.replaceAll("{{p}}", p).replaceAll("{{founder}}", "#0001").replaceAll("{{n}}", "#0001");
/** The lights behind an item that has no surface of its own: two of its own colours on the deep navy. */
const GLOW: Readonly<Record<string, readonly [string, string]>> = {
  "avatar-finish.chrome": ["#8FA6C8", "#2A3A5E"],
  "avatar-finish.carbon": ["#5A6A86", "#1B2234"],
  "avatar-finish.comic-ink": ["#FFB52E", "#A1380E"],
  "avatar-finish.holographic": ["#C58BFF", "#1E7FA8"],
  "avatar-finish.wireframe": ["#1D8FB8", "#0B2C52"],
  "avatar-finish.lightning-core": ["#35B8FF", "#122A78"],
  "avatar-finish.neon-glow": ["#E0409F", "#3A1470"],
  "avatar-accessory.neon-bolt": ["#23B7E0", "#1A2B78"],
  "avatar-special-edition.neon-captain-joulz": ["#D63BA8", "#1B3E96"],
  "name-colour.gold-leaf": ["#6B4A14", "#1D1408"],
  "name-colour.chrome": ["#4A5C7E", "#141B2C"],
  "name-colour.sapphire": ["#1C46A0", "#0A1536"],
  "name-colour.amethyst": ["#5B2E9E", "#180E36"],
  "name-colour.emerald-glow": ["#12704C", "#062A22"],
  "name-colour.prism": ["#5A3A9C", "#0F2850"],
  "frame.gold": ["#7A5718", "#1C1530"],
  "frame.diamond": ["#3E8FC4", "#2A2470"],
  "frame.obsidian": ["#5A3AA0", "#130E28"],
  "reaction.banter": ["#D9489A", "#3A1C78"],
  "reaction.captains-calls": ["#2F6FD0", "#14245E"],
  "reaction.holo-stickers": ["#A26BE0", "#1D5C9C"],
  "reaction.retro-arcade": ["#27459E", "#160F40"],
  "reaction.spark": ["#F0A020", "#7A2A60"],
  "reaction.zap": ["#2088D8", "#2A1A78"],
  "reaction.clutch": ["#8A5A16", "#2A1536"],
  "reaction.neon-signs": ["#5A2A9C", "#0C1640"],
  "reaction.live-wire": ["#1F6FB8", "#2A1260"],
};
const glow = (id: string): string => {
  const [a, b] = GLOW[id] ?? ["#2C4C9C", "#0E1738"];
  return `background: radial-gradient(75% 95% at 50% 42%, ${a} 0%, ${b} 70%, #080C1C 118%)`;
};
/** Rays behind a figure, soft, in white. */
const RAYS = `<i class="rays"></i>`;

/** The sample game picture for a tile style whose own art leaves the middle clear (Circuit Trace). */
const PLAIN_GLYPH = TILE_STYLES["tile-style.neon-dots"]!.sample;

function identityHtml(id: string, kind: string, k: number): string | null {
  const p = `i${k}-`;
  if (kind === "card-art") {
    const art = CARD_ARTS[id];
    if (!art) return null;
    // Fill the height from the art's right-hand side: every art keeps its subject there, clear of a card's name.
    const w = 104 * (ART_W / ART_H);
    const x = 296 - w;
    return `<span class="pcard"><svg class="pcard-svg" viewBox="${x} 4 ${w} 104" preserveAspectRatio="xMidYMid slice">${fill(art, p)}</svg></span>`;
  }
  if (kind === "frame") {
    const frame = FRAMES[id];
    if (!frame) return null;
    // The frame closed round the picture: its left and right ends, as MiniCard joins them, round the Captain. Where the
    // frame is known by the piece at its middle (Diamond's stone), the middle stands between the two ends.
    const h = 126;
    const half = (h * (ART_W / ART_H)) / 2;
    const mid = FRAME_MIDDLE[id] ?? 0;
    const cut = (x: number, at: number, w: number, n: string) =>
      `<svg x="${at}" y="0" width="${w}" height="${h}" viewBox="${x} -7 ${w} ${h}">${fill(frame.markup, `${p}${n}`)}</svg>`;
    // The middle fades over the ends at its own two edges, so neither side shows a cut.
    const soft = 7;
    const end = mid ? half - mid + soft : half;
    const at = (v: number) => (v / (mid * 2)).toFixed(3);
    const middle = mid
      ? `<defs><linearGradient id="${p}mg">${[[0, 0], [soft, 1], [mid * 2 - soft, 1], [mid * 2, 0]].map(([v, a]) => `<stop offset="${at(v!)}" stop-color="#fff" stop-opacity="${a}"></stop>`).join("")}</linearGradient><mask id="${p}mm" maskUnits="userSpaceOnUse" x="${half - mid}" y="0" width="${mid * 2}" height="${h}"><rect x="${half - mid}" y="0" width="${mid * 2}" height="${h}" fill="url(#${p}mg)"></rect></mask></defs><g mask="url(#${p}mm)">${cut(150 - mid, half - mid, mid * 2, "m-")}</g>`
      : "";
    const look: AvatarLook = { id: "captain-joulz", colour: -1, gem: null };
    return (
      `<div class="bg" style="${glow(id)}">${RAYS}<span class="av av-frame">${avatarMarkup(look, `${p}v-`)}</span></div>` +
      `<span class="pcard"><svg class="pcard-svg" viewBox="0 0 ${half * 2} ${h}">${cut(-7, 0, end, "l-")}${cut(307 - end, half * 2 - end, end, "r-")}${middle}</svg></span>`
    );
  }
  if (kind === "name-colour") {
    const n = NAME_COLOURS[id];
    if (!n) return null;
    const css = Object.entries(n.style)
      .map(([key, v]) => `${key.startsWith("--") ? key : key.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`).replace(/^webkit/i, "-webkit")}: ${v}`)
      .join("; ")
      .replace(/"/g, "'");
    const line = (t: string) => `<span class="pcard-name ${n.className}" style="${css}">${t}</span>`;
    return `<div class="bg" style="${glow(id)}">${RAYS}</div><div class="names pcard" style="--pc-u: 7.4px"><div>${line("Your")}</div><div>${line("name")}</div></div>`;
  }
  if (kind.startsWith("avatar-")) {
    const look: AvatarLook = { id: "captain-joulz", colour: -1, gem: null };
    if (kind === "avatar-finish") look.finish = id;
    else if (kind === "avatar-accessory") look.accessory = id;
    else look.special = id;
    return `<div class="bg jzc" style="${glow(id)}">${RAYS}<span class="av" data-kind="${kind}">${avatarMarkup(look, `${p}v-`)}</span></div>`;
  }
  if (kind === "celebration") {
    const scene = celebrationScene(id, p, avatarMarkup({ id: "captain-joulz", colour: -1, gem: null }, `${p}v-`), "1st");
    return scene ? `<div class="scene jzc">${scene}</div>` : null;
  }
  if (kind === "reaction") {
    const emotes = reactionEmotes(id);
    if (!emotes.length) return null;
    return `<div class="bg jzc" style="${glow(id)}">${RAYS}<div class="emotes" data-n="${emotes.length}">${emotes.map((e, i) => `<span>${fill(e.svg, `${p}${i}-`)}</span>`).join("")}</div></div>`;
  }
  if (kind === "tile-style") {
    const t = TILE_STYLES[id];
    if (!t) return null;
    // Edge to edge on the tile's own face (3 to 87 of its 90 units), the glyph in the middle.
    const h = 84 * (ART_H / ART_W);
    return `<svg class="jzc tile" viewBox="3 ${45 - h / 2} 84 ${h}">${fill(t.back, p)}${fill(t.sample || PLAIN_GLYPH, p)}${fill(t.front, p)}</svg>`;
  }
  if (kind === "character") {
    // The Squad page's own studio picture, from the knee up on the slate ground, lit in his light.
    const who = CHARACTER_IDS.find((c) => CAST[c].item === id);
    if (!who) return null;
    const lit = CAST[who].light.join(" ");
    return `<div class="bg cast" style="--lit: rgb(${lit})"><img src="/captain/cast/${who}/full.webp"></div>`;
  }
  if (kind === "card-back") return `<img class="cover" src="/cosmetics/redrawn/${id}.webp">`;
  return null;
}

const CSS = `
@font-face { font-family: "Archivo"; src: url("/fonts/archivo-var-latin.woff2") format("woff2"); font-weight: 100 900; font-stretch: 62% 125%; }
* { box-sizing: border-box; margin: 0; }
body { background: #000; font-family: Archivo, sans-serif; }
.item { position: relative; width: ${ART_W}px; height: ${ART_H}px; overflow: hidden; }
.item > *, .bg, .scene { position: absolute; inset: 0; width: 100%; height: 100%; }
.pcard-svg, .tile, .scene > svg { display: block; width: 100%; height: 100%; }
.cover { object-fit: cover; }
.scene > svg { transform: scale(1.07); }
.bg { display: grid; place-items: center; overflow: hidden; }
.rays { position: absolute; inset: -60%; opacity: 0.16; background: repeating-conic-gradient(from 8deg at 50% 48%, #fff 0deg 9deg, transparent 9deg 24deg); -webkit-mask-image: radial-gradient(closest-side, #000 10%, transparent 70%); }
.av { position: relative; display: block; width: 400px; height: 400px; margin-top: 10px; }
.av-frame { width: 250px; height: 250px; margin: 0; }
.av[data-kind="avatar-accessory"] { width: 270px; height: 270px; margin-top: 78px; }
.names.pcard { display: grid; align-content: center; justify-items: center; line-height: 1.16; }
.names > div { position: relative; z-index: 1; height: 122px; }
.names .pcard-name { width: max-content; max-width: none; }
.emotes { position: relative; display: grid; width: 100%; height: 100%; padding: 18px 24px; grid-template-rows: minmax(0, 1fr); place-items: center; }
.emotes[data-n="4"], .emotes[data-n="3"] { grid-template-columns: repeat(2, minmax(0, 1fr)); grid-template-rows: repeat(2, minmax(0, 1fr)); gap: 12px 18px; }
.emotes > span { position: relative; display: block; width: 100%; height: 100%; min-height: 0; place-items: center; }
.cast { place-items: start center; background: radial-gradient(46% 74% at 50% 40%, color-mix(in srgb, var(--lit) 52%, transparent), transparent 100%), linear-gradient(180deg, #2A3354, #10152A); }
.cast img { height: 470px; margin-top: 12px; filter: drop-shadow(0 10px 18px rgba(0,0,0,.45)); }
.emotes svg { position: absolute; inset: 0; width: 100%; height: 100%; overflow: visible; filter: drop-shadow(0 8px 10px rgba(0,0,0,.4)); }
`;

async function renderIdentity(items: readonly { id: string; kind: string }[]): Promise<Map<string, Buffer>> {
  const out = new Map<string, Buffer>();
  const drawn = items.map((i, k) => ({ id: i.id, html: identityHtml(i.id, i.kind, k) }));
  const none = drawn.filter((d) => !d.html);
  if (none.length) throw new Error(`no live art for ${none.map((d) => d.id).join(", ")}`);
  const browser = await chromium.launch({ executablePath: CHROMIUM });
  try {
    const page = await browser.newPage({ viewport: { width: ART_W, height: ART_H }, reducedMotion: "reduce" });
    await page.route("**/*", (route) => {
      const { pathname } = new URL(route.request().url());
      if (pathname === "/") return route.fulfill({ contentType: "text/html", body: "<!doctype html><body></body>" });
      const file = join(ROOT, "public", decodeURIComponent(pathname));
      return existsSync(file) ? route.fulfill({ path: file }) : route.fulfill({ status: 404, body: "" });
    });
    await page.goto("http://shop-art.local/");
    await page.setContent(
      `<!doctype html><style>${CARD_CHROME_CSS}\n${CARD_MOTION_CSS}\n${COSMETICS_MOTION_CSS}\n${CSS}</style>${drawn.map((d) => `<div class="item" id="${d.id}">${d.html}</div>`).join("")}`,
      { waitUntil: "networkidle" },
    );
    await page.evaluate(() => document.fonts.ready.then(() => undefined));
    await page.waitForTimeout(400);
    for (const d of drawn) out.set(d.id, await page.locator(`[id="${d.id}"]`).screenshot());
  } finally {
    await browser.close();
  }
  return out;
}

async function renderGameLooks(ids: readonly string[]): Promise<Map<string, Canvas>> {
  const out = new Map<string, Canvas>();
  if (!ids.length) return out;
  const { setSkinReducedMotion } = await import("../src/lib/arcade/skins/motion.renderer");
  const { setSceneImageForShots } = await import("../src/lib/arcade/skins/sceneImages");
  const { setSportsSpriteForShots } = await import("../src/lib/arcade/sportsSprites");
  setSkinReducedMotion(true);
  const racing = join(ROOT, "public/sports/racing");
  for (const f of readdirSync(racing).filter((n) => n.endsWith(".webp"))) setSportsSpriteForShots("racing", f.slice(0, -5), await loadImage(readFileSync(join(racing, f))));
  for (const f of readdirSync(REDRAWN).filter((n) => n.endsWith(".webp"))) setSceneImageForShots(f.slice(0, -5), await loadImage(readFileSync(join(REDRAWN, f))));
  for (const id of ids) {
    const c = createCanvas(ART_W, ART_H);
    const photo = photographOf(id);
    if (photo) await photograph(c.getContext("2d"), photo);
    else await GAME_LOOKS[id]!(c.getContext("2d"));
    out.set(id, c);
  }
  return out;
}

/** Every item's picture as an ART_W x ART_H canvas, by id. */
export async function renderItems(items: readonly { id: string; kind: string }[]): Promise<Map<string, Canvas>> {
  const games = items.filter((i) => GAME_LOOKS[i.id]);
  const out = await renderGameLooks(games.map((i) => i.id));
  for (const [id, png] of await renderIdentity(items.filter((i) => !GAME_LOOKS[i.id]))) {
    const c = createCanvas(ART_W, ART_H);
    c.getContext("2d").drawImage(await loadImage(png), 0, 0, ART_W, ART_H);
    out.set(id, c);
  }
  return out;
}
