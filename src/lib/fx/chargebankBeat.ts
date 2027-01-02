/**
 * Charge & Bank's beat, as sound (bankRev 4, 1 Jan 2027; docs/sound-cues/chargebank.md "The beat"). It changes pace with every
 * step of the multiplier, so it is made rather than recorded: a low knock on each beat with a note a phone speaker can
 * carry, the answer to a tap a clear note over it, and the climb that peaks as the bolts meet. All of it plays on the
 * effects channel's own clock (effectsClock), and a sound for a moment to come is sent early by what the speaker adds, so it is
 * heard as the ring meets its mark. Each call is silent while sound is off. The recordings are gameSounds.ts's own.
 */
import { effectsClock } from "@/lib/sound";

/** The multiplier's notes, in semitones over an A. */
const STEPS = [0, 3, 5, 7, 10, 12];
const noteOf = (mult: number): number => 220 * 2 ** (STEPS[Math.max(0, Math.min(STEPS.length, mult) - 1)]! / 12);
/** Everything here sits under the recordings, and two voices at once stay under the top. */
const LEVEL = 0.72;
/** How early the next beat's knock is put on the clock (seconds), over what the speaker adds. */
const SOON = 0.12;

type Clock = NonNullable<ReturnType<typeof effectsClock>>;
interface Tone {
  from: number;
  to?: number;
  dur: number;
  gain: number;
  type?: OscillatorType;
}

function tone(c: Clock, at: number, v: Tone, bus: AudioNode = c.out): void {
  const o = c.ctx.createOscillator();
  const g = c.ctx.createGain();
  o.type = v.type ?? "sine";
  o.frequency.setValueAtTime(v.from, at);
  if (v.to) o.frequency.exponentialRampToValueAtTime(v.to, at + v.dur);
  g.gain.setValueAtTime(0.0001, at);
  g.gain.exponentialRampToValueAtTime(v.gain * LEVEL, at + 0.002);
  g.gain.exponentialRampToValueAtTime(0.0001, at + v.dur);
  o.connect(g).connect(bus);
  o.start(at);
  o.stop(at + v.dur + 0.02);
}

/** A short hiss, the edge a small speaker needs to place a beat: the same noise every time. */
let hiss: { ctx: AudioContext; buffer: AudioBuffer } | null = null;
function tick(c: Clock, at: number, gain: number, freq: number, dur: number, bus: AudioNode = c.out): void {
  if (hiss?.ctx !== c.ctx) {
    const buffer = c.ctx.createBuffer(1, Math.ceil(c.ctx.sampleRate * 0.1), c.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let x = 1;
    for (let i = 0; i < data.length; i++) {
      x = (Math.imul(x, 1103515245) + 12345) | 0;
      data[i] = (x >> 16) / 32768;
    }
    hiss = { ctx: c.ctx, buffer };
  }
  const s = c.ctx.createBufferSource();
  const f = c.ctx.createBiquadFilter();
  const g = c.ctx.createGain();
  s.buffer = hiss.buffer;
  f.type = "bandpass";
  f.frequency.value = freq;
  f.Q.value = 1.2;
  g.gain.setValueAtTime(gain * LEVEL, at);
  g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
  s.connect(f).connect(g).connect(bus);
  s.start(at);
  s.stop(at + dur + 0.02);
}

/** Plays `make` if sound is on; an audio graph that refuses never stops a game. */
function voice(make: (c: Clock) => void): boolean {
  const c = effectsClock();
  if (!c) return false;
  try {
    make(c);
    return true;
  } catch {
    return false;
  }
}

let next: { c: Clock; bus: GainNode; at: number } | null = null;
let climb: { c: Clock; gain: GainNode } | null = null;

/** The beat that falls `ms` from now. False while it is still too far off to send (ask again next frame). */
export function beatPulse(ms: number, mult: number): boolean {
  let sent = false;
  voice((c) => {
    if (ms / 1000 > SOON + c.lag) return;
    const now = c.ctx.currentTime;
    const at = Math.max(now + 0.001, now + ms / 1000 - c.lag);
    const bus = c.ctx.createGain();
    bus.connect(c.out);
    tone(c, at, { from: 190, to: 62, dur: 0.13, gain: 0.75 }, bus);
    tone(c, at, { from: noteOf(mult), dur: 0.09, gain: 0.22, type: "triangle" }, bus);
    tick(c, at, 0.2, 1900, 0.022, bus);
    next = { c, bus, at };
    sent = true;
  });
  return sent;
}
/** The beat last sent will not fall after all. */
export function beatDrop(): void {
  if (next && next.at > next.c.ctx.currentTime + 0.004) next.bus.gain.value = 0;
  next = null;
}

/** A tap on the beat: the multiplier's note, fuller when it is perfect, with its octave as the multiplier climbs. */
export function beatHit(mult: number, perfect: boolean, up: boolean): void {
  voice((c) => {
    const t = c.ctx.currentTime;
    const f = noteOf(mult) * 2;
    tone(c, t, { from: f, dur: perfect ? 0.16 : 0.1, gain: perfect ? 0.32 : 0.2, type: "triangle" });
    if (perfect) tone(c, t, { from: f * 1.5, dur: 0.2, gain: 0.14 });
    if (up) tone(c, t + 0.05, { from: f * 2, dur: 0.22, gain: 0.16 });
    tick(c, t, 0.16, 4200, 0.02);
  });
}
export function beatMiss(): void {
  voice((c) => {
    const t = c.ctx.currentTime;
    tone(c, t, { from: 170, to: 84, dur: 0.17, gain: 0.3, type: "sawtooth" });
    tick(c, t, 0.12, 500, 0.08);
  });
}

/** The bolts running in: a climb that reaches its top as they meet, `ms` from now. */
export function surgeClimb(ms: number): void {
  surgeHush();
  voice((c) => {
    const t = c.ctx.currentTime;
    const end = Math.max(t + 0.05, t + ms / 1000 - c.lag);
    const gain = c.ctx.createGain();
    const f = c.ctx.createBiquadFilter();
    f.type = "lowpass";
    f.frequency.setValueAtTime(600, t);
    f.frequency.exponentialRampToValueAtTime(5200, end);
    gain.gain.setValueAtTime(0.03 * LEVEL, t);
    gain.gain.exponentialRampToValueAtTime(0.26 * LEVEL, end);
    gain.gain.setTargetAtTime(0.0001, end, 0.02);
    f.connect(gain).connect(c.out);
    for (const k of [1, 1.5]) {
      const o = c.ctx.createOscillator();
      o.type = "sawtooth";
      o.frequency.setValueAtTime(110 * k, t);
      o.frequency.exponentialRampToValueAtTime(880 * k, end);
      o.connect(f);
      o.start(t);
      o.stop(end + 0.2);
    }
    climb = { c, gain };
  });
}
export function surgeHush(): void {
  if (climb) {
    try {
      const t = climb.c.ctx.currentTime;
      climb.gain.gain.cancelScheduledValues(t);
      climb.gain.gain.setTargetAtTime(0.0001, t, 0.012);
    } catch {
      /* closed */
    }
  }
  climb = null;
}

/** The catch, under its two recordings: a drop you feel, and a chord thrown up off it. */
export function catchBoom(): void {
  voice((c) => {
    const t = c.ctx.currentTime;
    tone(c, t, { from: 240, to: 48, dur: 0.42, gain: 0.85 });
    [0, 7, 12, 16, 19].forEach((n, i) => tone(c, t + 0.03 * i, { from: 440 * 2 ** (n / 12), dur: 0.6, gain: 0.15, type: "triangle" }));
  });
}
