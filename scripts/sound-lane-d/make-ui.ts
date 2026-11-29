/**
 * Lane D's placeholder UI sounds (Sound and motion, stage 11, 29 Nov 2026; docs/sound-cues/ui-sounds.md).
 *
 * Five very short, quiet sounds, synthesised here from sine waves (no samples, no third-party audio: the rights are
 * the project's own). They are PLACEHOLDERS: Joe makes the real ones later and they go into the same slots
 * (docs/sound-cues/joe-sound-list.md is the brief). Deterministic; mono 44.1 kHz, tagged for gapless playback.
 *
 *   public/sounds/shared.ui.tap.mp3      a small soft blip
 *   public/sounds/shared.ui.on.mp3       a switch turning on: two notes up
 *   public/sounds/shared.ui.off.mp3      a switch turning off: two notes down
 *   public/sounds/shared.ui.confirm.mp3  a gold button: a quiet fifth up
 *   public/sounds/shared.ui.error.mp3    a refusal: a low, soft double thud
 *
 * Run: `bun scripts/sound-lane-d/make-ui.ts` (needs ffmpeg). Presentation only.
 */
import { execFileSync } from "node:child_process";
import { mkdtempSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const RATE = 44_100;
const tmp = mkdtempSync(join(tmpdir(), "lane-d-ui-"));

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

/** One soft note: a sine with a 2 ms attack and an exponential decay, a touch of its octave for brightness. */
function note(out: Float32Array, at: number, hz: number, dur: number, gain: number, decay: number): void {
  const s0 = Math.round(at * RATE);
  const n = Math.round(dur * RATE);
  for (let i = 0; i < n && s0 + i < out.length; i++) {
    const t = i / RATE;
    const env = Math.min(1, t / 0.002) * Math.exp(-t / decay) * Math.min(1, (dur - t) / 0.006);
    out[s0 + i]! += gain * env * (Math.sin(2 * Math.PI * hz * t) + 0.18 * Math.sin(4 * Math.PI * hz * t));
  }
}

const SOUNDS: Record<string, { ms: number; build: (out: Float32Array) => void }> = {
  "shared.ui.tap": { ms: 60, build: (o) => note(o, 0, 1480, 0.06, 0.8, 0.014) },
  "shared.ui.on": {
    ms: 110,
    build: (o) => {
      note(o, 0, 880, 0.06, 0.7, 0.02);
      note(o, 0.045, 1320, 0.065, 0.8, 0.02);
    },
  },
  "shared.ui.off": {
    ms: 110,
    build: (o) => {
      note(o, 0, 1320, 0.06, 0.7, 0.02);
      note(o, 0.045, 880, 0.065, 0.8, 0.02);
    },
  },
  "shared.ui.confirm": {
    ms: 130,
    build: (o) => {
      note(o, 0, 988, 0.07, 0.65, 0.025);
      note(o, 0.05, 1480, 0.08, 0.8, 0.03);
    },
  },
  "shared.ui.error": {
    ms: 130,
    build: (o) => {
      note(o, 0, 196, 0.07, 0.9, 0.03);
      note(o, 0.06, 165, 0.07, 0.9, 0.03);
    },
  },
};

for (const [id, { ms, build }] of Object.entries(SOUNDS)) {
  const out = new Float32Array(Math.round((ms / 1000) * RATE));
  build(out);
  let peak = 0;
  for (const v of out) peak = Math.max(peak, Math.abs(v));
  // Every file peaks at -6 dBFS: the slots' manifest volumes set how quiet each plays.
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
