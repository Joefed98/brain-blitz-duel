// New games gallery: the shared frames and helpers. A page calls
//   page({ kind: "puzzle" | "arcade", cat | grp, render(state, t) })
// where render returns the frame's parts. ?s=<state> picks the state (start, play-a, play-b, win, loss, easy, normal,
// hard, expert) and ?t=<seconds> freezes an animation frame (window.__mock.setT).
const Q = new URLSearchParams(location.search);
const STATE = Q.get("s") || "play-a";
const NS = "http://www.w3.org/2000/svg";
const STATES = ["start", "play-a", "play-b", "win", "loss", "easy", "normal", "hard", "expert"];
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

// the timer ring: a charge running down in the timer's own colour, no numbers
function timerRing(left) {
  const r = 19, c = 2 * Math.PI * r;
  const col = left > 0.75 ? "var(--jz-timer-1)" : left > 0.5 ? "var(--jz-timer-2)" : left > 0.25 ? "var(--jz-timer-3)" : left > 0.1 ? "var(--jz-timer-4)" : "var(--jz-timer-5)";
  return s("svg", { class: "hdr-ring", viewBox: "0 0 46 46" },
    s("circle", { cx: 23, cy: 23, r, fill: "none", stroke: "rgb(4 6 12 / 0.5)", "stroke-width": 5 }),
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

/* ───────── the puzzle frame ─────────
   p: { name, sub, goal, level, timer, best, chips[], fig: { value, unit, sub: [[label, value]], tone }, board(w, h, stage) → node,
        dock(dock) → nodes, finish: "win" | "loss" } */
function puzzleFrame(p) {
  const app = document.getElementById("app");
  app.replaceChildren();
  const goalT = h("span", { class: "goal-t" }, p.goal);
  app.append(
    h("div", { class: "hdr" },
      h("div", { class: "hdr-l" }, h("div", { class: "hdr-name" }, h("i"), p.name), h("div", { class: "hdr-sub" }, p.sub)),
      timerRing(p.timer ?? 0.62),
      h("div", { class: "hdr-r" }, h("div", { class: "hdr-best" }, h("small", {}, "Best"), h("b", {}, p.best ?? "171")), h("div", { class: "hdr-help" }, "?")),
    ),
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
   p: { name, sub, score, progress (0..1), pills: [[label, value, tone, cls]] , level, world(w, h, world) → node (an svg.art or any
        absolutely filling node), overlay(world, w, h) → void (controls, juice), run: runCard args } */
function arcadeFrame(p) {
  const app = document.getElementById("app");
  app.replaceChildren();
  const pr = clamp(p.progress ?? 0.4, 0, 1);
  const col = pr < 0.25 ? "var(--jz-timer-5)" : pr < 0.5 ? "var(--jz-timer-4)" : pr < 0.75 ? "var(--jz-timer-3)" : pr < 0.9 ? "var(--jz-timer-2)" : "var(--jz-gold)";
  app.append(h("div", { class: "ahdr" },
    h("div", { class: "ahdr-l" }, h("div", { class: "ahdr-name" }, p.name), h("div", { class: "ahdr-sub" }, h("i"), p.sub)),
    h("div", { class: "ahdr-r" }, h("div", { class: "ahdr-sc" }, h("small", {}, p.scoreLabel || "Score"), h("b", {}, p.score ?? 0)), h("div", { class: "ahdr-menu" }, h("i"), h("i"), h("i"))),
    h("div", { class: "ahdr-bar" }, h("i", { style: { width: pr * 100 + "%", background: col } })),
  ));
  const world = h("div", { class: "world" });
  app.append(world);
  const r = world.getBoundingClientRect();
  const node = p.world(r.width, r.height, world);
  if (node) world.append(node);
  if (p.pills) {
    const pills = h("div", { class: "pills" });
    for (const it of p.pills) {
      if (it === "sp") pills.append(h("span", { class: "sp" }));
      else { const [l, v, tone, cls] = it; pills.append(h("span", { class: "pill " + (cls || "") }, l, v != null ? h("b", { class: tone || "" }, v) : null)); }
    }
    world.append(pills);
  }
  if (p.overlay) p.overlay(world, r.width, r.height);
  if (p.run) world.append(runCard(p.run));
  for (const el of document.querySelectorAll("[data-fit]")) fitText(el, { min: 10, two: parseFloat(el.dataset.fit) || 12 });
  if (p.after) p.after(world);
}
// the run card: win or loss, a title and line, the score, and up to four numbers
function runCard({ win, title, sub, score, stats }) {
  return h("div", { class: "runcard" },
    h("div", { class: "rc-top" },
      h("div", { class: "mark " + (win ? "win" : "loss") }, win ? "✓" : "✕"),
      h("div", { class: "rc-t" }, h("b", {}, title), h("span", {}, sub)),
      h("div", { class: "rc-sc" }, score)),
    h("div", { class: "rc-st" }, ...stats.map(([v, l]) => h("div", {}, h("b", {}, v), h("span", {}, l)))),
  );
}

// page(def): def.kind picks the frame; def.render(state, t) returns the frame's parts
function page(def) {
  let t = Q.has("t") ? parseFloat(Q.get("t")) : 99;
  document.body.classList.add(def.kind === "arcade" ? "arc" : "puz");
  if (def.cat) document.body.classList.add("cat-" + def.cat);
  if (def.grp) document.body.classList.add("grp-" + def.grp);
  if (def.bodyClass) document.body.classList.add(def.bodyClass);
  const draw = () => {
    const p = def.render(STATE, t);
    (def.kind === "arcade" ? arcadeFrame : puzzleFrame)(p);
  };
  window.__mock = { ready: false, setT(v) { t = v; draw(); } };
  document.fonts.ready.then(() => { draw(); window.__mock.ready = true; });
  addEventListener("resize", draw);
}
