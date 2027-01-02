/* Return to Sender prototype: the page. The thumb, the clock, the sounds and the screens round the game. */
(function () {
  "use strict";
  var S = globalThis.Sender, D = globalThis.Draw, ART = globalThis.ART, $ = function (id) { return document.getElementById(id); };
  var canvas = $("c"), c = canvas.getContext("2d", { alpha: false }), world = $("world");
  var view = { cw: 1, ch: 1, k: 1, x: 0, y: 0, css: 1 };
  var calm = !!(window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches);
  D.calm(calm);
  /** How far above a thumb the well opens, world px (as in the game today), so what swings stays in sight. */
  var THUMB = 70;
  var WHAT = {
    easy: "Slow ships and no armour. The line turns gold when a throw will go home.",
    normal: "Ships drift. Some wear steel plates: only a three lap throw goes through. The line still turns gold.",
    hard: "Quicker ships that weave, and no gold line: you lead the shot yourself.",
    expert: "The quickest ships, the untidiest volleys, more armour and the shortest hold.",
  };

  function keep(k, v) {
    try {
      if (v === undefined) return localStorage.getItem("sender-proto-" + k);
      localStorage.setItem("sender-proto-" + k, v);
    } catch (e) {}
    return null;
  }
  var level = keep("level") in S.LEVELS ? keep("level") : "easy", loud = keep("sound") !== "off";
  var game = null, playing = false, paused = false, fx = {}, queue = [], acc = 0, then = 0, shown = false, offAt = 0, offs = [], long = 0, learned = 0, lastWell = { x: 195, y: 470 };

  /* ------------------------------------------------ the picture's size */
  function size() {
    var w = world.clientWidth, h = world.clientHeight, dpr = Math.min(2, window.devicePixelRatio || 1);
    if (!w || !h) return;
    view.cw = canvas.width = Math.round(w * dpr);
    view.ch = canvas.height = Math.round(h * dpr);
    view.k = Math.min(view.cw / S.W, view.ch / S.H);
    view.x = (view.cw - S.W * view.k) / 2;
    view.y = Math.max(0, Math.min((view.ch - S.H * view.k) / 2, 30 * view.k));
    view.css = view.k / dpr;
    D.layers(view);
    // The box with everything under it fits the screen.
    var box = Math.min(1, (w - 24) / 352, Math.max(0.6, (h - 262) / 393));
    $("fit").style.cssText = "width:" + 352 * box + "px;height:" + 393 * box + "px";
    $("box").style.transform = "translateX(-50%) scale(" + box + ")";
  }

  /* ------------------------------------------------ sound: the app's own library sounds, and a hum */
  var ear = null, clips = {}, hum = null;
  function wake() {
    if (!ear) {
      var A = window.AudioContext || window.webkitAudioContext;
      if (!A) return;
      ear = new A();
      Object.keys(ART.sounds).forEach(function (n) {
        var raw = atob(ART.sounds[n]), b = new Uint8Array(raw.length);
        for (var i = 0; i < raw.length; i++) b[i] = raw.charCodeAt(i);
        ear.decodeAudioData(b.buffer, function (d) { clips[n] = d; }, function () {});
      });
      var o = ear.createOscillator(), o2 = ear.createOscillator(), g = ear.createGain(), f = ear.createBiquadFilter();
      o.type = "sawtooth";
      o2.type = "sine";
      f.type = "lowpass";
      f.frequency.value = 240;
      g.gain.value = 0;
      o.connect(f);
      o2.connect(f);
      f.connect(g);
      g.connect(ear.destination);
      o.start();
      o2.start();
      hum = { o: o, o2: o2, g: g, f: f };
    }
    if (ear.state !== "running" && ear.resume) ear.resume().catch(function () {});
  }
  function play(n, vol, rate, later) {
    if (!loud || !ear || !clips[n]) return;
    var b = ear.createBufferSource(), g = ear.createGain();
    b.buffer = clips[n];
    b.playbackRate.value = rate || 1;
    g.gain.value = vol;
    b.connect(g);
    g.connect(ear.destination);
    b.start(ear.currentTime + (later || 0));
  }
  function note(hz, at, len, vol) {
    if (!loud || !ear) return;
    var o = ear.createOscillator(), g = ear.createGain(), t = ear.currentTime + at;
    o.type = "triangle";
    o.frequency.value = hz;
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0008, t + len);
    o.connect(g);
    g.connect(ear.destination);
    o.start(t);
    o.stop(t + len + 0.05);
  }
  function humming(on) {
    if (!hum) return;
    var w = game && game.well, f = w ? S.frontOf(game) || game.held[0] : null, n = f ? Math.min(3, S.laps(f)) : 0, t = ear.currentTime;
    // It climbs with the front one's laps, and drops away while the thumb is off.
    hum.g.gain.setTargetAtTime(on && loud && w ? (w.off > 0 ? 0.015 : 0.05 + 0.015 * n) : 0, t, 0.03);
    hum.o.frequency.setTargetAtTime(48 + 20 * n, t, 0.06);
    hum.o2.frequency.setTargetAtTime(96 + 40 * n, t, 0.06);
    hum.f.frequency.setTargetAtTime(210 + 170 * n, t, 0.06);
  }
  var LADDER = [1, 1.12, 1.26, 1.5, 1.68];
  function hear(m) {
    var k = m.k;
    if (k === "fire") play("arc_retro_blip", 0.22, 0.7);
    else if (k === "well") play("arc_retro_note", 0.35, 0.8);
    else if (k === "catch") play("arc_pickup", 0.45, 0.85 + 0.08 * m.n);
    else if (k === "throw") play("arc_thruster", 0.4 + 0.12 * m.power, 1.5 - 0.16 * m.power), m.how === "blink" && play("arc_retro_blip", 0.5, 1.7);
    else if (k === "lap" && m.front) play("arc_retro_note", 0.4, 1.1 + 0.22 * m.n);
    else if (k === "snap") play("arc_lose_life", 0.6, 1.1);
    else if (k === "burst") play("arc_retro_explode", 0.35, 1.3);
    else if (k === "hit") play("arc_retro_hit", 0.6);
    else if (k === "strip") play("arc_wood_knock", 0.7, 0.8), play("arc_retro_hit", 0.5, 1.2);
    else if (k === "armour") play("arc_wood_knock", 0.6, 1.3);
    else if (k === "sunk") play("arc_retro_explode", m.own ? 0.8 : 0.6, m.own ? 1 : 1.15), m.own && play("arc_retro_coin", 0.35, 1);
    else if (k === "chain") play("arc_retro_coin", 0.7, LADDER[Math.min(4, m.n - 1)]);
    else if (k === "crack") play("arc_retro_hit", 0.85, 0.8), play("arc_retro_explode", 0.4, 1.2);
    else if (k === "dome") play("arc_retro_explode", 0.9, 0.7);
    else if (k === "wave") play("arc_retro_note", 0.45, 1.2);
    else if (k === "win") play("arc_retro_pickup", 0.8);
    else if (k === "lost") play("arc_retro_explode", 0.9, 0.6);
    else if (k === "full") {
      play("gem.starBurst", 0.9);
      play("moment.reveal.shimmer", 0.6, 1, 0.25);
      for (var i = 0; i < m.n; i++) note([392, 494, 587, 784, 988][i], 0.09 + i * 0.11, 0.5, 0.16);
      [392, 494, 587, 784].forEach(function (hz) { note(hz, 0.1 + m.n * 0.11, 1.6, 0.1); });
    }
  }

  /* ------------------------------------------------ the thumb */
  var id = null;
  function place(e) {
    var r = canvas.getBoundingClientRect();
    return { x: (e.clientX - r.left - view.x * (r.width / view.cw)) / view.css, y: (e.clientY - r.top - view.y * (r.height / view.ch)) / view.css - (e.pointerType === "mouse" ? 0 : THUMB) };
  }
  function push(k, e) {
    var p = place(e);
    queue.push({ k: k, x: p.x, y: p.y });
  }
  canvas.addEventListener("pointerdown", function (e) {
    if (!playing || paused || id !== null) return;
    e.preventDefault();
    id = e.pointerId;
    try { canvas.setPointerCapture(id); } catch (x) {}
    if (offAt) {
      var ms = performance.now() - offAt;
      if (ms >= 1000 * S.FEEL.blink / 60 && ms < 330) long++;
      fx.off = ms;
      offAt = 0;
    }
    push("down", e);
  });
  canvas.addEventListener("pointermove", function (e) {
    if (e.pointerId === id) push("move", e);
  });
  function up(e) {
    if (e.pointerId !== id) return;
    id = null;
    push("up", e);
    offAt = game && game.well && game.held.length ? performance.now() : 0;
  }
  canvas.addEventListener("pointerup", up);
  canvas.addEventListener("pointercancel", up);
  // No page zoom, scroll or text loupe under a quick double tap.
  ["touchstart", "touchmove", "touchend"].forEach(function (n) {
    canvas.addEventListener(n, function (e) { if (e.cancelable) e.preventDefault(); }, { passive: false });
  });
  ["contextmenu", "gesturestart", "dblclick", "selectstart"].forEach(function (n) { document.addEventListener(n, function (e) { e.preventDefault(); }); });

  /* ------------------------------------------------ the run */
  function begin() {
    wake();
    var seed = 0;
    try { seed = crypto.getRandomValues(new Uint32Array(1))[0]; } catch (e) { seed = (Math.random() * 4294967296) >>> 0; }
    if (globalThis.SEED !== undefined) seed = globalThis.SEED;
    game = S.init(seed, level);
    fx = {};
    queue = [];
    offs = [];
    long = 0;
    offAt = 0;
    id = null;
    acc = 0;
    playing = true;
    paused = shown = false;
    $("start").hidden = $("end").hidden = $("pause").hidden = true;
    $("stop").style.visibility = "visible";
    dial();
  }
  function hold(on) {
    if (!playing || !game || game.ended) return;
    paused = on;
    $("pause").hidden = !on;
    if (on) {
      // A thumb on the screen as it stops has let go.
      if (id !== null) queue.push({ k: "up", x: lastWell.x, y: lastWell.y });
      id = null;
    }
    humming(false);
  }

  /** The last one of a volley, nearly home: time draws out. */
  function closing() {
    for (var i = 0; i < game.shots.length; i++) {
      var m = game.shots[i], v = game.volleys[m.volley], q = S.shipOf(game, m.colour);
      if (m.home && q && v && !v.lost && v.size >= 3 && v.home === v.size - 1 && Math.hypot(q.x - m.x, q.y - m.y) < 150) return true;
    }
    return false;
  }
  function rate() {
    if (calm) return 1;
    if (fx.full && fx.fullAge < 1700) return fx.fullAge < 1150 ? 0.12 : 0.12 + 0.88 * ((fx.fullAge - 1150) / 550);
    return closing() ? 0.4 : 1;
  }

  function tick() {
    var ev = queue;
    queue = [];
    var had = game.blinks.length;
    S.step(game, ev);
    if (game.blinks.length > had) {
      offs.push(fx.off || 0);
      learned++;
    }
    if (game.well) lastWell = { x: game.well.x, y: game.well.y };
    for (var i = 0; i < game.said.length; i++) {
      var m = game.said[i];
      if (m.t !== game.t) continue;
      hear(m);
      if (m.k === "full") {
        fx.full = { paths: m.paths, from: { x: lastWell.x, y: lastWell.y } };
        fx.fullAge = 0;
      }
    }
  }

  /** The first volleys of a sitting say what to do, until two blinks have been made. */
  function hint(dt) {
    var s = game, t = null, f = S.frontOf(s);
    if (learned < 2 && !s.ended && s.wave >= 0 && s.wave < 3 && !(fx.full && fx.fullAge < 2500)) {
      if (!s.well && s.falling.some(function (m) { return m.y > 200; })) t = ["Hold your thumb under them", "The well opens above it"];
      else if (s.well && s.held.length && !f) t = ["Keep holding", "It swings faster every lap"];
      else if (s.well && f) t = s.o.gold ? ["Blink when the line turns gold", "Off and straight back on throws one"] : ["Blink as the line passes its ship", "Off and straight back on throws one"];
    }
    if (t) fx.hint = { lines: t, a: Math.min(1, (fx.hint ? fx.hint.a : 0) + dt / 180) };
    else if (fx.hint && (fx.hint.a -= dt / 180) <= 0) fx.hint = null;
  }

  var TIMER = ["#2fbf71", "#8bd86a", "#f2d04b", "#f28c38"], was = "";
  function dial() {
    var left = game ? Math.max(0, S.RUN - game.t) / 60 : 75, late = left <= 10, n = Math.ceil(left), now = game ? S.score(game) : 0;
    $("arc").setAttribute("stroke-dasharray", (100 * left) / 75 + " 200");
    $("arc").setAttribute("stroke", late ? "#e5484d" : TIMER[Math.min(3, Math.floor(((75 - left) / 65) * 4))]);
    var key = late + ":" + (late ? n : "") + ":" + now;
    if (key === was) return;
    was = key;
    $("last").hidden = !late;
    $("last").textContent = late ? n : "";
    document.querySelector(".motif").style.visibility = late ? "hidden" : "visible";
    $("score").textContent = now;
  }

  function finish() {
    shown = true;
    playing = false;
    $("stop").style.visibility = "hidden";
    var s = game, parts = S.parts(s), total = S.score(s), best = Number(keep("best-" + s.level) || 0), fresh = total > best;
    if (fresh) keep("best-" + s.level, total);
    $("total").textContent = total;
    $("parts").innerHTML = parts.map(function (p) { return "<div><span>" + p.name + "</span><span><b>" + p.got + "</b><i> of " + p.max + "</i></span></div>"; }).join("");
    $("line").textContent = (s.ended === 1 ? "City saved. " : s.ended === 2 ? "The city fell. " : "Time ran out. ") + s.returned + " of " + s.plan.ships + " sunk by their own fire";
    var mean = offs.length ? Math.round(offs.reduce(function (a, b) { return a + b; }, 0) / offs.length) : 0;
    $("stats").innerHTML =
      "<b>" + s.full + "</b> full house" + (s.full === 1 ? "" : "s") + ". " + (fresh ? "Your best on " + s.o.name + " so far." : best ? "Your best on " + s.o.name + " is <b>" + best + "</b>." : "") + "<br>" +
      (offs.length ? "<b>" + offs.length + "</b> blink" + (offs.length === 1 ? "" : "s") + ", thumb off for <b>" + mean + " ms</b> on average (under 200 counts)." : "No blinks this time: off and straight back on throws just one.") +
      (long ? "<br><b>" + long + "</b> lift" + (long === 1 ? "" : "s") + " came back a touch too late and threw everything." : "") +
      "<br>Rough prototype. The sky is dealt fresh each time.";
    $("end").hidden = false;
    $("end").scrollTop = 0;
  }

  function loop(now) {
    requestAnimationFrame(loop);
    var dt = Math.min(100, now - then);
    then = now;
    if (!game) return;
    if (playing && !paused) {
      if (!game.ended) {
        acc += (dt * 60 * rate()) / 1000;
        for (var n = 0; acc >= 1 && n < 6; n++, acc--) if (!game.ended) tick();
        if (acc > 6) acc = 0;
        hint(dt);
      } else {
        fx.hint = null;
        fx.endAge = (fx.endAge || 0) + dt;
        if (fx.endAge > 2100 && !shown) finish();
      }
      if (fx.full) {
        fx.fullAge += dt;
        if (fx.fullAge > 2500) fx.full = null;
      }
      dial();
      humming(!game.ended);
    } else if (!shown) return;
    D.frame(c, view, game, fx);
  }

  /* ------------------------------------------------ the screens */
  var SPEAKER = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9.5v5h3.5L12 18.5v-13L7.500 9.500z" fill="currentColor"/>';
  function sounds() {
    document.querySelectorAll(".sound").forEach(function (b) {
      b.innerHTML = SPEAKER + (loud ? '<path d="M15.500 9a4.200 4.200 0 0 1 0 6M18 6.500a8 8 0 0 1 0 11"/></svg>' : '<path d="M16 9.500l5 5M21 9.500l-5 5"/></svg>') + (b.classList.contains("words") ? "<span>" + (loud ? "Sound on" : "Sound off") + "</span>" : "");
      b.setAttribute("aria-pressed", String(loud));
      b.setAttribute("aria-label", loud ? "Sound on. Turn it off" : "Sound off. Turn it on");
    });
  }
  function levels() {
    document.querySelectorAll(".levels").forEach(function (box) {
      box.innerHTML = Object.keys(S.LEVELS).map(function (l) { return '<button type="button" role="radio" aria-checked="' + (l === level) + '" data-l="' + l + '">' + S.LEVELS[l].name + "</button>"; }).join("");
    });
    document.querySelectorAll(".what").forEach(function (p) { p.textContent = WHAT[level]; });
  }
  document.addEventListener("click", function (e) {
    var b = e.target.closest && e.target.closest("button");
    if (!b) return;
    if (b.dataset.l) {
      level = b.dataset.l;
      keep("level", level);
      levels();
    } else if (b.classList.contains("play")) begin();
    else if (b.classList.contains("sound")) {
      loud = !loud;
      keep("sound", loud ? "on" : "off");
      wake();
      sounds();
    } else if (b.id === "stop") hold(true);
    else if (b.id === "carry") hold(false);
    else if (b.id === "quit") menu();
  });
  function menu() {
    playing = paused = shown = false;
    $("pause").hidden = $("end").hidden = true;
    $("start").hidden = false;
    $("stop").style.visibility = "hidden";
    humming(false);
    still();
  }
  /** The start screen's picture: a quiet sky. */
  function still() {
    game = null;
    dial();
    var s = S.init(5, "easy");
    D.frame(c, view, s, {});
  }
  document.addEventListener("visibilitychange", function () { if (document.hidden) hold(true); });

  /* ------------------------------------------------ off we go */
  var left = Object.keys(ART.pictures).length;
  Object.keys(ART.pictures).forEach(function (n) {
    var i = new Image();
    i.onload = i.onerror = function () {
      if (i.width) D.art[n] = i;
      if (--left === 0) resized();
    };
    i.src = ART.pictures[n];
  });
  $("boxart").src = ART.box;
  function resized() {
    size();
    if (!game) still();
    else if (!playing || paused) D.frame(c, view, game, fx);
  }
  window.addEventListener("resize", resized);
  if (window.ResizeObserver) new ResizeObserver(resized).observe(world);
  $("stop").style.visibility = "hidden";
  levels();
  sounds();
  resized();
  requestAnimationFrame(loop);
  globalThis.PROTO = { get game() { return game; }, get view() { return view; }, get fx() { return fx; }, set game(g) { game = g; } };
})();
