// Every sound is made here from tones and noise: nothing is loaded. One switch turns it all off.
export function sound() {
  let ac = null, out, noise, on = true, wind, windF, scrape, creak, creakF, streak = 0; const t0 = () => ac.currentTime, to = (p, v, k = 0.06) => p.setTargetAtTime(v, t0(), k);
  const loop = (type, f, q) => { const s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = noise; s.loop = true; b.type = type; b.frequency.value = f; b.Q.value = q; g.gain.value = 0; s.connect(b).connect(g).connect(out); s.start(); return [g.gain, b.frequency]; };
  const tone = (type, f0, f1, len, vol, at = 0) => { const o = ac.createOscillator(), g = ac.createGain(), t = t0() + at; o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + len); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + len); o.connect(g).connect(out); o.start(t); o.stop(t + len + 0.02); };
  const hiss = (type, f0, f1, len, vol, q = 1, at = 0) => { const s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain(), t = t0() + at; s.buffer = noise; b.type = type; b.Q.value = q; b.frequency.setValueAtTime(f0, t); b.frequency.exponentialRampToValueAtTime(f1, t + len); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + len); s.connect(b).connect(g).connect(out); s.start(t, (t * 7) % 1); s.stop(t + len + 0.02); };
  return {
    /** Call from a press: phones only let sound start there. */
    wake() { if (!ac) { const A = window.AudioContext ?? window.webkitAudioContext; if (!A) return; ac = new A(); out = ac.createGain(); out.gain.value = on ? 0.8 : 0; const c = ac.createDynamicsCompressor(); out.connect(c).connect(ac.destination); noise = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; [wind, windF] = loop("bandpass", 500, 5); [scrape] = loop("bandpass", 1300, 1.2); const o = ac.createOscillator(), g = ac.createGain(); o.type = "sawtooth"; o.frequency.value = 48; g.gain.value = 0; const f = ac.createBiquadFilter(); f.type = "lowpass"; f.frequency.value = 420; o.connect(f).connect(g).connect(out); o.start(); creak = g.gain; creakF = o.frequency; } if (ac.state === "suspended") ac.resume(); },
    set(v) { on = v; if (ac) to(out.gain, v ? 0.8 : 0, 0.02); },
    quiet() { if (ac) for (const g of [wind, scrape, creak]) to(g, 0, 0.1); streak = 0; },
    /** The steady sounds: the gust, a floor sliding, and steel straining under an overhang, faster as it is about to go. */
    run(s, gust) { if (!ac) return; const w = Math.min(1, Math.abs(gust) / 260); to(wind, 0.95 * w); to(windF, 420 + 620 * w + 60 * Math.sin(s.t * 5)); const f = s.fly; to(scrape, f && f.land !== null ? Math.min(0.5, Math.abs(f.v) / 350) : 0, 0.015); const age = s.lean ? Math.min(1, (s.t - s.lean.t0) / s.lean.hold) : 0; to(creak, s.lean ? (0.05 + 0.17 * age) * (Math.sin(s.t * (9 + 34 * age)) > 0 ? 1 : 0.15) : 0, 0.01); to(creakF, 44 + 46 * age); },
    play(e) {
      if (!ac) return;
      if (e.what === "drop") hiss("bandpass", 1500, 500, 0.22, 0.4, 1.4);
      if (e.what === "land") { tone("sine", [190, 140, 100][e.k], [90, 58, 38][e.k], [0.12, 0.18, 0.3][e.k], [0.45, 0.65, 0.9][e.k]); hiss("lowpass", [2600, 1400, 700][e.k], 160, 0.16, 0.5); }
      if (e.what === "flush" || e.what === "both") { const n = Math.min(7, streak++), f = 523 * Math.pow(2, [0, 2, 4, 7, 9, 12, 14, 16][n] / 12); tone("triangle", f, f, 0.24, 0.26); }
      if (e.what === "level") { streak++; [523, 659, 784, 1047].forEach((f, i) => tone("triangle", f, f, 0.5, 0.26, i * 0.05)); hiss("lowpass", 900, 120, 0.25, 0.6); }
      if (e.what === "lean") { streak = 0; tone("sawtooth", 90, 60, 0.3, 0.16); }
      if (e.what === "snap") { streak = 0; hiss("highpass", 900, 3200, 0.1, 0.9); hiss("lowpass", 2200, 90, 0.6, 1, 0.8, 0.05); tone("square", 120, 38, 0.4, 0.4, 0.04); }
      if (e.what === "lost") { streak = 0; tone("triangle", 900, 140, 0.6, 0.3); tone("square", 160, 150, 0.14, 0.24, 0.5); tone("square", 120, 110, 0.24, 0.24, 0.68); }
      if (e.what === "setback") tone("sine", 392, 587, 0.4, 0.26);
      if (e.what === "ready") tone("sine", 440, 440, 0.12, 0.3); if (e.what === "go") tone("sine", 880, 880, 0.3, 0.36);
      if (e.what === "last") tone("sine", 740, 740, 0.08, 0.2);
      if (e.what === "time") [784, 659, 523].forEach((f, i) => tone("triangle", f, f, 0.45, 0.3, i * 0.16));
    },
  };
}
