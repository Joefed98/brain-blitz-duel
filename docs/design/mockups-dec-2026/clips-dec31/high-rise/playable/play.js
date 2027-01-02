// The page: a press lets the floor go, the tower is stepped 60 times a second, the picture and the sound follow.
import { RULES, deal, drop, newRun, player, step, windAt } from "./sim.js"; import { W, draw, follow, memory, ready, stage, view } from "./look.js"; import { sound } from "./sound.js";
const $ = (id) => document.getElementById(id), box = $("stage"), snd = sound(), keep = (k, v) => { try { if (v === undefined) return localStorage.getItem("highrise-proto-" + k); localStorage.setItem("highrise-proto-" + k, v); } catch { return null; } };
let S, c, s, m, bot = null, mode = "menu", wait = 0, last = 0, left = 0, punch = 0, shake = 0, slow = [], fine = 2, said = 0, read = 0, plays = 0, tips = new Set(), widest = 0, tick10 = 11;
const seedOf = () => { const a = new Uint32Array(1); crypto.getRandomValues(a); return a[0]; }, windows = (r) => Math.round((r[1] - r[0]) / 25);

let loud = keep("sound") !== "off"; const showSound = () => { $("sound").setAttribute("aria-checked", String(loud)); snd.set(loud); };
$("sound").onclick = () => { loud = !loud; keep("sound", loud ? "on" : "off"); snd.wake(); showSound(); }; showSound();

function fresh(who) { c = deal(seedOf()); s = newRun(c); m = memory(); bot = who ? player(who, c, seedOf()) : null; left = punch = shake = read = 0; tips = new Set(); widest = windows(s.roof); tick10 = 11; }
function start(who) { snd.wake(); fresh(who); mode = "ready"; wait = 0.9; $("menu").hidden = $("end").hidden = true; $("hud").hidden = false; $("watch").hidden = !who; say("Ready", "", 800); snd.play({ what: "ready" }); if (!who) plays++; }
function say(text, tone = "", ms = 700) { const el = $("say"); el.textContent = text; el.className = tone; void el.offsetWidth; el.classList.add("pop"); said = performance.now() + ms; }
function tip(id, text) { if (tips.has(id) || plays > 3 || bot) return; tips.add(id); const el = $("tip"); el.textContent = text; el.hidden = false; clearTimeout(tip.t); tip.t = setTimeout(() => (el.hidden = true), 3400); }
const buzz = (p) => { try { if (loud) navigator.vibrate?.(p); } catch { /* not allowed here */ } };
function heard(e) {
  snd.play(e);
  if (e.what === "land") { punch = Math.max(punch, [0.004, 0.008, 0.016][e.k]); buzz([8, 14, 26][e.k]); }
  if (e.what === "flush" || e.what === "both") say("Level", "white", 420);
  if (e.what === "level") { say("Balanced", "gold", 900); punch = 0.03; buzz([14, 24, 14]); }
  if (e.what === "lean") { say(e.pull > 0 ? "Tipping right" : "Tipping left", "red", 650); tip("lean", "It will snap. Hang the next floor over the other side to settle it"); }
  if (e.what === "snap") { say("Snapped", "red", 800); shake = 1; buzz(60); }
  if (e.what === "lost") { say(`Missed: ${RULES.miss} seconds gone`, "red", 1100); shake = 0.7; $("clock").parentElement.classList.add("cost"); setTimeout(() => $("clock").parentElement.classList.remove("cost"), 700); buzz([40, 30, 40]); if (s.lamps <= 0) finish("The third miss: the crane stops"); }
  if (e.what === "setback") tip("setback", "The building steps in here: a new, narrower roof");
  if (e.what === "time") finish("");
}
function finish(why) {
  if (mode === "over") return; snd.quiet(); mode = "over"; $("watch").hidden = $("tip").hidden = true; let best = null; const w = windows(s.roof);
  if (!bot) { const old = +(keep("best") ?? 0); if (s.ups > old) { keep("best", String(s.ups)); best = old ? "Your best yet" : null; } else best = `Your best is ${old} floors`; }
  $("big").textContent = `${s.ups} floors`; $("small").textContent = [`The roof is ${w} windows wide`, why, best].filter(Boolean).join(". "); $("rows").replaceChildren(...[["Widest roof", `${widest} windows`], ["Pairs balanced", s.pairs], ["Overhangs snapped", s.snaps], ["Floors missed", s.lost ? `${s.lost}, costing ${s.lost * RULES.miss} s` : 0]].map(([a, b]) => { const r = document.createElement("div"), x = document.createElement("dt"), y = document.createElement("dd"); x.textContent = a; y.textContent = b; r.append(x, y); return r; }));
  setTimeout(() => { $("end").hidden = false; }, 900);
}

box.addEventListener("pointerdown", (e) => { if (e.target.closest("button")) return; e.preventDefault(); if (mode !== "run" || bot) return; const b = box.getBoundingClientRect(); m.taps.push({ t: s.t, x: ((e.clientX - b.left) / b.width) * W, y: ((e.clientY - b.top) / b.width) * W }); letGo(); }, { passive: false });
function letGo() { if (s.fly) want = s.t + 0.14; else drop(s); } let want = 0; // a press just before the crane has its next floor is kept for it
for (const n of ["touchstart", "touchmove", "contextmenu"]) box.addEventListener(n, (e) => { if (!e.target.closest("button")) e.preventDefault(); }, { passive: false });
addEventListener("keydown", (e) => { if (e.key === " " && mode === "run" && !bot && !e.repeat) { e.preventDefault(); letGo(); } });
$("go").onclick = $("again").onclick = $("stop").onclick = () => { snd.quiet(); start(null); }; $("show").onclick = $("show2").onclick = () => start("master"); $("resume").onclick = () => { snd.wake(); $("pause").hidden = true; mode = "ready"; wait = 0.8; say("Ready", "", 700); };
document.addEventListener("visibilitychange", () => { if (document.hidden) { snd.quiet(); if (mode === "run" || mode === "ready") { mode = "paused"; $("pause").hidden = false; } } });

const hud = { t: "", v: "", w: "" };
function tick() {
  let tapped = false; const h = s.fly ? null : view(s).hang; if (bot ? bot(s) : want > s.t && !s.fly) { want = 0; tapped = drop(s); } const fell = tapped || (!!h && !!s.fly) || (s.fly && !s.fly.seen); if (s.fly && !s.fly.seen) s.fly.seen = true;
  step(s); follow(m, { ...view(s), stack: s.stack.slice(), roof: s.roof.slice(), tap: false }); if (fell && s.fly) m.free = { t: s.t, x: s.fly.from, v: s.fly.v };
  widest = Math.max(widest, windows(s.roof)); const fresh = s.log.slice(read); read = s.log.length; if (mode === "menu") return; for (const e of fresh) heard(e); if (bot || mode !== "run") return;
  if (s.t > 0.3) tip("throw", "Tap to let go. The floor keeps the swing, then slides"); if (s.ups >= RULES.gust.from && windAt(s)) tip("wind", "A gust: the sock and the streaks show which way it will push"); if (s.ups >= 16) tip("sway", "The tower is swaying now. Aim for where the roof will be"); const n = Math.ceil(s.left); if (n <= 10 && n < tick10 && n > 0) { tick10 = n; snd.play({ what: "last" }); }
}
function show(q) { draw(S, view(s, q), m, c); if (mode === "menu") return; const t = String(Math.ceil(s.left)), v = String(s.ups), w = String(windows(s.roof)); if (t !== hud.t) { $("clock").textContent = hud.t = t; $("ring").style.strokeDashoffset = String(100 - (100 * s.left) / RULES.clock); } if (v !== hud.v) $("floors").textContent = hud.v = v; if (w !== hud.w) $("wide").textContent = hud.w = w; }
function frame(now) {
  requestAnimationFrame(frame); const raw = now - last, dt = Math.min(0.05, raw / 1000 || 0); last = now; if (!S || mode === "paused") return;
  if (mode === "ready" && (wait -= dt) <= 0) { mode = "run"; say("Go", "gold", 500); snd.play({ what: "go" }); }
  if (mode === "menu" && s.done) fresh("master"); if (mode === "run" || mode === "menu") { left += dt * 60; while (left >= 1 && !s.done) { left--; tick(); } } else left = 0;
  show(s.done || mode === "ready" ? 0 : Math.min(left, 1)); if (mode === "run") snd.run(s, windAt(s, s.t + 0.2));
  punch *= Math.pow(0.002, dt); shake *= Math.pow(0.004, dt); $("tower").style.transform = punch > 0.001 || shake > 0.02 ? `translate(${Math.sin(now * 0.09) * 7 * shake}px,${Math.cos(now * 0.077) * 6 * shake + punch * 160}px)` : "";
  if (said && now > said) { said = 0; $("say").className = ""; $("say").textContent = ""; }
  if (raw < 200) slow.push(raw); if (slow.length >= 45) { const a = slow.sort((x, y) => x - y)[30]; slow = []; if (a > 21 && fine > 1) { fine = Math.max(1, fine - 0.4); build(); } }
}
function build() { const b = box.getBoundingClientRect(), k = b.width / W; S = stage(b.height / k, Math.min(fine, devicePixelRatio || 1) * k); $("tower").replaceChildren(S.cv); }
let later, wasW = innerWidth, wasH = box.clientHeight; addEventListener("resize", () => { clearTimeout(later); later = setTimeout(() => { if (Math.abs(innerWidth - wasW) > 4 || Math.abs(box.clientHeight - wasH) > 20) { wasW = innerWidth; wasH = box.clientHeight; build(); } }, 200); });
new ResizeObserver(() => { if (S && Math.abs(box.clientHeight - S.cv.clientHeight) > 0.5) build(); }).observe(box);
fresh("master"); ready().then(() => { build(); $("go").disabled = false; $("go").textContent = "Play"; requestAnimationFrame(frame); }).catch((e) => { $("go").textContent = "This phone could not open it"; $("why").textContent = String(e.message ?? e); });
window.proto = { get s() { return s; }, get c() { return c; }, get S() { return S; }, get mode() { return mode; }, set(seed, who, b) { fresh(null); c = deal(seed); s = newRun(c); m = memory(); bot = who ? player(who, c, b) : null; mode = "hold"; read = 0; $("menu").hidden = $("end").hidden = true; $("hud").hidden = false; }, quick(n) { const k = mode; mode = "menu"; for (let i = 0; i < n && !s.done; i++) tick(); mode = k; }, show }; // for looking at a set moment from outside
