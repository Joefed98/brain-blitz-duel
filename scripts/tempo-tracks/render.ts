/**
 * Renders Tempo's original tracks (beatRev 16) from their notes (tracks.ts) to public/sounds/<sound>.mp3. All synthesis,
 * no samples. At 44,100 Hz a sim tick is 735 samples exactly, so every note starts on its own tick's sample and the file's
 * first sample is tick 0 (the LAME tag carries the encoder's delay; sound.ts decodes to it exactly).
 *
 * One stereo file holds two instrument layers, so they can never drift apart: the left channel the band (drums, bass,
 * chords), the right the lead. sound.ts plays both in the middle and turns the lead with how the player is doing.
 *
 *   bun scripts/tempo-tracks/render.ts [--wav=<dir>]
 */
import { spawnSync } from "node:child_process";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { drumBar, leadNotes, midiOf, sectionsOf, TRACKS, type TrackSource } from "./tracks";

export const RATE = 44_100;
export const TICK_SAMPLES = 735;
const LENGTH = 4500 * TICK_SAMPLES;
/** Both layers together stay under full scale at this level. */
const LEVEL = 0.72;

const hz = (midi: number) => 440 * 2 ** ((midi - 69) / 12);

/** A band-limited step's correction at a phase (polyBLEP), so the square waves don't alias. */
function blep(t: number, dt: number): number {
  if (t < dt) {
    const x = t / dt;
    return x + x - x * x - 1;
  }
  if (t > 1 - dt) {
    const x = (t - 1) / dt;
    return x * x + x + x + 1;
  }
  return 0;
}

interface Voice {
  at: number;
  len: number;
  midi: number;
  gain: number;
  /** Pulse width, or "tri" for a triangle. */
  wave: number | "tri";
  attack: number;
  /** Seconds to fall to the sustain level, and that level. */
  decay: number;
  sustain: number;
  release: number;
  vibrato?: number;
}

function play(out: Float32Array, v: Voice): void {
  const f = hz(v.midi);
  const n = v.len + Math.round(v.release * RATE);
  let phase = 0;
  for (let i = 0; i < n && v.at + i < out.length; i++) {
    const t = i / RATE;
    const wobble = v.vibrato && t > 0.18 ? 1 + v.vibrato * Math.sin(2 * Math.PI * 5.5 * t) : 1;
    const dt = (f * wobble) / RATE;
    phase = (phase + dt) % 1;
    let s: number;
    if (v.wave === "tri") s = 4 * Math.abs(phase - 0.5) - 1;
    else {
      s = phase < v.wave ? 1 : -1;
      s += blep(phase, dt) - blep((phase + 1 - v.wave) % 1, dt);
      s -= 2 * v.wave - 1;
    }
    const body = t < v.attack ? t / v.attack : v.sustain + (1 - v.sustain) * Math.exp(-(t - v.attack) / v.decay);
    const off = i < v.len ? 1 : Math.max(0, 1 - (i - v.len) / (n - v.len));
    out[v.at + i]! += s * v.gain * body * off;
  }
}

/** Noise from a small seeded generator: the same file every time. */
function noise(seed: number): () => number {
  let x = seed | 1;
  return () => {
    x ^= x << 13;
    x ^= x >>> 17;
    x ^= x << 5;
    return (x | 0) / 0x8000_0000;
  };
}

function drum(out: Float32Array, at: number, kind: "kick" | "snare" | "hat" | "crash", rnd: () => number, gain: number): void {
  const len = Math.round({ kick: 0.22, snare: 0.18, hat: 0.05, crash: 0.9 }[kind] * RATE);
  let phase = 0;
  let low = 0;
  for (let i = 0; i < len && at + i < out.length; i++) {
    const t = i / RATE;
    const w = rnd();
    let s = 0;
    if (kind === "kick") {
      phase += (48 + 150 * Math.exp(-t / 0.022)) / RATE;
      s = Math.sin(2 * Math.PI * phase) * Math.exp(-t / 0.075) + (i < 90 ? w * 0.25 : 0);
    } else if (kind === "snare") {
      phase += 190 / RATE;
      low += 0.45 * (w - low);
      s = 0.75 * (w - 0.35 * low) * Math.exp(-t / 0.05) + 0.5 * Math.sin(2 * Math.PI * phase) * Math.exp(-t / 0.035);
    } else {
      // Only the top of the noise: what a slow follower can't keep up with.
      low += 0.35 * (w - low);
      s = (w - low) * Math.exp(-t / (kind === "hat" ? 0.014 : 0.24));
    }
    out[at + i]! += s * gain * Math.min(1, (len - i) / 200);
  }
}

export interface Rendered {
  band: Float32Array;
  lead: Float32Array;
}

export function renderTrack(track: TrackSource): Rendered {
  const band = new Float32Array(LENGTH);
  const lead = new Float32Array(LENGTH);
  const step = track.step * TICK_SAMPLES;
  const rnd = noise(track.key.length * 7919 + track.step);
  const neon = track.step === 8;
  for (const s of sectionsOf(track)) {
    for (let b = 0; b < s.bars; b++) {
      const bar = s.from + b;
      const at = bar * 16 * step;
      const fork = bar === s.forkBar;
      const last = b === s.bars - 1;
      const chord = track.chords[bar]!;
      const d = drumBar(s.drums, b, last, fork);
      for (const k of d.kick) drum(band, at + k * step, "kick", rnd, 0.62);
      for (const k of d.snare) drum(band, at + k * step, "snare", rnd, k % 4 === 0 ? 0.36 : 0.24);
      for (const k of d.hat) drum(band, at + k * step, "hat", rnd, k % 4 === 0 ? 0.2 : 0.14);
      if (b === 0 || (s.branchBar >= 0 && bar === s.branchBar)) drum(band, at, "crash", rnd, 0.15);
      // The bass: the chord's root, an octave and a half under the tune.
      const root = midiOf(track.root - 24, chord > 4 ? chord - 7 : chord);
      const bass = s.drums === "count" || fork ? [0] : s.drums === "break" ? [0, 3, 6, 8, 11, 14] : s.drums === "light" ? [0, 6, 8, 14] : [0, 2, 4, 6, 8, 10, 12, 14];
      bass.forEach((k, i) => {
        const len = ((bass[i + 1] ?? 16) - k) * step;
        play(band, { at: at + k * step, len: Math.round(len * 0.85), midi: root + (bass.length === 8 && i % 2 ? 12 : 0), gain: 0.3, wave: "tri", attack: 0.004, decay: 0.3, sustain: 0.6, release: 0.02 });
      });
      // The chords: held under the quiet sections, broken into eighths under the loud ones, rising through a choice.
      const triad = [chord, chord + 2, chord + 4].map((x) => midiOf(track.root - 12, x));
      if (fork) {
        for (let k = 0; k < 8; k++) play(band, { at: at + k * 2 * step, len: step, midi: triad[k % 3]! + 12 * Math.floor(k / 3), gain: 0.045 + 0.006 * k, wave: 0.25, attack: 0.003, decay: 0.08, sustain: 0.2, release: 0.04 });
      } else if (s.drums === "full" || s.drums === "build") {
        for (let k = 0; k < 16; k++) play(band, { at: at + k * step, len: Math.round(step * 0.7), midi: [...triad, triad[0]! + 12][k % 4]!, gain: 0.045, wave: neon ? 0.35 : 0.125, attack: 0.003, decay: 0.06, sustain: 0.25, release: 0.03 });
      } else for (const m of triad) play(band, { at, len: 15 * step, midi: m, gain: neon ? 0.05 : 0.035, wave: neon ? 0.4 : 0.25, attack: 0.03, decay: 0.8, sustain: 0.5, release: 0.08 });
    }
  }
  // The lead: a pulse with a quieter one an octave under it on the longer notes. A held note stops where its hold ends.
  for (const n of leadNotes(track)) {
    const long = n.len >= 4;
    const len = Math.round((long ? n.len - 1 : Math.max(0.85, n.len * 0.9)) * step);
    const v = { at: n.at * step, len, midi: midiOf(track.root, n.degree), attack: 0.002, decay: 0.12, sustain: long ? 0.62 : 0.4, release: 0.03, vibrato: long ? 0.006 : 0 };
    play(lead, { ...v, gain: 0.23, wave: neon ? 0.5 : 0.25 });
    if (long) play(lead, { ...v, midi: v.midi - 12, gain: 0.08, wave: 0.5 });
  }
  // The last bar rings off; nothing sounds at the file's end.
  const tail = 20 * TICK_SAMPLES;
  for (let i = 0; i < tail; i++) {
    const k = i / tail;
    band[LENGTH - 1 - i]! *= k;
    lead[LENGTH - 1 - i]! *= k;
  }
  // A soft knee takes the drums' peaks down, then both layers share one level.
  for (let i = 0; i < LENGTH; i++) {
    band[i] = LEVEL * Math.tanh(band[i]!);
    lead[i] = LEVEL * lead[i]!;
  }
  return { band, lead };
}

function wav(r: Rendered): Buffer {
  const out = Buffer.alloc(44 + LENGTH * 4);
  out.write("RIFF", 0);
  out.writeUInt32LE(36 + LENGTH * 4, 4);
  out.write("WAVEfmt ", 8);
  out.writeUInt32LE(16, 16);
  out.writeUInt16LE(1, 20);
  out.writeUInt16LE(2, 22);
  out.writeUInt32LE(RATE, 24);
  out.writeUInt32LE(RATE * 4, 28);
  out.writeUInt16LE(4, 32);
  out.writeUInt16LE(16, 34);
  out.write("data", 36);
  out.writeUInt32LE(LENGTH * 4, 40);
  const s16 = (x: number) => Math.round(Math.max(-1, Math.min(1, x)) * 32767);
  for (let i = 0; i < LENGTH; i++) {
    out.writeInt16LE(s16(r.band[i]!), 44 + i * 4);
    out.writeInt16LE(s16(r.lead[i]!), 46 + i * 4);
  }
  return out;
}

if (import.meta.main) {
  const dir = process.argv.find((a) => a.startsWith("--wav="))?.slice(6) ?? mkdtempSync(join(tmpdir(), "tempo-"));
  for (const track of TRACKS) {
    const r = renderTrack(track);
    let peak = 0;
    let both = 0;
    for (let i = 0; i < LENGTH; i++) {
      peak = Math.max(peak, Math.abs(r.band[i]!), Math.abs(r.lead[i]!));
      both = Math.max(both, Math.abs(r.band[i]! + r.lead[i]!));
    }
    const file = join(dir, `${track.sound}.wav`);
    writeFileSync(file, wav(r));
    const mp3 = new URL(`../../public/sounds/${track.sound}.mp3`, import.meta.url).pathname;
    const made = spawnSync("ffmpeg", ["-v", "error", "-y", "-i", file, "-map_metadata", "-1", "-c:a", "libmp3lame", "-b:a", "128k", "-joint_stereo", "0", mp3]);
    if (made.status !== 0) throw new Error(String(made.stderr));
    console.log(track.name, "peak", peak.toFixed(2), "both layers", both.toFixed(2), mp3);
  }
}
