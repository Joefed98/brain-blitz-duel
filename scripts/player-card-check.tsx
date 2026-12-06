/**
 * player-card-check (stage 6, PR 1; ~2 s, no browser). Proves the player card's rules and markup:
 *  1. The mini card's layers by height (title, pill and signature line from 96 px; pins 2 from 112 px, 1 from 96 px,
 *     none below), the tier pill's "Tier 1" … "Tier 7", a tone for every live frame, a window for every live frame.
 *  2. The focus crop: every card art has a focus point; for every art and window (the full card's and every frame's mini
 *     window, and extreme shapes) the crop has the window's own shape (never stretched) and stays inside the art.
 *  3. The markup: each size for the five test players; a hidden player shows nothing of theirs (no name, avatar, frame
 *     or art); a guest has no frame or art; the blank card has no name, avatar or player colour; the landing card
 *     lands; the mini card draws the pins and lines its height allows; the full card's sockets, constellation and
 *     "Tier n" pill; every card has an accessible name and its frame's tone.
 *  4. An unchanged card re-rendered (a room clock tick) makes no DOM change (CLAUDE.md working rule 6).
 *
 *   bun scripts/player-card-check.tsx
 */
import { createElement, Fragment } from "react";
import { renderToStaticMarkup } from "react-dom/server";

import { CardInBox, cardForBox, FullCard, MiniPlayerCard, PlayerBand, PlayerChip, PlayerDisc, cropFor, refSize, frameWindow, miniLayers, miniWidthFor, tierLabel, toneOf, MINI_HEIGHTS, type CardPlayer } from "../src/design/identity/card";
import { CARD_ART_FOCUS } from "../src/design/identity/card/cardArtFocus.data";
import { FRAME_WINDOWS } from "../src/design/identity/card/frameWindows.data";
import { FULL_H, FULL_W, FULL_WINDOW_INSET, MINI_H, MINI_W } from "../src/design/identity/card/rules";
import { CARD_ARTS, FRAMES } from "../src/design/identity/liveArt";
import { TEST_PLAYERS } from "./player-card-lib";

let failures = 0;
let checks = 0;
function check(ok: boolean, message: string) {
  checks++;
  if (!ok) {
    failures++;
    console.log(`FAIL ${message}`);
  }
}
const html = (el: ReturnType<typeof createElement>) => renderToStaticMarkup(el);
const count = (s: string, needle: RegExp) => (s.match(needle) ?? []).length;

// 1. Rules.
for (const h of [40, 55, 56, 72, 95]) {
  const l = miniLayers(h);
  check(!l.title && !l.pill && !l.signature && l.pins === 0, `a ${h} px mini card draws no title, pill, signature line or pins`);
}
check(miniLayers(96).title && miniLayers(96).signature && miniLayers(96).pill && miniLayers(96).pins === 1, "96 px: title, signature line, pill and one pin");
for (const h of [112, 150]) check(miniLayers(h).pins === 2, `${h} px: two pins, never three`);
// Lines drop to fit the frame's content box: the Title line first, then the pill; never the name.
for (const id of Object.keys(FRAMES))
  for (const h of MINI_HEIGHTS) {
    const l = miniLayers(h, id);
    check(!(l.title && !l.pill) && !(l.pill && !l.signature), `${id} at ${h} px drops the Title line before the pill, and the pill before the signature line`);
    check(l.pins === miniLayers(h).pins, `${id} at ${h} px keeps the pins its height allows`);
  }
// Changed with Joe's approval, 6 Dec 2026 (stage 12 A4: the Season 1 frames' redraws carry their plate on top, so a
// mini card under S1 Lightning drops its Title line at every height, as the rule above says).
check(miniLayers(150, "frame.gold").title && miniLayers(150, "frame.s1-spark").title && !miniLayers(112, "frame.s1-lightning").title && miniLayers(112, "frame.s1-lightning").pill, "the Gold frame and S1 Spark at 150 px keep every line; S1 Lightning at 112 px drops only the Title line");
check(miniWidthFor(112) === 300 && miniWidthFor(40) === 107, "the mini card keeps the 300 × 112 shape");
["spark", "charge", "volt", "surge", "storm", "lightning", "top500"].forEach((t, i) => check(tierLabel(t) === `Tier ${i + 1}`, `${t} reads "Tier ${i + 1}"`));
check(tierLabel("nope") === null, "an unknown tier has no label");
for (const id of Object.keys(FRAMES)) {
  check(toneOf(id) !== "neutral" || id === "frame.plain", `${id} has a metal tone`);
  check(Boolean(FRAME_WINDOWS[id]), `${id} has a measured window (bun scripts/card-frame-windows.ts)`);
}

// 2. The focus crop.
const shapes: [number, number, string][] = [[FULL_W - 2 * FULL_WINDOW_INSET, FULL_H - 2 * FULL_WINDOW_INSET, "the full card"], [300, 10, "a very wide window"], [10, 300, "a very tall window"], [112, 112, "a square"]];
for (const id of Object.keys(FRAMES)) {
  const [t, r, b, l] = frameWindow(id);
  shapes.push([MINI_W - l - r, MINI_H - t - b, `${id}'s mini window`]);
}
for (const art of Object.keys(CARD_ARTS)) {
  const f = CARD_ART_FOCUS[art];
  check(Boolean(f) && f!.x >= 0 && f!.x <= 1 && f!.y >= 0 && f!.y <= 1, `${art} has a focus point inside the art`);
  for (const [w, h, what] of shapes) {
    const c = cropFor(art, w, h);
    check(Math.abs(c.w / c.h / (w / h) - 1) < 0.005, `${art} in ${what}: the crop keeps the window's shape (${(c.w / c.h).toFixed(3)} vs ${(w / h).toFixed(3)})`);
    check(c.x >= -1e-9 && c.y >= -1e-9 && c.x + c.w <= 300 + 1e-9 && c.y + c.h <= 112 + 1e-9, `${art} in ${what}: the crop stays inside the art`);
  }
}

// 3. Markup.
const secret: CardPlayer = { kind: "hidden", name: "Secret Sam", look: TEST_PLAYERS.valkyrie.look, title: "Puzzle Royalty", signature: "Logic master", rank: { tier: "storm", rating: 2214 }, pins: ["champion"] };
for (const size of ["full", ...MINI_HEIGHTS.map(String), "chip", "disc"]) {
  const el = size === "full" ? createElement(FullCard, { player: secret }) : size === "chip" ? createElement(PlayerChip, { player: secret, signature: true }) : size === "disc" ? createElement(PlayerDisc, { player: secret }) : createElement(MiniPlayerCard, { player: secret, height: Number(size) });
  const m = html(el);
  check(!m.includes("Secret Sam") && !m.includes("Puzzle Royalty") && !m.includes("Logic master") && !m.includes("Tier 5"), `a hidden player's ${size} shows none of their name, title, signature or tier`);
  check(!m.includes("data-avatar-layers") && !m.includes("data-frame=") && !m.includes("data-card-art=") && !m.includes("data-card-pin"), `a hidden player's ${size} draws no avatar, frame, art or pins`);
  check(m.includes("Hidden player"), `a hidden player's ${size} reads "Hidden player"`);
}
for (const size of ["full", "112", "chip"]) {
  const el = size === "full" ? createElement(FullCard, { player: TEST_PLAYERS.guest }) : size === "chip" ? createElement(PlayerChip, { player: TEST_PLAYERS.guest }) : createElement(MiniPlayerCard, { player: TEST_PLAYERS.guest, height: 112 });
  const m = html(el);
  check(m.includes("Swift Comet") && m.includes("Guest") && m.includes("data-card-initial"), `a guest's ${size} has their name, initial and the Guest tag`);
  check(!m.includes("data-frame=") && !m.includes("data-card-art=") && !m.includes("data-avatar-layers"), `a guest's ${size} has no frame, card art or avatar`);
}
{
  const m = html(createElement(MiniPlayerCard, { player: TEST_PLAYERS.nova, height: 72, blank: true }));
  check(m.includes("data-card-blank") && !m.includes("Nova") && !m.includes("data-avatar-layers") && !m.includes("--jz-player") && !m.includes("data-frame=") && !m.includes('data-tone="gold"'), "the blank card has no name, avatar, player colour, frame or metal");
  const landed = html(createElement(MiniPlayerCard, { player: TEST_PLAYERS.nova, height: 72, landing: true }));
  check(landed.includes("jzcard-landing") && landed.includes("Nova") && landed.includes("data-avatar-layers"), "turning blank off with landing lands the name and avatar");
}
for (const h of MINI_HEIGHTS) {
  const m = html(createElement(MiniPlayerCard, { player: TEST_PLAYERS.nova, height: h }));
  const l = miniLayers(h, "frame.s1-lightning");
  check(count(m, /data-card-pin=/g) === l.pins, `Nova's ${h} px mini card has ${l.pins} pin(s)`);
  check(m.includes("data-card-title") === l.title && m.includes("data-card-signature") === l.signature && m.includes("data-card-pill") === l.pill, `Nova's ${h} px mini card draws the lines its height allows`);
  check(m.includes('data-tone="gold"') && m.includes('data-frame="frame.s1-lightning"'), `Nova's ${h} px mini card takes the Lightning frame's gold`);
  check(/aria-label="Nova, /.test(m), `Nova's ${h} px mini card has an accessible name`);
}
{
  const m = html(createElement(FullCard, { player: TEST_PLAYERS.valkyrie }));
  check(m.includes('data-tone="steel"') && m.includes("Tier 5") && !m.includes("Storm"), "Valkyrie's full card: Obsidian's steel, the pill reads Tier 5, never the tier's name");
  check(count(m, /class="jzcard-socket"/g) === 3 && m.includes('data-constellation="1111"'), "the full card has three sockets and the constellation with its crown");
  const n = html(createElement(FullCard, { player: TEST_PLAYERS.newPlayer }));
  check(count(n, /data-empty=""/g) === 3 && n.includes("No mastery yet") && n.includes("#1302") && n.includes("Earn stars in Practice"), "a new player's full card: empty sockets, no mastery yet, the player number, the constellation prompt");
  const long = html(createElement(MiniPlayerCard, { player: TEST_PLAYERS.long, height: 150 }));
  check(long.includes("Bartholomew_Quix") && count(long, /data-card-pin=/g) === 2, "the long name's 150 px card: the name and two pins");
}

// The mini card's fade: light on most arts, deeper only on the bright arts flagged in cardArtFocus.data.ts.
for (const art of Object.keys(CARD_ARTS)) {
  const m = html(createElement(MiniPlayerCard, { player: { ...TEST_PLAYERS.nova, look: { ...TEST_PLAYERS.nova.look!, cardArt: art } }, height: 112 }));
  check(m.includes("data-deep") === Boolean(CARD_ART_FOCUS[art]?.deep), `${art}: the mini card's ${CARD_ART_FOCUS[art]?.deep ? "deeper" : "light"} fade`);
}
check(Object.values(CARD_ART_FOCUS).filter((f) => f.deep).length <= 8, "at most the eight bright arts take the deeper fade");

// 4. Re-renders.
{
  const { rerenderMutations } = await import("./rerender-mutations");
  const mutations = await rerenderMutations((tick) =>
    createElement(
      Fragment,
      null,
      createElement("span", null, String(tick % 1)),
      createElement(FullCard, { player: TEST_PLAYERS.nova, width: 300 }),
      createElement(MiniPlayerCard, { player: TEST_PLAYERS.valkyrie, height: 112 }),
      createElement(MiniPlayerCard, { player: TEST_PLAYERS.long, height: 40, blank: true }),
      createElement(PlayerChip, { player: TEST_PLAYERS.long, signature: true }),
      createElement(PlayerBand, { player: TEST_PLAYERS.decorated }),
      createElement(PlayerDisc, { player: TEST_PLAYERS.guest }),
    ),
  );
  check(mutations === 0, `an unchanged card re-rendered makes ${mutations} DOM change(s): keep one dangerouslySetInnerHTML object per markup`);
}

// Changed with Joe's approval, 4 Dec 2026 (stage 6 PR 7, the card band; Joe: every player row shows a card-art band).
{
  const band = html(createElement(PlayerBand, { player: TEST_PLAYERS.decorated }));
  check(band.includes('data-card-size="band"') && band.includes('data-card-art="card-art.neon-pulse"') && band.includes('data-frame="frame.obsidian"') && band.includes('data-name-colour="name-colour.chrome"'), "the band carries the card art, the frame and the name colour");
  check(band.includes("data-card-avatar") && band.includes("data-card-frame") && band.includes('data-card-tier="storm"'), "the band draws the avatar, the frame's edge and the tier emblem");
  check(!band.includes("…") && !band.includes("ellipsis"), "the band never cuts its name");
  for (const [what, p] of [["guest", TEST_PLAYERS.guest], ["hidden", TEST_PLAYERS.hidden]] as const) {
    const out = html(createElement(PlayerBand, { player: p }));
    check(out.includes('data-card-size="chip"') && !out.includes('data-card-size="band"') && !out.includes("data-card-art"), `a ${what} player keeps the plain colour and initial (the chip), no band`);
  }
  // Changed with Joe's approval, 4 Dec 2026 (stage 6 PR 7: the row band): my own row keeps a clear "you" marker.
  const mine = html(createElement(PlayerBand, { player: TEST_PLAYERS.decorated, you: true }));
  check(mine.includes("data-you-tag") && />You</.test(mine) && !band.includes("data-you-tag"), "my own band carries a \"You\" tag; others don't");
  const compact = html(createElement(PlayerBand, { player: TEST_PLAYERS.decorated, compact: true }));
  check(compact.includes('data-card-size="chip"') && !compact.includes('data-card-size="band"'), "a compact row (rooms of 11+) draws the chip");
}

// 5. Stage 8's hand-off (stage 6 PR 9; Joe's plan of 30 Nov 2026): a card fitted to any box, blank or landed, and the
//    share canvas's paint laid out at the DOM card's size (card-art-fit-check lays its boxes beside the DOM card's).
{
  const fits: [number, number, string, number, number][] = [
    // box w, box h → size, card w, card h
    [343, 600, "full", 343, 514],
    [400, 900, "full", 343, 514],
    [300, 450, "full", 300, 450],
    [240, 360, "full", 240, 360],
    [239, 600, "mini", 239, 89],
    [343, 150, "mini", 343, 128],
    [403, 150, "mini", 402, 150],
    [600, 300, "mini", 402, 150],
    [600, 380, "full", 253, 380],
    [300, 380, "full", 253, 380],
    [600, 200, "mini", 402, 150],
    [193, 72, "mini", 193, 72],
    [257, 96, "mini", 257, 96],
    [107, 40, "mini", 107, 40],
    [106, 40, "none", 0, 0],
    [400, 39, "none", 0, 0],
  ];
  for (const [w, h, size, cw, ch] of fits) {
    const f = cardForBox(w, h);
    const ok = f.size === size && (size === "none" || (Math.abs(f.width - cw) <= 1 && Math.abs(f.height - ch) <= 1 && f.width <= w + 0.5 && f.height <= h + 0.5));
    check(ok, `a ${w} × ${h} box holds the ${size} card${size === "none" ? "" : ` (${f.size} ${f.width} × ${f.height})`}`);
  }
  check(cardForBox(343, 600, { size: "mini" }).size === "mini" && cardForBox(193, 72, { size: "full" }).size === "none", "a size asked for is drawn only where it fits");
  const share = cardForBox(1000, 373, { unbounded: true });
  check(share.size === "mini" && share.height === 373 && cardForBox(480, 720, { unbounded: true }).width === 480, "the share canvas's boxes hold cards larger than any screen's (a wide box the mini card, a tall one the full card)");
  check(refSize("full", 480) === 343 && refSize("full", 200) === 240 && refSize("mini", 373) === 150 && refSize("mini", 72) === 72, "a canvas card is laid out at the DOM card's size range, then scaled");
  const fullBox = html(createElement(CardInBox, { player: TEST_PLAYERS.decorated, width: 343, height: 600 }));
  check(fullBox.includes('data-card-box="full"') && fullBox.includes('data-card-size="full"') && fullBox.includes('width:343px'), "a tall box draws the full card");
  const miniBox = html(createElement(CardInBox, { player: TEST_PLAYERS.decorated, width: 343, height: 112 }));
  check(miniBox.includes('data-card-box="mini"') && miniBox.includes('data-card-height="112"'), "a short box draws the mini card at its height");
  check(!html(createElement(CardInBox, { player: TEST_PLAYERS.decorated, width: 80, height: 30 })).includes("data-card-size"), "a box too small for a card draws none");
  for (const [w, h] of [[343, 600], [343, 112]] as const) {
    const blank = html(createElement(CardInBox, { player: TEST_PLAYERS.decorated, width: w, height: h, blank: true }));
    check(blank.includes("data-card-blank") && !blank.includes("Valkyrie") && !blank.includes("data-card-avatar") && !blank.includes("data-card-art") && !blank.includes("data-name-colour") && blank.includes('data-tone="neutral"'), `the ${h > 300 ? "full" : "mini"} blank card shows no name, avatar, art or player colour`);
  }
  const landing = html(createElement(CardInBox, { player: TEST_PLAYERS.decorated, width: 343, height: 112, landing: true }));
  check(landing.includes("jzcard-landing") && landing.includes("Valkyrie"), "the mini card lands on its box");
}

if (failures) {
  console.log(`FAIL player-card-check: ${failures} of ${checks} failed`);
  process.exit(1);
}
console.log(`PASS player-card-check: ${checks} checks (layers by height, Tier 1–7, tones, focus crop for ${Object.keys(CARD_ARTS).length} arts, hidden, guest, blank, landing, re-render)`);
