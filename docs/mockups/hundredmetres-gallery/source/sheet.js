/* The contact sheet: TODAY on the left of each row, the redesign beside it; a row at 390 × 844, then one at 375 × 667. */
window.HM_PAGE = () => {
  const DIR = "../../../screenshots/hundredmetres-gallery/";
  document.title = "Hundred Metres · gallery sheet";
  document.body.classList.add("sheetpage");
  const page = el(document.body, "sheet");
  el(page, "sh1", {}, "Hundred Metres · gallery (mockups)");
  el(page, "shn", {}, "Today's first half (draft PR #700) beside the redesign to the signed-off Sports art standard: a floodlit stadium, Captain Joulz running, the pads drawn, a slim HUD, the dip and photo finish, the buzzer loss with the rhythm trail, and a reveal that draws the run. Display only; rules, deal and scoring unchanged.");
  const SHOTS = [["02-new-set", "New · set"], ["03-new-race", "New · race"], ["04-new-hurdle", "New · hurdle"], ["05-new-stumble", "New · stumble"], ["06-win-1-dip", "Win · the dip"], ["07-win-2-photo-finish", "Win · photo finish"], ["09-loss-1-buzzer", "Loss · buzzer"], ["12-reveal-win", "Reveal · finish"], ["13-reveal-loss", "Reveal · buzzer"]];
  for (const [size, w, h] of [["390x844", 234, 506], ["375x667", 234, 416]]) {
    el(page, "shsz", {}, size.replace("x", " × "));
    const row = el(page, "shrow");
    const cell = (file, label, today) => {
      const c = el(row, "shcell" + (today ? " today" : ""));
      el(c, "shl", {}, label);
      const i = document.createElement("img");
      i.src = DIR + `sprint-${file}-${size}.png`; i.style.width = w + "px"; i.style.height = h + "px";
      c.appendChild(i);
    };
    cell("01-today-race", "TODAY · race", true);
    cell("11-today-reveal", "TODAY · reveal", true);
    el(row, "shsep");
    for (const [f, l] of SHOTS) cell(f, l);
  }
};
