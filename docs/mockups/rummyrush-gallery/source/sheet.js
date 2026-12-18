/* The contact sheet: TODAY on the left of each row, the redesign beside it; a row at 390 × 844, then one at 375 × 667. */
{
const DIR = "../../../screenshots/rummyrush-gallery/";
document.title = "Rummy Rush · gallery sheet";
document.body.classList.add("sheetpage");
const page = el(document.body, "sheet");
el(page, "sh1", {}, "Rummy Rush · gallery (mockups)");
el(page, "shn", {}, "Today's first half (draft PR #699) beside the redesign on the signed-off Cards & Board table: melds as tagged spreads, bigger cards, a RUMMY! win and a buzzer loss on the felt, and a reveal that draws the run. Display only; rules, deal and scoring unchanged.");
const SHOTS = [["02-new-start", "New · draw"], ["03-new-drawn", "New · discard"], ["04-one-away", "One away"], ["05-win-1-rummy", "Win · RUMMY!"], ["06-win-2-run-banked", "Win · banked"], ["07-loss-1-buzzer", "Loss · buzzer"], ["10-reveal-win", "Reveal · out"], ["11-reveal-loss", "Reveal · buzzer"]];
for (const [size, w, h] of [["390x844", 234, 506], ["375x667", 234, 416]]) {
  el(page, "shsz", {}, size.replace("x", " × "));
  const row = el(page, "shrow");
  const cell = (file, label, today) => {
    const c = el(row, "shcell" + (today ? " today" : ""));
    el(c, "shl", {}, label);
    const i = document.createElement("img");
    i.src = DIR + `rummy-${file}-${size}.png`; i.style.width = w + "px"; i.style.height = h + "px";
    c.appendChild(i);
  };
  cell("01-today-play", "TODAY · play", true);
  cell("09-today-reveal", "TODAY · reveal", true);
  el(row, "shsep");
  for (const [f, l] of SHOTS) cell(f, l);
}
}
