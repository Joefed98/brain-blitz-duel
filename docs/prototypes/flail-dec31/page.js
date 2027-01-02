/** Flail prototype: the thumb, the clock, the sound and the sheets. The rules are sim.cjs, the picture draw.js. */
{
  const S = FlailSim, $ = (id) => document.getElementById(id), canvas = $("game"), stage = $("stage"), ctx = canvas.getContext("2d");
  const GAIN = 1.35; // the game's own: the ship goes 1.35 times as far as the thumb
  const store = { get(k) { try { return localStorage.getItem("flail-proto-" + k); } catch { return null; } }, set(k, v) { try { localStorage.setItem("flail-proto-" + k, v); } catch { /* fine without */ } } };
  let level = S.LEVELS[store.get("level")] ? store.get("level") : "normal", soundOn = store.get("sound") !== "off";
  let s = null, mode = "start", fit = { k: 1, ox: 0, oy: 0 }, size = { w: 390, h: 700, r: 1 }, clock = 0, seen = 0, freeze = 0, wall = 0;
  let view = fresh(), taught = 0;
  function fresh() { return { trail: [], path: [], fade: 0, pathHot: false, heading: -Math.PI / 2, t: 0, aim: null, hint: "", demo: false, endAge: 0 }; }

  /* ---- Sound ---- */
  const audio = { ctx: null, buf: {}, whirr: null };
  function wake() {
    if (!soundOn) return;
    try {
      if (!audio.ctx) {
        audio.ctx = new (window.AudioContext || window.webkitAudioContext)();
        for (const [k, url] of Object.entries(SOUNDS)) {
          const raw = atob(url.split(",")[1]), bytes = Uint8Array.from(raw, (ch) => ch.charCodeAt(0));
          audio.ctx.decodeAudioData(bytes.buffer, (b) => { audio.buf[k] = b; if (k === "whirr") startWhirr(b); }, () => {});
        }
      }
      if (audio.ctx.state !== "running") audio.ctx.resume();
    } catch { audio.ctx = null; }
  }
  function startWhirr(b) {
    const src = audio.ctx.createBufferSource(), gain = audio.ctx.createGain();
    src.buffer = b; src.loop = true; gain.gain.value = 0; src.connect(gain).connect(audio.ctx.destination); src.start();
    audio.whirr = { src, gain };
  }
  function play(k, vol = 0.7, rate = 1) {
    if (!soundOn || !audio.ctx || !audio.buf[k]) return;
    const src = audio.ctx.createBufferSource(), gain = audio.ctx.createGain();
    src.buffer = audio.buf[k]; src.playbackRate.value = rate; gain.gain.value = vol; src.connect(gain).connect(audio.ctx.destination); src.start();
  }
  /** The swing you can hear: the faster the ball, the higher and louder. */
  function whirr() {
    if (!audio.whirr) return;
    const on = soundOn && mode === "play" && s && !s.ended, v = on ? S.speedOf(s) / s.lv.full : 0, at = audio.ctx.currentTime;
    audio.whirr.gain.gain.setTargetAtTime(on ? Math.min(0.42, 0.42 * v * v) : 0, at, 0.04);
    audio.whirr.src.playbackRate.setTargetAtTime(0.55 + Math.min(1.3, v) * 1.05, at, 0.04);
  }
  function hear(e) {
    const cut = Math.max(1, s.cut);
    if (e.k === "kill") play(e.n === S.ARMOUR || e.n === S.BOSS ? "crash" : "hit", 0.8, s.mode === "chain" ? 0.85 : Math.min(2.2, 0.9 + cut * 0.1));
    else if (e.k === "throw") play("throw", 0.35 + e.n * 0.18, 0.75 + e.n * 0.15);
    else if (e.k === "call") play("call", 0.5, 1.2);
    else if (e.k === "catch") { play("catch", 0.8); if (e.n >= S.CUT) play("cut", 0.8, Math.min(1.5, 0.85 + e.n * 0.05)); }
    else if (e.k === "clang") play("clang", 0.7);
    else if (e.k === "blast") play("blast", 0.9);
    else if (e.k === "bossHit") play("crash", 0.9, 0.8);
    else if (e.k === "hurt") play("hurt", 0.9);
    else if (e.k === "wave") play("wave", 0.6);
    else if (e.k === "win") play("win", 0.9);
    else if (e.k === "lost") play("lost", 0.8);
  }

  /* ---- The thumb: a relative drag, so it never has to cover the ship ---- */
  const thumb = { id: null, down: false, fx: 0, fy: 0, bx: 0, by: 0, x: 195, y: 520, queue: [] };
  const world = (e) => { const b = canvas.getBoundingClientRect(); return [(e.clientX - b.left) / fit.k, (e.clientY - b.top) / fit.k]; };
  function down(e) {
    if (mode !== "play" || thumb.id !== null || (e.button || 0) > 0) return;
    e.preventDefault(); wake();
    thumb.id = e.pointerId;
    try { canvas.setPointerCapture(e.pointerId); } catch { /* fine without */ }
    [thumb.fx, thumb.fy] = world(e);
    thumb.bx = thumb.x = s.tx; thumb.by = thumb.y = s.ty;
    thumb.queue.push(true);
  }
  function move(e) {
    if (e.pointerId !== thumb.id) return;
    e.preventDefault();
    const [x, y] = world(e), wx = thumb.bx + (x - thumb.fx) * GAIN, wy = thumb.by + (y - thumb.fy) * GAIN, b = S.BOUNDS;
    thumb.x = S.clamp(wx, b.x0, b.x1); thumb.y = S.clamp(wy, b.y0, b.y1);
    // Held at an edge: start again from there, so it leaves the edge as soon as the thumb turns back.
    if (thumb.x !== wx) thumb.fx = x - (thumb.x - thumb.bx) / GAIN;
    if (thumb.y !== wy) thumb.fy = y - (thumb.y - thumb.by) / GAIN;
  }
  function up(e) { if (e.pointerId !== thumb.id) return; thumb.id = null; thumb.queue.push(false); }
  canvas.addEventListener("pointerdown", down);
  canvas.addEventListener("pointermove", move);
  canvas.addEventListener("pointerup", up);
  // The phone took the touch away (a call, a system swipe): pause, and don't throw.
  canvas.addEventListener("pointercancel", (e) => { if (e.pointerId === thumb.id) { thumb.id = null; pause(); } });
  for (const k of ["touchstart", "touchmove", "touchend"]) stage.addEventListener(k, (e) => { if (e.target === canvas) e.preventDefault(); }, { passive: false });
  for (const k of ["contextmenu", "selectstart", "gesturestart"]) document.addEventListener(k, (e) => e.preventDefault());
  /** One change of the thumb a tick, in order, so a quick tap is never lost. */
  function input() { if (thumb.queue.length) thumb.down = thumb.queue.shift(); return { down: thumb.down, x: thumb.x, y: thumb.y }; }

  /* ---- The picture on the start sheet: one throw, out along a line and home through a cluster ---- */
  const demo = { t: 0, a: 0, let: 0, step: 0 };
  function demoStart() {
    s = S.start(1, "easy"); view = fresh(); view.demo = true;
    const line = [0, 1, 2, 3, 4].map((i) => ({ x: (i - 2) * 36, y: 0, kind: S.DRONE })), blob = [[0, 0], [38, 0], [-38, 0], [19, 33], [-19, 33]].map(([x, y]) => ({ x, y, kind: S.DRONE }));
    const form = (cx, cy, spots) => ({ kind: "show", stay: true, cx, cy, angle: 0, at: 1, spots, spin: 0 });
    s.plan = { ...s.plan, waves: [{ forms: [form(290, 90, line), form(262, 152, blob)], loners: [] }] };
    s.lv = { ...s.lv, creep: 0 }; s.sx = s.tx = 66; s.sy = s.ty = 220; s.bx = 66; s.by = 300; s.inv = 1e9;
    Object.assign(demo, { t: 0, a: 1.6, let: 0, step: 0 });
  }
  function demoInput() {
    demo.t++;
    s.inv = 1e9; s.waveTick = Math.min(s.waveTick, 200);
    if (s.mode === "chain" && !s.throws) {
      demo.step = 0; demo.a += 0.135;
      const look = view.aim;
      if (demo.t > 80 && look && look.hot && look.worth >= 5 && Math.abs(look.angle) < 0.2) { demo.let = demo.t; return { down: false, x: 0, y: 0 }; }
      return { down: true, x: 66 + Math.cos(demo.a) * 34, y: 218 + Math.sin(demo.a) * 34 };
    }
    if (s.mode === "out" && demo.t - demo.let < 44) { demo.step = 1; return { down: false, x: 0, y: 0 }; }
    demo.step = 2;
    if (s.throws && s.mode === "chain") { if (!demo.end) demo.end = demo.t; if (demo.t - demo.end > 70) { demo.end = 0; demoStart(); return demoInput(); } const a = (demo.t - demo.end) * 0.13; return { down: true, x: 100 + Math.cos(a) * 26, y: 212 + Math.sin(a) * 26 }; }
    const k = Math.min(1, (demo.t - demo.let - 44) / 30);
    return { down: true, x: 66 + 34 * k, y: 200 + 12 * k };
  }

  /* ---- The clock ---- */
  function tick() {
    const wasMode = s.mode, before = s.tick;
    if (freeze > 0) { freeze--; return; }
    // The clock waits for the first touch.
    if (mode === "play" && !s.tick && !thumb.queue.length) { view.hint = "Hold, and circle to swing"; return; }
    view.aim = s.mode === "chain" && s.thumb && S.speedOf(s) >= S.THROW_MIN ? S.aim(s) : null;
    S.step(s, view.demo ? demoInput() : input());
    if (s.tick === before) { view.endAge++; }
    // The thumb's lift sets the ship's target where the ship stopped.
    const v = S.speedOf(s), away = s.mode !== "chain", full = s.lv.full;
    view.trail.push([s.bx, s.by, Math.min(1, v / (full * 0.75)), away ? (s.hot ? 1 : Math.min(0.55, s.thrown / full * 0.6)) : S.clamp((v - full * 0.8) / (full * 0.2), 0, 1)]);
    if (view.trail.length > 18) view.trail.shift();
    if (wasMode === "chain" && away) { view.path = [[s.bx, s.by]]; view.pathHot = s.hot; view.fade = 1; }
    else if (away) view.path.push([s.bx, s.by]);
    else view.fade = Math.max(0, view.fade - 0.022);
    const sv = Math.hypot(s.svx, s.svy), want = sv > 0.8 ? Math.atan2(s.svy, s.svx) : away ? view.heading : Math.atan2(s.sy - s.by, s.sx - s.bx), off = ((want - view.heading + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
    view.heading += off * 0.22;
    for (const e of s.events) {
      if (e.t !== s.tick || s.tick === before) continue;
      if (!view.demo) hear(e);
      // Each thing it breaks holds the picture for a beat, so a cut through a crowd is felt ship by ship.
      if (!Draw.calm && s.mode !== "chain") { if (e.k === "kill") freeze = Math.max(freeze, e.n === S.DRONE ? 2 : 5); if (e.k === "bossHit") freeze = 6; }
      if (e.k === "hurt" && !Draw.calm) freeze = 5;
      if (e.k === "catch") taught++;
    }
    if (mode === "play" && !view.demo) {
      view.hint = taught >= 2 ? "" : s.mode === "out" ? "Touch, and fly: it comes home to you" : s.mode === "home" ? "Keep flying: it bends to you" : view.aim && view.aim.hot ? "Let go to throw it" : "Hold, and circle to swing";
      if (s.ended && view.endAge === 100) finish();
    }
  }
  let last = 0;
  function loop(now) {
    requestAnimationFrame(loop);
    let dt = Math.min(100, now - (last || now)); last = now;
    // A 60 a second screen gets exactly one step a frame.
    if (Math.abs(dt - 1000 / 60) < 3) dt = 1000 / 60;
    if (mode === "paused" || !s) { whirr(); return; }
    clock += dt; view.t += dt / 1000;
    let n = 0;
    while (clock >= 1000 / 60 - 0.01 && n++ < 5) { clock -= 1000 / 60; tick(); }
    if (n >= 5) clock = 0;
    fit = Draw.frame(ctx, s, size.w, size.h, size.r, view);
    head(); whirr();
  }

  /* ---- The header ---- */
  const COLOURS = ["#2FBF71", "#8BD86A", "#F2D04B", "#F28C38", "#E5484D"];
  let shownScore = -1, shownArc = "", shownLast = "";
  function head() {
    const t = view.demo ? 0 : s.tick, left = Math.max(0, (S.RUN - t) / 60), sc = view.demo ? 0 : S.score(s).total;
    if (sc !== shownScore) $("score").textContent = shownScore = sc;
    const arc = `${((left / 75) * 100).toFixed(1)} 100`, num = left <= 10 && !s.ended ? String(Math.ceil(left)) : "";
    if (arc !== shownArc) { $("arc").setAttribute("stroke-dasharray", (shownArc = arc)); $("arc").setAttribute("stroke", COLOURS[left <= 10 ? 4 : Math.min(3, Math.floor(((75 - left) / 65) * 4))]); }
    if (num !== shownLast) { $("last").textContent = shownLast = num; $("motif").style.display = num ? "none" : ""; }
    if (view.demo && demo.step !== head.step) { head.step = demo.step; [...$("steps").children].forEach((li, i) => li.classList.toggle("on", i === demo.step)); }
  }

  /* ---- The sheets ---- */
  const show = (id) => ["start", "paused", "result"].forEach((k) => { $(k).hidden = k !== id; });
  function begin() {
    wake();
    store.set("level", level);
    s = S.start((Math.random() * 4294967296) >>> 0, level); view = fresh(); mode = "play"; clock = 0; freeze = 0;
    Object.assign(thumb, { id: null, down: false, queue: [], x: s.tx, y: s.ty });
    show("");
  }
  function pause() { if (mode !== "play" || s.ended) return; mode = "paused"; thumb.queue = []; thumb.id = null; show("paused"); }
  function resume() { wake(); mode = "play"; last = 0; thumb.queue = []; show(""); }
  function home() { mode = "start"; demoStart(); show("start"); }
  const bar = (name, value, max, text, colour, me) => { const d = document.createElement("div"), a = document.createElement("span"), i = document.createElement("i"), b = document.createElement("span"); a.textContent = name; b.textContent = text; i.style.setProperty("--w", `${Math.max(2, (100 * value) / max)}%`); if (colour) i.style.setProperty("--c", colour); if (me) d.className = "me"; d.append(a, i, b); return d; };
  function finish() {
    mode = "result";
    const r = S.score(s), key = `best-${level}`, was = +(store.get(key) || 0), name = level[0].toUpperCase() + level.slice(1), away = s.killed - s.onChain;
    $("how").textContent = s.ended === 1 ? `Cleared in ${(s.tick / 60).toFixed(1)} seconds` : s.ended === 2 ? `Out of shields in wave ${s.wave + 1}` : `Out of time in wave ${s.wave + 1}`;
    $("best").textContent = r.total > was ? (was ? `${name}. Your best here, up from ${was}` : `${name}. Your first score here`) : `${name}. Your best here is ${was}`;
    if (r.total > was) store.set(key, r.total);
    $("total").textContent = r.total;
    $("parts").replaceChildren(bar(`Wrecked, ${s.killed} of ${s.plan.total}`, r.wrecked, 70, `${r.wrecked}/70`), bar("Speed, all waves", r.speed, 70, `${r.speed}/70`), bar(`Big cuts, ${s.cuts} of ${S.CUTS}`, r.cuts, 40, `${r.cuts}/40`), bar("Shields kept", r.shields, 20, `${r.shields}/20`));
    $("stats").textContent = s.throws ? `${s.throws} ${s.throws === 1 ? "throw" : "throws"}, ${(away / s.throws).toFixed(1)} ships a throw, best cut ${Math.max(s.best, s.cut)}.` : "You never let go of the ball.";
    const o = OTHERS[level] || {}, rows = [["Only circles", o.circler], ["Careless throws", o.learner], ["Good", o.good], ["Sharp", o.sharp]].filter((q) => q[1]).map(([n, v]) => ({ n, v }));
    rows.push({ n: "You", v: r.total, me: true }); rows.sort((a, b) => b.v - a.v);
    $("others").replaceChildren(...rows.map((q) => bar(q.n, q.v, 200, String(q.v), q.me ? "#E2C07A" : "#8F9BBF", q.me)));
    show("result"); $("result").scrollTop = 0;
  }
  for (const k of Object.keys(S.LEVELS)) {
    const b = document.createElement("button");
    b.textContent = k[0].toUpperCase() + k.slice(1); b.setAttribute("role", "radio"); b.setAttribute("aria-checked", String(k === level));
    b.onclick = () => { level = k; [...$("levels").children].forEach((q) => q.setAttribute("aria-checked", String(q === b))); };
    $("levels").append(b);
  }
  const sounds = [...document.querySelectorAll(".sound")], mark = () => sounds.forEach((b) => b.setAttribute("aria-checked", String(soundOn)));
  sounds.forEach((b) => { b.onclick = () => { soundOn = !soundOn; store.set("sound", soundOn ? "on" : "off"); mark(); if (soundOn) wake(); }; });
  mark();
  $("play").onclick = $("again").onclick = begin; $("pause").onclick = pause; $("resume").onclick = resume; $("quit").onclick = $("change").onclick = home;
  document.addEventListener("visibilitychange", () => { if (document.hidden) pause(); });

  const sizer = new ResizeObserver(() => {
    const w = stage.clientWidth, h = stage.clientHeight, r = Math.min(2, window.devicePixelRatio || 1);
    if (!w || !h) return;
    size = { w, h, r }; canvas.width = Math.round(w * r); canvas.height = Math.round(h * r);
  });
  sizer.observe(stage);
  home();
  Draw.load(ART).then(() => requestAnimationFrame(loop));
  // For the prototype's own test (play-test.cjs) only.
  window.flailTest = { state: () => s, view: () => view, mode: () => mode, fit: () => fit, sounds: () => Object.keys(audio.buf).length };
}
