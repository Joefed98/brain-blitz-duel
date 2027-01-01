/* The prototype's sound: the game's own recordings for the big moments, and a synthesised pulse for the beat (it has to change pace). */
(function () {
"use strict";
const FILES = ["bank", "clutch", "wipe", "surge", "light", "fizzle", "finish-win", "finish-loss"];
const STEPS = [0, 3, 5, 7, 10, 12];
const raw = {};
const buffers = {};
// The recordings are the app's own (public/sounds), so the page is served from the repo's root.
for (const f of FILES) raw[f] = fetch(`../../../public/sounds/chargebank.${f.replace("-", ".")}.mp3`).then((r) => (r.ok ? r.arrayBuffer() : null)).catch(() => null);

let ctx = null;
let out = null;
let hiss = null;
let on = true;
let riser = null;
let next = null;

function wake() {
  try {
    // An iPhone on silent mutes web sound unless the page asks to be a player.
    if (navigator.audioSession) navigator.audioSession.type = "playback";
  } catch { /* older phones */ }
  if (!ctx) {
    const Ctor = window.AudioContext || window.webkitAudioContext;
    if (!Ctor) return;
    ctx = new Ctor({ latencyHint: "interactive" });
    const press = ctx.createDynamicsCompressor();
    press.threshold.value = -14;
    press.ratio.value = 4;
    press.attack.value = 0.002;
    press.release.value = 0.12;
    out = ctx.createGain();
    out.gain.value = on ? 0.9 : 0;
    out.connect(press).connect(ctx.destination);
    hiss = ctx.createBuffer(1, ctx.sampleRate * 0.2, ctx.sampleRate);
    const d = hiss.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    for (const f of FILES) raw[f].then((b) => b && ctx.decodeAudioData(b, (x) => { buffers[f] = x; }, () => {}));
  }
  if (ctx.state !== "running") ctx.resume().catch(() => {});
}
/** What the speaker adds, so a pulse is sent early enough to be heard on its beat. */
const lag = () => Math.min(0.25, (ctx.outputLatency || ctx.baseLatency || 0));
const ready = () => ctx && on && ctx.state === "running";

function tone(at, { from, to = from, dur, gain, type = "sine", attack = 0.002 }, bus = out) {
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = type;
  o.frequency.setValueAtTime(from, at);
  if (to !== from) o.frequency.exponentialRampToValueAtTime(to, at + dur);
  g.gain.setValueAtTime(0.0001, at);
  g.gain.exponentialRampToValueAtTime(gain, at + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
  o.connect(g).connect(bus);
  o.start(at);
  o.stop(at + dur + 0.02);
}
function tick(at, gain, freq, dur, bus = out) {
  const s = ctx.createBufferSource();
  const f = ctx.createBiquadFilter();
  const g = ctx.createGain();
  s.buffer = hiss;
  f.type = "bandpass";
  f.frequency.value = freq;
  f.Q.value = 1.2;
  g.gain.setValueAtTime(gain, at);
  g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
  s.connect(f).connect(g).connect(bus);
  s.start(at);
  s.stop(at + dur + 0.02);
}
function sample(name, gain = 1, rate = 1) {
  if (!ready() || !buffers[name]) return;
  const s = ctx.createBufferSource();
  const g = ctx.createGain();
  s.buffer = buffers[name];
  s.playbackRate.value = rate;
  g.gain.value = gain;
  s.connect(g).connect(out);
  s.start();
}
const note = (mult) => 220 * 2 ** (STEPS[mult - 1] / 12);

window.SND = {
  wake,
  set(v) { on = v; if (out) out.gain.value = v ? 0.9 : 0; if (!v) this.hush(); },
  /** The pulse itself, `ms` from now: a low knock with a body a phone speaker can carry, its note rising with the multiplier. */
  pulse(ms, mult) {
    if (!ready()) return false;
    if (ms / 1000 > 0.12 + lag()) return false;
    const at = Math.max(ctx.currentTime + 0.001, ctx.currentTime + ms / 1000 - lag());
    const bus = ctx.createGain();
    bus.connect(out);
    tone(at, { from: 190, to: 62, dur: 0.13, gain: 0.75 }, bus);
    tone(at, { from: note(mult), dur: 0.09, gain: 0.22, type: "triangle" }, bus);
    tick(at, 0.2, 1900, 0.022, bus);
    next = { bus, at };
    return true;
  },
  /** A pulse that will not come after all. */
  drop() { if (next && ctx && next.at > ctx.currentTime + 0.004) next.bus.gain.value = 0; next = null; },
  hit(mult, dead, up) {
    if (!ready()) return;
    const t = ctx.currentTime;
    const f = note(mult) * 2;
    tone(t, { from: f, dur: dead ? 0.16 : 0.1, gain: dead ? 0.32 : 0.2, type: "triangle" });
    if (dead) tone(t, { from: f * 1.5, dur: 0.2, gain: 0.14 });
    if (up) tone(t + 0.05, { from: f * 2, dur: 0.22, gain: 0.16 });
    tick(t, 0.16, 4200, 0.02);
  },
  miss() {
    if (!ready()) return;
    const t = ctx.currentTime;
    tone(t, { from: 170, to: 84, dur: 0.17, gain: 0.3, type: "sawtooth" });
    tick(t, 0.12, 500, 0.08);
  },
  light(i, real) { sample("light", 0.75, real ? 1 + i * 0.13 : 1.2 - i * 0.15); },
  /** The surge running in: a climb that reaches its top note as the bolts meet. */
  launch(ms) {
    if (!ready()) return;
    this.hush();
    const t = ctx.currentTime;
    const end = Math.max(t + 0.05, t + ms / 1000 - lag());
    const g = ctx.createGain();
    const f = ctx.createBiquadFilter();
    f.type = "lowpass";
    f.frequency.setValueAtTime(600, t);
    f.frequency.exponentialRampToValueAtTime(5200, end);
    g.gain.setValueAtTime(0.03, t);
    g.gain.exponentialRampToValueAtTime(0.26, end);
    g.gain.setTargetAtTime(0.0001, end, 0.02);
    f.connect(g).connect(out);
    const list = [1, 1.5].map((k) => {
      const o = ctx.createOscillator();
      o.type = "sawtooth";
      o.frequency.setValueAtTime(110 * k, t);
      o.frequency.exponentialRampToValueAtTime(880 * k, end);
      o.connect(f);
      o.start(t);
      o.stop(end + 0.2);
      return o;
    });
    riser = { g, list };
  },
  hush() { if (riser && ctx) { riser.g.gain.cancelScheduledValues(ctx.currentTime); riser.g.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.012); } riser = null; },
  fizzle() { sample("fizzle", 0.6); },
  bank(late) { this.hush(); sample(late ? "clutch" : "bank", 0.95); },
  catch() {
    this.hush();
    sample("clutch", 1);
    sample("surge", 0.7);
    if (!ready()) return;
    const t = ctx.currentTime;
    tone(t, { from: 240, to: 48, dur: 0.42, gain: 0.9 });
    [0, 7, 12, 16, 19].forEach((n, i) => tone(t + 0.03 * i, { from: 440 * 2 ** (n / 12), dur: 0.6, gain: 0.17, type: "triangle" }));
  },
  wipe(held) { this.hush(); sample(held ? "wipe" : "surge", held ? 1 : 0.5); },
  second() { if (ready()) tone(ctx.currentTime, { from: 990, dur: 0.05, gain: 0.12, type: "square" }); },
  finish(win) { this.hush(); sample(win ? "finish-win" : "finish-loss", 0.9); },
};
})();
