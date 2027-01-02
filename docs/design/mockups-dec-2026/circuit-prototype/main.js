/** Circuit Duel prototype: the page. Thumbs in, the game stepped 60 times a second, sound, and the start and result sheets. */
import * as G from "./sim.js";
import { draw, layout, cellAt, readAhead, RATIO, setRatio } from "./art.js";

const $ = (id) => document.getElementById(id);
const canvas = $("game"), ctx = canvas.getContext("2d");
const keep = { get(k, d) { try { return localStorage.getItem(`circuit-proto-${k}`) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem(`circuit-proto-${k}`, v); } catch { /* no storage: nothing is remembered */ } } };
let level = G.LEVELS[keep.get("level", "normal")] ? keep.get("level", "normal") : "normal";
let side = keep.get("side", "right") === "left" ? "left" : "right";
let soundOn = keep.get("sound", "on") === "on";

let s = G.init(freshSeed(), level), L = null, mode = "start", ahead = readAhead(s);
let acc = 0, last = 0, heat = 0, shake = 0, fx = [], railBy = new Set(), endAt = 0, slow = 0;
/** A new deal each time Play is pressed. The random number is only which deal; the deal itself is worked out from it. */
function freshSeed() { const a = new Uint32Array(1); crypto.getRandomValues(a); return a[0] >>> 1; }

/* ------------------------------ Sound ------------------------------ */

let ac = null, out = null, hum = null, od = null;
const files = {}, FILES = ["turn", "refused", "fresh", "overdrive", "burn", "launch", "finish.win", "finish.loss"];
function wake() {
  if (!ac) {
    const A = window.AudioContext || window.webkitAudioContext;
    if (!A) return;
    ac = new A(); out = ac.createGain(); out.gain.value = soundOn ? 0.9 : 0; out.connect(ac.destination);
    for (const f of FILES) fetch(`../../../../public/sounds/circuit.${f}.mp3`).then((r) => r.arrayBuffer()).then((b) => ac.decodeAudioData(b)).then((b) => { files[f] = b; }).catch(() => {});
  }
  if (ac.state !== "running") ac.resume().catch(() => {});
}
function clip(name, vol = 0.6, rate = 1, loop = false) {
  if (!ac || !files[name]) return null;
  const n = ac.createBufferSource(), g = ac.createGain();
  n.buffer = files[name]; n.playbackRate.value = rate; n.loop = loop; g.gain.value = vol; n.connect(g); g.connect(out); n.start();
  return { n, g };
}
function note(freq, at = 0, ms = 160, vol = 0.12, type = "triangle", to = freq) {
  if (!ac) return;
  const t = ac.currentTime + at / 1000, o = ac.createOscillator(), g = ac.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, to), t + ms / 1000);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + ms / 1000);
  o.connect(g); g.connect(out); o.start(t); o.stop(t + ms / 1000 + 0.02);
}
/** The live wire's hum: it climbs with the pulse's speed, and there are two of them while the pulse is split. */
function humNow() {
  const run = mode === "play" && s.pulses.length > 0;
  if (!ac) return;
  if (!hum) { const mk = () => { const o = ac.createOscillator(), g = ac.createGain(), f = ac.createBiquadFilter(); o.type = "sawtooth"; f.type = "lowpass"; f.frequency.value = 420; g.gain.value = 0; o.connect(f); f.connect(g); g.connect(out); o.start(); return { o, g }; }; hum = [mk(), mk()]; }
  const v = G.speedMilli(s.lv, s.tick) / 1000, base = 52 + v * 16 + heat * 30, t = ac.currentTime;
  hum[0].o.frequency.setTargetAtTime(base, t, 0.05); hum[1].o.frequency.setTargetAtTime(base * 1.5, t, 0.05);
  hum[0].g.gain.setTargetAtTime(run ? 0.07 : 0, t, 0.06); hum[1].g.gain.setTargetAtTime(run && s.split ? 0.07 : 0, t, 0.06);
  if (run && s.od && !od) od = clip("overdrive", 0.35, 1, true);
  if ((!run || !s.od) && od) { const d = od; od = null; d.g.gain.setTargetAtTime(0, t, 0.05); d.n.stop(t + 0.3); }
}

/* ------------------------------ What happened ------------------------------ */

const add = (f) => { fx.push({ at: performance.now(), seed: Math.floor(Math.random() * 1e6), ...f }); if (fx.length > 60) fx.shift(); };
const spot = (i) => [L.bx + ((i % 6) + 0.5) * L.cw, L.by + (Math.floor(i / 6) + 0.5) * L.ch];
let rushed = false, beat = 0, readyFor = -1;
function happened(e) {
  if (e.t === "go") clip("launch", 0.6);
  else if (e.t === "tile") { add({ t: "tile", ms: 260, i: e.i, m: e.m }); if (e.fast) note(330 * 1.06 ** Math.min(s.held, 16), 0, 90, 0.07, "square"); else clip("fresh", 0.22, 1 + Math.min(0.5, s.tiles / 200)); }
  else if (e.t === "gold") { add({ t: "gold", ms: 750, i: e.i, pay: Math.round(e.pay / 100) }); [659, 880, 1319].forEach((f, k) => note(f, k * 55, 220, 0.13)); }
  else if (e.t === "split") { add({ t: "split", ms: 420, i: e.i }); note(440, 0, 260, 0.16, "sawtooth", 1100); note(440, 0, 260, 0.12, "sawtooth", 180); shake = 3; }
  else if (e.t === "meet") note(700, 0, 130, 0.08, "sine", 1500);
  else if (e.t === "loop") {
    const [x, y] = spot(e.cell), all = [...e.ring, ...e.inside], pts = all.map(spot), far = (i) => Math.abs((i % 6) - (e.cell % 6)) + Math.abs(Math.floor(i / 6) - Math.floor(e.cell / 6));
    const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]), size = Math.min(1.5, 0.62 + e.tiles * 0.035);
    const cx = Math.max(L.bx + L.c * size, Math.min(L.bx + L.bw - L.c * size, (Math.min(...xs) + Math.max(...xs)) / 2)), cy = (Math.min(...ys) + Math.max(...ys)) / 2;
    add({ t: "loop", ms: 1250, x, y, cx, cy, size, n: e.tiles, live: e.live, pay: Math.round(e.pay / 100), golds: new Set(e.golds), tiles: all.map((i) => ({ i, d: far(i) })) });
    shake = Math.min(9, 2 + e.tiles * 0.3);
    const chord = [262, 330, 392, 523, 659, 784, 1047, 1319], n = Math.min(8, 3 + Math.floor(e.tiles / 4));
    for (let k = 0; k < n; k++) note(chord[k], k * 45, 520, 0.12, k % 2 ? "triangle" : "sine");
    note(90, 0, 380, 0.3, "sine", 42);
  } else if (e.t === "burn") {
    for (const d of e.at) {
      const x = L.bx + (d.x + 0.5 + G.DX[d.side] * 0.5) * L.cw, y = L.by + (d.y + 0.5 + G.DY[d.side] * 0.5) * L.ch;
      add({ t: "burn", ms: 1000, x, y, trail: e.trail, text: e.split ? "Loop lost" : d.why === "edge" ? "Off the board" : d.why === "square" ? "Dead square" : "Broken wire" });
    }
    shake = 8; clip("burn", 0.85); note(160, 0, 420, 0.22, "sawtooth", 40);
  } else if (e.t === "end") finish(e.how);
}

/* ------------------------------ Thumbs ------------------------------ */

const inRail = (x, y) => { const r = L.rail; return (side === "left" ? x < L.bx - 2 : x > L.bx + L.bw + 2) && y > r.y - 20; };
function press(x, y, id) {
  if (mode !== "play") return;
  if (inRail(x, y)) { railBy.add(id); G.overdrive(s, 1); note(180, 0, 120, 0.1, "sawtooth", 360); return; }
  const c = cellAt(L, x, y);
  if (!c) return;
  const did = G.tap(s, ...c), i = G.at(...c);
  ahead = readAhead(s);
  if (did === "turn") clip("turn", 0.4) ?? note(520, 0, 40, 0.06, "square");
  else if (did === "aim") note(600, 0, 60, 0.08, "square");
  else if (did === "arm") { note(880, 0, 120, 0.14, "square", 1760); add({ t: "tile", ms: 260, i, m: 2 }); }
  else { clip("refused", 0.35); if (did === "early") add({ t: "say", ms: 700, i, text: "Too early", col: "#FFE7A4" }); }
}
function lift(id) { if (railBy.delete(id) && !railBy.size) G.overdrive(s, 0); }
canvas.addEventListener("pointerdown", (e) => { e.preventDefault(); wake(); const b = canvas.getBoundingClientRect(); try { canvas.setPointerCapture(e.pointerId); } catch { /* gone already */ } press(e.clientX - b.left, e.clientY - b.top, e.pointerId); });
for (const t of ["pointerup", "pointercancel", "lostpointercapture"]) canvas.addEventListener(t, (e) => lift(e.pointerId));
for (const t of ["touchstart", "touchmove", "touchend"]) canvas.addEventListener(t, (e) => e.preventDefault(), { passive: false });
for (const t of ["contextmenu", "selectstart", "gesturestart", "dblclick"]) document.addEventListener(t, (e) => e.preventDefault());
addEventListener("keydown", (e) => { if ((e.key === "Shift" || e.key === " ") && mode === "play") { e.preventDefault(); if (!e.repeat) { railBy.add("key"); G.overdrive(s, 1); } } });
addEventListener("keyup", (e) => { if (e.key === "Shift" || e.key === " ") lift("key"); });

/* ------------------------------ The clock ------------------------------ */

function fit() {
  const b = $("stage").getBoundingClientRect(), r = Math.min(devicePixelRatio || 1, 2);
  setRatio(Math.max(1.5, r));
  canvas.width = Math.round(b.width * RATIO); canvas.height = Math.round(b.height * RATIO);
  L = layout(b.width, b.height, side);
}
new ResizeObserver(fit).observe($("stage"));
const ring = $("ring"), RING = 2 * Math.PI * 19;
function header() {
  const left = Math.max(0, Math.ceil((G.RUN - s.tick) / 60)), f = 1 - s.tick / G.RUN;
  $("secs").textContent = left;
  ring.style.strokeDasharray = `${(RING * f).toFixed(1)} ${RING.toFixed(1)}`;
  ring.style.stroke = left <= 10 ? "#FF3B5C" : f > 0.75 ? "#2FBF71" : f > 0.5 ? "#8BD86A" : f > 0.27 ? "#F2D04B" : "#FF9A3D";
  $("score").textContent = G.score(s);
}
function frame(now) {
  requestAnimationFrame(frame);
  if (!L) return;
  const dt = Math.min(100, now - last); last = now;
  if (mode === "play" || mode === "over") {
    acc += dt;
    while (acc >= 1000 / 60) {
      acc -= 1000 / 60;
      if (s.ended) break;
      G.step(s);
      if (s.events.length) { const ev = s.events; s.events = []; ev.forEach(happened); }
    }
    ahead = readAhead(s);
    if (!s.ended && s.tick >= G.RUSH && !rushed) { rushed = true; add({ t: "word", ms: 1300, text: "Flat out!", col: "#FF9DB0" }); note(220, 0, 500, 0.16, "sawtooth", 880); }
    if (!s.ended && rushed && s.tick >= beat) { beat = s.tick + Math.max(18, Math.round((G.RUN - s.tick) / 32)); note(70, 0, 110, 0.32, "sine", 45); }
    // A soft ping the moment a loop is ready to be made.
    const now2 = ahead.cross?.look.loop ? ahead.cross.i : -1;
    if (now2 >= 0 && now2 !== readyFor) { note(988, 0, 120, 0.07, "sine"); note(1319, 70, 160, 0.07, "sine"); }
    readyFor = now2;
    header();
  }
  humNow();
  heat += ((s.od && s.pulses.length ? 1 : 0) - heat) * Math.min(1, dt / 90);
  shake = Math.max(0, shake - dt * 0.02);
  fx = fx.filter((f) => now - f.at < f.ms);
  ctx.setTransform(RATIO, 0, 0, RATIO, 0, 0);
  draw(ctx, L, s, { fx, now, ahead, heat, shake, rush: mode === "play" && !s.ended && s.tick >= G.RUSH ? Math.min(1, (s.tick - G.RUSH) / 60) : 0 });
}

/* ------------------------------ Sheets ------------------------------ */

function show(which) { for (const id of ["start", "pause", "result"]) $(id).hidden = id !== which; document.body.dataset.mode = mode; }
function begin(seed = freshSeed()) {
  wake();
  s = G.init(seed, level); ahead = readAhead(s); acc = 0; fx = []; shake = heat = 0; rushed = false; beat = 0; readyFor = -1; railBy.clear();
  mode = "play"; show(null); header();
}
function pause() { if (mode !== "play" || s.ended) return; railBy.clear(); G.overdrive(s, 0); mode = "pause"; show("pause"); }
function finish(how) {
  mode = "over"; railBy.clear(); document.body.dataset.mode = mode;
  if (how === 1) { add({ t: "win", ms: 1500 }); clip("finish.win", 0.8); } else clip("finish.loss", 0.8);
  setTimeout(result, how === 1 ? 1700 : 1300);
}
/** The rows add up to the score shown: whole points, the odd ones going to the parts that were nearest the next. */
function rows() {
  const p = s.pay, keys = ["loops", "gold", "fast", "wire", "sparks"], total = Math.floor(s.points / 100);
  const n = Object.fromEntries(keys.map((k) => [k, Math.floor(p[k] / 100)]));
  let spare = total - keys.reduce((t, k) => t + n[k], 0);
  for (const k of keys.slice().sort((a, b) => (p[b] % 100) - (p[a] % 100))) if (spare-- > 0) n[k]++;
  return { n, total };
}
function tip() {
  if (s.splits === 0) return "Try a split: when the pulse is one tile from a crossing, tap it.";
  if (s.loops === 0) return "Wire both arms first. When a loop is ready it shows in gold with what it pays.";
  if (s.broken > s.loops) return "Most of your loops broke. Wait for the gold wash before you tap the crossing.";
  if (s.bestLoopTiles < 9) return "Squares shut inside a loop pay four times what its edge does. Go wider.";
  if (s.longHold < 5) return "Overdrive climbs to ×4 on the sixth tile of one hold. Build further ahead, then hold.";
  if (s.liveTiles === 0) return "Split before the loop is finished and wire the rest on the run. Each tile put right in time pays extra.";
  if (s.golds > 0 && s.loopGolds === 0) return "A gold terminal shut inside a loop pays double.";
  return "Bigger loops, longer holds, gold inside. That is where the last points are.";
}
function result() {
  const { n, total } = rows(), score = G.score(s), best = Number(keep.get(`best-${level}`, 0));
  if (score > best) keep.set(`best-${level}`, score);
  $("r-title").textContent = s.ended === 1 ? "Still live" : `Burnt out with ${Math.max(0, Math.ceil((G.RUN - s.tick) / 60))} s left`;
  $("r-score").textContent = score;
  $("r-best").textContent = score > best ? (best ? `New best on ${G.LEVELS[level].name} (was ${best})` : `First score on ${G.LEVELS[level].name}`) : `Best on ${G.LEVELS[level].name}: ${best}`;
  const plural = (k, w) => `${k} ${w}${k === 1 ? "" : "s"}`;
  const list = [["Loops", s.loops ? `${plural(s.loops, "loop")}, biggest ${s.bestLoopTiles} tiles` : s.splits ? `${plural(s.splits, "split")}, none closed` : "no splits", n.loops], ["Gold terminals", `${plural(s.golds - s.loopGolds, "terminal")} run through`, n.gold], ["Overdrive", `${plural(s.fastTiles, "tile")}, longest hold ${s.longHold}`, n.fast], ["Wire", plural(s.tiles, "tile"), n.wire], ["Sparks left", s.ended === 1 ? `${s.sparks} of ${G.SPARKS}` : "none", n.sparks]];
  $("r-rows").replaceChildren(...list.map(([a, b, c]) => { const li = document.createElement("li"); for (const [tag, text] of [["b", a], ["span", b], ["strong", String(c)]]) { const e = document.createElement(tag); e.textContent = text; li.append(e); } return li; }));
  $("r-cap").hidden = total <= 200; $("r-cap").textContent = `${total} in all. The score stops at 200.`;
  $("r-tip").textContent = tip();
  mode = "result"; show("result"); $("result").scrollTop = 0;
}
function sync() {
  for (const b of document.querySelectorAll("[data-level]")) b.setAttribute("aria-pressed", String(b.dataset.level === level));
  for (const b of document.querySelectorAll("[data-side]")) b.setAttribute("aria-pressed", String(b.dataset.side === side));
  for (const b of document.querySelectorAll("[data-sound]")) { b.setAttribute("aria-pressed", String(soundOn)); b.setAttribute("aria-label", soundOn ? "Sound on. Turn it off" : "Sound off. Turn it on"); const t = b.querySelector("span"); if (t) t.textContent = soundOn ? "Sound on" : "Sound off"; }
}
document.addEventListener("click", (e) => {
  const b = e.target.closest("button"); if (!b) return;
  if (b.dataset.level) { level = b.dataset.level; keep.set("level", level); if (mode === "start") { s = G.init(freshSeed(), level); ahead = readAhead(s); } }
  if (b.dataset.side) { side = b.dataset.side; keep.set("side", side); fit(); }
  if ("sound" in b.dataset) { soundOn = !soundOn; keep.set("sound", soundOn ? "on" : "off"); wake(); if (out) out.gain.value = soundOn ? 0.9 : 0; }
  if (b.dataset.do === "play") begin();
  if (b.dataset.do === "pause") pause();
  if (b.dataset.do === "resume") { mode = "play"; show(null); wake(); }
  if (b.dataset.do === "quit") { s = G.init(freshSeed(), level); ahead = readAhead(s); fx = []; mode = "start"; show("start"); header(); }
  sync();
});
document.addEventListener("visibilitychange", () => { if (document.hidden) { pause(); ac?.suspend?.(); } else ac?.resume?.(); });
sync(); header(); show("start"); requestAnimationFrame(frame);
/** For the screenshots and the played-through tests only. */
window.circuitProto = { get s() { return s; }, get L() { return L; }, get mode() { return mode; }, begin, G, press, lift, freeze(on) { if (on && mode === "play") mode = "frozen"; else if (!on && mode === "frozen") mode = "play"; }, look() { ahead = readAhead(s); header(); }, setLevel(l) { level = l; sync(); }, happened };
