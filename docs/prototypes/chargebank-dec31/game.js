/* The page: the clock, the two controls, the sheets and what each moment looks and sounds like. The rules are in core.js. */
(function () {
"use strict";
const $ = (id) => document.getElementById(id);
const keep = {
  get(k, d) { try { return localStorage.getItem(`cb-proto-${k}`) ?? d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem(`cb-proto-${k}`, v); } catch { /* private window */ } },
};
const WHY = {
  follows: "My pick. Learns whether your thumb runs early or late, and leans to it a little.",
  steady: "The same beat and window, but it never bends to you.",
  tight: "Follows you, with about two thirds of the room.",
  today: "Close to the app's beat today: it quickens with the clock, not your multiplier, and the window is wide.",
};
let level = CB.LEVELS[keep.get("level", "normal")] ? keep.get("level", "normal") : "normal";
let beat = CB.BEATS[keep.get("beat", "follows")] ? keep.get("beat", "follows") : "follows";
let sound = keep.get("sound", "on") === "on";
const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
window.LOOK_STILL = still;

const canvas = $("c");
const c = canvas.getContext("2d");
let L = null, foot = 720, unit = 1, zones = [];
let run = null, best = 1, t0 = 0, mode = "start", fx = {}, seen = 0, pulsed = null, ended = 0, outcome = null, shown = 0, total = 0, held = 0, idleAt = 0, lastSec = 61, pausedAt = 0;

function size() {
  const box = $("stage");
  const h = Math.max(200, box.clientHeight);
  // The console is drawn 390 units across and needs at least 555 down.
  const w = Math.min(box.clientWidth, (h * 390) / 555);
  const ratio = Math.min(2, window.devicePixelRatio || 1);
  window.LOOK_RATIO = ratio;
  canvas.width = Math.round(w * ratio);
  canvas.height = Math.round(h * ratio);
  canvas.style.width = `${w}px`;
  canvas.style.height = `${h}px`;
  unit = w / 390;
  foot = h / unit;
  L = LOOK.cbLook2Layout(Math.min(foot, 830));
  zones = LOOK.cbLook2Zones(w, Math.min(foot, 830) * unit);
}

const fresh = () => { try { return crypto.getRandomValues(new Uint32Array(1))[0]; } catch { return (Date.now() * 7919) >>> 0; } };
function begin() {
  const seed = fresh();
  run = new CB.Run(seed, level, beat);
  best = CB.best(seed, level, beat).total;
  fx = {};
  seen = 0;
  pulsed = null;
  outcome = null;
  shown = total = held = 0;
  lastSec = 61;
  idleAt = 0;
  SND.wake();
  SND.set(sound);
  $("start").hidden = $("end").hidden = true;
  mode = "play";
  t0 = performance.now() + 700;
}

const say = (t, s, col, len = 560, size) => { fx.say = { t, s, col, len, size }; };
const YES = [255, 222, 120], OK = [150, 236, 250], NO = [255, 110, 132];
const buzz = (ms) => { try { navigator.vibrate?.(ms); } catch { /* not on this phone */ } };
const ms = (v) => `${Math.abs(Math.round(v))} ms ${v < 0 ? "early" : "late"}`;

function react(e) {
  const gain = (n) => `+${n.toLocaleString("en-GB")}`;
  if (e.k === "hit") {
    fx.hit = e;
    if (e.up) fx.up = e.t;
    SND.hit(e.mult, e.dead, e.up);
    buzz(8);
    say(e.t, `${e.dead ? "Perfect" : "On beat"} ${gain(e.gain)}`, e.dead ? YES : OK);
  } else if (e.k === "miss") {
    fx.miss = e;
    if (e.down) fx.down = e.t;
    if (e.why === "gone" && !e.down) return;
    SND.miss();
    say(e.t, e.why === "gone" ? "Missed" : "Early", NO);
  } else if (e.k === "late") say(e.t, "Late", NO);
  else if (e.k === "light") SND.light(e.i, e.real);
  else if (e.k === "launch") { SND.drop(); SND.launch(e.meet - e.t); }
  else if (e.k === "fade") SND.fizzle();
  else if (e.k === "catch") {
    fx.catch = e;
    SND.catch();
    buzz([20, 30, 60]);
    say(e.t, Math.abs(e.err) < 12 ? "Dead on" : ms(e.err), YES, 1000);
  } else if (e.k === "wipe") {
    fx.wipe = e;
    SND.drop();
    SND.wipe(e.lost > 0);
    if (e.lost > 0) {
      buzz(120);
      say(e.t, `−${Math.round(e.lost).toLocaleString("en-GB")}${e.why === "missed" ? "" : `, ${ms(e.err)}`}`, NO, 1300);
    }
  } else if (e.k === "bank") {
    fx.bank = e;
    SND.drop();
    SND.bank(e.late);
    buzz(25);
  } else if (e.k === "end") finish();
}

function finish() {
  SND.hush();
  SND.drop();
  const share = run.secured / best;
  const wiped = fx.wipe && fx.wipe.lost > 0;
  outcome = { win: share >= 0.5, cause: wiped ? "surge" : "time" };
  ended = performance.now();
  mode = "finish";
  setTimeout(() => SND.finish(outcome.win), 60);
}
function results() {
  mode = "end";
  const s = run.stats;
  const n = (v) => Math.round(v).toLocaleString("en-GB");
  const pct = Math.min(100, Math.floor((100 * run.secured) / best));
  $("pct").textContent = `${pct}%`;
  $("of").textContent = "of the best possible on this deal";
  $("fill").style.width = `${pct}%`;
  const hit = s.beats ? Math.round((100 * (s.dead + s.on)) / s.beats) : 0;
  const errs = run.log.filter((e) => e.k === "hit" && e.err).map((e) => e.err).sort((a, b) => a - b);
  const rows = [
    ["Energy secured", `${n(run.secured)} of ${n(best)}`],
    ["Beats hit", `${hit}%, ${s.beats ? Math.round((100 * s.dead) / s.beats) : 0}% perfect`],
    ["Surges caught", s.tries ? `${s.catches} of ${s.tries} tried` : "None tried"],
    ...(s.tries ? [["Your catches", s.catchErrs.slice(-6).map((v) => (v > 0 ? `+${v}` : `−${-v}`)).join("  ") + " ms"]] : []),
    ["Biggest bank", n(s.best)],
    ["Left on the dial", n(run.lost ?? 0)],
    ...(errs.length > 5 ? [["Your thumb runs", ms(errs[errs.length >> 1] + run.lean)]] : []),
    ["Level", CB.LEVELS[level].name + (beat === "follows" ? "" : `, ${CB.BEATS[beat].name.toLowerCase()}`)],
  ];
  $("rows").replaceChildren(...rows.flatMap(([a, b]) => {
    const dt = document.createElement("dt"), dd = document.createElement("dd");
    dt.textContent = a;
    dd.textContent = b;
    return [dt, dd];
  }));
  $("end").hidden = false;
}

/* ------------------------------------------------------------ the controls */

/** When the finger landed, from the event itself: a slow frame never makes a tap late. */
const stampOf = (e) => { const now = performance.now(); return e.timeStamp > 0 && now - e.timeStamp >= 0 && now - e.timeStamp < 250 ? e.timeStamp : now; };
function press(key, at) {
  if (mode !== "play") return;
  const t = at - t0;
  if (t < 0) return;
  if (key === "charge") { fx.press = t; run.charge(Math.max(run.t, t)); }
  else run.bank(Math.max(run.t, t));
  drain();
}
$("stage").addEventListener("pointerdown", (e) => {
  if (mode === "finish" && performance.now() - ended > 900) return results();
  const b = canvas.getBoundingClientRect();
  const x = (e.clientX - b.left) / b.width;
  const y = ((e.clientY - b.top) / unit) / Math.min(foot, 830);
  e.preventDefault();
  const bank = zones.find((z) => z.key === "bank").rect;
  // Bank has its own corner; everything else on the console is Charge.
  const isBank = x > bank.x - 0.03 && y > bank.y - 0.03;
  press(isBank ? "bank" : "charge", stampOf(e));
});
for (const k of ["touchstart", "touchend", "contextmenu", "dblclick"]) $("stage").addEventListener(k, (e) => e.preventDefault(), { passive: false });
addEventListener("keydown", (e) => {
  if (e.repeat || mode !== "play") return;
  const k = e.key.toLowerCase();
  if (k === " " || k === "j") { e.preventDefault(); press("charge", stampOf(e)); }
  else if (k === "b" || k === "enter") { e.preventDefault(); press("bank", stampOf(e)); }
});

/* ------------------------------------------------------------ the loop */

function drain() {
  while (seen < run.log.length) react(run.log[seen++]);
}
function frame(now) {
  requestAnimationFrame(frame);
  if (!run || mode === "paused") return;
  const t = Math.max(0, Math.min(CB.RUN_MS, performance.now() - t0));
  if (mode === "play") {
    if (now - t0 >= 0) run.advance(t);
    drain();
    // The pulse: heard on the beat, seen on the beat.
    const b = run.beat;
    if (b && pulsed !== b && SND.pulse(b.t - (performance.now() - t0), run.mult)) pulsed = b;
    if (b && t >= b.t) fx.beat = b.t;
    else if (run.prev && run.prev.t <= t && !(fx.beat >= run.prev.t)) fx.beat = run.prev.t;
    const left = Math.ceil((CB.RUN_MS - t) / 1000);
    if (left !== lastSec) {
      lastSec = left;
      $("clock").textContent = left;
      $("clock").style.setProperty("--c", left <= 10 ? "#FF5F78" : "#E2C07A");
      if (left <= 5 && left > 0) SND.second();
    }
    $("clock").style.setProperty("--p", (1 - t / CB.RUN_MS).toFixed(3));
    if (run.beat || run.running(t) || t < run.stun) idleAt = t;
  }
  // Figures run up to where they belong; a catch takes a little longer about it.
  held += (run.held - held) * (fx.catch && t - fx.catch.t < 500 ? 0.16 : 0.45);
  if (Math.abs(run.held - held) < 3) held = run.held;
  if (run.held === 0) held = 0;
  total += (run.secured - total) * 0.18;
  if (Math.abs(run.secured - total) < 6) total = run.secured;
  let end = null;
  if (mode === "finish" || mode === "end") {
    const p = still ? 1 : Math.min(1, (performance.now() - ended) / 3500);
    end = { p, ...outcome };
    if (p >= 1 && mode === "finish") results();
  }
  const px = unit * window.LOOK_RATIO;
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.fillStyle = "#04060C";
  c.fillRect(0, 0, canvas.width, canvas.height);
  c.setTransform(px, 0, 0, px, 0, 0);
  const ready = mode === "play" && now < t0 ? "Ready" : mode === "play" && !run.beat && !run.running(t) && t >= run.stun && t - idleAt > (run.held > 0 ? 500 : 250) ? "Tap Charge to start the beat" : null;
  c.save();
  if (!still && fx.wipe && fx.wipe.lost > 0 && t - fx.wipe.t < 260 && mode === "play") {
    const k = 1 - (t - fx.wipe.t) / 260;
    c.translate(Math.sin(now * 0.09) * 6 * k, Math.cos(now * 0.13) * 4 * k);
  }
  drawConsole(c, { run, t, fx, L, foot: Math.min(foot, 830), px, still, low: false, ready, named: run.level.name === "Easy", shown: held, total, best, end });
  c.restore();
}

/* ------------------------------------------------------------ the sheets */

function choices(box, list, current, pick) {
  for (const old of box.querySelectorAll("button")) old.remove();
  for (const [id, name, more] of list) {
    const b = document.createElement("button");
    b.type = "button";
    b.setAttribute("role", "radio");
    b.setAttribute("aria-checked", String(id === current));
    if (more) {
      const s = document.createElement("b");
      s.textContent = name;
      b.append(s, more);
    } else b.textContent = name;
    b.addEventListener("click", () => pick(id));
    box.append(b);
  }
}
function menus() {
  choices($("levels"), Object.entries(CB.LEVELS).map(([id, l]) => [id, l.name]), level, (id) => { level = id; keep.set("level", id); menus(); });
  choices($("beats"), Object.entries(CB.BEATS).map(([id, b]) => [id, b.name, WHY[id]]), beat, (id) => { beat = id; keep.set("beat", id); menus(); });
}
let knocks = 0;
$("rough").addEventListener("click", () => {
  if (++knocks < 3) return;
  knocks = 0;
  $("beats").hidden = !$("beats").hidden;
});
$("play").addEventListener("click", begin);
$("again").addEventListener("click", begin);
$("back").addEventListener("click", () => { $("end").hidden = true; $("start").hidden = false; idle(); });
$("sound").addEventListener("click", () => {
  sound = !sound;
  keep.set("sound", sound ? "on" : "off");
  $("sound").setAttribute("aria-pressed", String(sound));
  SND.wake();
  SND.set(sound);
});
$("sound").setAttribute("aria-pressed", String(sound));
document.addEventListener("visibilitychange", () => {
  if (!document.hidden || mode !== "play") return;
  mode = "paused";
  pausedAt = performance.now();
  SND.hush();
  SND.drop();
  $("pause").hidden = false;
});
$("resume").addEventListener("click", () => {
  t0 += performance.now() - pausedAt;
  SND.wake();
  $("pause").hidden = true;
  mode = "play";
});

/** The console standing by behind the start sheet. */
function idle() {
  mode = "start";
  run = new CB.Run(7, "normal", "follows");
  run.secured = 0;
  fx = {};
  held = total = 0;
  t0 = performance.now();
  $("clock").textContent = 60;
  $("clock").style.setProperty("--p", 1);
}
addEventListener("resize", size);
if (window.ResizeObserver) new ResizeObserver(size).observe($("stage"));
size();
menus();
SND.set(sound);
idle();
// A test's way in: a run on a known deal, never used by the page.
window.PROTO = { get run() { return run; }, get t0() { return t0; }, get mode() { return mode; }, begin, press };
if (document.fonts) document.fonts.load("900 20px Archivo").finally(() => requestAnimationFrame(frame));
else requestAnimationFrame(frame);
})();
