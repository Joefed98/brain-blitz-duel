// The Crowns gallery reuses the Logic galleries' shared frame (PR 721, round 3) unchanged.
// Logic galleries: the shared frame. Every page calls page(render) with a render(state, t) that returns the parts of
// the frame; ?s=<state> picks the state and ?t=<seconds> freezes an animation frame (window.__mock.setT for strips).
const Q = new URLSearchParams(location.search);
const STATE = Q.get("s") || "normal";
const NS = "http://www.w3.org/2000/svg";

function h(tag, attrs, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v == null || v === false) continue;
    if (k === "style" && typeof v === "object") Object.assign(el.style, v);
    else if (k === "html") el.innerHTML = v;
    else el.setAttribute(k, v);
  }
  for (const c of kids.flat(Infinity)) if (c != null && c !== false) el.append(c.nodeType ? c : document.createTextNode(String(c)));
  return el;
}
function s(tag, attrs, ...kids) {
  const el = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs || {})) if (v != null && v !== false) el.setAttribute(k, v);
  for (const c of kids.flat(Infinity)) if (c != null && c !== false) el.append(c.nodeType ? c : document.createTextNode(String(c)));
  return el;
}
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const ease = (x) => (x <= 0 ? 0 : x >= 1 ? 1 : 1 - Math.pow(1 - x, 3));
const lerp = (a, b, x) => a + (b - a) * clamp(x, 0, 1);
// progress of time t through the window [a, b], eased
const span = (t, a, b) => ease((t - a) / (b - a));

const LEVELS = ["easy", "normal", "hard", "expert"];
const LEVEL_NAMES = { easy: "Easy", normal: "Normal", hard: "Hard", expert: "Expert" };

// the timer ring: a charge running down in the timer's own colour, no numbers
function timerRing(left) {
  const r = 19, c = 2 * Math.PI * r;
  const col = left > 0.75 ? "var(--jz-timer-1)" : left > 0.5 ? "var(--jz-timer-2)" : left > 0.15 ? "var(--jz-timer-3)" : "var(--jz-loss)";
  return s("svg", { class: "hdr-ring", viewBox: "0 0 46 46" },
    s("circle", { cx: 23, cy: 23, r, fill: "none", stroke: "#16203d", "stroke-width": 5 }),
    s("circle", { cx: 23, cy: 23, r, fill: "none", stroke: col, "stroke-width": 5, "stroke-linecap": "round", "stroke-dasharray": `${c * left} ${c}`, transform: "rotate(-90 23 23)" }),
  );
}

// Shrink a line of text to fit its box, never under `min` px; past `two` px it may take two lines instead.
function fitText(el, { max, min = 10, two = 12 } = {}) {
  const cs = getComputedStyle(el);
  let fs = max || parseFloat(cs.fontSize);
  el.style.whiteSpace = "nowrap";
  el.style.fontSize = fs + "px";
  while (el.scrollWidth > el.clientWidth + 0.5 && fs > two) { fs -= 0.5; el.style.fontSize = fs + "px"; }
  if (el.scrollWidth <= el.clientWidth + 0.5) return;
  el.style.whiteSpace = "normal";
  el.style.lineHeight = "1.15";
  fs = Math.max(two, 13);
  el.style.fontSize = fs + "px";
  const room = el.parentElement.clientHeight || 34;
  while ((el.scrollHeight > room + 0.5 || el.scrollWidth > el.clientWidth + 0.5) && fs > min) { fs -= 0.5; el.style.fontSize = fs + "px"; }
}

function frame(p) {
  const app = document.getElementById("app");
  app.replaceChildren();
  const goalT = h("span", { class: "goal-t" }, p.goal);
  app.append(
    h("div", { class: "hdr" },
      h("div", { class: "hdr-l" }, h("div", { class: "hdr-name" }, h("i"), p.name), h("div", { class: "hdr-sub" }, p.sub || "Logic, practice")),
      timerRing(p.timer ?? 0.62),
      h("div", { class: "hdr-r" }, h("div", { class: "hdr-best" }, h("small", {}, "Best"), h("b", {}, p.best ?? "171")), h("div", { class: "hdr-help" }, "?")),
    ),
    h("div", { class: "goal" }, goalT, ...(p.chips || []), h("span", { class: "chip lvl" }, LEVEL_NAMES[p.level] || p.level)),
  );
  if (p.info) app.append(h("div", { class: "info" }, ...[].concat(p.info)));
  const stage = h("div", { class: "stage" });
  const dock = h("div", { class: "dock" });
  app.append(stage, dock);
  fitText(goalT);
  // the dock first, so the stage's size is known when the board is drawn
  if (p.dock) dock.append(...[].concat(p.dock(dock)));
  if (p.board) {
    const r = stage.getBoundingClientRect();
    const b = p.board(r.width, r.height, stage);
    if (b) stage.append(b);
  }
  for (const el of document.querySelectorAll("[data-fit]")) fitText(el, { min: 10, two: parseFloat(el.dataset.fit) || 12 });
  if (p.after) p.after(stage, dock);
}


function result(win, title, sub, pts) {
  return h("div", { class: "result" },
    h("div", { class: "mark " + (win ? "win" : "loss") }, win ? "✓" : "✕"),
    h("div", { class: "rt" }, h("b", {}, title), h("span", {}, sub)),
    pts != null ? h("div", { class: "pts" }, pts) : null,
  );
}

// Undo and Reset as a pair of secondary buttons with drawn icons
const ICON = {
  undo: () => s("svg", { width: 20, height: 20, viewBox: "0 0 20 20" }, s("path", { d: "M7 4 3 8l4 4M3.5 8H12a5 5 0 0 1 0 10H8", fill: "none", stroke: "currentColor", "stroke-width": 2.2, "stroke-linecap": "round", "stroke-linejoin": "round" })),
  reset: () => s("svg", { width: 20, height: 20, viewBox: "0 0 20 20" }, s("path", { d: "M16 10a6 6 0 1 1-2-4.5M16 3v4h-4", fill: "none", stroke: "currentColor", "stroke-width": 2.2, "stroke-linecap": "round", "stroke-linejoin": "round" })),
};
const undoReset = (extra = []) => h("div", { class: "row" }, h("div", { class: "btn" }, ICON.undo(), "Undo"), ...extra, h("div", { class: "btn" }, ICON.reset(), "Reset"));

// page(render) draws now and on resize; setT redraws at a given time for frame strips
function page(render) {
  let t = Q.has("t") ? parseFloat(Q.get("t")) : 99;
  const draw = () => frame(render(STATE, t));
  window.__mock = { ready: false, setT(v) { t = v; draw(); } };
  document.fonts.ready.then(() => { draw(); window.__mock.ready = true; });
  addEventListener("resize", draw);
}

// a small seeded random, so every page draws the same
function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let x = Math.imul(a ^ (a >>> 15), 1 | a);
    x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x;
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
  };
}

// No small cap by default, so boards grow to fill the width (Joe). The largest square cell for a cols × rows board in a w × h box, between min and max, with `pad` round the board.
function cellFor(cols, rows, w, h, { pad = 12, min = 20, max = 160, extraW = 0, extraH = 0 } = {}) {
  return Math.floor(clamp(Math.min((w - 2 * pad - extraW) / cols, (h - 2 * pad - extraH) / rows), min, max));
}

// one svg board of a given size
const svgBoard = (w, hgt, ...kids) => s("svg", { class: "board", width: w, height: hgt, viewBox: `0 0 ${w} ${hgt}` }, ...kids);
