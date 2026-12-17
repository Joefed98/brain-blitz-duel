/* Roundabout (mockups only): the docked wheel, the grown wheel and the flight into the grid. */
(function () {
const { h } = K;
const B = window.BOARDS.letterwheel;

function layout(p) {
  let r0 = 99, c0 = 99, r1 = 0, c1 = 0;
  const cells = new Map();
  p.slots.forEach((s, i) => {
    for (let k = 0; k < s.len; k++) {
      const r = s.row + (s.across ? 0 : k), c = s.col + (s.across ? k : 0);
      r0 = Math.min(r0, r); c0 = Math.min(c0, c); r1 = Math.max(r1, r); c1 = Math.max(c1, c);
      const key = r + "," + c;
      const cur = cells.get(key) || { r, c, ch: p.words[i][k], slots: [] };
      cur.slots.push(i);
      cells.set(key, cur);
    }
  });
  return { cells: [...cells.values()], r0, c0, rows: r1 - r0 + 1, cols: c1 - c0 + 1 };
}

/** Found slots for a mid-play look: every third slot, never the longest. */
const foundOf = (p) => p.slots.map((_, i) => i).filter((i) => i % 3 === 1 && p.words[i].length < p.words[0].length);

function crossword(p, sw, sh, found, phone) {
  const L = layout(p);
  // A board wider than it is tall is drawn turned on its side (across reads down): display only, the slots unchanged.
  const tr = L.cols > L.rows;
  const cols = tr ? L.rows : L.cols, rows = tr ? L.cols : L.rows;
  const gap = cols >= 10 ? 1 : cols >= 9 ? 2 : 3;
  const f = K.fitCell(cols, rows, sw + 18, sh, gap, 54); // the board runs to 3 px from each edge
  const c = f.cell;
  const shown = new Set();
  for (const i of found) for (const cell of L.cells) if (cell.slots.includes(i)) shown.add(cell);
  const box = h("div.cw", { style: { width: f.w + "px", height: f.h + "px", "--c": c + "px" } });
  for (const cell of L.cells) {
    const on = shown.has(cell);
    box.append(h("div", { "data-wa": "tile", "data-t": on ? null : "slate", "data-r": cell.r, "data-c": cell.c, style: { left: (tr ? cell.r - L.r0 : cell.c - L.c0) * (c + gap) + "px", top: (tr ? cell.c - L.c0 : cell.r - L.r0) * (c + gap) + "px", width: c + "px", height: c + "px" } }, on ? cell.ch : ""));
  }
  phone._meta = { text: `cell ${c} px, ${cols} × ${rows}${tr ? " (turned)" : ""}`, bad: !f.ok };
  phone._cw = { L, c, gap, box };
  return box;
}

function puck(letters) {
  const p = h("div.puck");
  const n = letters.length;
  [...letters].forEach((ch, i) => {
    const a = (i / n) * Math.PI * 2 - Math.PI / 2;
    p.append(h("b", { style: { left: 28 + Math.cos(a) * 19 + "px", top: 28 + Math.sin(a) * 19 + "px" } }, ch));
  });
  return p;
}

function figure(p, found, extra = 0) {
  return { v: found.length + extra, of: p.words.length, lab: "words" };
}
function side(p, jar) {
  const s = [h("span.chip", h("span.jar"), h("b", jar + "/" + p.jarSize))];
  if (p.freeMisses) s.unshift(h("span.chip", "Misses ", h("b", "0/" + p.freeMisses)));
  return s;
}

/** Reading: the wheel docked small, the grid takes the space. */
function docked(level, w, hh) {
  const p = B[level];
  const found = foundOf(p);
  const ph = K.phone({
    w, h: hh, game: "roundabout", name: "Roundabout", level, timer: 0.7,
    figure: figure(p, found), side: side(p, 3), ctrlH: 56,
    ctrl: h("div.dock", h("span.hint", h("span.sh", "⤮")), puck(p.letters), h("span.hint.r", "Touch to spell")),
    stage: (sw, sh, P) => crossword(p, sw, sh, found, P),
  });
  return ph;
}

/** Spelling: the wheel grown under the finger, the word being traced. */
function spelling(level, w, hh, word, traced = word.length) {
  const p = B[level];
  const found = foundOf(p);
  const ph = docked(level, w, hh);
  const stage = ph.querySelector(".ph-stage");
  ph.querySelector(".dock").style.visibility = "hidden";
  const n = p.letters.length;
  const wheel = h("div.wheel");
  const pos = [];
  [...p.letters].forEach((ch, i) => {
    const a = (i / n) * Math.PI * 2 - Math.PI / 2;
    const x = 118 + Math.cos(a) * 84, y = 118 + Math.sin(a) * 84;
    pos.push({ ch, x, y, used: false });
  });
  // the traced path: the word's letters in order
  const path = [];
  for (const ch of word.slice(0, traced)) { const q = pos.find((o) => o.ch === ch && !o.used); if (q) { q.used = true; path.push(q); } }
  const svg = `<svg viewBox="0 0 236 236"><polyline points="${path.map((q) => q.x + "," + q.y).join(" ")}" fill="none" stroke="var(--jz-gold)" stroke-width="7" stroke-linecap="round" stroke-linejoin="round" opacity=".85"/></svg>`;
  wheel.innerHTML = svg;
  for (const q of pos) wheel.append(h("b", { "data-wa": "disc", "data-t": q.used ? "gold" : null, style: { left: q.x + "px", top: q.y + "px" } }, q.ch));
  const grown = h("div.grown", h("div.spell", [...word.slice(0, traced)].map((ch) => h("div", { "data-wa": "tile", "data-t": "gold" }, ch))), wheel);
  ph.append(grown);
  ph._spell = { word, grown };
  return ph;
}

/** Letters fly from the wheel into the word's squares (animated; the still shows them mid-flight). */
function flyInto(ph, slotIndex, still) {
  const p = B[ph.querySelector(".lvl").dataset.l];
  const { L, c, gap, box } = ph._cw;
  const s = p.slots[slotIndex];
  const tiles = [...ph.querySelectorAll(".spell [data-wa]")];
  const phR = ph.getBoundingClientRect();
  const scale = phR.width / parseFloat(ph.style.width);
  const run = () => {
    tiles.forEach((t, k) => {
      const r = s.row + (s.across ? 0 : k), col = s.col + (s.across ? k : 0);
      const target = box.querySelector(`[data-r="${r}"][data-c="${col}"]`);
      const a = t.getBoundingClientRect(), b = target.getBoundingClientRect();
      const fly = h("div.fly", { "data-wa": "tile", "data-t": "gold", style: { left: (a.left - phR.left) / scale + "px", top: (a.top - phR.top) / scale + "px", width: a.width / scale + "px", height: a.height / scale + "px", fontSize: "20px" } }, t.textContent);
      ph.append(fly);
      t.style.visibility = "hidden";
      const dx = (b.left - a.left) / scale, dy = (b.top - a.top) / scale;
      const go = (frac) => {
        fly.style.transitionDelay = k * 70 + "ms";
        fly.style.transform = `translate(${dx * frac}px, ${dy * frac}px)`;
        fly.style.width = (a.width + (b.width - a.width) * frac) / scale + "px";
        fly.style.height = (a.height + (b.height - a.height) * frac) / scale + "px";
      };
      if (still) { fly.style.transition = "none"; go(Math.max(0, Math.min(1, (window.R2 ? 0.62 : 0.75) - k * (window.R2 ? 0.08 : 0.12)))); }
      else requestAnimationFrame(() => requestAnimationFrame(() => go(1)));
      if (!still) setTimeout(() => { target.dataset.t = "gold"; target.textContent = t.textContent; fly.remove(); }, 470 + k * 70);
    });
    if (!still) setTimeout(() => { ph._spell.grown.style.transition = "opacity 260ms"; ph._spell.grown.style.opacity = "0"; ph.querySelector(".dock").style.visibility = ""; }, 700 + tiles.length * 70);
  };
  run();
}

const pick = (level) => { const p = B[level]; const f = new Set(foundOf(p)); return p.slots.findIndex((s, i) => !f.has(i) && p.words[i].length === 4); };


  /** The finish: win lights every word in turn; a loss fades the missed words into their squares. */
  function finish(mode, w, hh) {
    const level = "normal";
    const p = B[level];
    const all = p.slots.map((_, i) => i);
    const found = mode === "win" ? all : foundOf(p);
    const ph = K.phone({
      w, h: hh, game: "roundabout", name: "Roundabout", level, timer: mode === "win" ? 0.42 : 0,
      figure: figure(p, found), side: side(p, mode === "win" ? 6 : 3), ctrlH: 56,
      ctrl: h("div.dock", h("span.hint", ""), puck(p.letters), h("span.hint.r", "")),
      stage: (sw, sh, P) => crossword(p, sw, sh, found, P),
    });
    const box = ph._cw.box;
    const cellsOf = (i) => { const s = p.slots[i]; return [...Array(s.len)].map((_, k) => box.querySelector(`[data-r="${s.row + (s.across ? 0 : k)}"][data-c="${s.col + (s.across ? k : 0)}"]`)); };
    let groups;
    if (mode === "win") groups = all.map(cellsOf);
    else {
      const f = new Set(found);
      groups = all.filter((i) => !f.has(i)).map((i) => cellsOf(i).filter((el) => !el.textContent).map((el) => { el.textContent = p.words[i][p.slots[i].across ? (+el.dataset.c - p.slots[i].col) : (+el.dataset.r - p.slots[i].row)]; return el; })).filter((g) => g.length);
    }
    return { phone: ph, groups, opts: { juice: mode === "win" ? `All ${p.words.length} words` : `${found.length} of ${p.words.length} found`, step: mode === "win" ? 260 : 380 } };
  }
  window.G = window.G || {};
  window.G.roundabout = { B, docked, spelling, flyInto, pick, foundOf, layout, finish, crossword, figure, side, puck };
})();
