// Every sound is made here from tones and noise: nothing is loaded. One switch turns it all off.
export function sound() {
  let ac = null, out, noise, on = true, wind, windF, ice, iceA, iceB, scrape, burn, step = 0; const t0 = () => ac.currentTime;
  const loop = (type, f, q) => { const s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = noise; s.loop = true; b.type = type; b.frequency.value = f; b.Q.value = q; g.gain.value = 0; s.connect(b).connect(g).connect(out); s.start(); return [g.gain, b.frequency]; };
  const tone = (type, f0, f1, len, vol, at = 0) => { if (!ac) return; const o = ac.createOscillator(), g = ac.createGain(), t = t0() + at; o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + len); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + len); o.connect(g).connect(out); o.start(t); o.stop(t + len + 0.02); };
  const hiss = (type, f0, f1, len, vol, q = 1, at = 0) => { if (!ac) return; const s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain(), t = t0() + at; s.buffer = noise; b.type = type; b.Q.value = q; b.frequency.setValueAtTime(f0, t); b.frequency.exponentialRampToValueAtTime(f1, t + len); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + len); s.connect(b).connect(g).connect(out); s.start(t, (t * 7) % 1); s.stop(t + len + 0.02); };
  const to = (p, v, k = 0.06) => p.setTargetAtTime(v, t0(), k);
  const osc = (type) => { const o = ac.createOscillator(), g = ac.createGain(); o.type = type; g.gain.value = 0; o.connect(g).connect(out); o.start(); return [o.frequency, g.gain]; };
  return {
    /** Call from a press: phones only let sound start there. */
    wake() { if (!ac) { const A = window.AudioContext ?? window.webkitAudioContext; if (!A) return; ac = new A(); out = ac.createGain(); out.gain.value = on ? 0.8 : 0; const c = ac.createDynamicsCompressor(); out.connect(c).connect(ac.destination); noise = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; [wind, windF] = loop("bandpass", 400, 0.6); [scrape] = loop("bandpass", 2600, 1.4); [burn] = loop("lowpass", 180, 1); [iceA, ice] = osc("sine"); const b = osc("triangle"); iceB = b; } if (ac.state === "suspended") ac.resume(); },
    set(v) { on = v; if (ac) to(out.gain, v ? 0.8 : 0, 0.02); },
    quiet() { if (ac) for (const g of [wind, scrape, burn, ice, iceB[1]]) to(g, 0, 0.1); },
    /** The steady sounds: wind with speed, crystal that rises as the charge fills, the scrape of a slide, and his steps. */
    run(s, icy, beat) { if (!ac) return; const v = Math.min(1, s.v / 40); to(wind, 0.02 + 0.2 * v * v); to(windF, 260 + 1500 * v * v); to(scrape, s.slide && !s.leap ? 0.26 : 0, 0.02); to(burn, 0.12 + (s.burn > 0 ? 0.5 : 0)); const c = icy && s.charge < 1 ? 1 : 0; to(iceA, 330 + 330 * s.charge, 0.05); to(iceB[0], 660 + 660 * s.charge, 0.05); to(ice, c * 0.07 + (s.charge >= 1 ? 0.05 : 0)); to(iceB[1], c * 0.035 + (s.charge >= 1 ? 0.05 : 0)); const n = Math.floor(beat * 2); if (n !== step) { step = n; if (!s.leap && !s.slide && s.hold <= 0) hiss("bandpass", icy ? 3200 : 900, icy ? 2400 : 500, 0.05, 0.16 + 0.1 * v, 2); } },
    play(e) {
      if (!ac) return;
      if (e.what === "leap" && !e.dash) hiss("bandpass", 500, 1900, 0.2, 0.3, 1.2);
      if (e.what === "land") tone("sine", 150, 70, 0.09, 0.3);
      if (e.what === "late") { const k = e.kick > 1.2 ? 1 : 0; tone("triangle", 660, 680, 0.1, 0.3); tone("triangle", k ? 1320 : 990, k ? 1340 : 1000, 0.18, 0.34, 0.06); if (k) tone("sine", 1980, 1990, 0.25, 0.2, 0.12); }
      if (e.what === "full") [523, 784, 1047, 1568].forEach((f, i) => tone("triangle", f, f, 0.32, 0.26, i * 0.055));
      if (e.what === "dash") { tone("sawtooth", 160, 900, 0.22, 0.22); hiss("bandpass", 700, 5200, 0.3, 0.5, 0.9); }
      if (e.what === "smash") { hiss("lowpass", 3800, 160, 0.6, 1.1, 0.7); tone("sine", 130, 36, 0.5, 0.95); [2093, 2637, 3136, 3951].forEach((f, i) => tone("sine", f, f * 0.98, 0.4, 0.11, 0.04 + i * 0.045)); }
      if (e.what === "slide") hiss("highpass", 1800, 900, 0.12, 0.2);
      if (e.what === "under") { hiss("bandpass", 1200, 6200, 0.16, 0.6, 2.2); tone("triangle", 880, 1175, 0.14, 0.26, 0.02); }
      if (e.what === "hit") { tone("square", 110, 40, 0.35, 0.4); hiss("lowpass", 1500, 120, 0.4, 0.9); }
      if (e.what === "home") [523, 659, 784, 1047].forEach((f, i) => tone("triangle", f, f, 0.5, 0.3, i * 0.11));
      if (e.what === "time") { tone("triangle", 392, 390, 0.35, 0.3); tone("triangle", 262, 260, 0.6, 0.3, 0.25); }
      if (e.what === "ready") tone("sine", 440, 440, 0.12, 0.3); if (e.what === "go") tone("sine", 880, 880, 0.3, 0.36);
    },
  };
}
