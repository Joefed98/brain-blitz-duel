// title: Integer Pyramid: round 5
// Round 5 (Joe’s verdict on round 4): the pyramid and its tray fill the height between the figure (“N to go”) and
// Undo / Skip. Stones grow taller where the width allows (up to a little taller than wide); the rest of the height goes
// into the space between the rows and between the pyramid and the tray, so the group stays centred. Width, stone look
// and the tray matching the bottom row are round 4’s.
// round-5/pyramid.html?s=easy|normal|hard|expert|hard-after|expert-after|win|loss  (&t=seconds freezes the finish)
// Round 4 (Joe’s sign-off of round 3, one change): the pyramid uses the space. Its bottom row fills the width less
// 10 px each side at every level, the tray stones match the pyramid’s, and both stay centred between the working figure
// and Undo / Skip. Stone art, gold seams and round 3’s decoy behaviour are unchanged.
// round-4/pyramid.html?s=easy|normal|hard|expert|hard-after|expert-after|win|loss  (&t=seconds freezes the finish)
// Round 3 (Joe’s verdict on round 2): the decoy’s red mark is feedback for a mistake, so it appears only after the
// player has put the decoy’s number in. Hard and Expert are the frame before: the decoy waits in the tray looking like
// every other stone, and the stone it would fit is ringed. hard-after and expert-after are the frame after: the decoy
// in that stone, cracked, with the cross and the explanation. Nothing else changes from round 2.
// Round 2: round 1's stones, seams and decoy, with the tray brought up into the board, so the pyramid and its tray sit
// centred together between the figure and the buttons (no gap above), and bigger stones. The figure is how many stones
// are left; a stone's number is never repeated in it. Expert shows the decoy and its explanation.
// Stone blocks; once both stones below are filled, a right sum shows a gold seam, a wrong one a red crack.
// Hard and Expert put one tempting near-miss decoy in the tray (one more than a real stone).
document.head.append(h("style", {}, `
.py-wrap { position: relative; }
.py-st { position: absolute; border-radius: 8px; display: grid; place-items: center; font-weight: 800; font-stretch: 112%; color: #2b2316;
  background: linear-gradient(170deg, #efe6cf 0%, #d7c9a6 45%, #b9a77f 80%, #cdbd95 100%);
  box-shadow: inset 0 2px 0 #fbf5e4, inset 0 -4px 0 #8f7c55, 0 4px 0 #3a3122, 0 7px 12px #0008; }
.py-st.given { background: linear-gradient(170deg, #c9bfa6 0%, #ab9d7d 45%, #8d7f60 80%, #a3957a 100%); color: #1d170d; box-shadow: inset 0 2px 0 #ddd3bd, inset 0 -4px 0 #6c5d40, 0 4px 0 #2c2518, 0 7px 12px #0008; }
.py-st.given::before { content: ""; position: absolute; inset: 5px; border-radius: 5px; border: 1px solid #6c5d4066; }
.py-st.empty { background: #0b1020; box-shadow: inset 0 3px 8px #000d, inset 0 0 0 1px #26324f; color: transparent; }
.py-st.sel { outline: 3px solid var(--jz-cyan); outline-offset: 2px; }
.py-st.lit { background: linear-gradient(170deg, #fff1c9 0%, #f0d48e 45%, #d1ad5c 80%, #e8cb86 100%); box-shadow: inset 0 2px 0 #fffbe8, inset 0 -4px 0 #9b7b33, 0 4px 0 #4a3a16, 0 0 18px #e2c07a66; }
.py-st .ghost { position: absolute; color: var(--jz-text-3); font-size: 0.8em; }
.py-st .x { position: absolute; top: -9px; right: -9px; width: 20px; height: 20px; border-radius: 50%; background: var(--jz-loss); color: #fff; font-size: 12px; font-weight: 900; display: grid; place-items: center; }
.py-seam { position: absolute; z-index: 2; height: 5px; border-radius: 3px; background: linear-gradient(90deg, #a8843e, #fbedc4, #e2c07a, #fbedc4, #a8843e); box-shadow: 0 0 6px #fbedc4, 0 0 16px #e2c07acc; }
.py-tray { position: absolute; left: 0; right: 0; display: flex; flex-wrap: wrap; gap: 8px; justify-content: center; }
.py-tile { width: 58px; height: 46px; border-radius: 8px; display: grid; place-items: center; font-size: 20px; font-weight: 800; color: #2b2316;
  background: linear-gradient(170deg, #efe6cf, #c9b98f); box-shadow: inset 0 -3px 0 #8f7c55, 0 3px 0 #3a3122; }
.py-tile.used { opacity: 0.18; }
`));

// masks from the bottom row up: g given, p placed by you, e empty. decoy: [row, col, value] of the near miss.
const LV = {
  easy: { n: 3, bottom: [7, 8, 6], seed: 3, mask: ["gpg", "pe", "e"] },
  normal: { n: 4, bottom: [4, 9, 3, 5], seed: 11, mask: ["gpgg", "ppe", "ge", "e"] },
  hard: { n: 5, bottom: [9, 4, 7, 3, 8], seed: 5, mask: ["gpgpg", "ppee", "gee", "ee", "g"], decoy: [2, 1, 22] },
  expert: { n: 6, bottom: [12, 5, 9, 14, 6, 11], seed: 9, mask: ["gpgpgp", "pgpee", "pgee", "eee", "ge", "e"], decoy: [3, 1, 81] },
};

function build(L) {
  const v = [L.bottom.slice()];
  for (let r = 1; r < L.n; r++) v.push(v[r - 1].slice(0, -1).map((x, c) => x + v[r - 1][c + 1]));
  const K = { g: "given", p: "placed", e: "empty" };
  const kind = L.mask.map((row) => [...row].map((ch) => K[ch]));
  return { v, kind };
}

page((st, t) => {
  const after = st === "decoy" || st === "hard-after" || st === "expert-after";
  const lvl = st === "decoy" || st === "hard-after" ? "hard" : st === "expert-after" ? "expert" : st === "win" || st === "loss" ? "normal" : st;
  const decoyShown = after; // the red mark only once the decoy's number is in
  const before = (lvl === "hard" || lvl === "expert") && !after;
  const L = LV[lvl] || LV.normal;
  const { v, kind } = build(L);
  const n = L.n;
  const win = st === "win", loss = st === "loss";
  if (win) for (const row of kind) row.forEach((k, c) => k !== "given" && (row[c] = "placed"));
  // the loss: two stones left empty, one wrong
  const wrong = new Map();
  if (loss) { kind[1] = ["placed", "empty", "placed"]; kind[2] = ["placed", "placed"]; kind[3] = ["empty"]; wrong.set("2,0", v[2][0] + 1); }
  // the decoy page: the decoy (one more than the real stone) dropped on the highest open stone with both stones below filled
  let decoyAt = null, decoyVal = null;
  const empties = [];
  for (let r = 1; r < n; r++) for (let c = 0; c < n - r; c++) if (kind[r][c] === "empty") empties.push([r, c]);
  if (L.decoy) { decoyAt = L.decoy.slice(0, 2); decoyVal = L.decoy[2]; }
  // before and after show the same moment: both stones under the decoy's stone are in
  if (lvl === "hard") kind[1][2] = "placed";
  if (lvl === "expert") kind[2][2] = "placed";
  if (after) { kind[decoyAt[0]][decoyAt[1]] = "placed"; wrong.set(decoyAt.join(","), decoyVal); }
  const valOf = (r, c) => wrong.get(`${r},${c}`) ?? v[r][c];
  const filled = (r, c) => kind[r][c] !== "empty";
  const seam = (r, c) => r > 0 && filled(r, c) && filled(r - 1, c) && filled(r - 1, c + 1) ? (valOf(r, c) === valOf(r - 1, c) + valOf(r - 1, c + 1) ? "gold" : "crack") : null;
  let golds = 0;
  for (let r = 1; r < n; r++) for (let c = 0; c < n - r; c++) if (seam(r, c) === "gold") golds++;
  const total = (n * (n - 1)) / 2;

  // the last stone placed (for the working figure): the highest placed stone with a seam
  let last = null;
  for (let r = n - 1; r >= 1 && !last; r--) for (let c = 0; c < n - r; c++) if (kind[r][c] === "placed" && seam(r, c)) { last = [r, c]; break; }
  if (decoyShown) last = decoyAt;
  const sel = before ? decoyAt : after ? null : !win && !loss && empties.find(([r, c]) => kind[r][c] === "empty" && !(decoyShown && r === decoyAt[0] && c === decoyAt[1]));

  let left = 0;
  for (let r = 1; r < n; r++) for (let c = 0; c < n - r; c++) if (kind[r][c] === "empty") left++;
  let fig;
  if (win) fig = { label: "Gold seams, pyramid 4 of 4", value: `${total} of ${total}`, tone: "gold", working: [h("span", { class: "ok" }, "✓"), "every seam gold, the stones lit"] };
  else if (loss) fig = { label: "Gold seams, pyramid 3 of 4", value: `${golds} of ${total}`, tone: "loss", working: [h("span", { class: "no" }, "✕"), "two stones empty, one wrong"] };
  else if (decoyShown) fig = { label: "Pyramid 2 of 4", value: `${left} to go`, working: [h("span", { class: "no" }, "✕"), h("b", {}, "a decoy:"), "one more than the two below make"] };
  else fig = { label: "Pyramid 2 of 4", value: `${left} to go`, working: [h("span", { class: "ok" }, "✓"), "last stone sat true: gold seam"] };

  // the tray: every empty stone's number, plus the decoy at Hard and Expert, in a fixed shuffled order
  let tray = empties.filter(([r, c]) => kind[r][c] === "empty").map(([r, c]) => ({ v: v[r][c] }));
  if (L.decoy && !decoyShown) tray.push({ v: decoyVal });
  if (after) tray.push({ v: v[decoyAt[0]][decoyAt[1]] }); // the real stone is still waiting in the tray
  const R2 = rng(L.seed + 99);
  tray = tray.map((x) => [R2(), x]).sort((a, b) => a[0] - b[0]).map((x) => x[1]);

  return {
    name: "Integer Pyramid",
    level: lvl,
    goal: "Each stone sums the two below",
    chips: [],
    timer: win ? 0.4 : loss ? 0 : 0.64,
    fig,
    dock: () => {
      if (win) return result(true, "All built", "38 s left", "+192");
      if (loss) return result(false, "Time’s up", "Right stones still count", "+104");
      return h("div", { class: "row" }, h("div", { class: "btn" }, "Undo"), h("div", { class: "btn" }, "Skip"));
    },
    board: (sw, sh) => {
      // Round 5: the bottom row spans the width less 10 px each side (round 4). The group then fills the stage's height
      // (8 px clear top and bottom): stones grow taller up to 1.1 × their width, and any height left over is shared
      // between the gaps between rows (pyramid and tray) and the gap above the tray, which stays 18 px wider than a
      // row gap so the tray reads as its own shelf. Only a finish (no tray) caps the row gaps and centres the rest.
      const gap = 8;
      const bw = sw - 20;
      const showTray = !win && !loss;
      const w = (bw - (n - 1) * gap) / n;
      const perRow = Math.max(1, Math.floor((bw + gap) / (w + gap)));
      const rows = showTray ? Math.ceil(tray.length / perRow) : 0;
      const A = sh - 16;
      const R = n + rows;
      const nGaps = R - 1; // row-to-row gaps, the tray's gap among them
      const trayExtra = rows ? 18 : 0;
      const hhFit = (A - nGaps * gap - trayExtra) / R;
      const hh = Math.max(24, Math.min(w * 1.1, hhFit));
      let gy = gap + Math.max(0, (A - R * hh - nGaps * gap - trayExtra) / Math.max(1, nGaps));
      if (!showTray) gy = Math.min(gy, 24);
      const trayGap = gy + trayExtra;
      const H0 = n * hh + (n - 1) * gy;
      const H = H0 + (rows ? trayGap + rows * hh + (rows - 1) * gy : 0);
      const W0 = n * w + (n - 1) * gap;
      const wrap = h("div", { class: "board py-wrap", style: { width: bw + "px", height: H + "px" } });
      const ox = (bw - W0) / 2;
      const tfs = Math.round(clamp(Math.min(w * 0.36, hh * 0.5), 16, 40));
      if (showTray) wrap.append(h("div", { class: "py-tray", style: { top: H0 + trayGap + "px", gap: gy + "px " + gap + "px" } },
        ...tray.map((x) => h("div", { class: "py-tile" + (x.used ? " used" : ""), style: { width: w + "px", height: hh + "px", fontSize: tfs + "px", borderRadius: "8px" } }, x.v))));
      const fs = Math.round(clamp(Math.min(w * 0.36, hh * 0.5), 15, 40));
      const lit = win ? clamp(t / 1.2, 0, 1) : 0; // the pyramid lights from the bottom row up
      for (let r = 0; r < n; r++) for (let c = 0; c < n - r; c++) {
        const x = ox + c * (w + gap) + (r * (w + gap)) / 2, y = H0 - (r + 1) * hh - r * gy;
        const k = kind[r][c];
        const isLit = win && r / n < lit + 0.01;
        const isSel = sel && sel[0] === r && sel[1] === c;
        const isWrongLoss = loss && wrong.has(`${r},${c}`);
        const face = k === "empty" ? "" : isWrongLoss ? h("span", {}, h("s", { style: { textDecorationColor: "#ff3b5c", textDecorationThickness: "3px" } }, String(valOf(r, c))), " ", h("span", { style: { color: "#0d7a3a" } }, String(v[r][c]))) : String(valOf(r, c));
        const el = h("div", { class: `py-st ${k === "given" ? "given" : k === "empty" ? "empty" : ""}${isLit ? " lit" : ""}${isSel ? " sel" : ""}`, style: { left: x + "px", top: y + "px", width: w + "px", height: hh + "px", fontSize: (isWrongLoss ? Math.round(fs * 0.8) : fs) + "px" } }, face);
        if (loss && k === "empty") el.append(h("span", { class: "ghost" }, String(v[r][c])));
        if (wrong.has(`${r},${c}`) && (loss || decoyShown)) {
          el.append(h("span", { class: "x" }, "✕"));
        }
        wrap.append(el);
        const sm = seam(r, c);
        if (sm === "gold" && (!win || isLit)) wrap.append(h("div", { class: "py-seam", style: { left: x - gap / 2 + "px", top: y + hh + gy / 2 - 3 + "px", width: w + gap + "px" } }));
        if (sm === "crack") {
          const svg = s("svg", { width: w, height: hh, style: `position:absolute;left:${x}px;top:${y}px;pointer-events:none` });
          svg.append(s("path", { d: `M${w * 0.18} ${hh} l${w * 0.12} -${hh * 0.3} l${w * 0.1} ${hh * 0.12} l${w * 0.14} -${hh * 0.38} l${w * 0.08} ${hh * 0.16} l${w * 0.16} -${hh * 0.34}`, fill: "none", stroke: "#ff5a6e", "stroke-width": 3, "stroke-linejoin": "round" }));
          svg.append(s("rect", { x: 1, y: hh - 4, width: w - 2, height: 3, rx: 1.5, fill: "#ff5a6e" }));
          wrap.append(svg);
        }
      }
      return wrap;
    },
  };
});
