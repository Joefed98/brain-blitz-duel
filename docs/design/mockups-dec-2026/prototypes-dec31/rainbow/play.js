// Rainbow Bridge prototype: the page. The rules are in sim.js; this file draws them, listens to the thumb and keeps the clock.
{
  const $ = (q) => document.querySelector(q);
  const { W, H, R, HALF, REACH, LEVELS, KINDS, ASK, clamp } = RB;
  const TAU = Math.PI * 2, NAVY = "#17143A", RED = "#FF4D5E", MINT = "#7DFFB0", GOLD = "#FFE27A";
  const BANDS = ["#FF3B4E", "#FF8A1F", "#FFD923", "#35D05A", "#28B4FF", "#4B62FF", "#A44BFF"];
  const INK = ["#FF1F3D", "#FF7A00", "#FFD400", "#12C94A", "#00A6FF", "#4456FF", "#B03CFF"];
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- feel: the numbers to tune under a thumb ---------- */
  const PULL_PX = 130;        // px of thumb for a whole pull
  const LEAN_PER_PX = 0.55;   // degrees a throw leans for each px of thumb sideways
  const BOW_PX = 78;          // px a whole pull bends the bridge
  const LIFT_MS = 45;         // a thumb slips as it lifts: the pull is read this long before
  // Three ways of taking hold were tried; "anywhere" is the one kept. The others open with #grip-ring or #grip-bridge.
  // The three ways of taking hold that were tried. The first is the one to judge; the others are there to compare.
  const GRIPS = { anywhere: ["Anywhere", "pull down anywhere to bend the bridge."], ring: ["A ring", "pull the ring below the bridge."], bridge: ["The bridge itself", "put your thumb on the bridge and pull it down."] };
  let GRIP = GRIPS[location.hash.slice(6)] ? location.hash.slice(6) : "anywhere";
  const RING_DROP = 92, RING_REACH = 40, LINE_REACH = 34;

  const keep = { get: (k, d) => { try { return localStorage.getItem("rainbow-pluck-" + k) ?? d; } catch { return d; } }, set: (k, v) => { try { localStorage.setItem("rainbow-pluck-" + k, v); } catch {} } };
  let level = LEVELS[keep.get("level", "easy")] ? keep.get("level", "easy") : "easy";

  /* ---------- pictures ---------- */
  const art = {};
  for (const n of ["bird-down", "bird-up", "coin", "island", "pot", "spout", "captain-wait", "captain-cheer", "captain-crouch"]) {
    art[n] = new Image();
    art[n].src = `art/${n}.webp`;
  }
  const ready = (i) => i.complete && i.naturalWidth > 0;

  /* ---------- sound ---------- */
  const sound = (() => {
    let on = keep.get("sound", "1") === "1", ctx = null, out = null, roll = null, creak = null;
    const bufs = {};
    // The app's own files (the page kept its own copies in snd/ on the prototype branch; sound-manifest-check wants one copy of each, in public/).
    const files = {
      bird: "inkbridge.birdScatter", draw: "inkbridge.draw", fail: "move.softFall", land: "arc_marble_clink", loss: "inkbridge.finish.loss", nope: "ui.nope", par: "inkbridge.parFlourish",
      pot: "inkbridge.pot", release: "marble.release", roll: "arc_marble_roll", whistle: "inkbridge.missWhistle", win: "inkbridge.finish.win", wobble: "inkbridge.coinWobble",
    };
    const names = Object.keys(files);
    function wake() {
      if (!on) return;
      if (!ctx) {
        const A = window.AudioContext || window.webkitAudioContext;
        if (!A) return;
        ctx = new A();
        out = ctx.createGain();
        out.gain.value = 0.8;
        out.connect(ctx.destination);
        for (const n of names) fetch(`../../../../../public/sounds/${files[n]}.mp3`).then((r) => r.arrayBuffer()).then((b) => ctx.decodeAudioData(b)).then((b) => { bufs[n] = b; }).catch(() => {});
      }
      if (ctx.state !== "running") ctx.resume().catch(() => {});
    }
    function play(n, vol = 1, rate = 1) {
      if (!on || !ctx || !bufs[n]) return null;
      const s = ctx.createBufferSource(), g = ctx.createGain();
      s.buffer = bufs[n];
      s.playbackRate.value = rate;
      g.gain.value = vol;
      s.connect(g).connect(out);
      s.start();
      return { s, g };
    }
    /** The string itself: lower for a longer bridge, brighter for a harder pull, dull when it was let go at the wrong time. */
    function twang(len, power, clean) {
      if (!on || !ctx) return;
      const t = ctx.currentTime, f = 340 - len * 0.9, n = clean ? [1, 2, 3.01] : [1, 1.5];
      n.forEach((k, i) => {
        const o = ctx.createOscillator(), g = ctx.createGain();
        o.type = i ? "sine" : "triangle";
        o.frequency.setValueAtTime(f * k * (1 + power * 0.35), t);
        o.frequency.exponentialRampToValueAtTime(f * k, t + 0.09);
        const v = (0.12 + power * 0.22) / (1 + i * 1.6) * (clean ? 1 : 0.5);
        g.gain.setValueAtTime(0.0001, t);
        g.gain.exponentialRampToValueAtTime(v, t + 0.006);
        g.gain.exponentialRampToValueAtTime(0.0001, t + (clean ? 0.55 : 0.16) / (1 + i * 0.5));
        o.connect(g).connect(out);
        o.start(t);
        o.stop(t + 0.7);
      });
    }
    /** A quiet rising tone while the bridge is held. */
    function strain(amount) {
      if (!on || !ctx) return;
      if (amount === null) {
        if (creak) { creak.g.gain.setTargetAtTime(0, ctx.currentTime, 0.02); creak.o.stop(ctx.currentTime + 0.15); creak = null; }
        return;
      }
      if (!creak) {
        const o = ctx.createOscillator(), g = ctx.createGain();
        o.type = "triangle";
        g.gain.value = 0;
        o.connect(g).connect(out);
        o.start();
        creak = { o, g };
      }
      creak.o.frequency.setTargetAtTime(120 + amount * 190, ctx.currentTime, 0.02);
      creak.g.gain.setTargetAtTime(0.015 + amount * 0.05, ctx.currentTime, 0.03);
    }
    function rolling(speed) {
      if (roll && (!on || speed < 0.5)) { roll.s.stop(); roll = null; }
      if (on && speed >= 0.5 && !roll) { roll = play("roll", 0); if (roll) roll.s.loop = true; }
      if (roll) roll.g.gain.value = Math.min(0.3, speed * 0.06);
    }
    function quiet() { strain(null); rolling(0); }
    return { wake, play, twang, strain, rolling, quiet, get on() { return on; }, flip() { if (on) quiet(); on = !on; keep.set("sound", on ? "1" : "0"); wake(); } };
  })();

  /* ---------- the round ---------- */
  const S = {
    screen: "start", drops: null, at: 0, bridges: [], raw: null, draft: null, run: null, clock: RB.SECONDS * 60, t: 0,
    goes: 0, done: [], miss: null, last: null, cheer: 0, duck: 0, falling: null, pops: [], bows: [], version: 0, thrown: 0, clean: 0, offs: [],
    askFor: 0, over: false,
  };
  const now = () => S.drops[S.at];
  const used = () => S.bridges.reduce((n, b) => n + b.len, 0) + (S.draft ? S.draft.len : 0);

  /* deals: made off the main thread, one always waiting */
  const dealer = (() => {
    const waiting = {};
    let worker = null, id = 0;
    const jobs = {};
    try {
      worker = new Worker("deal.js");
      worker.onmessage = (e) => { jobs[e.data.id]?.(e.data.drops); delete jobs[e.data.id]; };
      worker.onerror = () => { worker = null; for (const k of Object.keys(jobs)) { jobs[k](null); delete jobs[k]; } };
    } catch { worker = null; }
    const seed = () => crypto.getRandomValues(new Uint32Array(1))[0];
    const make = (lv) => new Promise((done) => {
      const here = () => setTimeout(() => done(RB.deal(seed(), lv)), 30);
      if (!worker) return here();
      const k = ++id;
      jobs[k] = (d) => (d ? done(d) : here());
      worker.postMessage({ id: k, seed: seed(), level: lv });
    });
    return { ready: (lv) => (waiting[lv] ??= make(lv)), take: (lv) => { const p = (waiting[lv] ??= make(lv)); delete waiting[lv]; return p; } };
  })();

  async function begin() {
    const buttons = [$("#play"), $("#again")];
    buttons.forEach((b) => { b.disabled = true; });
    const wait = setTimeout(() => buttons.forEach((b) => { b.textContent = "Dealing"; }), 150);
    const drops = await dealer.take(level);
    clearTimeout(wait);
    $("#play").textContent = "Play";
    $("#again").textContent = "Play again";
    buttons.forEach((b) => { b.disabled = false; });
    Object.assign(S, { screen: "play", drops, level, at: 0, clock: RB.SECONDS * 60, t: 0, done: [], pops: [], thrown: 0, clean: 0, offs: [], over: false });
    $("#start").hidden = $("#end").hidden = true;
    $("#quit").hidden = false;
    fresh();
    head();
  }
  function fresh() {
    Object.assign(S, { bridges: [], raw: null, draft: null, run: null, goes: 0, miss: null, last: null, falling: null, bows: [], cheer: 0, duck: 0 });
    S.version++;
    note(null);
    const k = KINDS[S.at], tip = { ramp: "Draw a slope under the spout", gap: "As it falls, pull down and let go when it lands", above: "Only a throw gets up there", moving: "Aim for where it will be", bird: "Over it or round it", two: "Roll off the first, pluck the second" }[k];
    $("#ask div").innerHTML = `${S.at + 1} of 6: ${ASK[k]}<small>${tip}</small>`;
    $("#ask").style.top = k === "above" ? "9%" : "";
    $("#ask").classList.add("on");
    S.askFor = 150;
    keys();
  }
  function letDrop() {
    if (S.screen !== "play" || S.run || S.cheer || !S.bridges.length || S.over) return;
    S.raw = S.draft = null;
    note(null);
    $("#ask").classList.remove("on");
    S.run = RB.drop(now(), S.level, S.bridges, S.t);
    if (S.goes >= 2) S.run.wide = true;
    S.goes++;
    S.falling = null;
    S.bows = S.bridges.map(() => null);
    sound.play("release", 0.7);
    sound.play("wobble", 0.7);
    keys();
  }
  function potted() {
    const d = now(), ink = used();
    S.done.push({ used: ink, goal: d.goal, goes: S.goes });
    S.cheer = 1;
    S.pops.push({ x: RB.potX(d, S.run.t), y: d.pot.y - 44, text: `+${20 + Math.round(RB.inkPoints(ink, d.goal))}`, hue: GOLD, t: 0, big: true });
    sound.play("pot");
    if (ink <= d.goal) setTimeout(() => sound.play("par", 0.8), 380);
    head();
  }
  function missed() {
    const s = S.run, y = RB.why(s), p = s.plucks[s.plucks.length - 1];
    S.miss = { ...y, path: s.path.filter((_, i) => i % 3 === 0), d: s.d, t: s.t, version: S.version };
    S.last = p ? { i: p.i, pull: p.pull, lean: p.lean, x: p.x, y: p.y, br: S.bridges[p.i] } : null;
    S.falling = { ...s.c, k: 0, bird: s.how === "bird" };
    S.duck = 45;
    S.run = null;
    sound.play(s.how === "bird" ? "bird" : "fail", 0.8);
    note(y, p, s.L);
    keys();
    if (S.clock <= 0) finish();
  }
  function finish() {
    if (S.over) return;
    S.over = true;
    sound.quiet();
    S.raw = S.draft = null;
    const won = S.done.length === 6;
    sound.play(won ? "win" : "loss");
    S.dusk = won ? 0 : 1;
    keys();
    setTimeout(showEnd, won ? 900 : 1100);
  }
  function showEnd() {
    if (!S.over) return;
    const done = KINDS.map((_, i) => S.done[i] ?? null), r = RB.score(S.level, done, S.clock / 60), L = LEVELS[S.level];
    S.screen = "end";
    $("#quit").hidden = true;
    $("#score").textContent = r.total;
    $("#end h2").textContent = r.coins === 6 ? "All six in the pot" : `${r.coins} of 6 in the pot`;
    $("#end .big span").textContent = r.total;
    $("#end .parts").innerHTML = [["Coins", r.coinPts, 120], ["Ink saved", r.ink, 48], ["Speed", r.speed, 32]].map(([n, v, m]) => `<div><b>${v}<small> / ${m}</small></b>${n}</div>`).join("");
    $("#end tbody").innerHTML = KINDS.map((k, i) => {
      const x = done[i], tried = i === S.done.length ? S.goes : 0;
      return `<tr class="${x ? "" : "no"}"><td><img src="art/coin.webp" alt="${x ? "Potted" : "Not potted"}">${ASK[k]}</td><td>${x ? x.goes : tried || ""}</td><td>${x ? `${Math.round(x.used)} / ${x.goal}` : ""}</td><td>${x ? 20 + Math.round(RB.inkPoints(x.used, x.goal)) : 0}</td></tr>`;
    }).join("");
    const mean = S.offs.length ? S.offs.reduce((a, b) => a + b, 0) / S.offs.length / 60 : 0;
    const speed = r.coins < 6 ? "Speed only pays once all six are in." : r.speed < 32 ? `Full speed points need ${L.fullLeft} seconds left; you had ${Math.floor(S.clock / 60)}.` : "";
    $("#tale").textContent = `${S.thrown ? `${S.clean} of ${S.thrown} plucks at full strength; on average you let go ${Math.abs(mean).toFixed(2)} s ${mean < 0 ? "early" : "late"}. ` : "No plucks this round. "}${speed}`;
    $("#end").hidden = false;
    $("#end").scrollTop = 0;
    dealer.ready(level);
    keys();
  }
  function quit() {
    sound.quiet();
    S.over = false;
    Object.assign(S, { screen: "start", run: null, raw: null, draft: null, cheer: 0, dusk: 0, clock: RB.SECONDS * 60, done: [] });
    note(null);
    $("#ask").classList.remove("on");
    $("#start").hidden = false;
    $("#end").hidden = true;
    $("#quit").hidden = true;
    demo.start();
    head();
    keys();
  }

  /* ---------- what the page says ---------- */
  function note(y, p, L) {
    if (!y) { $("#note").replaceChildren(); return; }
    let strip = "";
    if (p) {
      // Half a second each side of the landing; the green is where the whole pull reaches the coin.
      const at = (k) => clamp(50 + (k / 30) * 50, 1, 99);
      strip = `<div class="strip"><span style="left:9%">early</span><span style="left:50%">it landed</span><span style="left:92%">late</span><i style="left:${at(-L.win)}%;width:${at(L.win + 1) - at(-L.win)}%"></i><b style="left:${at(p.off)}%"></b></div>`;
    }
    $("#note").innerHTML = `<div class="card" role="status"><h2>${y.head}</h2><p>${y.say}</p>${strip}</div>`;
  }
  function keys() {
    const free = S.screen === "play" && !S.run && !S.cheer && !S.over;
    $("#keys").classList.toggle("off", !free);
    $("#undo").disabled = $("#clear").disabled = $("#go").disabled = !S.bridges.length;
  }
  function head() {
    $("#score").textContent = S.screen === "play" ? Math.round(S.done.reduce((n, x) => n + 20 + RB.inkPoints(x.used, x.goal), 0)) : S.screen === "start" ? 0 : $("#score").textContent;
  }
  let shown = "";
  function ring() {
    const left = Math.max(0, S.clock / 60), share = left / RB.SECONDS, last = left <= 10 && S.screen === "play";
    const hue = last ? "#E5484D" : ["#F28C38", "#F2D04B", "#8BD86A", "#2FBF71"][clamp(Math.floor(((left - 10) / 65) * 4), 0, 3)];
    const key = `${(share * 300) | 0}${hue}${last ? Math.ceil(left) : ""}`;
    if (key === shown) return;
    shown = key;
    $("#arc").setAttribute("stroke-dasharray", `${share * 100} 200`);
    $("#arc").setAttribute("stroke", hue);
    $("#ring b").hidden = !last;
    $("#ring b").textContent = Math.ceil(left);
    $("#ring .mark").style.visibility = last ? "hidden" : "";
    $("#ring").setAttribute("aria-label", `${Math.ceil(left)} seconds left`);
  }

  /* ---------- the thumb ---------- */
  const view = $("#view"), c = view.getContext("2d"), stage = $("#stage");
  let k = 1, ox = 0, wide = 390, tall = 730, dpr = 1;
  function size() {
    const b = stage.getBoundingClientRect();
    wide = b.width;
    tall = b.height;
    dpr = Math.min(2, window.devicePixelRatio || 1);
    view.width = Math.round(wide * dpr);
    view.height = Math.round(tall * dpr);
    k = Math.min(wide / W, tall / H);
    ox = (wide - W * k) / 2;
  }
  new ResizeObserver(size).observe(stage);
  size();
  const world = (e) => { const b = stage.getBoundingClientRect(); return { x: (e.clientX - b.left - ox) / k, y: (e.clientY - b.top) / k }; };

  let thumb = null;   // {id, x0, y0, x, y, reach, past: [{at, pull, lean}]}
  view.addEventListener("pointerdown", (e) => {
    e.preventDefault();
    sound.wake();
    if (thumb || S.screen !== "play" || S.over || S.cheer) return;
    try { view.setPointerCapture(e.pointerId); } catch {}
    const p = world(e);
    thumb = { id: e.pointerId, x0: p.x, y0: p.y, x: p.x, y: p.y, reach: clamp(tall / k - p.y - 16, 70, PULL_PX), past: [] };
    if (S.run) hold();
    else startLine(p);
  });
  view.addEventListener("pointermove", (e) => {
    if (!thumb || e.pointerId !== thumb.id) return;
    const all = e.getCoalescedEvents?.() ?? [];
    if (S.raw) for (const q of all.length ? all : [e]) addPoint(world(q));
    const p = world(e);
    thumb.x = p.x;
    thumb.y = p.y;
    if (S.run) hold();
  });
  const lift = (e) => {
    if (!thumb || e.pointerId !== thumb.id) return;
    if (S.raw) endLine();
    else if (S.run?.hold) letGo(e.type === "pointercancel");
    thumb = null;
  };
  view.addEventListener("pointerup", lift);
  view.addEventListener("pointercancel", lift);
  for (const n of ["touchstart", "touchmove"]) stage.addEventListener(n, (e) => { if (e.target === view) e.preventDefault(); }, { passive: false });
  document.addEventListener("gesturestart", (e) => e.preventDefault());

  const canInk = (p) => ({ x: clamp(p.x, 5, W - 5), y: clamp(p.y, 60, RB.FLOOR_Y) });
  const clearOfSpout = (p) => Math.hypot(p.x - now().spout.x, p.y - now().spout.y) > REACH + 14;
  function startLine(p) {
    note(null);
    $("#ask").classList.remove("on");
    if (S.bridges.length >= 4) return sound.play("nope", 0.6);
    S.raw = [];
    S.draft = null;
    addPoint(p);
  }
  function addPoint(p0) {
    const p = canInk(p0), last = S.raw[S.raw.length - 1];
    if (!clearOfSpout(p) || (last && Math.hypot(p.x - last.x, p.y - last.y) < 2)) return;
    const next = RB.bridge([...S.raw, p]), room = now().ink - S.bridges.reduce((n, b) => n + b.len, 0);
    if (next && next.len > room) {
      if (!S.dry) sound.play("nope", 0.6);
      S.dry = 20;
      return;
    }
    if (!S.raw.length) sound.play("draw", 0.5);
    S.raw.push(p);
    S.draft = next;
    S.version++;
  }
  function endLine() {
    const br = S.draft;
    S.raw = S.draft = null;
    if (br && br.len >= 22) S.bridges = [...S.bridges, br];
    S.bows = S.bridges.map(() => null);
    S.version++;
    keys();
  }
  const nearLine = (br, p) => { const a = clamp((p.x - br.a.x) * br.tx + (p.y - br.a.y) * br.ty, 0, br.chord); return Math.hypot(br.a.x + br.tx * a - p.x, br.a.y + br.ty * a - p.y); };
  const ringSpot = (s) => { const g = RB.target(s); return g && { x: g.x, y: g.y + REACH + RING_DROP }; };
  /** Takes hold if nothing is held yet, then follows the thumb. */
  function hold() {
    const s = S.run;
    if (!s || s.end) return;
    if (!s.hold) {
      if (thumb.spent) return;
      const p = { x: thumb.x0, y: thumb.y0 };
      const near = s.bridges.findIndex((b) => nearLine(b, p) < 44);
      if (GRIP === "bridge" && (near < 0 || nearLine(s.bridges[near], p) > LINE_REACH)) return;
      if (GRIP === "ring") { const q = ringSpot(s); if (!q || Math.hypot(q.x - p.x, q.y - p.y) > RING_REACH) return; }
      if (!RB.grab(s, near)) return;
    }
    const dy = (thumb.y - thumb.y0) / thumb.reach, dx = GRIP === "bridge" ? thumb.x - s.hold.x : thumb.x - thumb.x0;
    RB.pull(s, dy, dx * LEAN_PER_PX);
    const at = performance.now();
    thumb.past.push({ at, pull: s.hold.pull, lean: s.hold.lean });
    if (thumb.past.length > 30) thumb.past.shift();
    sound.strain(s.hold.pull);
  }
  function letGo(cancelled) {
    const s = S.run, h = s.hold;
    sound.strain(null);
    thumb.spent = true;
    if (cancelled) RB.pull(s, 0, 0);
    else {
      // The pull as it was just before the thumb began to lift, unless it was moving on purpose.
      const t = performance.now() - LIFT_MS, was = [...thumb.past].reverse().find((q) => q.at <= t);
      if (was && Math.abs(was.pull - h.pull) < 0.12 && Math.abs(was.lean - h.lean) < 9) { h.pull = was.pull; h.lean = was.lean; }
    }
    snap(h);
    const p = RB.release(s);
    if (p && !p.waiting) flung(p);
  }
  function snap(h) {
    if (h.pull > 0.05) S.bows[h.i] = { pull: h.pull, lean: h.lean, x: h.x, y: h.y, k: 0 };
  }
  function flung(p) {
    const br = S.bridges[p.i], clean = p.share >= 0.995;
    if (!p.flew) return;
    S.thrown++;
    S.offs.push(p.off);
    if (clean) S.clean++;
    sound.twang(br.chord, p.pull, clean);
    if (S.run) S.run.toss = { k: 0, depth: BOW_PX * p.pull, x: br.nx, y: br.ny };
    const pct = Math.round(p.share * 100);
    S.pops.push({ x: p.x, y: p.y - 34, t: 0, hue: clean ? MINT : "#FFB26B", text: clean ? (Math.abs(p.off) <= 2 ? "Perfect" : "Good") : `${p.off < 0 ? "Early" : "Late"}, ${pct}%` });
  }

  /* ---------- the clock ---------- */
  function tick() {
    if (S.askFor > 0 && --S.askFor === 0) $("#ask").classList.remove("on");
    if (S.dry > 0) S.dry--;
    for (const p of S.pops) p.t++;
    S.pops = S.pops.filter((p) => p.t < 60);
    S.bows.forEach((b, i) => { if (b && ++b.k > 30) S.bows[i] = null; });
    if (S.duck > 0) S.duck--;
    if (S.falling && ++S.falling.k > 50) S.falling = null;
    if (S.screen === "start") return demo.tick();
    if (S.screen !== "play") return;
    if (S.cheer) {
      // The clock waits while a coin goes in.
      if (++S.cheer > 48) {
        S.cheer = 0;
        S.run = null;
        S.at++;
        if (S.done.length === 6 || S.clock <= 0) { S.at = Math.min(S.at, 5); S.cheer = 1e6; finish(); } else fresh();
      }
      return;
    }
    if (S.over) return;
    if (S.clock > 0) S.clock--;
    ring();
    const s = S.run;
    if (!s) {
      S.t++;
      if (S.clock <= 0) finish();
      return;
    }
    if (thumb && !thumb.spent && !s.hold) hold();
    for (const e of RB.step(s)) {
      if (e.type === "land") sound.play("land", clamp(0.25 + (e.speed ?? 0) * 0.06, 0.25, 0.8));
      else if (e.type === "bag") sound.play("land", 0.35, 0.8);
      else if (e.type === "fling") flung(e.p);
      else if (e.type === "pot") potted();
      else if (e.type === "miss") missed();
    }
    if (s.toss) s.toss.k++;
    S.t = s.t;
    sound.rolling(S.run && s.c.on >= 0 && !s.bag && !s.end ? Math.abs(s.c.sp) : 0);
    if (S.run && !s.falls && s.c.on < 0 && s.c.vy > 0 && s.c.y > s.d.pot.y + 20 && !s.next) { s.falls = true; sound.play("whistle", 0.5); }
  }

  /* ---------- the picture on the start sheet: the pluck, played by itself ---------- */
  const demo = (() => {
    const d = { kind: "gap", spout: { x: 92, y: 74 }, pot: { x: 292, y: 212, w: 80, amp: 0, period: 300, phase: 0 }, birds: [], goal: 120, ink: 300 };
    const br = RB.flat(92, 262, 118, 16);
    let run = null, wait = 0, pull = 0.5, lean = 0;
    const n = RB.landings({ d, c: RB.spoutCoin(d), bridges: [br], t: 0 })[0];
    const good = [];
    for (let p = 0.05; p <= br.most; p += 0.01) if (n && RB.throwWay(d, [br], 0, n.x, n.y, p, 0, 1, 0, 300).end === "pot") good.push(p);
    if (good.length) pull = good[good.length >> 1];
    function start() {
      S.bridges = [br];
      S.bows = [null];
      S.demo = d;
      run = null;
      wait = 30;
      S.run = null;
      S.version++;
    }
    function tick() {
      if (wait > 0) { if (--wait === 0) { run = S.run = RB.drop(d, "easy", S.bridges, 0); S.cheer = 0; } return; }
      if (!run) return;
      const n = run.next;
      if (!run.did && !run.hold && n && n.at - run.tick < 62) RB.grab(run);
      if (run.hold) {
        const left = run.hold.at - run.tick, a = clamp((62 - left) / 40, 0, 1), e = a * a * (3 - 2 * a);
        RB.pull(run, pull * e, lean);
        run.ghost = { x: run.hold.x + 74, y: run.hold.y + 60 + e * 100 };
        if (left <= 0) { snap(run.hold); run.did = true; const p = RB.release(run); if (p && !p.waiting) S.pops.push({ x: p.x, y: p.y - 34, t: 0, hue: MINT, text: "Perfect" }); }
      }
      for (const e of RB.step(run)) if (e.type === "fling") { S.pops.push({ x: e.p.x, y: e.p.y - 34, t: 0, hue: MINT, text: "Perfect" }); run.toss = { k: 0, depth: 0, x: 0, y: -1 }; }
      if (run.end && (run.after = (run.after ?? 0) + 1) > 70) start();
      if (run && run.end === "pot") S.cheer = run.after;
    }
    return { start, tick, d };
  })();

  /* ---------- drawing ---------- */
  const rgba = (hex, a) => { const n = parseInt(hex.slice(1), 16); return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`; };
  const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const glows = {};
  function glow(x, y, r, hex, a) {
    if (a <= 0.01) return;
    if (!glows[hex]) {
      const s = document.createElement("canvas");
      s.width = s.height = 128;
      const q = s.getContext("2d"), g = q.createRadialGradient(64, 64, 0, 64, 64, 64);
      for (const [t, v] of [[0, 1], [0.18, 0.72], [0.4, 0.34], [0.7, 0.08], [1, 0]]) g.addColorStop(t, rgba(hex, v));
      q.fillStyle = g;
      q.fillRect(0, 0, 128, 128);
      glows[hex] = s;
    }
    c.save();
    c.globalAlpha *= clamp(a, 0, 1);
    c.drawImage(glows[hex], x - r, y - r, r * 2, r * 2);
    c.restore();
  }
  function star(x, y, r, a = 1) {
    glow(x, y, r * 1.1, "#FFFFFF", 0.6 * a);
    c.fillStyle = `rgba(255,255,255,${clamp(a, 0, 1)})`;
    c.beginPath();
    for (let i = 0; i < 8; i++) c.lineTo(x + Math.cos((i * Math.PI) / 4) * (i % 2 ? r * 0.12 : r), y + Math.sin((i * Math.PI) / 4) * (i % 2 ? r * 0.12 : r));
    c.fill();
  }
  function trace(g, line) { g.beginPath(); line.forEach((q, i) => (i ? g.lineTo(q.x, q.y) : g.moveTo(q.x, q.y))); }
  /** The signed rail: a dark edge, seven bands with round ends, red on top, and a wet light. */
  function rail(g, line, shadow) {
    const RR = HALF - 0.9;
    g.save();
    g.lineCap = g.lineJoin = "round";
    if (shadow) {
      g.save();
      g.translate(0, 5);
      trace(g, line);
      for (const [w, a] of [[20, 0.07], [15, 0.1], [11, 0.12]]) { g.strokeStyle = `rgba(14,28,96,${a})`; g.lineWidth = w; g.stroke(); }
      g.restore();
    }
    trace(g, line);
    g.strokeStyle = NAVY;
    g.lineWidth = HALF * 2;
    g.stroke();
    const n = line.length, cap = (e, f) => { const l = Math.hypot(e.x - f.x, e.y - f.y) || 1, dx = (e.x - f.x) / l, dy = (e.y - f.y) / l; return [0.4, 0.7, 0.9, 1].map((t) => ({ x: e.x + dx * RR * t, y: e.y + dy * RR * t, w: 2 * RR * Math.sqrt(1 - t * t) })); };
    const full = [...cap(line[0], line[1]).reverse(), ...line.map((q) => ({ ...q, w: 2 * RR })), ...cap(line[n - 1], line[n - 2])];
    const norm = full.map((_, i) => { const u = full[Math.max(0, i - 1)], v = full[Math.min(full.length - 1, i + 1)], l = Math.hypot(v.x - u.x, v.y - u.y) || 1; return { x: (v.y - u.y) / l, y: -(v.x - u.x) / l }; });
    BANDS.forEach((hue, i) => {
      const a = 0.5 - i / 7, b = 0.5 - (i + 1) / 7, over = i < 6 ? 0.35 : 0;
      g.fillStyle = hue;
      g.beginPath();
      full.forEach((q, j) => g.lineTo(q.x + norm[j].x * q.w * a, q.y + norm[j].y * q.w * a));
      for (let j = full.length - 1; j >= 0; j--) g.lineTo(full[j].x + norm[j].x * (full[j].w * b - over), full[j].y + norm[j].y * (full[j].w * b - over));
      g.fill();
    });
    for (const [off, w, hue] of [[-3.6, 2.2, "rgba(30,10,90,.22)"], [3.1, 1.9, "rgba(255,255,255,.34)"], [3.1, 0.9, "rgba(255,255,255,.5)"]]) {
      trace(g, line.map((q, i) => ({ x: q.x + norm[i + 4].x * off, y: q.y + norm[i + 4].y * off })));
      g.strokeStyle = hue;
      g.lineWidth = w;
      g.stroke();
    }
    g.restore();
  }
  /** A bridge bent like a bowstring: `depth` px down off its line, held `at` px along. */
  function bent(br, at, depth) {
    const pts = [], n = Math.max(12, Math.ceil(br.len / 7));
    let s = 0, u = 0;
    for (let i = 0; i <= n; i++) {
      const want = (br.len * i) / n;
      while (s < br.segs.length - 1 && want > u + br.segs[s].l) u += br.segs[s++].l;
      const g = br.segs[s], x = g.x + g.tx * (want - u), y = g.y + g.ty * (want - u), a = RB.along(br, x, y);
      const f = sag(br, at, a);
      pts.push({ x: x - br.nx * depth * f, y: y - br.ny * depth * f });
    }
    return pts;
  }
  /** Two straight arms and a rounded middle, 0 at the ends and 1 where it is held. */
  function sag(br, at, a) {
    const f = a < at ? a / at : (br.chord - a) / (br.chord - at);
    const g = clamp(f, 0, 1);
    return 1.24 * g - 0.24 * g ** 6;
  }
  /** How far a bridge is bent now, and where: held, or ringing after it was let go for as long as it would still throw. */
  function bowNow(i) {
    const s = S.run, h = s?.hold, br = S.bridges[i];
    if (h && h.i === i) return { at: RB.holdAt(br, RB.along(br, h.x, h.y), h.lean), depth: BOW_PX * h.pull, held: true };
    const b = S.bows[i];
    if (!b) return null;
    const left = clamp(1 - b.k / ((s?.L.win ?? 6) + RB.FADE_EARLY), 0, 1);
    return { at: RB.holdAt(br, RB.along(br, b.x, b.y), b.lean), depth: BOW_PX * b.pull * (b.k < 3 ? 1 - b.k * 0.42 : -0.3 * left * Math.cos((b.k - 3) * 0.9)), held: false };
  }
  function coin(x, y, r, turn = 0, a = 1) {
    c.save();
    c.globalAlpha *= a;
    c.translate(x, y);
    c.rotate(calm ? 0 : turn);
    if (ready(art.coin)) c.drawImage(art.coin, -r, -r, r * 2, r * 2);
    c.restore();
  }
  function beads(path, hue, small = 3) {
    let gone = 6;
    const list = [];
    for (let i = 1; i < path.length; i++) {
      gone += Math.hypot(path[i].x - path[i - 1].x, path[i].y - path[i - 1].y);
      if (gone >= 13) { gone = 0; list.push(path[i]); }
    }
    for (const [hue2, r] of [["rgba(23,20,58,.75)", small + 1.6], [hue, small]]) {
      c.fillStyle = hue2;
      c.beginPath();
      for (const p of list) { c.moveTo(p.x + r, p.y); c.arc(p.x, p.y, r, 0, TAU); }
      c.fill();
    }
  }
  function write(text, x, y, px, hue, align = "center", weight = 900) {
    c.font = `${weight} ${px}px Archivo, sans-serif`;
    c.textAlign = align;
    c.lineJoin = "round";
    c.lineWidth = px * 0.3;
    c.strokeStyle = "rgba(23,20,58,.88)";
    c.strokeText(text, x, y);
    c.fillStyle = hue;
    c.fillText(text, x, y);
  }

  const POT = { w: 328, h: 295, lipX: 164.5, lipW: 246, lipY: 43, foot: 284 };
  function isle(d, t) {
    const x = RB.potX(d, t), kx = (d.pot.w + 8) / POT.lipW, ky = Math.min(kx, 0.34), foot = d.pot.y + (POT.foot - POT.lipY) * ky, half = (POT.w * kx) / 2;
    const side = d.pot.x > W / 2 ? -1 : 1, tight = d.kind === "two", iw = tight ? 150 : 212;
    return { x, kx, ky, foot, lip: d.pot.y, side, iw, ix: clamp(x + (tight ? 0 : side * 40), iw / 2 - (tight ? 30 : 0), W - iw / 2 + (tight ? 30 : 0)), cx: x + side * (half + 26), tight };
  }
  function drawIsle(d, t) {
    const a = isle(d, t), ih = clamp((tall / k - 4 - (a.foot - 13)) / 0.89, 64, a.iw * 0.55);
    if (ready(art.island)) c.drawImage(art.island, a.ix - a.iw / 2, a.foot - 13 - ih * 0.11, a.iw, ih);
    if (!a.tight) {
      const pose = S.cheer ? "cheer" : S.duck ? "crouch" : "wait", i = art["captain-" + pose];
      if (ready(i)) {
        const w = i.naturalWidth / 3, h = i.naturalHeight / 3, hop = S.cheer && !calm ? Math.abs(Math.sin(S.cheer / 8)) * 14 : 0;
        c.save();
        c.translate(a.cx, a.foot - 2 - hop);
        if (a.side > 0) c.scale(-1, 1);
        c.drawImage(i, -w / 2, -h, w, h);
        c.restore();
      }
    }
    drawPot(a);
  }
  function drawPot(a) { if (ready(art.pot)) c.drawImage(art.pot, a.x - POT.lipX * a.kx, a.lip - POT.lipY * a.ky, POT.w * a.kx, POT.h * a.ky); }
  function drawSpout(d) {
    const i = art.spout, w = 56, h = (w * 208) / 188, x = d.spout.x - w / 2, y = d.spout.y - R - h + 3;
    if (!ready(i)) return;
    // A low spout hangs on a longer pipe: the picture's own shaft, carried up off the screen.
    if (y > 0) c.drawImage(i, 0, 40, 188, 40, x, -4, w, y + 20);
    c.drawImage(i, 0, y > 0 ? 34 : 0, 188, y > 0 ? 174 : 208, x, y + (y > 0 ? (34 * h) / 208 : 0), w, (h * (y > 0 ? 174 : 208)) / 208);
  }
  function drawBirds(d, t) {
    d.birds.forEach((b, j) => {
      const x = RB.birdX(b, t), next = RB.birdX(b, t + 1), up = calm ? j % 2 : Math.floor((frame + 7 * j) / 13) % 2, i = art[up ? "bird-up" : "bird-down"];
      const left = b.amp ? next < x : d.pot.x < W / 2 ? j % 2 === 1 : j % 2 === 0;
      if (!ready(i)) return;
      c.save();
      c.translate(x, b.y);
      if (left) c.scale(-1, 1);
      c.drawImage(i, -26, -16, 52, 32);
      c.restore();
    });
  }

  /** The signed ink bar: what is left, and the gold mark to stay right of. */
  function drawBar(d, ink) {
    const x = 14, y = 9, w = wide - 28, h = 14, left = w * clamp(1 - ink / d.ink, 0, 1), mark = x + w * (1 - d.goal / d.ink);
    c.fillStyle = "rgba(23,20,58,.9)";
    c.beginPath();
    c.roundRect(x - 2, y - 2, w + 4, h + 4, 9);
    c.fill();
    const g = c.createLinearGradient(x, 0, x + w, 0);
    INK.forEach((b, i) => g.addColorStop(i / 6, b));
    c.save();
    c.beginPath();
    c.roundRect(x, y, w, h, 7);
    c.clip();
    c.globalAlpha = 0.25;
    c.fillStyle = g;
    c.fillRect(x, y, w, h);
    c.globalAlpha = 1;
    c.fillRect(x, y, left, h);
    c.fillStyle = "rgba(255,255,255,.28)";
    c.fillRect(x, y + 2, left, 4);
    c.restore();
    if (S.dry > 0 && S.dry % 8 < 5) { c.strokeStyle = RED; c.lineWidth = 3; c.beginPath(); c.roundRect(x - 1, y - 1, w + 2, h + 2, 8); c.stroke(); }
    c.fillStyle = NAVY;
    c.fillRect(mark - 4, y - 5, 8, h + 10);
    c.fillStyle = "#FFC93C";
    c.fillRect(mark - 2, y - 3, 4, h + 6);
    if (S.screen !== "play") return;
    const right = d.spout.x < W / 2;
    for (let i = 0; i < 6; i++) {
      const px = right ? wide - 20 - (5 - i) * 16 : 20 + i * 16, py = y + h + 14;
      if (i < S.done.length) { if (ready(art.coin)) c.drawImage(art.coin, px - 6, py - 6, 12, 12); continue; }
      c.beginPath();
      c.arc(px, py, 4.5, 0, TAU);
      c.fillStyle = i === S.at ? NAVY : "rgba(23,20,58,.5)";
      c.fill();
      c.lineWidth = i === S.at ? 2.4 : 1;
      c.strokeStyle = i === S.at ? "#fff" : "rgba(255,255,255,.4)";
      c.stroke();
    }
  }

  /** Before the drop: how the coin will roll, and how far each bridge could throw it. */
  let planned = { key: "" };
  function plan(d) {
    const L = LEVELS[S.level ?? level], still = !d.pot.amp && !d.birds.some((b) => b.amp), key = `${S.version},${still ? 0 : S.t >> 2},${S.goes}`;
    if (planned.key === key) return planned;
    const bridges = S.draft ? [...S.bridges, S.draft] : S.bridges, t = S.t + RB.RATTLE, w = RB.way(RB.spoutCoin(d), d, bridges, t, 600);
    const lands = RB.landings({ d, c: RB.spoutCoin(d), bridges, t: S.t, wait: RB.RATTLE }), see = S.goes >= 2 ? 400 : L.see;
    let path = w.path, whole = true;
    if (L.see < 60 && S.goes < 2) {
      const first = lands[0] ? lands[0].at - RB.RATTLE : 0, cut = first + L.see + 30;
      if (path.length > cut) { path = path.slice(0, cut); whole = false; }
    }
    planned = { key, path, end: whole ? w.end : "more", arcs: d.kind === "ramp" ? [] : lands.slice(-1).map((n) => throwArc(d, bridges, n, see)) };
    return planned;
  }
  /** The hardest straight throw a bridge has, up to a little under the pot's rim on its way down. */
  function throwArc(d, bridges, n, see) {
    const w = RB.throwWay(d, bridges, n.i, n.x, n.y, 1, 0, 1, n.t, Math.min(see, 130)), low = w.path.findIndex((q, i) => i && q.y > w.path[i - 1].y && q.y > Math.max(d.pot.y + 20, n.y));
    return { path: low > 0 ? w.path.slice(0, low) : w.path };
  }
  function drawPlan(d) {
    const p = plan(d);
    c.save();
    c.lineCap = "round";
    for (const a of p.arcs) {
      c.setLineDash([1, 8]);
      trace(c, a.path);
      c.strokeStyle = "rgba(23,20,58,.45)";
      c.lineWidth = 5.4;
      c.stroke();
      c.strokeStyle = "rgba(255,255,255,.95)";
      c.lineWidth = 3;
      c.stroke();
      c.setLineDash([]);
      const top = a.path.reduce((q, r) => (r.y < q.y ? r : q));
      write("Full pull", clamp(top.x, 34, W - 34), Math.max(52, top.y - 9), 12, "#fff", "center", 700);
    }
    const good = p.end === "pot";
    if (p.path.length > 2 && (S.bridges.length || S.draft)) beads(p.path, good ? MINT : GOLD);
    if (p.end === "pot" || p.end === "bird") {
      const e = p.path[p.path.length - 1];
      for (const [w, hue] of [[6, "rgba(23,20,58,.75)"], [3, good ? MINT : RED]]) { c.beginPath(); c.arc(e.x, e.y, R, 0, TAU); c.lineWidth = w; c.strokeStyle = hue; c.stroke(); }
    }
    c.restore();
  }
  /** The last miss, kept until the drop is done: the way the coin went, and the gap that was left. */
  function drawMiss(d) {
    const m = S.miss;
    if (!m) return;
    c.save();
    c.fillStyle = "rgba(255,77,94,.78)";
    c.beginPath();
    for (const p of m.path) { c.moveTo(p.x + 2.4, p.y); c.arc(p.x, p.y, 2.4, 0, TAU); }
    c.fill();
    if (S.run || S.draft) return c.restore();
    c.lineCap = "round";
    const line = (pts, w = 3.4) => { for (const [q, hue] of [[w + 3.4, "rgba(23,20,58,.8)"], [w, RED]]) { trace(c, pts); c.lineWidth = q; c.strokeStyle = hue; c.stroke(); } };
    if (m.gap !== undefined) {
      // From the pot's edge to where the coin passed its rim.
      const px = RB.potX(d, m.t), e = px + Math.sign(m.gap) * (d.pot.w / 2 + 4), x = clamp(px + m.gap, 12, W - 12), y = d.pot.y - 12, short = Math.max(1, Math.round(Math.abs(m.gap) - d.pot.w / 2));
      line([{ x: e, y }, { x, y }]);
      line([{ x: e, y: y - 7 }, { x: e, y: y + 7 }]);
      line([{ x, y: y - 7 }, { x, y: y + 7 }]);
      write(`${short} px`, clamp((e + x) / 2, 30, W - 30), y - 14, 15, "#fff");
    } else if (m.low) {
      const x = clamp(m.mark.x, 20, W - 20);
      line([{ x: x - 14, y: d.pot.y }, { x: x + 14, y: d.pot.y }]);
      line([{ x, y: d.pot.y }, { x, y: m.mark.y }]);
      line([{ x: x - 7, y: m.mark.y }, { x: x + 7, y: m.mark.y }]);
      write("too low", clamp(x, 36, W - 36), d.pot.y - 12, 15, "#fff");
    } else if (m.mark) {
      const { x, y } = m.mark;
      line([{ x: x - 8, y: y - 8 }, { x: x + 8, y: y + 8 }]);
      line([{ x: x + 8, y: y - 8 }, { x: x - 8, y: y + 8 }]);
    }
    c.restore();
  }

  /** While a bridge is held: the string, the throw it would make, and the place and moment of the landing. */
  function drawHold(s) {
    const h = s.hold, br = s.bridges[h.i], see = s.wide ? 400 : s.L.see, left = h.at - s.tick, on = Math.abs(left) <= s.L.win;
    // Where it was pulled to last time.
    if (S.last && S.last.br === br && !S.demoing) {
      const at = RB.holdAt(br, RB.along(br, S.last.x, S.last.y), S.last.lean);
      c.save();
      c.setLineDash([5, 6]);
      trace(c, bent(br, at, BOW_PX * S.last.pull));
      c.strokeStyle = "rgba(255,77,94,.85)";
      c.lineWidth = 2.6;
      c.stroke();
      c.restore();
    }
    if (h.pull > 0.05) {
      const w = RB.throwWay(s.d, s.bridges, h.i, h.x, h.y, h.pull, h.lean, 1, h.t, see), good = w.end === "pot";
      beads(w.path, good ? MINT : GOLD, 3.2);
      if (good || w.end === "bird") {
        const e = w.path[w.path.length - 1];
        c.beginPath();
        c.arc(e.x, e.y, R, 0, TAU);
        c.lineWidth = 3;
        c.strokeStyle = good ? MINT : RED;
        c.stroke();
      }
      // A pot that moves: its rim, faint, where it will be when this throw comes down.
      if (s.d.pot.amp && see > 60) {
        const all = see > 200 ? w : RB.throwWay(s.d, s.bridges, h.i, h.x, h.y, h.pull, h.lean, 1, h.t, 200);
        const down = all.path.findIndex((q, i) => i > 4 && q.y > all.path[i - 1].y && q.y >= s.d.pot.y - 4), x = RB.potX(s.d, h.t + (down > 0 ? down : 50));
        c.save();
        c.setLineDash([5, 5]);
        c.beginPath();
        c.ellipse(x, s.d.pot.y, s.d.pot.w / 2 + 4, 8, 0, 0, TAU);
        c.lineWidth = 3;
        c.strokeStyle = "#fff";
        c.stroke();
        c.restore();
      }
    }
    // The coin's own outline where it will land, and a ring that closes on it: let go when they meet.
    if (!s.bag) {
      c.lineWidth = 2.4;
      c.setLineDash([5, 5]);
      c.strokeStyle = "rgba(255,255,255,.95)";
      c.beginPath();
      c.arc(h.x, h.y, R, 0, TAU);
      c.stroke();
      c.setLineDash([]);
    }
    if (left > -12 && left < 45) {
      const r = R + Math.max(0, left) * 1.5;
      for (const [w, hue] of [[7, "rgba(23,20,58,.55)"], [on ? 5 : 3.4, on ? MINT : "#fff"]]) { c.beginPath(); c.arc(h.x, h.y, r, 0, TAU); c.lineWidth = w; c.strokeStyle = hue; c.globalAlpha = clamp((45 - left) / 14, 0, 1); c.stroke(); }
      c.globalAlpha = 1;
    }
  }
  /** The cord from the bridge to the thumb, and the dial round the thumb: how much of the pull this bridge has is used. */
  function drawCord(s, at) {
    const h = s.hold, br = s.bridges[h.i], bow = bowNow(h.i), full = h.pull >= br.most - 0.005;
    const f = { x: br.a.x + br.tx * bow.at - br.nx * bow.depth, y: br.a.y + br.ty * bow.at - br.ny * bow.depth + 5 };
    const hue = full ? "#FFFFFF" : "#FFC93C";
    if (GRIP !== "bridge") {
      const dx = at.x - f.x, dy = at.y - f.y, l = Math.hypot(dx, dy) || 1, e = { x: at.x - (dx / l) * 34, y: at.y - (dy / l) * 34 };
      c.lineCap = "round";
      if (l > 40) for (const [w, q] of [[6, "rgba(23,20,58,.6)"], [2.6, hue]]) { trace(c, [f, e]); c.lineWidth = w; c.strokeStyle = q; c.stroke(); }
    }
    c.beginPath();
    c.arc(f.x, f.y, 6, 0, TAU);
    c.fillStyle = NAVY;
    c.fill();
    c.beginPath();
    c.arc(f.x, f.y, 3.6, 0, TAU);
    c.fillStyle = hue;
    c.fill();
    c.beginPath();
    c.arc(at.x, at.y, 34, 0, TAU);
    c.lineWidth = 9;
    c.strokeStyle = "rgba(23,20,58,.5)";
    c.stroke();
    c.beginPath();
    c.arc(at.x, at.y, 34, -Math.PI / 2, -Math.PI / 2 + TAU * clamp(h.pull / br.most, 0.001, 1));
    c.lineWidth = 5.5;
    c.strokeStyle = hue;
    c.stroke();
    if (full) write("That’s all it has", clamp(f.x, 66, W - 66), f.y + 26, 13, "#fff", "center", 700);
  }

  let frame = 0, turn = 0, lastX = 0;
  function draw() {
    frame++;
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    c.clearRect(0, 0, wide, tall);
    const demoing = (S.demoing = S.screen === "start"), d = demoing ? demo.d : S.drops ? now() : null;
    if (!d) return;
    const s = S.run, t = s ? s.t : S.t;
    c.save();
    // The demo keeps to the room above the start sheet, however short the screen.
    const z = demoing ? Math.min(k, Math.max(90, tall - $("#start").offsetHeight) / 372) : k;
    c.translate(demoing ? (wide - W * z) / 2 : ox, 0);
    c.scale(z, z);
    drawIsle(d, t);
    drawSpout(d);
    const idle = !s && !S.cheer && !S.over && S.screen === "play";
    if (S.screen === "play") drawMiss(d);
    // Bridges, bent where they are held.
    S.bridges.forEach((br, i) => {
      const b = bowNow(i);
      if (b && Math.abs(b.depth) > 0.6) {
        if (b.held) {
          // Its firm line stays, faint: the coin still lands there.
          c.save();
          c.setLineDash([3, 7]);
          c.lineCap = "round";
          trace(c, br.pts);
          c.strokeStyle = "rgba(255,255,255,.75)";
          c.lineWidth = 2.4;
          c.stroke();
          c.restore();
        }
        rail(c, bent(br, b.at, b.depth), true);
      } else rail(c, br.pts, true);
    });
    if (S.draft) { c.globalAlpha = 0.8; rail(c, S.draft.pts, false); c.globalAlpha = 1; const e = S.raw[S.raw.length - 1]; if (e) star(e.x, e.y, 7); }
    drawBirds(d, t);
    if (idle) drawPlan(d);
    if (s?.hold) drawHold(s);
    else if (s && !s.end && GRIP === "ring") { const q = ringSpot(s); if (q) { for (const [w, h] of [[7, NAVY], [3, "#FFC93C"]]) { trace(c, [{ x: q.x, y: q.y - RING_DROP }, { x: q.x, y: q.y - 18 }]); c.lineWidth = w; c.strokeStyle = h; c.stroke(); c.beginPath(); c.arc(q.x, q.y, 18, 0, TAU); c.lineWidth = w + 3; c.stroke(); } } }

    // The coin.
    if (s) {
      const q = s.c;
      let x = q.x, y = q.y;
      if (s.wait > 0) x += calm ? 0 : Math.sin(s.wait * 1.3) * 1.6;
      if (s.bag) {
        const b = bowNow(s.bag.i), br = s.bridges[s.bag.i], f = b ? sag(br, b.at, RB.along(br, x, y)) * b.depth * smooth(0, 7, s.bag.late > 39 && s.bag.late < 47 ? s.bag.late - 40 : s.bag.late) : 0;
        x -= br.nx * f;
        y -= br.ny * f;
      } else if (s.toss && s.toss.k < 4) { const f = s.toss.depth * (1 - s.toss.k / 4) * 0.5; x -= s.toss.x * f; y -= s.toss.y * f; }
      turn += (x - lastX) / R;
      lastX = x;
      if (s.end === "pot") {
        // Into the mouth: the coin sinks behind the lip.
        const j = Math.min(S.cheer, 20), a = isle(d, t);
        c.save();
        c.beginPath();
        c.rect(0, -60, W, a.lip + 60 + 6);
        c.clip();
        coin(x + (a.x - x) * smooth(0, 10, j), Math.max(y, a.lip - 10) + j * 2.6, R, turn);
        c.restore();
        landed(a, S.cheer);
      } else if (!s.end) {
        if (!calm) s.path.slice(-13, -1).forEach((p, i) => glow(p.x, p.y, 7 + i * 0.8, GOLD, 0.05 + 0.022 * i));
        coin(x, y, R, turn);
      }
      if (!s.end && s.hold) drawCord(s, demoing ? s.ghost ?? { x: s.hold.x + 74, y: s.hold.y + 60 } : thumb ?? { x: s.hold.x, y: s.hold.y + 120 });
      // Until a few plucks have been made: what to do with the thumb now.
      if (!demoing && !s.end && !s.hold && S.at > 0 && S.clean < 2 && s.lands === 0 && !(thumb && thumb.spent) && s.d.kind !== "two") write("Pull down anywhere", W / 2, H - 74, 19, "#fff");
    } else if (idle || demoing) coin(d.spout.x, d.spout.y, R);
    if (S.falling) {
      const f = S.falling, j = f.k;
      coin(f.x + (f.bird ? 0 : f.vx * j), f.y + (f.bird ? 0 : Math.max(0, f.vy) * j) + 0.12 * j * j, R, turn + j * 0.1, 1 - smooth(18, 45, j));
    }
    for (const p of S.pops) { c.globalAlpha = 1 - smooth(38, 60, p.t); write(p.text, clamp(p.x, 46, W - 46), Math.max(62, p.y - (calm ? 0 : 16 * smooth(0, 30, p.t))), p.big ? 30 : 21, p.hue); c.globalAlpha = 1; }
    c.restore();
    if (S.dusk && S.screen !== "start") {
      S.duskAt = Math.min(1, (S.duskAt ?? 0) + 0.02);
      const g = c.createLinearGradient(0, 0, 0, tall);
      for (const [q, hue] of [[0, "#18245C"], [0.42, "#2E2C66"], [0.7, "#6F4670"], [1, "#34284F"]]) g.addColorStop(q, rgba(hue, 0.64 * S.duskAt));
      c.fillStyle = g;
      c.fillRect(0, 0, wide, tall);
    } else S.duskAt = 0;
    if (!demoing) drawBar(d, used());
  }
  function landed(a, age) {
    const f = clamp(1 - age / 42, 0, 1);
    glow(a.x, a.lip - 6, 62, "#FFE07A", 0.75 * f);
    if (calm) return;
    for (const [vx, vy] of [[-1.5, 3.4], [-0.5, 4.3], [0.6, 4], [1.5, 3.2]]) {
      const y = a.lip - vy * age + 0.19 * age * age;
      if (age < 42 && y < a.lip + 4) coin(a.x + vx * age, y, 7.5, age * 0.2, Math.min(1, f * 2.4));
    }
  }

  /* ---------- the loop ---------- */
  let was = 0, owed = 0;
  function loop(at) {
    requestAnimationFrame(loop);
    const ms = Math.min(100, at - was);
    was = at;
    if (document.hidden) return;
    owed += ms * 0.06;
    while (owed >= 1) { owed -= 1; tick(); }
    draw();
  }
  document.addEventListener("visibilitychange", () => { sound.quiet(); was = performance.now(); });

  /* ---------- buttons ---------- */
  const SPEAKER = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z" fill="currentColor"/>';
  function speaker() {
    $("#sound").innerHTML = SPEAKER + (sound.on ? '<path d="M15.5 9a4.2 4.2 0 0 1 0 6M18 6.5a8 8 0 0 1 0 11"/></svg>' : '<path d="M16 9.5l5 5M21 9.5l-5 5"/></svg>');
    $("#sound").setAttribute("aria-pressed", sound.on);
    $("#sound").setAttribute("aria-label", sound.on ? "Sound on" : "Sound off");
  }
  function levels() {
    for (const box of document.querySelectorAll(".levels")) {
      box.innerHTML = Object.entries(LEVELS).map(([id, l]) => `<button data-level="${id}" aria-pressed="${id === level}">${l.name}</button>`).join("");
      box.onclick = (e) => {
        const id = e.target.dataset.level;
        if (!id) return;
        level = id;
        keep.set("level", id);
        levels();
        dealer.ready(level);
      };
    }
  }
  function grips() {
    $("#grips").innerHTML = "Hold: " + Object.entries(GRIPS).map(([id, g]) => `<button data-grip="${id}" aria-pressed="${id === GRIP}">${g[0]}</button>`).join("");
    $("#how").textContent = GRIPS[GRIP][1];
  }
  $("#grips").onclick = (e) => { if (e.target.dataset.grip) { GRIP = e.target.dataset.grip; grips(); size(); } };
  $("#sound").onclick = () => { sound.flip(); speaker(); };
  $("#play").onclick = $("#again").onclick = () => { sound.wake(); S.dusk = 0; begin(); };
  $("#quit").onclick = quit;
  $("#go").addEventListener("pointerdown", (e) => { e.preventDefault(); sound.wake(); letDrop(); });
  $("#go").onclick = letDrop;   // keyboards
  $("#undo").onclick = () => { S.bridges = S.bridges.slice(0, -1); S.version++; note(null); keys(); };
  $("#clear").onclick = () => { S.bridges = []; S.version++; note(null); keys(); };

  speaker();
  levels();
  grips();
  dealer.ready(level);
  demo.start();
  requestAnimationFrame((at) => { was = at; loop(at); });
  // For the pictures and the checks in tools/.
  globalThis.RBpage = { S, get thumb() { return thumb; }, get k() { return k; }, get ox() { return ox; }, get GRIP() { return GRIP; } };
}
