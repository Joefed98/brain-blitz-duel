/**
 * Lane D's placeholder Overcharge sounds, for lane C's 2x window (29 Nov 2026; docs/sound-cues/overcharge.md).
 *
 *   public/sounds/shared.overchargeStart.mp3  a short rising charge, 0.6 s: a sine sweep climbing from a low hum to a bright
 *                                             top that swells as it rises, a few sparkles and a little crackle at the peak
 *   public/sounds/shared.overchargeEnd.mp3    a soft power-down, 0.5 s: the same sweep falling away and fading, a faint
 *                                             shimmer on the first hit
 *
 * PLACEHOLDERS, kept simple on purpose: Joe makes the real ones later and they go into the same slots
 * (docs/sound-cues/joe-sound-list.md). Sine and noise only (no samples, no third-party audio, so the rights are the
 * project's); deterministic; mono 44.1 kHz at 64 kbps (the gapless tag's CRC needs a frame longer than 190 bytes), peak -6 dBFS.
 *
 * Run: `bun scripts/sound-lane-d/make-overcharge.ts` (needs ffmpeg). Presentation only.
 */
import { execFileSync } from "node:child_process";
import { mkdtempSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const RATE = 44_100;
const tmp = mkdtempSync(join(tmpdir(), "lane-d-overcharge-"));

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

let seed = 0x0c4a56;
function noise(): number {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), seed | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return (((t ^ (t >>> 14)) >>> 0) / 4294967296) * 2 - 1;
}

/** A sine sweep from `f0` to `f1` Hz (exponential) over the whole buffer, with a little octave for body. */
function sweep(out: Float32Array, f0: number, f1: number, env: (p: number) => number, gain: number): void {
  let phase = 0;
  for (let i = 0; i < out.length; i++) {
    const p = i / out.length;
    const hz = f0 * Math.pow(f1 / f0, p);
    phase += (2 * Math.PI * hz) / RATE;
    out[i]! += gain * env(p) * (Math.sin(phase) + 0.25 * Math.sin(2 * phase));
  }
}

/** A short bell-like ping at `at` seconds. */
function ping(out: Float32Array, at: number, hz: number, dur: number, gain: number): void {
  const s0 = Math.round(at * RATE);
  const n = Math.round(dur * RATE);
  for (let i = 0; i < n && s0 + i < out.length; i++) {
    const t = i / RATE;
    out[s0 + i]! += gain * Math.min(1, t / 0.002) * Math.exp(-t / (dur / 4)) * Math.sin(2 * Math.PI * hz * t);
  }
}

const SOUNDS: Record<string, { ms: number; build: (out: Float32Array) => void }> = {
  "shared.overchargeStart": {
    ms: 600,
    build: (o) => {
      // A rising charge: the amplitude swells as the pitch climbs, then a fast fall after the peak.
      sweep(o, 180, 1500, (p) => (p < 0.9 ? Math.pow(p / 0.9, 1.6) : Math.max(0, 1 - (p - 0.9) / 0.1)) * 0.9 + 0.1 * Math.min(1, p * 8), 0.55);
      // Sparkles at the peak and a little crackle on the way up.
      ping(o, 0.5, 2200, 0.1, 0.35);
      ping(o, 0.54, 3000, 0.06, 0.25);
      for (let k = 0; k < 40; k++) {
        const at = 0.25 + (k / 40) * 0.3;
        const s0 = Math.round(at * RATE);
        for (let i = 0; i < 40 && s0 + i < o.length; i++) o[s0 + i]! += 0.08 * noise() * Math.exp(-i / 10);
      }
    },
  },
  "shared.overchargeEnd": {
    ms: 500,
    build: (o) => {
      // A soft power-down: the sweep falls away from a bright start and fades, low-passed by its own fall.
      sweep(o, 900, 90, (p) => Math.exp(-p * 4.2) * Math.min(1, p * 60), 0.6);
      ping(o, 0, 1800, 0.12, 0.18);
    },
  },
};

for (const [id, { ms, build }] of Object.entries(SOUNDS)) {
  const out = new Float32Array(Math.round((ms / 1000) * RATE));
  build(out);
  const edge = Math.round(0.012 * RATE);
  for (let i = 0; i < edge; i++) out[out.length - 1 - i]! *= i / edge;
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
