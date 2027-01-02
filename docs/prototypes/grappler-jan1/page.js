/** Grappler prototype: the thumb, the clock, the sound and the sheets. The rules are sim.cjs, the camera camera.cjs, the picture draw.js. */
{
  const S = GrapplerSim, $ = (id) => document.getElementById(id), canvas = $("game"), stage = $("stage"), ctx = canvas.getContext("2d");
  const store = { get(k) { try { return localStorage.getItem("grappler-proto-" + k); } catch { return null; } }, set(k, v) { try { localStorage.setItem("grappler-proto-" + k, v); } catch { /* fine without */ } } };
  const FULL = 64, DEAD = 7; // how far the thumb drags for a full pull, and how far it may drift first (screen points)
  let way = store.get("way") === "press" ? "press" : "drag", soundOn = store.get("sound") !== "off";
  let s = null, cam = null, mode = "start", size = { w: 390, h: 700, r: 1 }, clock = 0, entry = BANK[0], dealt = 0, robot = null, ended = 0;
  let resting = false; // after a pause nothing moves until the thumb is back, so he never lets go by accident
  const done = { catch: 0, pull: 0, go: 0, kick: 0, leap: 0, turn: 0 };
  let fx = fresh();
  function fresh() { return { figure: Draw.figure(), trail: [], wind: [], bits: [], rings: [], words: [], pump: 0, line: true, pull: null, hint: "" }; }

  /* ---- Sound ---- */
  const audio = { ctx: null, buf: {}, bed: null, wind: null };
  function wake() {
    if (!soundOn) return;
    try {
      if (!audio.ctx) {
        audio.ctx = new (window.AudioContext || window.webkitAudioContext)();
        for (const [k, url] of Object.entries(SOUNDS)) {
          const bytes = Uint8Array.from(atob(url.split(",")[1]), (ch) => ch.charCodeAt(0));
          audio.ctx.decodeAudioData(bytes.buffer, (b) => { audio.buf[k] = b; if (k === "bed") audio.bed = bedOf(b); }, () => {});
        }
        // The wind past his ears: soft noise, louder with speed.
        const n = audio.ctx.sampleRate * 2, b = audio.ctx.createBuffer(1, n, audio.ctx.sampleRate), d = b.getChannelData(0); let v = 0; for (let i = 0; i < n; i++) { v = v * 0.97 + (Math.random() * 2 - 1) * 0.03; d[i] = v * 6; }
        audio.wind = bedOf(b);
      }
      if (audio.ctx.state !== "running") audio.ctx.resume();
    } catch { audio.ctx = null; }
  }
  function bedOf(b) { const src = audio.ctx.createBufferSource(), gain = audio.ctx.createGain(); src.buffer = b; src.loop = true; gain.gain.value = 0; src.connect(gain).connect(audio.ctx.destination); src.start(); return { src, gain }; }
  function play(k, vol = 0.7, rate = 1) {
    if (!soundOn || !audio.ctx || !audio.buf[k]) return;
    const src = audio.ctx.createBufferSource(), gain = audio.ctx.createGain(); src.buffer = audio.buf[k]; src.playbackRate.value = rate; gain.gain.value = vol; src.connect(gain).connect(audio.ctx.destination); src.start();
  }
  function beds() {
    if (!audio.ctx) return; const on = soundOn && (mode === "play" || mode === "watch") && s, at = audio.ctx.currentTime, v = on ? S.speed(s) : 0;
    if (audio.bed) audio.bed.gain.gain.setTargetAtTime(on ? 0.16 : 0, at, 0.3);
    if (audio.wind) { audio.wind.gain.gain.setTargetAtTime(on ? Math.min(0.5, (v / 24) ** 2 * 0.6) : 0, at, 0.08); audio.wind.src.playbackRate.setTargetAtTime(0.6 + v * 0.05, at, 0.1); }
  }

  /* ---- The thumb. Two ways to pull the rope in; everything else is the same ---- */
  const thumb = { id: null, down: false, y: 0, from: 0, full: FULL, queue: [], held: false, tugging: false, tug: 0, wait: 0 };
  const at = (e) => e.clientY - canvas.getBoundingClientRect().top;
  const grip = (y) => { thumb.from = y; thumb.full = S.clamp(size.h - y - 14, 34, FULL); }; // near the bottom edge a shorter drag is a full pull
  function press(e) {
    if ((mode !== "play" && mode !== "watch") || thumb.id !== null || (e.button || 0) > 0) return;
    e.preventDefault(); wake(); if (mode === "watch") { finish(); return; }
    thumb.id = e.pointerId; try { canvas.setPointerCapture(e.pointerId); } catch { /* fine without */ }
    thumb.y = at(e); grip(thumb.y); thumb.queue.push(true);
  }
  function move(e) { if (e.pointerId !== thumb.id) return; e.preventDefault(); thumb.y = at(e); }
  function lift(e) { if (e.pointerId !== thumb.id) return; thumb.id = null; thumb.queue.push(false); }
  canvas.addEventListener("pointerdown", press); canvas.addEventListener("pointermove", move); canvas.addEventListener("pointerup", lift);
  // The phone took the touch away (a call, a system swipe): pause, and keep hold of the rope.
  canvas.addEventListener("pointercancel", (e) => { if (e.pointerId === thumb.id) { thumb.id = null; pause(); } });
  for (const k of ["touchstart", "touchmove", "touchend"]) stage.addEventListener(k, (e) => { if (e.target === canvas) e.preventDefault(); }, { passive: false });
  for (const k of ["contextmenu", "selectstart", "gesturestart"]) document.addEventListener(k, (e) => e.preventDefault());
  /** One change of the thumb a tick, in order, so a quick tap is never lost. */
  function input() {
    const was = thumb.down; if (thumb.queue.length) thumb.down = thumb.queue.shift();
    const pressed = thumb.down && !was, lifted = was && !thumb.down; let pull = 0;
    if (way === "drag") {
      if (s.mode === S.ROPE && thumb.down) { const d = thumb.y - thumb.from, far = Math.abs(d) - DEAD; pull = far > 0 ? Math.sign(d) * Math.min(1, far / (thumb.full - DEAD)) : 0; }
      return { down: thumb.down, pull: Math.round(pull * 20) / 20 };
    }
    // Press to pull: a tap catches and he hangs on by himself. Press again to pull in; lift to let go.
    if (s.mode === S.ROPE) {
      if (pressed) { thumb.tugging = true; thumb.tug = 0; }
      if (thumb.tugging && thumb.down) { thumb.tug = Math.min(1, thumb.tug + 1 / 8); pull = thumb.tug; }
      if (thumb.tugging && lifted) { thumb.tugging = false; thumb.held = false; } else thumb.held = true;
    } else { thumb.tugging = false; if (pressed) { thumb.held = true; thumb.wait = 45; } else if (!thumb.down && --thumb.wait <= 0) thumb.held = false; if (s.mode === S.RUNNING || s.mode === S.PLANTED || s.mode === S.HELD) thumb.held = thumb.down; }
    return { down: thumb.held, pull: Math.round(pull * 20) / 20 };
  }
  /** A run played back from its list of thumb changes: the demo, and the best run. */
  function replay(log) { let i = 0, now = { down: false, pull: 0 }; return () => { while (i < log.length && log[i][0] <= s.tick) { now = { down: !!log[i][1], pull: log[i][2] }; i++; } return now; }; }

  /* ---- What the picture adds: words, dust, wind, trail. None of it reaches the rules ---- */
  const word = (text, e, c = "#FBEDC4", big = false) => { fx.words = fx.words.filter((w) => w.big !== big).slice(-2); fx.words.push({ text, x: e.x, y: e.y, c, big, t: 0 }); };
  const bits = (x, y, n, c, o = {}) => { for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, v = (o.v || 4) * (0.3 + Math.random()); fx.bits.push({ x, y, vx: Math.cos(a) * v + (o.vx || 0), vy: Math.sin(a) * v + (o.vy || 0), g: o.g ?? 0.25, r: (o.r || 6) * (0.5 + Math.random()), c, leaf: o.leaf, t: 0, life: 26 + Math.random() * 20 }); } };
  const ROUND = ["", "Round!", "Twice round!", "Three times!"];
  function hear(e) {
    const feet = e.y + S.FOOT, gold = "#FBEDC4";
    if (e.k === "catch") { play("catch", 0.7); play("creak", 0.3, 0.9 + Math.random() * 0.2); fx.rings.push({ x: s.ax, y: s.ay, t: 0, g: 2.2, c: gold }); done.catch++; if (way === "drag") grip(thumb.y); }
    else if (e.k === "pull") fx.pull = { at: e.v, sum: 0, n: 0, t: 0 };
    else if (e.k === "go") { play("go", 0.55, 0.9 + e.v * 0.015); done.go++; }
    else if (e.k === "fling") { play("go", 0.8); play("whoosh", 0.9); word("Flung!", e, "#FF8A3D", true); bits(e.x, e.y, 18, "#FFD166", { v: 8, r: 5 }); fx.rings.push({ x: e.x, y: e.y, t: 0, g: 7, c: "#FF8A3D" }); }
    else if (e.k === "turn") { play("whoosh", 0.8, 0.9 + e.v * 0.12); play("gate", 0.5, 0.9 + e.v * 0.15); word(ROUND[e.v] || "Too tight!", { x: s.ax, y: s.ay - 20 }, e.v > 3 ? "#E5484D" : "#FFD166", true); fx.rings.push({ x: s.ax, y: s.ay, t: 0, g: 6, c: "#FFD166" }); done.turn++; }
    else if (e.k === "slack") { play("lost", 0.5); word("Not fast enough", e, "#FFB0A8"); }
    else if (e.k === "tight") { play("crash", 0.6); word("Wound too tight", e, "#FFB0A8"); }
    else if (e.k === "plant") { play("land", 0.5, 1.3); bits(e.x + 30, feet - 20, 6, "#B98A5A", { v: 3 }); }
    else if (e.k === "kick") { play("kick", 0.8); word(e.v > 0.95 ? "Clean kick" : "Kick", e, e.v > 0.95 ? "#22E4FF" : gold); bits(e.x + 30, feet - 24, 12, "#C79A64", { v: 5, vx: -2 }); done.kick++; }
    else if (e.k === "slip") word("Slipped", e, "#FFB0A8");
    else if (e.k === "leap") { play("kick", 0.6, 1.15); word("Leap!", e, "#22E4FF"); bits(e.x, feet, 10, "#8CC84B", { v: 4, leaf: true }); done.leap++; }
    else if (e.k === "hop") play("go", 0.35, 1.2);
    else if (e.k === "land") { play("land", Math.min(0.8, 0.25 + e.v * 0.04)); bits(e.x, feet, 8, "#8CC84B", { v: 3, vy: -1, leaf: true }); }
    else if (e.k === "trip") { play("crash", 0.35, 1.3); bits(e.x + 20, feet - 10, 7, "#B98A5A"); }
    else if (e.k === "bonk" || e.k === "knocked") { play("crash", 0.6); bits(e.x + 20, e.y, 12, "#8CC84B", { leaf: true, v: 6 }); }
    else if (e.k === "leaves") bits(e.x, e.y, 8, "#8CC84B", { leaf: true, v: 3 });
    else if (e.k === "splash") { play("splash", 0.9); word("Splash", e, "#BFEFFF", true); bits(e.x, S.WATER - 20, 28, "#BFEFFF", { v: 8, vy: -7, g: 0.4, r: 7 }); }
    else if (e.k === "birdUp") { play("birdFar", 0.8); word("It's coming", { x: s.x - 60, y: s.y - 60 }, "#FFB0A8", true); }
    else if (e.k === "caught") { play("bird", 0.9); word("Snatched!", e, "#E5484D", true); }
    else if (e.k === "finish") { play("win", 0.9); word("Home!", e, "#FFD166", true); bits(e.x, e.y, 40, "#FFD166", { v: 10 }); }
    else if (e.k === "time") play("lost", 0.8);
  }
  function effects() {
    const v = S.speed(s), z = GrapplerCamera.size(cam);
    Draw.moveFigure(fx.figure, s);
    fx.trail.push([s.x - Math.sin(fx.figure.rot) * 20, s.y + Math.cos(fx.figure.rot) * 20, s.flung || s.turns ? 1 : S.clamp((v - 7) / 9, 0, 0.8)]); if (fx.trail.length > 20) fx.trail.shift(); if (s.mode === S.HELD) fx.trail.length = 0;
    fx.pump *= 0.93;
    if (fx.pull) { const p = fx.pull; if (s.mode === S.ROPE && p.t < 20) { p.t++; if (s.len < fx.len - 0.4) { p.sum += S.pumpAt(s.th); p.n++; fx.pump = Math.max(fx.pump, S.pumpAt(s.th)); } } else { const q = p.n ? p.sum / p.n : 0; if (p.n > 3 && !s.turns && (done.pull < 6 || robot)) { if (q > 0.97) { word("Clean pull", s, "#FFD98A"); done.pull++; } else if (q < 0.7) word(p.at < 0 ? "Pulled early" : "Pulled late", s, "#B5C6DD"); } fx.pull = null; } }
    fx.len = s.len;
    if (!Draw.calm && v > 9 && fx.wind.length < 26 && Math.random() < (v - 7) * 0.05) { const a = s.vx / v, b = s.vy / v, l = 40 + v * 7; fx.wind.push({ x: cam.x + z.w * (0.4 + Math.random() * 0.8), y: cam.y + z.h * Math.random(), dx: -a * l, dy: -b * l, vx: -a * 6, vy: -b * 6, a: 0.16 + v * 0.016, c: s.y < 430 ? "#FFF3C4" : "#D9F5E6", w: 3, t: 0, life: 14 }); }
    for (const w of fx.wind) { w.t++; w.x += w.vx; w.y += w.vy; } fx.wind = fx.wind.filter((w) => w.t < w.life);
    for (const p of fx.bits) { p.t++; p.vy += p.g; p.vx *= 0.97; if (p.leaf) p.vy *= 0.94; p.x += p.vx; p.y += p.vy; } fx.bits = fx.bits.filter((p) => p.t < p.life).slice(-90);
    for (const r of fx.rings) r.t++; fx.rings = fx.rings.filter((r) => r.t < 20);
    for (const w of fx.words) w.t++; fx.words = fx.words.filter((w) => w.t < 48);
  }
  /** One plain line while he is still learning a move; each goes once he has done it twice. */
  function hint() {
    if (mode !== "play") return "";
    if (s.mode === S.ROPE) {
      const q = s.c.rings[s.ring]; if (q.kind === S.WHEEL && done.turn < 2) return way === "drag" ? "Wheel: pull in hard at the bottom and keep hold to go right round" : "Wheel: press at the bottom and hold to go right round";
      if (done.pull < 2 && done.go > 1) return way === "drag" ? "Drag down as he passes the bottom" : "Press as he passes the bottom";
      return done.go < 3 ? (way === "drag" ? "Lift on the way up to let go" : done.pull || thumb.tugging ? "Lift on the way up to let go" : "Press at the bottom, lift on the way up") : "";
    }
    if (s.mode === S.PLANTED && done.kick < 2) return "Tap to kick off";
    if (s.mode === S.RUNNING && done.leap < 2) { const p = s.c.plats[s.on]; return p.x1 - s.x < 420 ? "Tap at the very end to leap" : done.catch < 1 ? "He runs by himself" : ""; }
    if (s.mode === S.AIR && done.catch < 3) return "Hold to catch the lit ring";
    return "";
  }

  /* ---- The clock ---- */
  function tick() {
    const before = s.tick;
    // A race waits for the first touch.
    if (mode === "play" && !s.tick && !thumb.queue.length) { effects(); fx.hint = "Touch to start"; return; }
    if (resting) { if (!thumb.queue.includes(true)) { fx.hint = "Touch to carry on"; return; } resting = false; }
    if (mode === "play" && !s.tick) { thumb.queue.length = 0; if (thumb.id !== null) thumb.queue.push(false); thumb.down = false; }
    s.events.length = 0; S.step(s, robot ? robot() : input());
    if (s.tick !== before) for (const e of s.events) hear(e); else ended++;
    effects(); GrapplerCamera.step(cam, s, S);
    fx.hint = mode === "watch" ? "The best run. Touch to stop" : hint();
    if (s.mode === S.DONE && ended === 80) { if (mode === "start") demo(); else if (mode === "watch" || mode === "play") finish(); }
  }
  let last = 0;
  function loop(now) {
    requestAnimationFrame(loop);
    let dt = Math.min(100, now - (last || now)); last = now; if (Math.abs(dt - 1000 / 60) < 3) dt = 1000 / 60;
    beds(); if (mode === "paused" || mode === "result" || !s) return;
    clock += dt; let n = 0; while (clock >= 1000 / 60 - 0.01 && n++ < 5) { clock -= 1000 / 60; tick(); } if (n >= 5) clock = 0;
    Draw.frame(ctx, size, s, cam, fx, s.tick + ended); if (robot) Draw.thumb(ctx, size, cam.h, s); head();
  }

  /* ---- The header ---- */
  const COLOURS = ["#2FBF71", "#8BD86A", "#F2D04B", "#F28C38", "#E5484D"]; let shown = "", shownArc = "", bar = $("way").children;
  function head() {
    const free = s.limit > S.CLOCK, t = mode === "start" ? 0 : s.tick, left = Math.max(0, (S.CLOCK - t) / 60), text = free ? "No clock" : left > 10 ? String(Math.ceil(left)) : left.toFixed(1);
    if (text !== shown) { $("clock").textContent = shown = text; $("clock").style.color = left <= 10 && !free ? "#FF7A6E" : ""; $("clock").style.fontSize = free ? "17px" : ""; }
    const arc = `${free ? 100 : ((left / 90) * 100).toFixed(1)} 100`; if (arc !== shownArc) { $("arc").setAttribute("stroke-dasharray", (shownArc = arc)); $("arc").setAttribute("stroke", free ? COLOURS[0] : COLOURS[left <= 10 ? 4 : Math.min(3, Math.floor(((90 - left) / 80) * 4))]); }
    bar[0].style.transform = `scaleX(${mode === "start" ? 0 : S.clamp(s.x / s.c.finish, 0, 1).toFixed(4)})`;
    bar[1].style.display = s.bird && mode !== "start" ? "block" : "none"; if (s.bird) bar[1].style.left = `${S.clamp((100 * s.bx) / s.c.finish, 0, 100).toFixed(2)}%`;
    if ($("hint").textContent !== fx.hint) $("hint").textContent = fx.hint;
    if (mode === "start") { const k = s.mode === S.ROPE ? (s.len < s.base * 0.9 ? 1 : 0) : s.mode === S.AIR ? 2 : -1; if (k !== head.k && k >= 0) { head.k = k; [...$("steps").children].forEach((li, i) => li.classList.toggle("on", i === k)); } }
  }

  /* ---- The sheets ---- */
  const show = (id) => { for (const k of ["start", "paused", "result"]) $(k).hidden = k !== id; };
  /** While the start sheet is up the picture is framed in what is left above it. */
  const room = () => (mode === "start" ? Math.max(220, size.h - $("start").offsetHeight) : size.h);
  function put(course, opt) { s = S.start(course, opt); fx = fresh(); ended = 0; clock = 0; resting = false; cam = GrapplerCamera.make(s, size.w, room()); Object.assign(thumb, { id: null, down: false, queue: [], held: false, tugging: false }); }
  function begin(free) { wake(); mode = "play"; robot = null; entry.course ||= S.course(entry.seed); put(entry.course, { limit: free ? 1e9 : S.CLOCK }); show(""); }
  function deal() { let i; do i = Math.floor(Math.random() * BANK.length); while (BANK.length > 1 && i === dealt); dealt = i; entry = BANK[i]; }
  function demo() { entry.course ||= S.course(entry.seed); put(entry.course, {}); robot = replay(entry.log); for (let i = 0; i < 330; i++) { s.events.length = 0; S.step(s, robot()); } cam = GrapplerCamera.make(s, size.w, room()); }
  function home() { mode = "start"; show("start"); deal(); demo(); }
  function watch() { mode = "watch"; put(entry.course, {}); robot = replay(entry.log); show(""); }
  function pause() { if (mode !== "play" || s.mode === S.DONE) return; mode = "paused"; show("paused"); }
  function resume() { wake(); mode = "play"; last = 0; thumb.queue.length = 0; thumb.id = null; resting = true; show(""); }
  const row = (name, value, max, text, colour, me) => { const d = document.createElement("div"), a = document.createElement("span"), i = document.createElement("i"), b = document.createElement("span"); a.textContent = name; b.textContent = text; i.style.setProperty("--w", `${Math.max(2, (100 * value) / max)}%`); if (colour) i.style.setProperty("--c", colour); if (me) d.className = "me"; d.append(a, i, b); return d; };
  const secs = (t) => `${(t / 60).toFixed(1)} s`;
  let mine = null;
  function finish() {
    const watched = mode === "watch"; mode = "result"; robot = null;
    if (!watched) mine = { finished: s.finished, far: s.finished ? 1 : S.clamp(s.x / s.c.finish, 0, 1), score: s.limit > S.CLOCK ? null : S.score(s, entry.best), n: s.n, falls: s.falls };
    const m = mine, free = m.score === null, key = "best-" + entry.seed, was = +(store.get(key) || 0), pc = (v) => `${Math.floor(v * 100)}% of the way`;
    $("how").textContent = m.finished ? (free || m.finished > S.CLOCK ? `Home in ${secs(m.finished)}` : `Home, ${secs(S.CLOCK - m.finished)} to spare`) : `${pc(m.far)}`;
    $("best").textContent = free ? "Practice does not score." : m.score > was ? (was ? `Your best on this course, up from ${was}.` : "Your first go on this course.") : m.score === was && watched ? "Your last race." : `Your best on this course is ${was}.`;
    if (!free && m.score > was) store.set(key, m.score);
    $("total").textContent = free ? "–" : m.score;
    const rows = [["Best run", entry.best], ["Master", entry.master], ["Good", entry.good], ["Beginner", entry.beginner]].map(([n, v]) => ({ n, v })); rows.push({ n: "You", v: m.finished ? m.finished : m.far, me: true });
    const rank = (v) => (v > 1 ? 1e5 - v : v); rows.sort((a, b) => rank(b.v) - rank(a.v));
    $("others").replaceChildren(...rows.map((q) => row(q.n, q.v > 1 ? 1 : q.v, 1, q.v > 1 ? secs(q.v) : pc(q.v).slice(0, -11), q.me ? "#E2C07A" : "#8F9BBF", q.me)));
    const n = m.n; const many = (v, one) => `${v} ${one}${v === 1 ? "" : "s"}`; $("stats").textContent = `${[many(n.catches, "swing"), many(n.pulls, "pull"), many(n.kicks, "kick"), many(n.leaps, "leap"), many(n.flings, "big fling"), many(m.falls, "fall")].join(", ")}.`;
    show("result"); $("result").scrollTop = 0; fx.hint = ""; $("hint").textContent = "";
  }
  const STEPS = { drag: [["Hold", "Catch the lit ring and hang on"], ["Drag down", "Pull in at the bottom for speed"], ["Lift", "On the way up to fly"]], press: [["Tap", "Catch the lit ring, he hangs on"], ["Press", "At the bottom, for speed"], ["Lift", "On the way up to fly"]] };
  function choose(w) {
    way = w; store.set("way", w); for (const b of $("ways").children) b.setAttribute("aria-checked", String(b.dataset.way === w));
    $("steps").replaceChildren(...STEPS[w].map(([a, b]) => { const li = document.createElement("li"), t = document.createElement("b"); t.textContent = a; li.append(t, b); return li; })); head.k = -1;
    $("tell").textContent = "A tap also kicks off a trunk when his feet meet it, and leaps from the gold end of a branch.";
  }
  for (const b of $("ways").children) b.onclick = () => choose(b.dataset.way);
  const sounds = [...document.querySelectorAll(".sound")], mark = () => sounds.forEach((b) => b.setAttribute("aria-checked", String(soundOn)));
  sounds.forEach((b) => { b.onclick = () => { soundOn = !soundOn; store.set("sound", soundOn ? "on" : "off"); mark(); if (soundOn) wake(); }; });
  mark(); choose(way);
  $("play").onclick = () => begin(false); $("practise").onclick = () => begin(true); $("pause").onclick = pause; $("resume").onclick = resume; $("quit").onclick = home;
  $("again").onclick = () => begin(s.limit > S.CLOCK); $("next").onclick = () => { deal(); begin(false); }; $("watch").onclick = () => { wake(); watch(); };
  document.addEventListener("visibilitychange", () => { if (document.hidden) pause(); });
  new ResizeObserver(() => { const w = stage.clientWidth, h = stage.clientHeight, r = Math.min(2, window.devicePixelRatio || 1); if (!w || !h) return; size = { w, h, r }; canvas.width = Math.round(w * r); canvas.height = Math.round(h * r); if (cam) { cam.w = w; cam.h = room(); } }).observe(stage);
  size = { w: stage.clientWidth || 390, h: stage.clientHeight || 700, r: 1 };
  home(); requestAnimationFrame(loop);
  // For the prototype's own test (play-test.cjs) only.
  window.grapplerTest = { state: () => s, cam: () => cam, mode: () => mode, fx: () => fx, size: () => size, entry: () => entry, use: (i) => { entry = BANK[i]; }, sounds: () => Object.keys(audio.buf).length };
}
