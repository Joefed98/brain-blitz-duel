// New games gallery: the shared frames and helpers. A page calls
//   page({ kind: "puzzle" | "arcade", cat | grp, render(state, t) })
// where render returns the frame's parts. ?s=<state> picks the state (start, play-a, play-b, win, loss, easy, normal,
// hard, expert, reveal, clip) and ?t=<seconds> freezes an animation frame (window.__mock.setT). The clip state is the
// game's ~8 s animated moment: src/clip.mjs steps t from 0 to 8 and films it.
const Q = new URLSearchParams(location.search);
const STATE = Q.get("s") || "play-a";
const NS = "http://www.w3.org/2000/svg";
const STATES = ["start", "play-a", "play-b", "win", "loss", "reveal", "easy", "normal", "hard", "expert", "clip"];
const LEVELS = ["easy", "normal", "hard", "expert"];
const LEVEL_NAMES = { easy: "Easy", normal: "Normal", hard: "Hard", expert: "Expert" };
const isLevel = (st) => LEVELS.includes(st);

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
const span = (t, a, b) => ease((t - a) / (b - a));
function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let x = Math.imul(a ^ (a >>> 15), 1 | a);
    x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x;
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
  };
}
const svgEl = (w, hgt, cls, ...kids) => s("svg", { class: cls, width: w, height: hgt, viewBox: `0 0 ${w} ${hgt}` }, ...kids);

// The shared game header (#739 Hybrid A, signed with the red countdown): a 52 px dark row with the 46 px whole-round ring at
// the left (the game's 28 px motif inside it above ten seconds, red digits for the last ten), the name, an optional small
// label and the gold score, a divider and the 44 px menu. `left` is the share of the round still to run (0..1); `secs` the
// whole seconds left (≤ 10 shows the digits instead of the motif).
const DIAMOND = '<path d="M14 3 25 14 14 25 3 14Z" fill="currentColor"/>';
let MOTIF = DIAMOND;
function timerRing(left, secs, opts = {}) {
  const r = 20, c = 2 * Math.PI * r;
  const red = secs != null && secs <= 10;
  const col = opts.color || (red ? "var(--jz-timer-5)" : left > 0.75 ? "var(--jz-timer-1)" : left > 0.5 ? "var(--jz-timer-2)" : left > 0.25 ? "var(--jz-timer-3)" : left > 0.1 ? "var(--jz-timer-4)" : "var(--jz-timer-5)");
  const svg = s("svg", { class: "hz-ring", viewBox: "0 0 46 46" },
    s("circle", { cx: 23, cy: 23, r, fill: "none", stroke: red ? "rgb(229 72 77 / 0.32)" : "rgb(255 255 255 / 0.1)", "stroke-width": 3.4 }),
    left > 0.001 ? s("circle", { cx: 23, cy: 23, r, fill: "none", stroke: col, "stroke-width": 3.4, "stroke-linecap": "round", "stroke-dasharray": `${c * left} ${c}`, transform: "rotate(-90 23 23)" }) : null,
  );
  if (red) svg.append(s("text", { x: 23, y: 31.5, "text-anchor": "middle", "font-size": 24, "font-weight": 900, fill: "var(--jz-timer-5)", class: "hz-dig" }, String(secs)));
  else { const g = s("g", { transform: "translate(9 9)", color: opts.motifColor || "#eef2ff" }); g.innerHTML = `<svg width="28" height="28" viewBox="0 0 28 28">${MOTIF}</svg>`; svg.append(g); }
  return svg;
}
function header(p) {
  const kids = [timerRing(p.timer ?? 0.62, p.secs, p.ring), h("div", { class: "hz-name" }, p.name)];
  if (p.sub) kids[1] = h("div", { class: "hz-l" }, h("div", { class: "hz-name" }, p.name), h("div", { class: "hz-sub" }, p.sub));
  kids.push(h("div", { class: "hz-r" },
    p.scoreLabel ? h("small", {}, p.scoreLabel) : null,
    p.score != null ? h("b", {}, p.score) : null,
    p.tag ? h("span", { class: "hz-tag" }, p.tag) : null));
  kids.push(h("div", { class: "hz-div" }), h("div", { class: "hz-menu" }, h("i"), h("i"), h("i")));
  return h("div", { class: "hz" }, ...kids);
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

/* ───────── the puzzle frame ─────────
   p: { name, sub, goal, level, timer, best, chips[], fig: { value, unit, sub: [[label, value]], tone }, board(w, h, stage) → node,
        dock(dock) → nodes, finish: "win" | "loss" } */
function puzzleFrame(p) {
  const app = document.getElementById("app");
  app.replaceChildren();
  const goalT = h("span", { class: "goal-t" }, p.goal);
  app.append(
    header({ name: p.name, timer: p.timer ?? 0.62, secs: p.secs, scoreLabel: "Best", score: p.best ?? "171" }),
    h("div", { class: "goal" }, goalT, ...(p.chips || []), h("span", { class: "chip lvl" }, LEVEL_NAMES[p.level] || p.level)),
  );
  if (p.fig) {
    const f = p.fig;
    app.append(h("div", { class: "fig" },
      h("div", { class: "fig-v " + (f.tone || "") }, f.value),
      h("div", { class: "fig-l" }, f.unit),
      ...(f.sub || []).flatMap(([l, v]) => [h("div", { class: "fig-sep" }), h("div", { class: "fig-l" }, l, h("b", {}, v))]),
    ));
  }
  const stage = h("div", { class: "stage" });
  const dock = h("div", { class: "dock" });
  app.append(stage, dock);
  fitText(goalT);
  if (p.dock) dock.append(...[].concat(p.dock(dock)));
  if (p.board) {
    const r = stage.getBoundingClientRect();
    const b = p.board(r.width, r.height, stage);
    if (b) {
      if (p.finish) b.classList.add("fin-" + p.finish);
      stage.append(b);
    }
  }
  if (p.run) stage.append(finPlaque(p.run));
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
const ICON = {
  undo: () => s("svg", { width: 20, height: 20, viewBox: "0 0 20 20" }, s("path", { d: "M7 4 3 8l4 4M3.5 8H12a5 5 0 0 1 0 10H8", fill: "none", stroke: "currentColor", "stroke-width": 2.2, "stroke-linecap": "round", "stroke-linejoin": "round" })),
  reset: () => s("svg", { width: 20, height: 20, viewBox: "0 0 20 20" }, s("path", { d: "M16 10a6 6 0 1 1-2-4.5M16 3v4h-4", fill: "none", stroke: "currentColor", "stroke-width": 2.2, "stroke-linecap": "round", "stroke-linejoin": "round" })),
};

/* ───────── the arcade frame ─────────
   p: { name, score, scoreLabel, timer (0..1 of the round left), secs, pills: [[label, value, tone, cls]] | "sp", level,
        band (px: a control band under the field, 0 for swipe-only games), world(w, h, field) → node (an svg.art or any
        absolutely filling node, drawn inside the field), controls(band, w, h) → void, overlay(field, w, h) → void (juice),
        run: { win, title, sub, score, y } the in-world finish plaque, finish: "win" | "loss" (lights the field's rim) }
   The world sits in a rounded field centred between the header and the control band, with the group's colour gradient
   behind it. */
function arcadeFrame(p) {
  const app = document.getElementById("app");
  app.replaceChildren();
  app.append(header({ name: p.name, timer: p.timer ?? p.progress ?? 0.62, secs: p.secs, scoreLabel: p.scoreLabel, score: p.score ?? 0, tag: p.tag }));
  const world = h("div", { class: "world" });
  const field = h("div", { class: "field" + (p.finish ? " fin-" + p.finish : "") + (p.fieldClass ? " " + p.fieldClass : "") });
  world.append(field);
  app.append(world);
  let band = null;
  if (p.band) { band = h("div", { class: "band", style: { height: p.band + "px" } }); app.append(band); }
  const r = field.getBoundingClientRect();
  const node = p.world(r.width, r.height, field);
  if (node) field.append(node);
  if (p.pills) {
    const pills = h("div", { class: "pills" });
    for (const it of p.pills) {
      if (it === "sp") pills.append(h("span", { class: "sp" }));
      else { const [l, v, tone, cls] = it; pills.append(h("span", { class: "pill " + (cls || "") }, l, v != null ? h("b", { class: tone || "" }, v) : null)); }
    }
    field.append(pills);
  }
  if (band && p.controls) { const br = band.getBoundingClientRect(); p.controls(band, br.width, br.height); }
  if (p.overlay) p.overlay(field, r.width, r.height);
  if (p.run) field.append(finPlaque(p.run));
  for (const el of document.querySelectorAll("[data-fit]")) fitText(el, { min: 10, two: parseFloat(el.dataset.fit) || 12 });
  if (p.after) p.after(field);
}
// the in-world finish plaque: a small sign inside the world (win or loss, a title and line, the score). The full numbers
// are on the answer reveal that follows.
function finPlaque({ win, title, sub, score, y }) {
  return h("div", { class: "finplaque " + (win ? "win" : "loss"), style: y != null ? { top: (y * 100) + "%" } : null },
    h("div", { class: "mark " + (win ? "win" : "loss") }, win ? "✓" : "✕"),
    h("div", { class: "fp-t" }, h("b", {}, title), sub ? h("span", {}, sub) : null),
    score != null ? h("div", { class: "fp-sc" }, score) : null);
}

/* ───────── the answer reveal (#745 option B, score at the top) ─────────
   p.reveal: { score, title, sub, mode ("Practice · Normal"), left, right (the line under the score), board(w, h, stage) → node,
               tabs: [your, room] optional } */
function revealFrame(p) {
  const R = p.reveal;
  const app = document.getElementById("app");
  app.replaceChildren();
  const tone = R.score >= 170 ? "gold" : R.score >= 100 ? "cyan" : "low";
  const toneCol = { gold: "var(--jz-gold)", cyan: "#5ee6ff", low: "#ff8a9a" }[tone];
  app.append(
    h("div", { class: "hz rv" },
      (() => { const g = timerRing(1, null, { color: "var(--accent)", motifColor: "#eef2ff" }); return g; })(),
      h("div", { class: "hz-l" }, h("div", { class: "hz-name" }, p.name), h("div", { class: "hz-sub" }, R.mode || "Practice · Normal")),
      h("div", { class: "hz-r" }, R.badge ? h("span", { class: "hz-badge" }, R.badge) : null),
      h("div", { class: "hz-div" }), h("div", { class: "hz-menu" }, h("i"), h("i"), h("i"))),
    h("div", { class: "rv-strip" },
      h("div", { class: "rv-sc", style: { color: toneCol } }, String(R.score), h("small", {}, "/ 200")),
      h("div", { class: "rv-t" }, h("b", { class: "rv-title" }, R.title), h("span", { class: "rv-subt" }, R.sub)),
      h("div", { class: "rv-bd" }, "Breakdown", s("svg", { width: 12, height: 12, viewBox: "0 0 12 12" }, s("path", { d: "M4 2l4 4-4 4", fill: "none", stroke: "currentColor", "stroke-width": 2, "stroke-linecap": "round", "stroke-linejoin": "round" })))),
    h("div", { class: "rv-line" }, h("i", { style: { width: (R.score / 2) + "%", background: toneCol } })),
  );
  if (R.tabs) app.append(h("div", { class: "rv-tabs" }, h("span", { class: "on" }, R.tabs[0]), h("span", {}, R.tabs[1])));
  if (R.left || R.right) app.append(h("div", { class: "rv-info" }, h("span", { "data-fit": "11" }, R.left || ""), h("b", { "data-fit": "11" }, R.right || "")));
  const stage = h("div", { class: "rv-stage" });
  const foot = h("div", { class: "rv-foot" },
    h("div", { class: "btn" }, "Back"),
    h("div", { class: "btn" }, s("svg", { width: 18, height: 18, viewBox: "0 0 18 18" }, s("path", { d: "M3 15 15 3M11 3h4v4M3 3l5 5M10 10l5 5", fill: "none", stroke: "currentColor", "stroke-width": 2, "stroke-linecap": "round" })), "Challenge"),
    h("div", { class: "btn gold" }, "Play again", s("svg", { width: 17, height: 17, viewBox: "0 0 20 20" }, s("path", { d: "M16 10a6 6 0 1 1-2-4.5M16 3v4h-4", fill: "none", stroke: "currentColor", "stroke-width": 2.4, "stroke-linecap": "round", "stroke-linejoin": "round" }))));
  app.append(stage, foot);
  const r = stage.getBoundingClientRect();
  const node = R.board(r.width, r.height, stage);
  if (node) stage.append(node);
  // the title and its line stay on one line each: shrink (title to 11 px, line to 10 px), never wrap; shoot.mjs fails
  // anything still too wide (overflow hidden + scrollWidth)
  const fitStrip = () => { for (const [sel, min] of [[".rv-title", 11], [".rv-subt", 10]]) {
    const el = app.querySelector(sel);
    if (!el) continue;
    let fs = parseFloat(getComputedStyle(el).fontSize);
    const tw = () => { const r = document.createRange(); r.selectNodeContents(el); return r.getBoundingClientRect().width; };
    while ((tw() > el.getBoundingClientRect().width - 0.5 || el.scrollWidth > el.clientWidth) && fs > min) { fs -= 0.5; el.style.fontSize = fs + "px"; }
  } };
  fitStrip();
  requestAnimationFrame(fitStrip); // again once the strip's final width has settled
  setTimeout(fitStrip, 40);
  for (const el of document.querySelectorAll("[data-fit]")) fitText(el, { min: 10, two: parseFloat(el.dataset.fit) || 12 });
  if (p.after) p.after(stage);
}

// page(def): def.kind picks the frame; def.render(state, t) returns the frame's parts
function page(def) {
  let t = Q.has("t") ? parseFloat(Q.get("t")) : 99;
  document.body.classList.add(def.kind === "arcade" ? "arc" : "puz");
  if (def.cat) document.body.classList.add("cat-" + def.cat);
  if (def.grp) document.body.classList.add("grp-" + def.grp);
  if (def.bodyClass) document.body.classList.add(def.bodyClass);
  if (def.motif) MOTIF = def.motif;
  const draw = () => {
    const p = def.render(STATE, t);
    if (p.reveal) revealFrame(p);
    else (def.kind === "arcade" ? arcadeFrame : puzzleFrame)(p);
  };
  window.__mock = { ready: false, setT(v) { t = v; draw(); } };
  document.fonts.ready.then(() => { draw(); window.__mock.ready = true; });
  addEventListener("resize", draw);
}
