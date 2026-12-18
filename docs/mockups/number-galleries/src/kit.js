// Number galleries: the shared frame. Every page calls page({...}) with a render(state, t) that returns the parts of
// the frame; ?s=<state> picks the state and ?t=<seconds> freezes an animation frame (window.__mock.setT for strips).
const Q = new URLSearchParams(location.search);
const STATE = Q.get("s") || "normal";
const W = () => window.innerWidth;
const H = () => window.innerHeight;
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
const fmt = (n) => (Math.abs(n) >= 1000 ? n.toLocaleString("en-GB") : String(n)).replace("-", "−");

const LEVEL_NAMES = { easy: "Easy", normal: "Normal", hard: "Hard", expert: "Expert" };

// the timer ring: a charge running down in the timer's own colour, no numbers
function timerRing(left) {
  const r = 19, c = 2 * Math.PI * r;
  const col = left > 0.75 ? "var(--jz-timer-1)" : left > 0.5 ? "var(--jz-timer-2)" : "var(--jz-timer-3)";
  return s("svg", { class: "hdr-ring", viewBox: "0 0 46 46" },
    s("circle", { cx: 23, cy: 23, r, fill: "none", stroke: "#16203d", "stroke-width": 5 }),
    s("circle", { cx: 23, cy: 23, r, fill: "none", stroke: col, "stroke-width": 5, "stroke-linecap": "round", "stroke-dasharray": `${c * left} ${c}`, transform: "rotate(-90 23 23)" }),
  );
}

function frame(p) {
  const app = document.getElementById("app");
  app.replaceChildren();
  app.append(
    h("div", { class: "hdr" },
      h("div", { class: "hdr-l" }, h("div", { class: "hdr-name" }, h("i"), p.name), h("div", { class: "hdr-sub" }, p.sub || "Number, practice")),
      timerRing(p.timer ?? 0.62),
      h("div", { class: "hdr-r" }, h("div", { class: "hdr-best" }, h("small", {}, "Best"), h("b", {}, p.best ?? "164")), h("div", { class: "hdr-help" }, "?")),
    ),
    h("div", { class: "goal" }, h("span", { class: "goal-t" }, p.goal), ...(p.chips || []), h("span", { class: "chip lvl" }, LEVEL_NAMES[p.level] || p.level)),
    h("div", { class: "fig" },
      h("div", { class: "fig-l" }, p.fig.label),
      h("div", { class: "fig-v " + (p.fig.tone || "") }, p.fig.value),
      h("div", { class: "fig-w" }, ...[].concat(p.fig.working || [])),
    ),
  );
  const stage = h("div", { class: "stage" });
  const dock = h("div", { class: "dock" });
  app.append(stage, dock);
  // the dock first, so the stage's size is known when the board is drawn
  if (p.dock) dock.append(...[].concat(p.dock(dock)));
  if (p.board) {
    const r = stage.getBoundingClientRect();
    const b = p.board(r.width, r.height);
    stage.append(b);
  }
}

function result(win, title, sub, pts) {
  return h("div", { class: "result" },
    h("div", { class: "mark " + (win ? "win" : "loss") }, win ? "✓" : "✕"),
    h("div", { class: "rt" }, h("b", {}, title), h("span", {}, sub)),
    pts != null ? h("div", { class: "pts" }, pts) : null,
  );
}

// page({ render }) draws now and on resize; setT redraws at a given time for frame strips
function page(render) {
  let t = Q.has("t") ? parseFloat(Q.get("t")) : 99;
  const draw = () => frame(render(STATE, t));
  window.__mock = {
    ready: false,
    setT(v) { t = v; draw(); },
  };
  document.fonts.ready.then(() => {
    draw();
    window.__mock.ready = true;
  });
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
