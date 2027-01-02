/* The Divide prototype: every sound is made on the phone with Web Audio, no files. Placeholders, not the game's real cues. */
globalThis.DivideSound = (() => {
  let ac = null, out = null, on = true, hum = null, humG = null, hiss = null, hissG = null, hissF = null, chg = null, chgG = null;
  try { on = localStorage.getItem("divide-proto-sound") !== "off"; } catch { /* private mode */ }
  function wake() {
    if (!ac) {
      const AC = globalThis.AudioContext || globalThis.webkitAudioContext;
      if (!AC) return;
      ac = new AC();
      out = ac.createGain(); out.gain.value = on ? 0.55 : 0;
      const lim = ac.createDynamicsCompressor(); out.connect(lim); lim.connect(ac.destination);
      hum = ac.createOscillator(); hum.type = "triangle"; hum.frequency.value = 110; humG = ac.createGain(); humG.gain.value = 0; hum.connect(humG); humG.connect(out); hum.start();
      chg = ac.createOscillator(); chg.type = "sawtooth"; chg.frequency.value = 62; const lp = ac.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 420; chgG = ac.createGain(); chgG.gain.value = 0; chg.connect(lp); lp.connect(chgG); chgG.connect(out); chg.start();
      const buf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate), d = buf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      wake.noise = buf;
      hiss = ac.createBufferSource(); hiss.buffer = buf; hiss.loop = true; hissF = ac.createBiquadFilter(); hissF.type = "bandpass"; hissF.frequency.value = 1800; hissF.Q.value = 0.8; hissG = ac.createGain(); hissG.gain.value = 0; hiss.connect(hissF); hissF.connect(hissG); hissG.connect(out); hiss.start();
    }
    if (ac.state !== "running") ac.resume().catch(() => {});
  }
  function tone(f, to, dur, type, g, when = 0) {
    if (!ac || !on) return;
    const t = ac.currentTime + when, o = ac.createOscillator(), a = ac.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, to), t + dur);
    a.gain.setValueAtTime(0.0001, t); a.gain.exponentialRampToValueAtTime(g, t + 0.008); a.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(a); a.connect(out); o.start(t); o.stop(t + dur + 0.02);
  }
  function burst(f, to, dur, g, when = 0) {
    if (!ac || !on) return;
    const t = ac.currentTime + when, n = ac.createBufferSource(), b = ac.createBiquadFilter(), a = ac.createGain();
    n.buffer = wake.noise; b.type = "lowpass"; b.frequency.setValueAtTime(f, t); b.frequency.exponentialRampToValueAtTime(to, t + dur);
    a.gain.setValueAtTime(g, t); a.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    n.connect(b); b.connect(a); a.connect(out); n.start(t, Math.random() * 0.5, dur + 0.05);
  }
  const say = {
    leave: () => tone(520, 880, 0.07, "triangle", 0.12),
    fire: () => { burst(5200, 900, 0.28, 0.5); tone(300, 90, 0.25, "sawtooth", 0.16); },
    /** A cut's thump grows with its size. */
    cut: (p) => { const k = Math.min(1, p / 0.25); tone(190 - 90 * k, 46, 0.2 + 0.45 * k, "sine", 0.35 + 0.45 * k); burst(1200 + 2600 * k, 160, 0.16 + 0.5 * k, 0.14 + 0.3 * k); const n = 1 + Math.round(4 * k); for (let i = 0; i < n; i++) tone(392 * 1.26 ** i, 392 * 1.26 ** i, 0.22, "triangle", 0.13, 0.05 + i * 0.055); },
    cage: () => { tone(1400, 120, 0.3, "square", 0.12); burst(900, 120, 0.3, 0.5); tone(98, 50, 0.4, "sine", 0.6, 0.03); },
    charge: () => { for (let i = 0; i < 4; i++) tone(220 * 1.5 ** i, 240 * 1.5 ** i, 0.18, "sawtooth", 0.07, 0.14 + i * 0.06); },
    bolt: () => { burst(9000, 200, 0.7, 0.9); tone(1900, 60, 0.22, "sawtooth", 0.22); tone(70, 34, 0.8, "sine", 0.7); },
    beacon: () => { tone(988, 988, 0.12, "triangle", 0.2, 0.1); tone(1319, 1319, 0.35, "triangle", 0.2, 0.19); },
    hit: () => { burst(3000, 90, 0.6, 0.8); tone(260, 40, 0.6, "sawtooth", 0.3); },
    won: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, f, 0.5, "triangle", 0.2, 0.15 + i * 0.1)),
    over: () => [392, 311, 233].forEach((f, i) => tone(f, f * 0.97, 0.4, "triangle", 0.18, 0.2 + i * 0.16)),
    tick: () => tone(1200, 1200, 0.04, "square", 0.05),
  };
  return {
    wake, say,
    get on() { return on; },
    set(v) { on = v; try { localStorage.setItem("divide-proto-sound", v ? "on" : "off"); } catch { /* private mode */ } wake(); if (out) out.gain.value = v ? 0.55 : 0; },
    /** The held sounds: the wire's hum climbs as you go further, the fire hisses louder as it closes. */
    hold(wire, near, charged) {
      if (!ac) return;
      const t = ac.currentTime;
      humG.gain.setTargetAtTime(wire > 0 ? 0.05 + Math.min(0.07, wire * 0.002) : 0, t, 0.04);
      hum.frequency.setTargetAtTime(130 + wire * 7, t, 0.06);
      hissG.gain.setTargetAtTime(near > 0 ? 0.1 + 0.35 * near : 0, t, 0.03);
      hissF.frequency.setTargetAtTime(1200 + 3800 * near, t, 0.05);
      chgG.gain.setTargetAtTime(charged ? 0.09 : 0, t, 0.08);
    },
  };
})();
