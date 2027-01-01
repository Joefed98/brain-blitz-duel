/**
 * The page a thumb plays: the signed stadium, the live game, the finger. The picture is the clips' own (prototype/scene.ts); the rules are
 * rules.ts; a line is read by hand.ts, exactly as the made-up players' lines are.
 */
import { Picture, ballScale, cam, ppm, px } from "../prototype/scene";
import type { CameraMatrices } from "@/lib/three/projection";
import { dealPlay, rng, type Kind } from "./deals";
import { Drawn, Eye, poseOf } from "./eye";
import { GRAB, H, W, glass, read, type Line, type Pt2 } from "./hand";
import { LEVELS, after, deal, step, type Spec, type World } from "./rules";
import { score, roundOf, type Mark } from "./round";
import { DT, endOf, strike, type Kick, type Pt } from "./strike";

const $ = <T extends HTMLElement>(q: string): T => document.querySelector<T>(q)!;
const clamp = (v: number, a = 0, b = 1): number => Math.max(a, Math.min(b, v)), hyp = Math.hypot, INK = "rgba(4,10,24,0.72)";
const gl = $<HTMLCanvasElement>("#gl"), ov = $<HTMLCanvasElement>("#ov"), g = ov.getContext("2d")!, stage = $("#stage");
let pic: Picture, scale = 1, ratio = 1, top = 0;

/* ---------------------------------------------------------------- the round */
interface Round { level: string; seed: number; specs: Spec[]; n: number; left: number; marks: Mark[]; total: number; only: string }
let R0: Round | null = null, w: World, eye: Eye, drawn: Drawn, tail = 0, fade = 0, paused = true, sec = 0, flash = 0;
let hits: { t: number; x: number; y: number; z: number; col: string; big: number }[] = [];
let note = "", noteT = 0, seen = false;
const WHY: Record<string, string> = { "cut out": "Cut out", tackled: "Tackled: too long on the ball", offside: "Offside: he went too soon for the pass", saved: "Saved", blocked: "Blocked", wide: "Wide", frame: "Off the frame", keeper: "The keeper came for it", out: "Out of play" };

function startPlay(): void {
  const r = R0!; w = deal(r.specs[r.n]!, LEVELS[r.level]!); eye = new Eye(w); drawn = new Drawn(); tail = 0; fade = 1; hits = []; shown = null; pen = null; held = null;
}
function begin(level: string, only: string, seed = (Math.random() * 1e9) | 0): void {
  R0 = { level, seed, specs: roundOf(level, seed, only as Kind | "all"), n: 0, left: 75, marks: [], total: 0, only }; paused = false; startPlay(); document.body.dataset["s"] = "play"; lamps(); acc = 0; last = 0;
}
function finishPlay(): void {
  const r = R0!; r.n++;
  if (r.n >= r.specs.length || r.left <= 0) { paused = true; ending(); return; }
  startPlay();
}
const lost: string[] = []; const trace: { touch: number; line: Kick; from: Pt | { x: number; y: number; z: number }; early: boolean }[] = [];

/* ---------------------------------------------------------------- one tick */
function tick(): void {
  const r = R0!; sec += DT;
  const down = pen !== null || seen || w.queued !== null;
  if (!w.over && r.left > 0) { r.left = Math.max(0, r.left - DT); }
  const was = w.over, touch = w.touch, beat = w.beaten;
  step(w); if (w.over) after(w);
  eye.tick(w, down);
  if (w.touch !== touch) { if (held) { held.gone = 0; } if (pen) lost.push("touch changed"); pen = null; thud(w.kick!.type === "shot" ? 1 : 0.55); }
  if (w.beaten > beat) { flash = 1; }
  if (held && held.gone >= 0 && ++held.gone > 14) held = null;
  if (w.over && !was) {
    if (pen) lost.push(`play over: ${w.over}`); pen = null; if (held && held.gone < 0) held = null; const m = score(w, r.marks, r.specs[r.n]!); r.marks.push(m); r.total += m.pts; lamps();
    const b = w.ball; hits.push({ t: w.t, x: b.x, y: Math.max(b.y, 0.15), z: b.z, col: w.over === "goal" ? (m.corner ? "#FFD34A" : "#FFFFFF") : w.over === "saved" || w.over === "frame" ? "#8FE3FF" : "#FF5A4F", big: w.over === "goal" ? 1.1 : 0.8 });
    note = w.over === "goal" ? m.words : WHY[w.over] ?? ""; noteT = 1; tail = w.over === "goal" ? 2.3 : 1.5; if (w.over === "goal") roar(); else groan();
  }
  if (!w.over && r.left <= 0 && !w.shot && !w.path) { w.over = "time"; w.overT = w.t; r.marks.push({ over: "time", pts: 0, corner: false, first: false, touches: w.touch, words: "", beaten: w.beaten }); tail = 1; note = "Time"; noteT = 1; lamps(); }
  if (w.over && (w.t - w.overT) * DT > tail) finishPlay();
  fade = Math.max(0, fade - 0.09); flash = Math.max(0, flash - 0.05); noteT = w.over ? 1 : Math.max(0, noteT - 0.05);
}

/* ---------------------------------------------------------------- the finger */
interface Held { kick: Kick; path: Pt[]; end: number; gone: number; tone: number; power: number }
let pen: { id: number; pts: Pt2[]; c: CameraMatrices; from: { x: number; y: number; z: number }; early: boolean; line: Line | null } | null = null, held: Held | null = null, shown: Held | null = null;
const at = (e: PointerEvent): Pt2 => { const b = ov.getBoundingClientRect(); return { x: (e.clientX - b.left) / scale, y: (e.clientY - b.top) / scale, at: e.timeStamp }; };
/** Where the next line starts: the ball at his feet, or the gold ring where it will be met. */
const origin = (): { x: number; y: number; z: number } | null => w.over || w.shot || w.queued ? null : w.holder >= 0 ? { ...w.ball } : w.recv >= 0 && w.meet && w.path ? { x: w.meet.x, y: w.meet.y, z: w.meet.z } : null;
const toneOf = (k: Kick, path: Pt[]): number => { if (k.type !== "shot") return 1; const p = path.find((q) => q.z <= 0); if (!p || Math.abs(p.x) > 3.6 || p.y > 2.38) return -1; return hyp(Math.abs(p.x) - 2.96, p.y - 1.74) < 0.6 ? 2 : 1; };
const make = (k: Kick, from: { x: number; y: number; z: number }): Held => { const path = strike(from.x, from.y, from.z, k); let end = endOf(path, k); if (k.type === "shot") { const c = path.findIndex((p) => p.z <= 0); if (c > 0) end = c; } return { kick: k, path: k.type === "shot" ? path.slice(0, end + 1) : path.slice(0, end + 56), end, gone: -1, tone: toneOf(k, path), power: k.power }; };
ov.addEventListener("pointerdown", (e) => {
  wake(); if (paused || pen || !R0) return; const o = origin(); if (!o) return;
  const c = glass(eye.seat), b = px(c, o.x, o.y, o.z), p = at(e); if (hyp(p.x - b.x, p.y - b.y) > GRAB) return;
  ov.setPointerCapture(e.pointerId); pen = { id: e.pointerId, pts: [p], c, from: o, early: w.holder < 0, line: null }; e.preventDefault();
});
ov.addEventListener("pointermove", (e) => {
  if (!pen || e.pointerId !== pen.id) return; const all = e.getCoalescedEvents?.() ?? []; for (const q of all.length ? all : [e]) { const p = at(q), l = pen.pts[pen.pts.length - 1]!; if (hyp(p.x - l.x, p.y - l.y) >= 1) pen.pts.push(p); }
});
const lift = (e: PointerEvent): void => {
  if (!pen || e.pointerId !== pen.id) return; const p = pen; pen = null; if (e.type === "pointercancel") return void lost.push("cancelled");
  if (w.over || w.shot) return void lost.push(`play over: ${w.over}`); p.pts.push(at(e)); const line = read(p.c, p.from, p.pts); if (!line) return void lost.push("too short to read");
  // The ball came while he was drawing: the line is the same, from the ball itself.
  const o = origin(); if (!o) return void lost.push("nobody on it"); const k = line.kick; if (o.y > 1.25) k.head = true; w.queued = k; held = make(k, o); trace.push({ touch: w.touch, line: k, from: o, early: p.early });
};
ov.addEventListener("pointerup", lift); ov.addEventListener("pointercancel", lift);
for (const t of ["touchstart", "touchmove", "gesturestart"]) ov.addEventListener(t, (e) => e.preventDefault(), { passive: false });

/* ---------------------------------------------------------------- the picture over the pitch */
type P = { x: number; y: number };
function paintLine(c: CameraMatrices, s: Held, live: boolean): void {
  const alpha = s.gone >= 0 ? 1 - s.gone / 14 : live ? 1 : 0.9, n = s.end, col = s.tone === 2 ? "#FFD34A" : s.tone < 0 ? "#FF5A4F" : "#FFFFFF", last = s.path.length - 1, t = w.t;
  const A = s.path.map((q) => ({ ...px(c, q.x, q.y, q.z), m: ppm(c, q.x, q.y, q.z) })), wide = (i: number): number => clamp(0.085 * A[i]!.m, 3.2, 9), seg = (a: P, b: P): void => { g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(b.x, b.y); g.stroke(); };
  g.lineCap = "round"; g.lineJoin = "round";
  if (s.kick.type !== "pass") { const low = s.path.map((q) => px(c, q.x, 0.01, q.z)); g.strokeStyle = "#03130B"; g.globalAlpha = 0.3 * alpha; for (let i = 2; i <= last; i += 2) { g.lineWidth = wide(i) * 0.9; seg(low[i - 2]!, low[i]!); } }
  for (const ink of [true, false]) for (let i = 1; i <= last; i++) {
    const past = i > n, bead = (((i - t) % 9) + 9) % 9 < 4; if (past && (ink || Math.floor(i / 5) % 2)) continue;
    g.strokeStyle = ink ? INK : col; g.globalAlpha = alpha * (past ? 0.5 * (1 - (i - n) / Math.max(1, last - n)) : ink ? 1 : bead ? 1 : 0.45); g.lineWidth = past ? wide(i) * 0.55 : wide(i) + (ink ? 3 : 0); seg(A[i - 1]!, A[i]!);
  }
  const e = A[n]!, r = s.kick.type === "shot" ? 13 : 11; g.globalAlpha = alpha;
  for (const [l, k] of [[6, INK], [2.6, col]] as const) { g.lineWidth = l; g.strokeStyle = k; g.beginPath(); g.arc(e.x, e.y, r, 0, 7); g.stroke(); }
  g.lineWidth = 7; g.strokeStyle = INK; g.beginPath(); g.arc(e.x, e.y, r + 10, Math.PI * 0.75, Math.PI * 2.25); g.stroke();
  g.lineWidth = 4; g.strokeStyle = "#5CD6FF"; g.beginPath(); g.arc(e.x, e.y, r + 10, Math.PI * 0.75, Math.PI * (0.75 + 1.5 * clamp(s.power, 0.05, 1))); g.stroke(); g.globalAlpha = 1; g.lineCap = "butt";
}
function burst(c: CameraMatrices, h: (typeof hits)[0]): void {
  const since = w.t - h.t; if (since < 0 || since >= 26) return; const q = px(c, h.x, h.y, Math.max(0, h.z)), m = Math.max(30, ppm(c, h.x, h.y, Math.max(0, h.z))), u = since / 26; g.lineCap = "round"; g.fillStyle = g.strokeStyle = h.col;
  g.globalAlpha = 0.6 * (1 - u) ** 2; g.beginPath(); g.arc(q.x, q.y, m * h.big * 0.42 * (1 - 0.5 * u), 0, 7); g.fill(); g.globalAlpha = (1 - u) ** 1.5; g.lineWidth = 1 + 5 * (1 - u); g.beginPath(); g.arc(q.x, q.y, m * h.big * (0.2 + 0.85 * Math.sqrt(u)), 0, 7); g.stroke();
  for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2, r = m * h.big * (0.35 + 0.9 * Math.sqrt(u)); g.lineWidth = 2.6 * (1 - u) + 0.6; g.beginPath(); g.moveTo(q.x + Math.cos(a) * r, q.y + Math.sin(a) * r); g.lineTo(q.x + Math.cos(a) * r * 1.22, q.y + Math.sin(a) * r * 1.22); g.stroke(); } g.globalAlpha = 1; g.lineCap = "butt";
}
/** One of ours the picture cannot hold: his number at the edge he is beyond. */
function edges(c: CameraMatrices): void {
  if (w.over || w.shot || w.spec.free) return; const used: number[] = [];
  for (const [i, m] of w.men.entries()) {
    if (m.team !== 0 || i === w.holder || i === w.recv || m.z > w.ball.z + 2) continue; const q = px(c, m.x, 0.9, m.z); if (q.x > -8 && q.x < W + 8) continue;
    const l = q.x < 0, x = l ? 21 : W - 21, u = l ? 1 : -1, d = l ? -1 : 1; let y = clamp(q.y, 130, H - 80); while (used.some((v) => Math.sign(v) === u && Math.abs(Math.abs(v) - y) < 32)) y -= 33; used.push(u * y);
    g.fillStyle = "#14255f"; g.strokeStyle = "#d8efff"; g.lineWidth = 2; g.beginPath(); g.arc(x, y, 13, 0, 7); g.fill(); g.stroke(); g.fillStyle = "#d8efff"; g.beginPath(); g.moveTo(x + d * 19, y); g.lineTo(x + d * 14, y - 6); g.lineTo(x + d * 14, y + 6); g.fill();
    g.fillStyle = "#E6C07A"; g.font = "800 13px Archivo"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(m.num, x, y + 1);
  }
}
function paint(): void {
  const s = drawn.make(w, eye.want.mode), c = cam(poseOf(eye.seat, eye.push));
  pic.draw(s, c, ratio, sec);
  g.setTransform(scale * ovRatio, 0, 0, scale * ovRatio, 0, 0); g.clearRect(0, 0, W, H);
  const o = origin(), b = o && !pen ? px(c, o.x, o.y, o.z) : null;
  if (b && w.holder >= 0) { const m = ppm(c, w.ball.x, w.ball.y, w.ball.z), r = ballScale(m) * m + 8 + 2 * Math.sin(w.t / 9); g.lineWidth = 5; g.strokeStyle = INK; g.beginPath(); g.arc(b.x, b.y, r, 0, 7); g.stroke(); g.lineWidth = 2.5; g.strokeStyle = "rgba(255,255,255,.92)"; g.stroke(); }
  if (pen) { const l = read(pen.c, pen.from, pen.pts); shown = l ? make(l.kick, origin() ?? pen.from) : null; if (shown) paintLine(c, shown, true); }
  if (held) paintLine(c, held, false);
  edges(c); for (const h of hits) burst(c, h);
  if (fade > 0) { g.fillStyle = `rgba(3,6,16,${fade})`; g.fillRect(0, 0, W, H); }
  hud();
}
/* ---------------------------------------------------------------- the words round it */
const ring = $("#ring"), pts = $("#pts"), noteEl = $("#note"); let lastPts = -1, lastNote = "";
function hud(): void {
  const r = R0!; const u = r.left / 75; ring.style.strokeDashoffset = String(125.7 * (1 - u)); ring.style.stroke = u > 0.5 ? "#7BD66A" : u > 0.2 ? "#EFC24A" : "#FF6A4F";
  if (r.total !== lastPts) { lastPts = r.total; pts.textContent = String(r.total); }
  const t = w.over ? note : ""; if (t !== lastNote) { lastNote = t; noteEl.textContent = t; noteEl.className = t ? "on" : ""; }
}
function lamps(): void { const r = R0!; $("#lamps").innerHTML = r.specs.map((_, i) => `<i class="${r.marks[i] ? (r.marks[i]!.pts ? (r.marks[i]!.corner ? "gold" : "on") : "off") : i === r.marks.length ? "now" : ""}"></i>`).join(""); }
function ending(): void {
  const r = R0!, goals = r.marks.filter((m) => m.pts).length; document.body.dataset["s"] = "end";
  $("#endscore").textContent = String(r.total); $("#endwords").textContent = `${goals} ${goals === 1 ? "goal" : "goals"} from ${r.marks.length}, ${Math.round(75 - r.left)} seconds`;
  const kind: Record<string, string> = { through: "Through ball", onetwo: "One-two", cross: "Cross", freekick: "Free kick" };
  $("#endlist").innerHTML = r.marks.map((m, i) => `<li><b>${kind[r.specs[i]!.kind]}</b><span>${m.pts ? m.words : WHY[m.over] ?? "Time"}</span><em>${m.pts}</em></li>`).join("");
  $("#code").textContent = `${r.level} ${r.only} ${r.seed}`;
}
/* ---------------------------------------------------------------- sound: a boot, a crowd; made here, no files */
let ac: AudioContext | null = null, crowd: GainNode | null = null, mute = false;
function wake(): void {
  if (ac || mute) { void ac?.resume(); return; }
  try {
    ac = new AudioContext(); const n = ac.createBuffer(1, ac.sampleRate * 3, ac.sampleRate), d = n.getChannelData(0); let a = 0; for (let i = 0; i < d.length; i++) { a = a * 0.985 + (Math.random() * 2 - 1) * 0.12; d[i] = a; }
    const s = ac.createBufferSource(), f = ac.createBiquadFilter(); s.buffer = n; s.loop = true; f.type = "bandpass"; f.frequency.value = 620; f.Q.value = 0.6; crowd = ac.createGain(); crowd.gain.value = 0.05; s.connect(f).connect(crowd).connect(ac.destination); s.start();
  } catch { ac = null; }
}
function swell(v: number, up: number, down: number): void { if (!ac || !crowd || mute) return; const t = ac.currentTime; crowd.gain.cancelScheduledValues(t); crowd.gain.setTargetAtTime(v, t, up); crowd.gain.setTargetAtTime(0.05, t + up * 5, down); }
const roar = (): void => swell(0.6, 0.1, 0.9), groan = (): void => swell(0.16, 0.12, 0.5);
function thud(v: number): void { if (!ac || mute) return; const t = ac.currentTime, o = ac.createOscillator(), a = ac.createGain(); o.frequency.setValueAtTime(170, t); o.frequency.exponentialRampToValueAtTime(55, t + 0.09); a.gain.setValueAtTime(0.5 * v, t); a.gain.exponentialRampToValueAtTime(0.001, t + 0.13); o.connect(a).connect(ac.destination); o.start(t); o.stop(t + 0.15); }

/* ---------------------------------------------------------------- the page */
let ovRatio = 1, acc = 0, last = 0, slow = 0, level = 0; const LOW = [1, 0.8, 0.62, 0.5];
/** A short screen loses empty sky and the grass behind the ball before the picture is made smaller. */
const SKY = 124, GRASS = 4;
function size(): void {
  const vw = innerWidth, vh = innerHeight; scale = Math.min(vw / W, (vh - 52) / (H - SKY - GRASS)); const cw = Math.round(W * scale), ch = Math.round(H * scale);
  const see = Math.min(ch, Math.floor(vh - 52)), cut = ch - see; top = Math.round((cut * SKY) / (SKY + GRASS)); $("#view").style.height = `${see}px`; stage.style.width = `${cw}px`; for (const c of [gl, ov]) { c.style.width = `${cw}px`; c.style.height = `${ch}px`; c.style.top = `${-top}px`; } ovRatio = Math.min(2, devicePixelRatio || 1); ov.width = cw * ovRatio; ov.height = ch * ovRatio; ratio = Math.min(2, devicePixelRatio || 1) * scale * LOW[level]!;
}
function frame(now: number): void {
  requestAnimationFrame(frame); if (!R0) return; const t0 = performance.now();
  if (!paused) { if (last) acc += Math.min(0.1, (now - last) / 1000); last = now; let n = 0; while (acc >= DT && n < 6) { acc -= DT; n++; tick(); if (paused) break; } if (n >= 6) acc = 0; } else last = 0;
  paint();
  // A phone that cannot keep up gets a softer picture, never a slower game.
  const ms = last && now - prev; prev = now; void t0; if (ms && ms < 200 && !paused) { slow += ms > 24 ? 1 : -0.6; slow = Math.max(0, slow); if (slow > 50 && level < 3) { level++; slow = 0; size(); } }
}
let prev = 0;
document.addEventListener("visibilitychange", () => { if (document.hidden && !paused && R0 && document.body.dataset["s"] === "play") pause(true); });
function pause(on: boolean): void { paused = on; document.body.dataset["s"] = on ? "pause" : "play"; last = 0; if (ac) void (on ? ac.suspend() : ac.resume()); }
function choose(): { level: string; only: string } { return { level: $<HTMLInputElement>("input[name=level]:checked").value, only: $<HTMLInputElement>("input[name=only]:checked").value }; }
const save = (): void => { try { localStorage.setItem("topbins", JSON.stringify(choose())); } catch { /* not kept, then */ } };
async function main(): Promise<void> {
  try { const o = JSON.parse(localStorage.getItem("topbins") ?? "{}") as Record<string, string>; for (const k of ["level", "only"]) if (o[k]) { const i = document.querySelector<HTMLInputElement>(`input[name=${k}][value="${o[k]}"]`); if (i) i.checked = true; } } catch { /* first visit */ }
  document.querySelectorAll("input").forEach((i) => i.addEventListener("change", save));
  size(); addEventListener("resize", size); (window as unknown as Record<string, unknown>)["__DUELZ_3D_FULL__"] = /full/.test(location.hash) || undefined;
  try { await document.fonts.load("800 20px Archivo"); pic = await Picture.make(gl); } catch (e) { $("#go").textContent = "This browser cannot draw the stadium"; console.error(e); return; }
  // The stadium stands behind the first screen, a play already dealt.
  R0 = { level: "normal", seed: 1, specs: [dealPlay("through", 4, "normal")], n: 0, left: 75, marks: [], total: 0, only: "all" }; startPlay(); fade = 0; paint(); requestAnimationFrame(frame);
  const go = $<HTMLButtonElement>("#go"); go.disabled = false; go.textContent = "Play";
  const play = (): void => { wake(); const c = choose(); begin(c.level, c.only); };
  go.onclick = play; $("#again").onclick = play; $("#same").onclick = () => { wake(); begin(R0!.level, R0!.only, R0!.seed); }; $("#menu").onclick = $("#menu2").onclick = () => { paused = true; document.body.dataset["s"] = "start"; };
  $("#pause").onclick = () => pause(true); $("#resume").onclick = () => pause(false); $("#sound").onclick = () => { mute = !mute; $("#sound").textContent = mute ? "Sound: off" : "Sound: on"; if (mute) void ac?.suspend(); else { wake(); } };
  /* For the checks that drive it with a real finger. */
  (window as unknown as Record<string, unknown>)["topbins"] = { get w() { return w; }, get eye() { return eye; }, get round() { return R0; }, begin, origin, px: (x: number, y: number, z: number) => { const p = px(cam(poseOf(eye.seat, eye.push)), x, y, z), q = ov.getBoundingClientRect(); return { x: q.left + p.x * scale, y: q.top + p.y * scale }; }, get pen() { return pen; }, get scale() { return scale; }, trace, lost, look: (on: boolean) => { seen = on; }, load: (k: Kind, s: number, level: string) => { R0 = { ...R0!, level, specs: [dealPlay(k, s, level)], n: 0, marks: [] }; startPlay(); fade = 0; }, hold: (on: boolean) => { paused = on; last = 0; }, tick, paint, rng };
}
void main();
