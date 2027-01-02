/* Outpost prototype: the page. Reads taps, runs the rules 30 times a second and draws in between. */
{
  const O = window.OP, D2 = window.DRAW, { TOWERS, FOES, LEVELS, TPS, WAVES } = O, $ = (i) => document.getElementById(i);
  const TAG = { bolt: "Fast shots", lance: "Breaks armour", mortar: "Blasts groups", arc: "Jumps along", flame: "Burns armour", frost: "Chills, slows", tar: "Tar, slows", radar: "Speeds towers" };
  const keep = { get(k, d) { try { return JSON.parse(localStorage.getItem("outpost-jan1-" + k)) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem("outpost-jan1-" + k, JSON.stringify(v)); } catch { /* not kept */ } } };
  let level = keep.get("level", "normal"), sound = keep.get("sound", true), G = null, deal = null, row = null, running = false, paused = false;
  if (!LEVELS[level]) level = "normal";
  const u = { spot: null, arm: null, preview: null, time: 0, mix: 0, fx: [], angs: [], kick: [], hurt: 0, quiet: true };
  const V = { S: 1, x0: 0, y0: 0, cw: 0, ch: 0, d: 1 }, back = document.createElement("canvas"), cv = $("c"), ctx = cv.getContext("2d");

  /* ---------- sound ---------- */
  let ac = null; const bufs = {}, last = {};
  const FILES = ["bolt", "mortar", "barrage", "chain", "freeze", "build", "upgrade", "pop", "heart", "wave", "send", "ready", "finish.win", "finish.loss"];
  function wake() { if (!sound) return; try { if (!ac) { ac = new (window.AudioContext || window.webkitAudioContext)(); for (const f of FILES) fetch("sounds/" + f + ".mp3").then((r) => r.arrayBuffer()).then((b) => ac.decodeAudioData(b)).then((b) => { bufs[f] = b; }).catch(() => {}); } if (ac.state !== "running") ac.resume(); } catch { /* no sound here */ } }
  function play(f, vol = 0.5, gap = 60, rate = 1) { if (!sound || !ac || !bufs[f]) return; const n = performance.now(); if (n - (last[f + rate] || 0) < gap) return; last[f + rate] = n; const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = bufs[f]; s.playbackRate.value = rate; g.gain.value = vol; s.connect(g).connect(ac.destination); s.start(); }

  /* ---------- sizes ---------- */
  function size() {
    const r = $("field").getBoundingClientRect(); if (!r.width || !r.height) return;
    V.cw = r.width; V.ch = r.height; V.d = Math.min(3, window.devicePixelRatio || 1); V.S = Math.min(r.width / O.W, r.height / (O.H - 4)); V.x0 = (r.width - O.W * V.S) / 2; V.y0 = (r.height - (O.H - 4) * V.S) / 2;
    cv.width = Math.round(V.cw * V.d); cv.height = Math.round(V.ch * V.d); if (deal) D2.valley(back, V, deal);
  }
  const ro = new ResizeObserver(() => { size(); draw(); }); ro.observe($("field"));

  /* ---------- a new round ---------- */
  function newDeal(again) {
    const list = window.DEALS[level]; if (!again || !row) { const seen = keep.get("seen-" + level, []); let left = list.filter((q) => !seen.includes(q[0])); if (!left.length) { left = list; keep.set("seen-" + level, []); } row = left[Math.floor(Math.random() * left.length)]; keep.set("seen-" + level, [...keep.get("seen-" + level, []), row[0]]); }
    deal = O.deal(row[0], level); G = O.start(deal); G.ev = []; G.leaks = {}; G.tally = {};
    Object.assign(u, { spot: null, arm: null, preview: null, fx: [], angs: [], kick: [], hurt: 0, quiet: true }); running = false; paused = false; size(); all(); draw();
  }
  function begin() { wake(); hide(); u.quiet = false; running = true; paused = false; u.at = performance.now(); acc = 0; all(); }

  /* ---------- the bars round the field ---------- */
  function all() { head(); next(); tray(); info(); button(); }
  function head() {
    const left = Math.max(0, O.CLOCK - G.tick / TPS), s = String(Math.ceil(left)); if ($("secs").textContent !== s) { $("secs").textContent = s; $("arc").setAttribute("stroke-dasharray", `${(left / O.CLOCK) * 100} 100`); $("arc").setAttribute("stroke", left < 15 ? "#FF5A4A" : "#2FBF71"); }
    const key = G.wave + G.phase + G.out.length + G.hp; if (head.k === key) return; head.k = key;
    $("waveName").textContent = `Wave ${G.wave + 1} of ${WAVES}`; $("hp").textContent = G.hp;
    $("pips").innerHTML = Array.from({ length: WAVES }, (_, i) => `<i class="${G.out[i] ? (G.out[i].clean ? "held" : "leak") : i === G.wave ? "now" : ""}"></i>`).join("");
  }
  // The card shows one wave only: the one about to come, or the one being fought.
  function next() {
    const w = deal.waves[G.wave], fight = G.phase === "fight", ks = Object.keys(w.mix).sort((a, b) => w.mix[b] * FOES[b].weight - w.mix[a] * FOES[a].weight), road = w.roads.length > 1 ? "Both roads" : w.roads[0] ? "Right road" : "Left road";
    const el = $("next"); el.className = ks.length > 2 ? "three" : "";
    el.innerHTML = `<div class="when"><b>${fight ? "Now" : "Next"}</b>${road}</div>` + ks.map((k) => `<div class="foe" data-k="${k}"><canvas></canvas><div><b>×<u style="text-decoration:none">${w.mix[k]}</u><i>${FOES[k].name}</i></b><span>${FOES[k].hint}</span></div></div>`).join("");
    el.querySelectorAll(".foe").forEach((q) => D2.thumb(q.querySelector("canvas"), q.dataset.k));
  }
  function count() { const w = deal.waves[G.wave]; $("next").querySelectorAll(".foe").forEach((q) => { const k = q.dataset.k, n = G.foes.filter((f) => f.k === k).length + w.foes.slice(G.due).filter((f) => f.k === k).length, e = q.querySelector("u"); if (e.textContent !== String(n)) { e.textContent = n; q.classList.toggle("done", !n); } }); }
  function tray() {
    const el = $("tray"), t = u.spot != null ? G.towers[u.spot] : null;
    if (t) {
      const T = TOWERS[t.k]; el.className = "";
      el.innerHTML = [0, 1].map((p) => {
        const P = T.paths[p], mine = t.path === p, other = t.path >= 0 && !mine, full = mine && t.tier > 1, cost = full || other ? 0 : O.upPrice(G, t, p), n = mine ? 1 : 0;
        return `<button class="path ${other ? "off" : full ? "full" : cost > G.coins ? "poor" : ""}" data-p="${p}" style="--c:${D2.COL[t.k]}" ${other || full ? "disabled" : ""}><canvas></canvas><div><b>${P.name}${mine ? (full ? " 2" : " → 2") : ""}</b><span>${other ? "Not taken" : full ? "Nothing more to buy" : P.buys[n]}</span>${cost ? `<i class="cost">${cost} coins</i>` : ""}</div></button>`;
      }).join("");
      el.querySelectorAll(".path").forEach((b) => { const p = +b.dataset.p; D2.thumb(b.querySelector("canvas"), t.k + "AB"[p], "gun"); press(b, () => { u.preview = { k: t.k, path: p, tier: t.path === p ? 2 : 1 }; }, () => buy({ do: "up", spot: u.spot, path: p }, "upgrade")); });
      return;
    }
    el.className = u.spot != null ? "ready" : "";
    el.innerHTML = deal.shop.map((k) => `<button class="card ${O.price(G, k) > G.coins ? "poor" : ""} ${u.arm === k ? "on" : ""}" data-k="${k}" style="--c:${D2.COL[k]}"><canvas></canvas><i class="cost">${O.price(G, k)}</i><b>${TOWERS[k].name}</b><span>${TAG[k]}</span></button>`).join("");
    el.querySelectorAll(".card").forEach((b) => { const k = b.dataset.k; D2.thumb(b.querySelector("canvas"), k, "gun"); press(b, () => { u.preview = u.spot != null ? { k, path: -1, tier: 0 } : null; info(k); }, () => { if (u.spot != null) buy({ do: "build", spot: u.spot, k }, "build"); else { u.arm = u.arm === k ? null : k; tray(); info(); } }); });
  }
  /** Press to see what it reaches, let go to buy, slide off to change your mind. */
  function press(b, down, up) {
    b.addEventListener("pointerdown", (e) => { wake(); try { b.setPointerCapture(e.pointerId); } catch { /* fine */ } b.dataset.on = 1; down(); draw(); });
    b.addEventListener("pointerup", (e) => { if (!b.dataset.on) return; delete b.dataset.on; const r = b.getBoundingClientRect(), ok = e.clientX > r.left - 8 && e.clientX < r.right + 8 && e.clientY > r.top - 8 && e.clientY < r.bottom + 8; u.preview = null; if (ok) up(); else info(); });
    b.addEventListener("pointercancel", () => { delete b.dataset.on; u.preview = null; info(); });
    b.addEventListener("click", (e) => { if (e.detail === 0) up(); }); // a keyboard's press
  }
  function afford() { const t = u.spot != null ? G.towers[u.spot] : null; $("tray").querySelectorAll(".card").forEach((b) => { b.classList.toggle("poor", O.price(G, b.dataset.k) > G.coins); }); if (t) $("tray").querySelectorAll(".path:not(.off):not(.full)").forEach((b) => b.classList.toggle("poor", O.upPrice(G, t, +b.dataset.p) > G.coins)); }
  function buy(a, snd) {
    if (!running || paused) return; u.preview = null;
    if (O.act(G, a)) { play(snd, 0.7); u.angs[a.spot] = undefined; if (a.do === "build") { u.arm = null; } all(); }
    else { const c = $("coins"); c.classList.remove("no"); void c.offsetWidth; c.classList.add("no"); info(null, "Not enough coins"); }
  }
  function info(show, say) {
    const el = $("info"), t = u.spot != null ? G.towers[u.spot] : null, k = show || u.arm, high = u.spot != null && deal.valley.spots[u.spot].high;
    if (say) { el.innerHTML = `<span style="color:#FF8A92">${say}</span>`; return; }
    if (t && !show) {
      const T = TOWERS[t.k], f = G.st[u.spot].fast, v = O.worth(G, t);
      el.innerHTML = `<span><b>${T.name}</b> ${T.what.toLowerCase()}. <em>${f ? `Radar: ${Math.round(f * 100)}% faster` : T.pair}</em></span><button id="sell">${t.fresh && t.fresh === t.paid ? "Undo" : "Sell"} +${v}</button>`;
      $("sell").onclick = () => { if (O.act(G, { do: "sell", spot: u.spot })) { play("build", 0.5, 60, 0.8); u.spot = null; all(); } };
    } else if (k) el.innerHTML = `<span><b>${TOWERS[k].name}</b> ${TOWERS[k].what.toLowerCase()}. <em>${TOWERS[k].pair}</em></span>`;
    else if (u.spot != null) el.innerHTML = `<span>${high ? `<em>High ground: reaches ${Math.round((O.highUp(deal) - 1) * 100)}% further.</em> ` : ""}Hold a tower to see its reach, let go to build</span>`;
    else el.innerHTML = G.phase === "fight" ? `<span>${G.foes.length && !G.up ? "Raise the bridge to bunch them where your towers reach" : "You can build and upgrade in the fight too"}</span>` : `<span>Tap a spot, or tap a tower to upgrade it</span>`;
  }
  function button() {
    const b = $("go"), fight = G.phase === "fight", full = O.holdTicks(G), q = fight ? G.winch / full : G.left / ((G.wave ? deal.L.pause : deal.L.first) * TPS), spent = fight && !G.up && G.winch <= 4;
    const cls = fight ? (G.up ? "fight up" : spent ? "fight spent" : "fight") : "plan"; if (b.className !== cls) b.className = cls;
    $("goFill").style.transform = `scaleX(${spent ? 0 : Math.max(0, q)})`;
    const txt = fight ? (G.up ? "Drop the bridge" : spent ? "Bridge is down" : "Raise the bridge") : G.wave ? "Go early" : "Go", sub = fight ? (spent ? "" : (G.winch / TPS).toFixed(1) + "s") : `+${O.goBonus(G)} coins`;
    if ($("goText").textContent !== txt) $("goText").textContent = txt; if ($("goSub").textContent !== sub) $("goSub").textContent = sub;
    const p = String(G.coins); if ($("purse").textContent !== p) { $("purse").textContent = p; afford(); }
  }
  let guard = 0;
  function bigButton() {
    if (!running || paused || performance.now() < guard) return; wake();
    if (G.phase === "plan") { O.act(G, { do: "go" }); guard = performance.now() + 700; } else if (G.phase === "fight") { if (!O.act(G, { do: "bridge", up: !G.up }) && !G.up) play("pop", 0.2); }
    events(); button();
  }
  $("go").addEventListener("pointerdown", (e) => { e.preventDefault(); bigButton(); }); $("go").addEventListener("click", (e) => { if (e.detail === 0) bigButton(); });
  function toast(a, b) { const t = $("toast"); t.innerHTML = a + (b ? `<small>${b}</small>` : ""); t.classList.remove("on"); void t.offsetWidth; t.classList.add("on"); }

  /* ---------- taps on the field ---------- */
  cv.addEventListener("pointerdown", (e) => {
    e.preventDefault(); wake(); if (!running || paused) return;
    const r = cv.getBoundingClientRect(), x = (e.clientX - r.left - V.x0) / V.S, y = (e.clientY - r.top - V.y0) / V.S;
    let best = null, d = 31 / Math.min(1, V.S); deal.valley.spots.forEach((s, i) => { const q = Math.hypot(s.x - x, s.y - 4 - y); if (q < d) { d = q; best = i; } });
    if (best == null) { // the bridge itself works too
      if (G.phase === "fight" && D2.bridges(deal.valley).some((g) => Math.hypot(g.x - x, g.y - y) < 32)) return bigButton();
      if (u.spot != null || u.arm) { u.spot = null; u.arm = null; all(); } return;
    }
    if (u.arm && !G.towers[best]) { const k = u.arm; u.spot = best; return buy({ do: "build", spot: best, k }, "build"); }
    u.arm = null; u.spot = u.spot === best ? null : best; play("pop", 0.25); tray(); info();
  });

  /* ---------- running ---------- */
  let acc = 0;
  const LIFE = { bolt: 0.12, lance: 0.24, arc: 0.24, flame: 0.28, frost: 0.45, boom: 0.42, fell: 0.55, leak: 1.1, build: 0.4, up: 0.5, sell: 0.8 };
  function events() {
    for (const e of G.ev) {
      if (LIFE[e.e] && u.fx.length < 90) u.fx.push({ ...e, t: 0, T: LIFE[e.e], k: Math.floor(u.time * 60) % 997 }); if (e.i != null) u.kick[e.i] = 1;
      switch (e.e) {
        case "bolt": play("bolt", 0.13, 110); break; case "lance": play("bolt", 0.5, 90, 0.55); break; case "thump": play("mortar", 0.4, 90); break; case "lob": play("mortar", 0.25, 120, 1.5); break; case "boom": play("barrage", 0.28, 120, 1.25); break;
        case "arc": play("chain", 0.26, 140); break; case "flame": play("freeze", 0.07, 260, 0.6); break; case "frost": play("freeze", 0.06, 900, 1.3); break; case "fell": play("pop", 0.34, 50); break;
        case "raise": play("build", 0.6, 60, 0.7); break; case "drop": play("mortar", 0.5, 60, 0.7); break; case "march": play("send", 0.6); u.preview = null; next(); tray(); info(); break;
        case "leak": play("heart", 0.8, 120); u.hurt = 1; $("health").classList.remove("hit"); void $("health").offsetWidth; $("health").classList.add("hit"); break;
        case "clear": { play("wave", 0.6); const o = G.out[G.out.length - 1]; toast(o.clean ? `Wave ${G.out.length} held` : `Wave ${G.out.length}: ${o.lost} off the base`, [`Wages +${deal.L.wage}`, o.clean && o.early ? "sent early" : ""].filter(Boolean).join(", ")); all(); break; }
        case "over": finish(); break;
      }
    }
    G.ev.length = 0;
  }
  function tick(now) {
    requestAnimationFrame(tick); const dt = Math.min(0.1, (now - (u.at || now)) / 1000); u.at = now; if (!G || paused) return; u.time += dt;
    if (running) {
      acc += dt; let n = 0;
      while (acc >= 1 / TPS && n++ < 4 && running) { acc -= 1 / TPS; for (const f of G.foes) { f.px = f.x; f.py = f.y; } const wasUp = G.up; O.step(G); if (G.ev.length) events(); if (wasUp && !G.up) button(); }
      if (n > 4) acc = 0; u.mix = Math.min(1, acc * TPS); head(); button(); if (G.phase === "fight") count();
    }
    for (const e of u.fx) e.t += dt; if (u.fx.length) u.fx = u.fx.filter((e) => e.t < e.T); u.hurt = Math.max(0, u.hurt - dt * 2.4); for (let i = 0; i < u.kick.length; i++) u.kick[i] = Math.max(0, (u.kick[i] || 0) - dt * 7);
    if (!$("sheet").hidden && u.drawn && now - u.drawn < 120) return; u.drawn = now; draw();
  }
  function draw() { if (G && V.cw && back.width) D2.frame(ctx, V, back, G, u); }

  /* ---------- sheets ---------- */
  function show(html) { $("sheet").innerHTML = html; $("sheet").hidden = false; $("veil").hidden = false; $("sheet").scrollTop = 0; $("sheet").querySelectorAll("canvas[data-g]").forEach((c) => D2.thumb(c, c.dataset.g, "gun")); $("sheet").querySelectorAll("canvas[data-f]").forEach((c) => D2.thumb(c, c.dataset.f)); }
  function hide() { $("sheet").hidden = true; $("veil").hidden = true; }
  const shopList = () => `<div class="list">${deal.shop.map((k) => { const T = TOWERS[k]; return `<div class="tw"><canvas data-g="${k}"></canvas><div><b>${T.name}<i>${O.price(G, k)}</i></b><span>${T.what}. <em>${T.pair}</em></span><span><u>${T.paths[0].name}:</u> ${T.paths[0].buys[0].toLowerCase()}</span><span><u>${T.paths[1].name}:</u> ${T.paths[1].buys[0].toLowerCase()}</span></div></div>`; }).join("")}</div>`;
  const twistCard = () => `<div class="twist"><b>${deal.twist.name}</b><span>${deal.twist.say}</span></div>`;
  const levels = () => `<div class="levels" role="radiogroup" aria-label="Level">${Object.keys(LEVELS).map((l) => `<button role="radio" aria-checked="${l === level}" data-l="${l}">${LEVELS[l].name}</button>`).join("")}</div>`;
  const bind = () => $("sheet").querySelectorAll("[data-l]").forEach((b) => (b.onclick = () => { level = b.dataset.l; keep.set("level", level); row = null; newDeal(); brief(); }));
  const strip = () => `<div class="strip">${deal.shop.map((k) => `<div class="card" style="--c:${D2.COL[k]}"><canvas data-g="${k}"></canvas><i class="cost">${O.price(G, k)}</i><b>${TOWERS[k].name}</b><span>${TAG[k]}</span></div>`).join("")}</div>`;
  const how = `<ul class="how"><li><b>Build:</b> tap a spot, then a tower.</li><li><b>Upgrade:</b> tap a tower, pick one of its two paths.</li><li><b>Read the strip</b> at the top: it shows the next wave.</li><li><b>Raise the bridge</b> in the fight to bunch them up.</li><li><b>Score:</b> base 100, enemies stopped 60, coins left 20, waves sent early and held clean 20.</li></ul>`;
  function brief() {
    show(`<h1>Outpost</h1>${levels()}${twistCard()}<div class="foot"><button class="gold" id="start">Start</button></div><h3>Your shop this round</h3>${strip()}${how}<h3>Each tower and its two paths</h3>${shopList()}`);
    bind(); const f = $("sheet").querySelector(".foot"); $("sheet").append(f); $("start").onclick = begin;
  }
  function pause() {
    if (!running || paused) return; paused = true;
    show(`<h1>Paused</h1>${twistCard()}<button class="row" role="switch" id="snd" aria-checked="${sound}"><span>Sound</span><span class="knob"></span></button>${shopList()}<h3>Enemies</h3><div class="list">${deal.L.kinds.map((k) => `<div class="tw"><canvas data-f="${k}"></canvas><div><b>${FOES[k].name}</b><span>${FOES[k].hint}. ${FOES[k].hurts} off the base</span></div></div>`).join("")}</div><div class="foot"><button class="quiet" id="quit">New deal</button><button class="gold" id="on">Carry on</button></div>`);
    $("snd").onclick = () => { sound = !sound; keep.set("sound", sound); $("snd").setAttribute("aria-checked", sound); wake(); };
    $("on").onclick = () => { hide(); paused = false; acc = 0; u.at = performance.now(); }; $("quit").onclick = () => { newDeal(); brief(); };
  }
  $("pause").onclick = pause; document.addEventListener("visibilitychange", () => { if (document.hidden) pause(); });
  function finish() {
    running = false; const s = O.score(G), best = keep.get("best-" + level, 0), lost = Object.entries(G.leaks); play(G.fell ? "finish.loss" : "finish.win", 0.8); if (s.total > best) keep.set("best-" + level, s.total);
    button(); head(); count();
    const through = lost.length ? lost.map(([k, n]) => `${n} ${n === 1 ? FOES[k].name.replace(/s$/, "") : FOES[k].name}`).join(", ") + " got through." : G.timeUp ? "Nothing got through before the clock ran out." : "Nothing got through.", early = G.out.filter((q) => q.clean && q.early).length;
    const bar = (n, v, m, c) => `<div style="--w:${(100 * v) / m}%;--c:${c}"><span>${n}</span><i></i><span>${v} / ${m}</span></div>`, who = [["You", s.total, 1], ["Made-up master", row[3]], ["Made-up good player", row[2]], ["Made-up beginner", row[1]]].sort((a, b) => b[1] - a[1]);
    setTimeout(() => {
      show(`<h1>${G.fell ? `The base fell in wave ${G.wave + 1}` : G.timeUp ? "Time is up" : "Outpost held"}</h1><div class="big"><strong>${s.total}</strong><p>of 200. ${through} ${best && s.total > best ? "Your best on " + LEVELS[level].name + "." : best ? "Your best is " + best + "." : ""}</p></div>
      <div class="bars">${bar("Base kept", s.base, 100, "#FF6B76")}${bar("Enemies stopped", s.stopped, 60, "#FF9A4A")}${bar(`Coins left (${G.coins} of ${deal.L.keep})`, s.coins, 20, "#E2C07A")}${bar(`Sent early and clean (${early})`, s.early, 20, "#22E4FF")}</div>
      ${row[3] ? "<h3>The same deal, played by</h3>" : ""}<div ${row[3] ? "" : "hidden"} class="bars">${who.map(([n, v, me]) => `<div style="--w:${v / 2}%;--c:${me ? "#E2C07A" : "#5B6C96"}"><span class="${me ? "me" : ""}">${n}</span><i></i><span>${v}</span></div>`).join("")}</div>
      ${levels()}<div class="foot"><button class="quiet" id="same">Same deal</button><button class="gold" id="fresh">New deal</button></div>`);
      bind(); $("same").onclick = () => { newDeal(true); brief(); }; $("fresh").onclick = () => { newDeal(); brief(); };
    }, 900);
  }
  addEventListener("keydown", (e) => { if (e.repeat || e.metaKey || e.ctrlKey) return; const n = +e.key; if (e.key === "Escape") { u.spot = null; u.arm = null; all(); } else if (e.key === "p") pause(); else if (e.key === " " && running && document.activeElement?.tagName !== "BUTTON") { e.preventDefault(); bigButton(); } else if (n >= 1 && running) { const b = $("tray").children[n - 1]; if (b && !b.disabled) b.click(); } });
  document.addEventListener("gesturestart", (e) => e.preventDefault()); document.addEventListener("contextmenu", (e) => e.preventDefault());

  newDeal(); brief(); requestAnimationFrame(tick);
  D2.loaded.then(() => { size(); all(); if (!$("sheet").hidden && $("start")) brief(); draw(); }); document.fonts?.ready.then(() => all());
  window.OUTPOST = { get G() { return G; }, get V() { return V; }, u, O, load(seed, l, again) { level = l; row = window.DEALS[l].find((q) => q[0] === seed) || [seed, 0, 0, 0]; newDeal(true); brief(); } };
}
