{
document.title = "Cards & Board redesign gallery (mockups)";
const page = el(document.body, "page");
const top = el(page, "top");
el(top, "back", {}, "Mockups only · nothing here is built");
const sz = el(top, "sizes");
for (const k of Object.keys(SIZES)) { const b = document.createElement("a"); b.href = `?size=${k}`; b.textContent = k.replace("x", " × "); b.className = "sz" + (k === SIZE ? " on" : ""); sz.appendChild(b); }
el(page, "h1", {}, "Cards & Board redesign gallery");
el(page, "intro", {}, "Free Cell, Summit, Five Hands and Mahjong on a real card table: lit green felt, a wood rail, lamp light from above, soft shadows under every card, top-down, filling the screen to the controls. Each page shows today's live screen beside the new one, then an in-world win and loss finish before RUN BANKED.");
const GAMES = [
  ["freecell", "Free Cell", "freecell-02-new-play", "Bigger cards, columns fanned to the rail, cascade-home win, stuck-move loss. New parts: cards 120, par 50, speed 30 (new stamp)."],
  ["summit", "Summit", "summit-03-new-play-run-11", "A big run counter over the waste that grows and glows; peaks light in turn. New parts: cards 120, longest run 30, stock par 25, speed 25 (new stamp)."],
  ["fivehands", "Five Hands", "fivehands-03-bonus-1-columns-glow", "Hand names as small tags; the bonus-column step glows with no column score before the tap; \"This deck's best was N\"."],
  ["mahjong", "Mahjong", "mahjong-02-new-play", "Free tiles lit, blocked tiles dimmed, deeper layer shadows; last pair bursts into light. Scoring unchanged."],
];
const strip = el(page, "strip");
for (const [id, name, shot, text] of GAMES) {
  const a = document.createElement("a");
  a.href = `${id}.html?size=${SIZE}`;
  a.className = "card-link";
  strip.appendChild(a);
  const img = document.createElement("img");
  img.src = `../../../screenshots/cards-board-gallery/${shot}-${SIZE}.png`;
  img.style.width = W * 0.6 + "px";
  img.style.height = H * 0.6 + "px";
  a.appendChild(img);
  el(a, "h2x", {}, name);
  el(a, "cap", { width: W * 0.6 }, text);
}
}
