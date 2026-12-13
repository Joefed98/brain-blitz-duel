{
/* Round 3 picture sheets (Joe's review of round 2): one per game, dark, TODAY on the left and round 3 beside it at
   390 × 844, then one round-3 shot at 375 × 667. sheet.html?game=freecell|summit|fivehands|mahjong. */
const SHEETS = {
  freecell: ["Free Cell", "Signed off in round 2. Round 3 fix: the loss toast shows its whole line, over the columns.",
    [["02-new-play", "Round 3 · play"], ["03-win-1-cascade-home", "Win · cascade home"], ["04-win-2-bounce", "Win · bounce"], ["06-loss-1-stuck", "Loss · whole toast"]], ["06-loss-1-stuck", "375 × 667 · loss"]],
  summit: ["Summit", "Signed off as in round 2 (unchanged in round 3).",
    [["02-new-play-run-6", "Play · slim run figure"], ["04-win-1-peaks-light", "Win · lighting card by card"], ["05-win-2-peaks-lit", "Win · all lit"], ["07-loss-1-dim", "Loss · cards dim"]], ["02-new-play-run-6", "375 × 667 · play"]],
  fivehands: ["Five Hands", "Round 3: one score (the header's; the POINTS pill is gone, the multiplier explained once on RUN BANKED). The win keeps every card face up and lights each row in turn, then the picked column.",
    [["02-new-play", "Play · one score"], ["03-bonus-1-columns-glow", "Pick · columns glow, no scores"], ["04-bonus-2-picked", "After the tap"], ["05-win-1-rows-light", "Win · rows light in turn"], ["06-win-2-column-lights", "Win · then the column"], ["07-win-3-run-banked", "RUN BANKED · one figure"], ["08-loss-1-empty", "Loss · empty spaces"]], ["05-win-1-rows-light", "375 × 667 · win"]],
  mahjong: ["Mahjong Solitaire", "Round 3: the Turtle is six columns, today's width, so it fills the felt at every level with today's tile size. Needs a new mahjongRev.",
    [["02-new-play", "Normal 72 · play"], ["03-level-easy-56", "Easy 56"], ["04-level-expert-88", "Expert 88"], ["06-win-1-last-pair-burst", "Win · last pair bursts"], ["08-loss-1-stuck-missed-pair", "Loss · missed pair"]], ["02-new-play", "375 × 667 · Normal"]],
};
const TODAY_SHOT = { freecell: "01-today-play", summit: "01-today-play", fivehands: "01-today-pick", mahjong: "01-today-play" };
const game = new URLSearchParams(location.search).get("game") || "freecell";
const [name, note, shots, small] = SHEETS[game];
const DIR = "../../../screenshots/cards-board-gallery/round-3/";
document.title = `${name} · round 3 sheet`;
document.body.classList.add("sheetpage");
const page = el(document.body, "sheet");
el(page, "sh1", {}, `${name} · Cards & Board round 3`);
el(page, "shn", {}, note);
const row = el(page, "shrow");
const shot = (file, label, w, h, today) => {
  const c = el(row, "shcell" + (today ? " today" : ""));
  el(c, "shl", {}, label);
  const i = document.createElement("img");
  i.src = DIR + `${game}-${file}.png`;
  i.style.width = w + "px"; i.style.height = h + "px";
  c.appendChild(i);
};
shot(`${TODAY_SHOT[game]}-390x844`, "TODAY · 390 × 844", 234, 506, true);
el(row, "shsep");
for (const [f, l] of shots) shot(`${f}-390x844`, l, 234, 506);
el(row, "shsep");
shot(`${small[0]}-375x667`, small[1], 225, 400);
}
