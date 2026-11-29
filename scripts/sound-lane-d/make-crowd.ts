/**
 * Lane D's placeholder crowd sounds (Sound and motion, stage 11, 29 Nov 2026; docs/sound-cues/crowd.md).
 *
 *   public/sounds/crowd.murmur.mp3  a low crowd murmur, an 8 s loop: a dozen "voices" (band-limited noise at speech
 *                                   frequencies, each switching on and off a few times a second) over a soft rumble
 *   public/sounds/crowd.big.mp3     a busier, brighter 8 s loop for finals and rated matches: more voices, a slow
 *                                   swell; played on top of the murmur
 *   public/sounds/crowd.swell.mp3   a 2.2 s cheer: the voices rise together, with a flurry of claps
 *
 * PLACEHOLDERS, kept simple on purpose: a synthesised murmur sounds like soft air with a babble in it, not like people.
 * Joe makes or licenses real ones later and they go into the same slots (docs/sound-cues/joe-sound-list.md). Noise and
 * filters only (no samples, no third-party audio, so the rights are the project's); deterministic. The loops are made
 * seamless: every modulation repeats a whole number of times in the loop and the render's tail is crossfaded onto its
 * head. Mono 44.1 kHz, tagged for gapless playback, levelled by RMS (-20 dBFS) with soft peaks.
 *
 * Run: `bun scripts/sound-lane-d/make-crowd.ts` (needs ffmpeg). Presentation only.
 */
import { execFileSync } from "node:child_process";
import { mkdtempSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const RATE = 44_100;
const tmp = mkdtempSync(join(tmpdir(), "lane-d-crowd-"));

function wav(samples: Float32Array): Buffer {
  const data = Buffer.alloc(samples.length * 2);
  for (let i = 0; i < samples.length; i++) data.writeInt16LE(Math.round(Math.max(-1, Math.min(1, samples[i]!)) * 32767), i * 2);
  const head = Buffer.alloc(44);
  head.write("RIFF", 0);
  head.writeUInt32LE(36 + data.length, 4);
  head.write("WAVEfmt ", 8);
  head.writeUInt32LE(16, 16);
  head.writeUInt16LE(1, 20);
  head.writeUInt16LE(1, 22);
  head.writeUInt32LE(RATE, 24);
  head.writeUInt32LE(RATE * 2, 28);
  head.writeUInt16LE(2, 32);
  head.writeUInt16LE(16, 34);
  head.write("data", 36);
  head.writeUInt32LE(data.length, 40);
  return Buffer.concat([head, data]);
}

let seed = 0xc20d;
function rnd(): number {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), seed | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
const noise = () => rnd() * 2 - 1;

/** An RBJ band-pass (constant 0 dB peak gain) at `fc` with quality `q`. */
function bandpass(fc: number, q: number) {
  const w = (2 * Math.PI * fc) / RATE;
  const alpha = Math.sin(w) / (2 * q);
  const a0 = 1 + alpha;
  const b0 = alpha / a0;
  const b2 = -alpha / a0;
  const a1 = (-2 * Math.cos(w)) / a0;
  const a2 = (1 - alpha) / a0;
  let x1 = 0;
  let x2 = 0;
  let y1 = 0;
  let y2 = 0;
  return (x: number) => {
    const y = b0 * x + b2 * x2 - a1 * y1 - a2 * y2;
    x2 = x1;
    x1 = x;
    y2 = y1;
    y1 = y;
    return y;
  };
}
const onePole = (hz: number) => {
  const k = 1 - Math.exp((-2 * Math.PI * hz) / RATE);
  let y = 0;
  return (x: number) => (y += k * (x - y));
};

interface BabbleOptions {
  voices: number;
  /** Voice centre range (Hz). */
  low: number;
  high: number;
  /** How hard each voice switches on and off (0 steady, 1 fully gated). */
  gate: number;
  /** Seconds the render lasts (the loop length, plus the crossfade tail outside this function). */
  seconds: number;
  /** Whole cycles of each modulation per `loopSeconds` (so the loop repeats), or 0 to ignore (the one-shot). */
  loopSeconds: number;
  rumble: number;
  /** Slow swell: whole cycles per loop and depth. */
  swellCycles: number;
  swellDepth: number;
}

function babble(o: BabbleOptions): Float32Array {
  const n = Math.round(o.seconds * RATE);
  const out = new Float32Array(n);
  const loop = o.loopSeconds || o.seconds;
  for (let v = 0; v < o.voices; v++) {
    const fc = o.low * Math.pow(o.high / o.low, rnd());
    const band = bandpass(fc, 2 + rnd() * 2);
    const syllable = (2 + Math.floor(rnd() * 5)) / loop; // 2–6 cycles per loop-length-second: a few a second when scaled
    const rate = syllable * (loop >= 4 ? Math.round(loop) * 0.9 : 1);
    const cyc = Math.max(1, Math.round(rate * loop)) / loop; // a whole number of cycles in the loop
    const cyc2 = Math.max(1, Math.round((0.35 + rnd() * 0.5) * loop)) / loop;
    const p1 = rnd() * Math.PI * 2;
    const p2 = rnd() * Math.PI * 2;
    const gain = 0.5 + rnd() * 0.5;
    for (let i = 0; i < n; i++) {
      const t = i / RATE;
      const a = 0.5 + 0.5 * Math.sin(2 * Math.PI * cyc * t + p1);
      const b = 0.5 + 0.5 * Math.sin(2 * Math.PI * cyc2 * t + p2);
      const env = 1 - o.gate + o.gate * Math.pow(a * b, 1.4) * 2.2;
      out[i]! += gain * env * band(noise());
    }
  }
  // The rumble: noise under 220 Hz.
  const lp1 = onePole(220);
  const lp2 = onePole(220);
  for (let i = 0; i < n; i++) out[i]! += o.rumble * lp2(lp1(noise())) * 6;
  if (o.swellDepth > 0) {
    const cycles = Math.max(1, o.swellCycles);
    for (let i = 0; i < n; i++) out[i]! *= 1 - o.swellDepth + o.swellDepth * (0.5 + 0.5 * Math.sin((2 * Math.PI * cycles * i) / (loop * RATE)));
  }
  return out;
}

/** Crossfades the render's tail onto its head so the first `len` samples loop seamlessly. */
function loopable(render: Float32Array, len: number): Float32Array {
  const x = render.length - len;
  const out = render.slice(0, len);
  for (let i = 0; i < x; i++) {
    const a = Math.sin((Math.PI / 2) * (i / x));
    const b = Math.cos((Math.PI / 2) * (i / x));
    out[i] = render[i]! * a + render[len + i]! * b;
  }
  return out;
}

/** Levels the sound to an RMS of -20 dBFS with a soft clip, and a 30 ms fade at each end of a one-shot. */
function level(samples: Float32Array, fade: boolean): void {
  let sum = 0;
  for (const v of samples) sum += v * v;
  const rms = Math.sqrt(sum / samples.length) || 1;
  const k = 0.1 / rms;
  for (let i = 0; i < samples.length; i++) {
    let v = Math.tanh(samples[i]! * k * 1.2) * 0.5;
    if (fade) {
      const edge = Math.round(0.03 * RATE);
      v *= Math.min(1, i / edge, (samples.length - 1 - i) / edge);
    }
    samples[i] = v;
  }
}

const LOOP_S = 8;
const TAIL_S = 0.6;

function murmur(): Float32Array {
  const r = babble({ voices: 14, low: 330, high: 2600, gate: 0.75, seconds: LOOP_S + TAIL_S, loopSeconds: LOOP_S, rumble: 0.35, swellCycles: 2, swellDepth: 0.2 });
  const out = loopable(r, LOOP_S * RATE);
  level(out, false);
  return out;
}
function big(): Float32Array {
  const r = babble({ voices: 30, low: 420, high: 3600, gate: 0.55, seconds: LOOP_S + TAIL_S, loopSeconds: LOOP_S, rumble: 0.2, swellCycles: 1, swellDepth: 0.35 });
  const out = loopable(r, LOOP_S * RATE);
  level(out, false);
  return out;
}
function swell(): Float32Array {
  const S = 2.2;
  const base = babble({ voices: 26, low: 400, high: 3400, gate: 0.3, seconds: S, loopSeconds: 0, rumble: 0.3, swellCycles: 1, swellDepth: 0 });
  const n = base.length;
  for (let i = 0; i < n; i++) {
    const t = i / RATE;
    // Rises over 0.45 s, holds, then dies away.
    const env = Math.min(1, t / 0.45) * Math.pow(Math.max(0, 1 - Math.max(0, t - 0.7) / (S - 0.7)), 1.6);
    base[i]! *= env;
  }
  // A flurry of claps: short band-passed bursts, thick in the middle.
  const clap = bandpass(2200, 1.2);
  for (let c = 0; c < 70; c++) {
    const at = 0.2 + rnd() * 1.5;
    const density = Math.sin((Math.PI * (at - 0.2)) / 1.5);
    if (rnd() > density) continue;
    const s0 = Math.round(at * RATE);
    for (let i = 0; i < Math.round(0.012 * RATE) && s0 + i < n; i++) base[s0 + i]! += 0.9 * clap(noise()) * Math.exp(-i / (0.003 * RATE));
  }
  level(base, true);
  return base;
}

const SOUNDS: Record<string, () => Float32Array> = { "crowd.murmur": murmur, "crowd.big": big, "crowd.swell": swell };
// 64 kbps: the gapless tag's CRC (mp3-gapless-check) covers the first 190 bytes, so a frame must be longer than that; 48 kbps frames are 156 bytes.
const BITRATE: Record<string, string> = { "crowd.murmur": "64k", "crowd.big": "64k", "crowd.swell": "64k" };

for (const [id, build] of Object.entries(SOUNDS)) {
  const samples = build();
  const src = join(tmp, `${id}.wav`);
  const file = `public/sounds/${id}.mp3`;
  writeFileSync(src, wav(samples));
  execFileSync(
    "ffmpeg",
    ["-hide_banner", "-nostdin", "-y", "-i", src, "-ac", "1", "-ar", String(RATE), "-c:a", "libmp3lame", "-b:a", BITRATE[id]!, "-map_metadata", "-1", "-fflags", "+bitexact", "-flags:a", "+bitexact", file],
    { stdio: ["ignore", "ignore", "ignore"] },
  );
  console.log(`${file}: ${(samples.length / RATE).toFixed(3)} s, ${statSync(file).size} bytes`);
}
