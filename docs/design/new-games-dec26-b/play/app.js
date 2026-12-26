// The rough page's shell: menu, levels, the 60-a-second loop, input and sound. Plain shapes on purpose.
{
  const G = JZ, $ = (id) => document.getElementById(id), cv = $("c"), cx = cv.getContext("2d");
  const INFO = {
    flip: ["Hold to flip, let go to land.", ["On the ground, hold down the dips and let go up the slopes to gain speed.", "Hold up the ramp and let go right at the lip for a bigger jump.", "In the air, hold to spin. It takes a moment to stop, so let go early.", "Each extra flip is worth more. Crash and that crater scores nothing."]],
    surf: ["Hold to drop, let go to climb.", ["The fire is breaking behind you, on the left. If it catches you, you’re off.", "Dropping gains speed, climbing spends it. Steep turns let the break catch up, flat ones pull away.", "Points for staying in the glow near the break, and for full turns from bottom to top.", "When the roof comes over, get under it, then race out before it shuts."]],
    bombs: ["Tap the one that blows next.", ["Every bomb drops once a second by the number on its plate. At zero it blows.", "A plate with a plus counts up to 100. A plate with ÷2 halves.", "Cut one on its last beat for the most points.", "Tap the wrong one and the whole rack jumps a beat. Five blasts and you’re out."]],
    match: ["One match. Blow up the lot.", ["Drag the match onto a bomb and let go to light it.", "A blast flies along each arm to the first bomb it meets. Bombs that have gone leave a gap, so later blasts fly further.", "If one bomb has a gold ring it’s loose: tap it to turn it.", "The dotted ones have slow fuses. The match burns down, so don’t wait for ever."]],
    words: ["Smash one letter. It must still be a word.", ["Tap a letter to smash it. Keep going down until nothing’s left to take.", "The dots show how many letters can go. Some words are dead ends.", "Work it out first, then fire them off fast: a run with no pause scores a bonus."]],
  };
  const ORDER = ["flip", "bombs", "surf", "match", "words"];
  let game = null, level = +(localStorage.getItem("jz5-level") || 0), seed = 1, d = null, s = null, act = null, hold = false, on = false, last = 0, acc = 0, fx = null, ptr = null, count = 0;
  let au = null, sound = true;
  const beep = (f, len = 0.08, type = "sine", v = 0.12, to) => {
    if (!sound || !au) return; const t = au.currentTime, o = au.createOscillator(), g = au.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + len);
    g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0001, t + len); o.connect(g).connect(au.destination); o.start(t); o.stop(t + len);
  };
  const boom = (v = 0.3, len = 0.35) => { if (!sound || !au) return; const n = au.createBufferSource(), b = au.createBuffer(1, au.sampleRate * len, au.sampleRate), a = b.getChannelData(0); for (let i = 0; i < a.length; i++) a[i] = (Math.random() * 2 - 1) * (1 - i / a.length) ** 2; const f = au.createBiquadFilter(), g = au.createGain(); f.type = "lowpass"; f.frequency.value = 900; g.gain.value = v; n.buffer = b; n.connect(f).connect(g).connect(au.destination); n.start(); };
  const wake = () => { try { au = au || new (window.AudioContext || window.webkitAudioContext)(); au.resume(); } catch { au = null; } };
  function size() { const r = Math.min(2, devicePixelRatio || 1), b = cv.getBoundingClientRect(); cv.width = b.width * r; cv.height = b.height * r; cx.setTransform(r, 0, 0, r, 0, 0); cv.W = b.width; cv.H = b.height; }
  addEventListener("resize", size);
  const sheet = (html) => { $("sheet").innerHTML = html; $("sheet").classList.add("on"); $("sheet").scrollTop = 0; $("tools").classList.remove("on"); };
  function menu() {
    on = false; game = null; $("name").textContent = "Five games to try"; $("score").textContent = "";
    sheet(`<h1>Five games to try</h1><p>Rough, in plain shapes, so you can feel the controls. Each round is about a minute and scores out of 200.</p>` + ORDER.map((k) => `<button class="pick" data-g="${k}"><b>${G.games[k].name}</b><span>${INFO[k][0]}</span></button>`).join(""));
  }
  function intro(k) {
    game = k; on = false; $("name").textContent = G.games[k].name; $("score").textContent = "";
    sheet(`<h2>${INFO[k][0]}</h2><ul class="how">${INFO[k][1].map((t) => `<li>${t}</li>`).join("")}</ul><div class="lv">${G.LEVELS.map((n, i) => `<button data-l="${i}" aria-pressed="${i === level}">${n}</button>`).join("")}</div><button class="go" data-a="play">Play</button>`);
  }
  function play() { d = G.games[game].deal(seed, level); s = G.games[game].init(d); fx = { parts: [], text: [], shake: 0, cam: null }; act = null; hold = false; ptr = null; $("sheet").classList.remove("on"); $("tools").classList.toggle("on", game === "words"); size(); count = 100; on = true; last = performance.now(); acc = 0; }
  function done() {
    on = false; const r = G.games[game].score(d, s), b = (G.BANDS[game] || [])[level] || [0, 0, 0];
    let extra = ""; if (game === "words") extra = `<p class="note">The way down: ${d.signs.map((w) => G.games.words.wayDown(w).join(" ")).join(" · ")}</p>`;
    if (game === "flip") extra = `<p class="note">Your flips: ${s.flips.map((n) => (n < 0 ? "crash" : n)).join(", ")}. Most possible: ${d.par.join(", ")}.</p>`;
    sheet(`<h2>${G.games[game].name}, ${G.LEVELS[level]}</h2><div class="total">${r.total}<small> of 200</small></div>${r.parts.map((p) => `<div class="part"><span>${p[0]}</span><b>${p[1]} of ${p[2]}</b><i><u style="width:${(100 * p[1]) / p[2]}%"></u></i></div>`).join("")}${extra}<p class="note">Computer test players on this level: a beginner gets about ${b[0]}, a good one ${b[1]}, a great one ${b[2]}.</p><div class="lv">${G.LEVELS.map((n, i) => `<button data-l="${i}" aria-pressed="${i === level}">${n}</button>`).join("")}</div><button class="go" data-a="play">Same round again</button><button class="alt" data-a="new">New round</button><button class="alt" data-a="menu">All five games</button>`);
  }
  $("sheet").addEventListener("click", (e) => {
    const b = e.target.closest("button"); if (!b) return; wake();
    if (b.dataset.g) { location.hash = b.dataset.g; intro(b.dataset.g); }
    else if (b.dataset.l) { level = +b.dataset.l; try { localStorage.setItem("jz5-level", level); } catch {} $("sheet").querySelectorAll("[data-l]").forEach((x) => x.setAttribute("aria-pressed", x === b)); }
    else if (b.dataset.a === "play") play(); else if (b.dataset.a === "new") { seed++; play(); } else if (b.dataset.a === "menu") { history.replaceState(null, "", "#"); menu(); }
  });
  $("menu").onclick = menu; $("snd").onclick = () => { sound = !sound; $("snd").style.opacity = sound ? 1 : 0.4; };
  $("back").onclick = () => (act = { type: "back" }); $("skip").onclick = () => (act = { type: "next" });
  const pos = (e) => { const b = cv.getBoundingClientRect(); return { x: e.clientX - b.left, y: e.clientY - b.top }; };
  cv.addEventListener("pointerdown", (e) => {
    e.preventDefault(); if (!on) return; const p = pos(e); hold = true; ptr = { ...p, x0: p.x, y0: p.y, at: performance.now(), id: e.pointerId }; try { cv.setPointerCapture(e.pointerId); } catch {}
    const hit = G.draw[game].hit; if (hit) { const a = hit(cv, d, s, p); if (a != null) act = a; }
  });
  cv.addEventListener("pointermove", (e) => { if (ptr && ptr.id === e.pointerId) Object.assign(ptr, pos(e)); });
  const up = (e) => {
    hold = false; if (!ptr || !on) { ptr = null; return; }
    const drop = G.draw[game].drop; if (drop && e.type === "pointerup") { const a = drop(cv, d, s, ptr, performance.now() - ptr.at); if (a) act = a; } ptr = null;
  };
  addEventListener("pointerup", up); addEventListener("pointercancel", up); addEventListener("blur", () => { hold = false; ptr = null; });
  addEventListener("keydown", (e) => { if (e.code === "Space") { e.preventDefault(); hold = true; } }); addEventListener("keyup", (e) => { if (e.code === "Space") hold = false; });
  addEventListener("contextmenu", (e) => e.preventDefault()); document.addEventListener("touchmove", (e) => { if (!e.target.closest(".sheet")) e.preventDefault(); }, { passive: false });
  function frame(now) {
    requestAnimationFrame(frame); if (!on) return;
    acc += Math.min(0.1, (now - last) / 1000); last = now;
    while (acc >= 1 / 60) {
      acc -= 1 / 60;
      if (count > 0) { count--; continue; }
      if (s.over) { if (++s.tail > 70 || !(s.tail >= 0)) s.tail = s.tail >= 0 ? s.tail : 0; if (s.tail > 70) { done(); return; } continue; }
      const g = G.games[game]; g.step(d, s, g.input === "hold" ? hold : act); act = null;
      s.events.forEach((e) => G.draw[game].event && G.draw[game].event(e, d, s, fx, { beep, boom }, cv));
    }
    const g = G.games[game];
    $("score").textContent = G.draw[game].live ? G.draw[game].live(d, s) : g.score(d, s).total;
    const u = 1 - (game === "flip" ? (s.i + 0.5) / 6 : s.t / d.limit), bar = $("clock").firstElementChild; bar.style.width = 100 * G.clamp(u, 0, 1) + "%"; bar.style.background = u < 0.14 ? "#e5484d" : u < 0.35 ? "#f28c38" : u < 0.6 ? "#f2d04b" : "#2fbf71";
    if (game === "words") { $("back").disabled = !s.hist.length || s.wait > 0; }
    cx.save(); if (fx.shake > 0) { cx.translate((Math.random() - 0.5) * fx.shake, (Math.random() - 0.5) * fx.shake); fx.shake *= 0.86; if (fx.shake < 0.4) fx.shake = 0; }
    G.draw[game].paint(cx, cv.W, cv.H, d, s, fx, { hold, ptr }); G.draw.fx(cx, fx, cv.W, cv.H); cx.restore();
    if (count > 0) { cx.fillStyle = "rgba(4,6,12,.45)"; cx.fillRect(0, 0, cv.W, cv.H); cx.fillStyle = "#eef2ff"; cx.textAlign = "center"; cx.font = "800 26px Archivo,system-ui"; cx.fillText(INFO[game][0], cv.W / 2, cv.H * 0.4, cv.W - 40); cx.font = "900 64px Archivo,system-ui"; cx.fillStyle = "#e2c07a"; cx.fillText(count > 66 ? "3" : count > 33 ? "2" : "1", cv.W / 2, cv.H * 0.52); }
  }
  const route = () => { const k = location.hash.slice(1); if (G.games[k]) intro(k); else menu(); };
  addEventListener("hashchange", route); size(); route(); requestAnimationFrame(frame);
  G.peek = () => ({ d, s, fx, play, setLevel: (n) => (level = n), setSeed: (n) => (seed = n), skip: () => (count = 0), force: (n) => { for (let i = 0; i < n && !s.over; i++) G.games[game].step(d, s, G.peek.bot(s)); } });
}
