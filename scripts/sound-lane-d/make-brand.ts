/**
 * Lane D's placeholder brand sounds (Sound and motion, stage 11, 29 Nov 2026; docs/sound-cues/brand.md).
 *
 *   public/sounds/brand.logo.mp3   the sonic logo, about 1.1 s: a quick rising zap (the bolt), then a bright rising
 *                                  arpeggio (G5, B5, D6) landing on a G major chord that rings out
 *   public/sounds/brand.chime.mp3  its small version, about 0.4 s: the last two notes, for small brand moments
 *
 * PLACEHOLDERS, kept simple on purpose: Joe makes the real ones later and they go into the same slots
 * (docs/sound-cues/joe-sound-list.md). Sine and noise only (no samples, no third-party audio, so the rights are the
 * project's); deterministic; mono 44.1 kHz, tagged for gapless playback; peak -6 dBFS.
 *
 * Run: `bun scripts/sound-lane-d/make-brand.ts` (needs ffmpeg). Presentation only.
 */
import { execFileSync } from "node:child_process";
import { mkdtempSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const RATE = 44_100;
const tmp = mkdtempSync(join(tmpdir(), "lane-d-brand-"));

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

let seed = 0x4a0b17;
function noise(): number {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), seed | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return (((t ^ (t >>> 14)) >>> 0) / 4294967296) * 2 - 1;
}

/** One bell-like note: a sine with a soft attack, an exponential decay, a quiet octave and a slightly detuned twin. */
function note(out: Float32Array, at: number, hz: number, dur: number, gain: number, decay: number): void {
  const s0 = Math.round(at * RATE);
  const n = Math.round(dur * RATE);
  for (let i = 0; i < n && s0 + i < out.length; i++) {
    const t = i / RATE;
    const env = Math.min(1, t / 0.004) * Math.exp(-t / decay) * Math.min(1, (dur - t) / 0.03);
    const tone = Math.sin(2 * Math.PI * hz * t) + 0.5 * Math.sin(2 * Math.PI * hz * 1.003 * t) + 0.2 * Math.sin(4 * Math.PI * hz * t);
    out[s0 + i]! += gain * env * tone;
  }
}

/** The bolt: a rising sine sweep with a little band-limited noise, over `dur` seconds. */
function zap(out: Float32Array, at: number, dur: number, gain: number): void {
  const s0 = Math.round(at * RATE);
  const n = Math.round(dur * RATE);
  let phase = 0;
  let lp = 0;
  for (let i = 0; i < n && s0 + i < out.length; i++) {
    const t = i / RATE;
    const p = t / dur;
    const hz = 260 * Math.pow(7, p);
    phase += (2 * Math.PI * hz) / RATE;
    lp += 0.35 * (noise() - lp);
    const env = Math.min(1, t / 0.01) * (1 - p) ** 0.6 * Math.min(1, (dur - t) / 0.01);
    out[s0 + i]! += gain * env * (0.8 * Math.sin(phase) + 0.5 * lp);
  }
}

const G5 = 784;
const B5 = 987.77;
const D6 = 1174.66;
const G6 = 1568;

const SOUNDS: Record<string, { ms: number; build: (out: Float32Array) => void }> = {
  "brand.logo": {
    ms: 1100,
    build: (o) => {
      zap(o, 0, 0.13, 0.5);
      note(o, 0.12, G5, 0.5, 0.45, 0.16);
      note(o, 0.21, B5, 0.5, 0.45, 0.16);
      note(o, 0.3, D6, 0.5, 0.5, 0.2);
      // The landing: a G major chord that rings out.
      note(o, 0.4, G5, 0.7, 0.4, 0.3);
      note(o, 0.4, B5, 0.7, 0.3, 0.3);
      note(o, 0.4, D6, 0.7, 0.3, 0.3);
      note(o, 0.4, G6, 0.7, 0.45, 0.32);
    },
  },
  "brand.chime": {
    ms: 400,
    build: (o) => {
      note(o, 0, D6, 0.3, 0.5, 0.1);
      note(o, 0.08, G6, 0.32, 0.55, 0.14);
    },
  },
};

for (const [id, { ms, build }] of Object.entries(SOUNDS)) {
  const out = new Float32Array(Math.round((ms / 1000) * RATE));
  build(out);
  let peak = 0;
  for (const v of out) peak = Math.max(peak, Math.abs(v));
  const scale = peak > 0 ? 0.5 / peak : 1;
  for (let i = 0; i < out.length; i++) out[i]! *= scale;
  const src = join(tmp, `${id}.wav`);
  const file = `public/sounds/${id}.mp3`;
  writeFileSync(src, wav(out));
  execFileSync(
    "ffmpeg",
    ["-hide_banner", "-nostdin", "-y", "-i", src, "-ac", "1", "-ar", String(RATE), "-c:a", "libmp3lame", "-b:a", "64k", "-map_metadata", "-1", "-fflags", "+bitexact", "-flags:a", "+bitexact", file],
    { stdio: ["ignore", "ignore", "ignore"] },
  );
  console.log(`${file}: ${ms} ms, ${statSync(file).size} bytes`);
}
