// The page: presses in, the run stepped 60 times a second, the picture and the sound out.
import { RULES, deal, newRun, player, press, release, step } from "./sim.js"; import { W, follow, laneAt, memory, sized, stage } from "./draw.js"; import { sound } from "./sound.js";
const $ = (id) => document.getElementById(id), box = $("stage"), snd = sound(), keep = (k, v) => { try { if (v === undefined) return localStorage.getItem("roofbound-proto-" + k); localStorage.setItem("roofbound-proto-" + k, v); } catch { return null; } };
let S, c, s, m, bot = null, mode = "menu", wait = 0, last = 0, left = 0, frozen = 0, punch = 0, shake = 0, slow = [], fineness, said = 0, tips = new Set(), finger = null, plays = 0;
const LEVELS = [1.6, 1.3, 1.05, 0.85, 0.65];
const seedOf = () => { const a = new Uint32Array(1); crypto.getRandomValues(a); return a[0]; };

/* ---- sound switch */
let loud = keep("sound") !== "off"; const showSound = () => { $("sound").setAttribute("aria-checked", String(loud)); snd.set(loud); };
$("sound").onclick = () => { loud = !loud; keep("sound", loud ? "on" : "off"); snd.wake(); showSound(); }; showSound();

/* ---- a run */
function fresh(who) { c = deal(seedOf()); s = newRun(c, 0); m = memory(); bot = who ? player(who, c, seedOf()) : null; left = 0; frozen = punch = shake = 0; tips = new Set(); said = 0; finger = null; }
function start(who) { snd.wake(); fresh(who); mode = "ready"; wait = 1.1; $("menu").hidden = $("end").hidden = true; $("hud").hidden = false; $("watch").hidden = !who; say("Ready", "", 900); snd.play({ what: "ready" }); if (!who) plays++; }
function say(text, tone = "", ms = 700) { const el = $("say"); el.textContent = text; el.className = tone; void el.offsetWidth; el.classList.add("pop"); said = performance.now() + ms; }
function tip(id, text) { if (tips.has(id) || plays > 3) return; tips.add(id); const el = $("tip"); el.textContent = text; el.hidden = false; clearTimeout(tip.t); tip.t = setTimeout(() => (el.hidden = true), 3200); }
const buzz = (p) => { try { if (loud) navigator.vibrate?.(p); } catch { /* not allowed here */ } };
function heard(e) {
  snd.play(e);
  if (e.what === "late") { say(e.kick > 1.2 ? "Last stride" : "Late leap", "gold"); punch = Math.max(punch, 0.018 + e.kick * 0.016); buzz(14); }
  if (e.what === "full") { say("Charged", "blue"); punch = Math.max(punch, 0.025); buzz([12, 30, 12]); }
  if (e.what === "dash") { punch = 0.05; buzz(20); }
  if (e.what === "smash") { say("Smash", "ice", 1100); punch = 0.12; shake = 1; frozen = 0.085; buzz([45, 25, 30]); }
  if (e.what === "under") { say("Clean slide", "white"); punch = Math.max(punch, 0.03); buzz(10); }
  if (e.what === "hit") { say(e.kind === "bar" ? "Slide under those" : "Stumble", "red", 900); shake = 1.2; frozen = 0.06; buzz(70); }
  if (e.what === "home" || e.what === "time") finish();
}
function finish() {
  snd.quiet(); $("tip").hidden = true; said = 1; const home = s.done !== null, far = Math.min(100, Math.floor((100 * s.z) / c.length)), walls = c.spans.filter((q) => q.kind === "block").length; mode = "over"; $("watch").hidden = true;
  let best = null; if (!bot) { const old = keep("best"); if (home && (!old || s.done < +old)) { keep("best", s.done.toFixed(2)); best = old ? "Your best yet" : null; } else if (old) best = `Your best is ${(+old).toFixed(1)} s`; }
  $("big").textContent = home ? `Home in ${s.done.toFixed(1)} s` : `${far}% of the way`; $("small").textContent = home ? `${(RULES.clock - s.done).toFixed(1)} seconds to spare${best ? ". " + best : ""}` : `${Math.round(s.z).toLocaleString("en-GB")} of ${c.length.toLocaleString("en-GB")} metres when time ran out`;
  $("rows").replaceChildren(...[["Late leaps", s.lates], ["Walls smashed", `${s.smashes} of ${walls}`], ["Charges spent on nothing", Math.max(0, s.dashes - s.smashes)], ["Slides", s.slides], ["Stumbles", s.hits], ["Top speed", `${Math.round(s.top)} m/s`]].map(([a, b]) => { const r = document.createElement("div"), x = document.createElement("dt"), y = document.createElement("dd"); x.textContent = a; y.textContent = b; r.append(x, y); return r; }));
  setTimeout(() => { $("end").hidden = false; }, home ? 700 : 500);
}

/* ---- presses: the newest finger counts */
const laneOf = (e) => { const b = box.getBoundingClientRect(); return [((e.clientX - b.left) / b.width) * W, ((e.clientY - b.top) / b.height) * S.way.H]; };
box.addEventListener("pointerdown", (e) => { if (e.target.closest("button")) return; e.preventDefault(); if (mode !== "run" || bot) return; const [x, y] = laneOf(e); finger = e.pointerId; m.taps.push({ t: s.t, x, y }); press(s, laneAt(S.way, S.L, x, y)); }, { passive: false });
for (const n of ["pointerup", "pointercancel"]) addEventListener(n, (e) => { if (e.pointerId === finger) { finger = null; if (s) release(s); } });
for (const n of ["touchstart", "touchmove", "contextmenu"]) box.addEventListener(n, (e) => { if (!e.target.closest("button")) e.preventDefault(); }, { passive: false });
const KEYS = { z: 0, a: 1, q: 2, e: 3, d: 4, c: 5 }; addEventListener("keydown", (e) => { if (e.repeat || mode !== "run" || bot) return; if (e.key === " ") { e.preventDefault(); press(s, s.leap ? s.leap.to : s.lane); } else if (e.key.toLowerCase() in KEYS) press(s, KEYS[e.key.toLowerCase()]); }); addEventListener("keyup", () => s && !bot && release(s));
$("go").onclick = $("again").onclick = () => start(null); $("show").onclick = $("show2").onclick = () => start("master"); $("stop").onclick = () => { snd.quiet(); start(null); }; $("resume").onclick = () => { snd.wake(); $("pause").hidden = true; mode = "ready"; wait = 0.8; say("Ready", "", 700); };
document.addEventListener("visibilitychange", () => { if (document.hidden) { snd.quiet(); if (mode === "run" || mode === "ready") { mode = "paused"; $("pause").hidden = false; } } });

/* ---- the picture */
const hud = { t: "", v: "", x: "" };
function tick() { if (bot) bot(s); step(s); for (const e of follow(m, s, c, S)) if (mode !== "menu") heard(e); if (mode === "run") coach(); }
function coach() { const p = c.parts.find((q) => s.z < q.z1 && s.z > q.z0 - 55), k = p?.kind; if (bot) return; if (s.z > 12) tip("late", "Leave on the gold strip for a kick of speed"); if (k === "low") tip("low", "Yellow bar: hold your own surface to slide under"); if (k === "vault") tip("vault", "Crystal fills your ring. Full, your next leap breaks a blue wall"); }
function show(q) { const f = Object.assign(Object.create(s), { t: s.t + q / 60, z: s.z + (s.hold > 0 ? 3.2 : s.v) * (q / 60) * (s.over ? 0 : 1) }); S.draw(c, f, m); if (mode === "menu") return; const t = String(Math.max(0, Math.ceil(RULES.clock - s.t))), v = String(Math.round(s.v)), x = Math.min(100, (100 * s.z) / c.length).toFixed(1); if (t !== hud.t) { $("clock").textContent = hud.t = t; $("ring").style.strokeDashoffset = String(100 - (100 * (RULES.clock - s.t)) / RULES.clock); } if (v !== hud.v) $("speed").textContent = hud.v = v; if (x !== hud.x) { hud.x = x; $("dot").style.left = x + "%"; $("done").style.width = x + "%"; } }
function frame(now) {
  requestAnimationFrame(frame); const dt = Math.min(0.05, (now - last) / 1000 || 0), raw = now - last; last = now; if (!S || mode === "paused") return;
  if (mode === "ready" && (wait -= dt) <= 0) { mode = "run"; say("Go", "gold", 500); snd.play({ what: "go" }); }
  if (mode === "menu" && s.over) fresh("master");
  if (mode === "run" || mode === "menu") { if (frozen > 0) frozen -= dt; else { left += dt * 60; while (left >= 1 && !s.over) { left--; tick(); if (frozen > 0) { left = 0; break; } } } } else left = 0;
  show(Math.min(left, 1)); if (mode === "run") snd.run(s, m.ice, m.beat);
  punch *= Math.pow(0.002, dt); shake *= Math.pow(0.004, dt); $("cave").style.transform = punch > 0.002 || shake > 0.02 ? `translate(${Math.sin(now * 0.09) * 9 * shake}px,${Math.cos(now * 0.077) * 9 * shake}px) scale(${1 + punch})` : "";
  if (said && now > said) { said = 0; $("say").className = ""; $("say").textContent = ""; }
  if (raw < 200) slow.push(raw); if (slow.length >= 45) { const a = slow.sort((x, y) => x - y)[30]; slow = []; if (a > 21 && fineness < LEVELS.length - 1) { fineness++; S.fine(LEVELS[fineness]); } } // a slow phone paints the cave a little coarser
}
let built = 0; async function build() {
  const b = box.getBoundingClientRect(), H = Math.round((b.height / b.width) * W), dpr = Math.min(2, (devicePixelRatio || 1) * (b.width / W)), me = ++built; fineness ??= 0;
  const N = await stage("art/", H, dpr, LEVELS[fineness]); if (me !== built) return; S = N; $("cave").replaceChildren(S.cave, S.over); if (!s) fresh("master"); }
let wasW = 0, wasH = 0, later; addEventListener("resize", () => { clearTimeout(later); later = setTimeout(() => { const b = box.getBoundingClientRect(); if (Math.abs(b.width - wasW) > 4 || Math.abs(b.height - wasH) > 30) { wasW = b.width; wasH = b.height; build(); } }, 250); });
void sized; { const b = box.getBoundingClientRect(); wasW = b.width; wasH = b.height; }
build().then(() => { $("go").disabled = false; $("go").textContent = "Play"; requestAnimationFrame(frame); }).catch((e) => { $("go").textContent = "This phone could not open it"; $("why").textContent = String(e.message ?? e); });
window.proto = { get s() { return s; }, get c() { return c; }, get mode() { return mode; }, get S() { return S; }, get fine() { return LEVELS[fineness]; }, set(cave, who, seed) { fresh(null); c = deal(cave); s = newRun(c, 0); m = memory(); bot = who ? player(who, c, seed) : null; mode = "hold"; $("menu").hidden = $("end").hidden = true; $("hud").hidden = false; }, quick(n) { for (let i = 0; i < n && !s.over; i++) { if (bot) bot(s); step(s); follow(m, s, c, S); } }, show }; // for looking at a set moment from outside
