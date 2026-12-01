/**
 * Lane D's placeholder final-round music bed (Sound and motion, stage 11, 30 Nov 2026; docs/sound-cues/final-round.md).
 *
 *   public/sounds/music_final_round.mp3   a 12.6 s loop at 152 BPM: four-on-the-floor kick, driving eighth-note bass,
 *                                         a 16th-note arpeggio, offbeat hats, a clap on 2 and 4 and a snare-roll riser in
 *                                         the last bar; Am - F - C - G twice, a stab chord joining in the second half
 *
 * PLACEHOLDER, kept simple on purpose: sine, triangle and square voices and filtered noise, no samples and no third-party
 * audio, so the rights are the project's; deterministic. It sits in the music channel and plays in place of the game's own
 * round bed on a room's or the Daily's final round (src/lib/sound/finalRound.ts), faster and busier than the library's
 * beds. Joe makes or licenses a real one later and it goes into the same slot (docs/sound-cues/joe-sound-list.md).
 *
 * The loop is exact: the length is a whole number of beats, every event wraps round the end, so the riser's tail runs
 * into the first bar's kick and the file repeats with no join. Mono 44.1 kHz, 96 kbps, tagged for gapless playback,
 * levelled to the library's beds (about -18 LUFS) with soft peaks.
 *
 * Run: `bun scripts/sound-lane-d/make-final.ts` (needs ffmpeg). Presentation only.
 */
import { execFileSync } from "node:child_process";
import { mkdtempSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const RATE = 44_100;
const BPM = 152;
const BEATS = 32; // eight bars of four
const BEAT = (60 / BPM) * RATE;
const N = Math.round(BEATS * BEAT);
const tmp = mkdtempSync(join(tmpdir(), "lane-d-final-"));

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

let seed = 0xf1a1;
function rnd(): number {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), seed | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
const noise = () => rnd() * 2 - 1;

const buf = new Float32Array(N);
/** Mixes a voice in at `at` (a sample index; the end wraps to the start of the loop). */
function mix(at: number, voice: Float32Array, gain: number): void {
  const start = Math.round(at);
  for (let i = 0; i < voice.length; i++) buf[(start + i) % N]! += voice[i]! * gain;
}
const len = (s: number) => Math.round(s * RATE);
/** Attack (a few ms, no click) then exponential decay. */
function env(i: number, total: number, attack = 0.002, decay = 4): number {
  const t = i / RATE;
  const a = Math.min(1, t / attack);
  return a * Math.exp((-decay * i) / total);
}
function lowpass(x: Float32Array, fc: number): Float32Array {
  const a = 1 - Math.exp((-2 * Math.PI * fc) / RATE);
  const out = new Float32Array(x.length);
  let y = 0;
  for (let i = 0; i < x.length; i++) {
    y += a * (x[i]! - y);
    out[i] = y;
  }
  return out;
}
function highpass(x: Float32Array, fc: number): Float32Array {
  const low = lowpass(x, fc);
  return x.map((v, i) => v - low[i]!);
}

function kick(): Float32Array {
  const total = len(0.2);
  const out = new Float32Array(total);
  let phase = 0;
  for (let i = 0; i < total; i++) {
    const t = i / RATE;
    const f = 48 + 90 * Math.exp(-t * 38);
    phase += (2 * Math.PI * f) / RATE;
    out[i] = Math.sin(phase) * env(i, total, 0.001, 6);
  }
  return out;
}
function hat(open: boolean): Float32Array {
  const total = len(open ? 0.09 : 0.04);
  const raw = new Float32Array(total).map(() => noise());
  return highpass(raw, 6500).map((v, i) => v * env(i, total, 0.0008, open ? 4 : 7));
}
function clap(): Float32Array {
  const total = len(0.16);
  const raw = new Float32Array(total).map(() => noise());
  const band = highpass(lowpass(raw, 3200), 1200);
  const tone: number[] = [];
  for (let i = 0; i < total; i++) tone.push(Math.sin((2 * Math.PI * 190 * i) / RATE) * 0.35);
  return band.map((v, i) => (v + tone[i]!) * env(i, total, 0.001, 5));
}
function snareTick(): Float32Array {
  const total = len(0.07);
  const raw = new Float32Array(total).map(() => noise());
  return highpass(raw, 1800).map((v, i) => v * env(i, total, 0.0008, 6));
}
function bassNote(hz: number, seconds: number): Float32Array {
  const total = len(seconds);
  const out = new Float32Array(total);
  for (let i = 0; i < total; i++) {
    const p = (hz * i) / RATE;
    const saw = 2 * (p - Math.floor(p + 0.5));
    out[i] = saw * env(i, total, 0.003, 3.2);
  }
  return lowpass(lowpass(out, 520), 520);
}
function pluck(hz: number, seconds: number): Float32Array {
  const total = len(seconds);
  const out = new Float32Array(total);
  for (let i = 0; i < total; i++) {
    const p = (hz * i) / RATE;
    const tri = 4 * Math.abs(p - Math.floor(p + 0.5)) - 1;
    const sq = Math.sin(2 * Math.PI * p) > 0 ? 1 : -1;
    out[i] = (tri * 0.7 + sq * 0.18) * env(i, total, 0.002, 5);
  }
  return out;
}
function stab(freqs: readonly number[], seconds: number): Float32Array {
  const total = len(seconds);
  const out = new Float32Array(total);
  for (const hz of freqs) {
    for (let i = 0; i < total; i++) {
      const p = (hz * i) / RATE;
      out[i]! += (2 * (p - Math.floor(p + 0.5))) * 0.33 * env(i, total, 0.004, 5);
    }
  }
  return lowpass(out, 2600);
}

const semis = (root: number, n: number) => root * Math.pow(2, n / 12);
/** Bars: Am F C G, twice. Root (bass), triad (arp / stab) as semitones above the root. */
const CHORDS = [
  { root: 55, third: 3, name: "Am" },
  { root: 43.65, third: 4, name: "F" },
  { root: 65.41, third: 4, name: "C" },
  { root: 49, third: 4, name: "G" },
] as const;

for (let bar = 0; bar < 8; bar++) {
  const chord = CHORDS[bar % 4]!;
  const barStart = bar * 4 * BEAT;
  const tones = [0, chord.third, 7, 12];
  for (let beat = 0; beat < 4; beat++) {
    const at = barStart + beat * BEAT;
    mix(at, kick(), 0.95);
    if (beat === 1 || beat === 3) mix(at, clap(), 0.4);
    // Offbeat open hats, 16th ghost hats.
    mix(at + BEAT / 2, hat(true), 0.28);
    mix(at + BEAT / 4, hat(false), 0.1);
    mix(at + (3 * BEAT) / 4, hat(false), 0.1);
    // Eighth-note bass, an octave jump on the offbeat.
    mix(at, bassNote(chord.root, 0.2), 0.55);
    mix(at + BEAT / 2, bassNote(chord.root * 2, 0.18), 0.4);
    // The 16th-note arpeggio, up and back, two octaves above the bass root.
    for (let step = 0; step < 4; step++) {
      const tone = tones[beat % 2 === 0 ? step : 3 - step]!;
      mix(at + (step * BEAT) / 4, pluck(semis(chord.root * 4, tone), 0.14), 0.2);
    }
  }
  // The stab chord joins for the second half, on beat 1 and the "and" of beat 2.
  if (bar >= 4) {
    const notes = [0, chord.third, 7].map((s) => semis(chord.root * 4, s));
    mix(barStart, stab(notes, 0.28), 0.32);
    mix(barStart + 1.5 * BEAT, stab(notes, 0.22), 0.26);
  }
  // The last bar's riser: a snare roll in 16ths that gets louder, then eighths' worth of noise into bar one.
  if (bar === 7) {
    for (let k = 0; k < 16; k++) mix(barStart + (k * BEAT) / 4, snareTick(), 0.1 + (0.5 * k) / 15);
    const total = Math.round(4 * BEAT);
    const sweep = new Float32Array(total);
    for (let i = 0; i < total; i++) sweep[i] = noise() * (i / total) ** 2;
    mix(barStart, highpass(lowpass(sweep, 5000), 900), 0.35);
  }
}

// Level: RMS up to the library's beds (-18.45 LUFS), soft peaks (tanh), so a loud kick never clips.
let sum = 0;
for (let i = 0; i < N; i++) sum += buf[i]! * buf[i]!;
const rms = Math.sqrt(sum / N);
const gain = Math.pow(10, -14 / 20) / rms;
for (let i = 0; i < N; i++) buf[i] = Math.tanh(buf[i]! * gain * 0.9) / Math.tanh(0.9);
let peak = 0;
for (let i = 0; i < N; i++) peak = Math.max(peak, Math.abs(buf[i]!));
for (let i = 0; i < N; i++) buf[i]! *= 0.89 / peak; // peak -1 dBFS

const id = "music_final_round";
const src = join(tmp, `${id}.wav`);
const file = `public/sounds/${id}.mp3`;
writeFileSync(src, wav(buf));
execFileSync(
  "ffmpeg",
  ["-hide_banner", "-nostdin", "-y", "-i", src, "-ac", "1", "-ar", String(RATE), "-c:a", "libmp3lame", "-b:a", "96k", "-map_metadata", "-1", "-fflags", "+bitexact", "-flags:a", "+bitexact", file],
  { stdio: ["ignore", "ignore", "ignore"] },
);
console.log(`${file}: ${(N / RATE).toFixed(3)} s, ${statSync(file).size} bytes`);
