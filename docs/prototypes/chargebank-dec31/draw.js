/*
 * The picture: the game's signed console (look.js, built from the app's own drawing) with this prototype's three new things on it.
 * The pulse, which runs out through the dial and meets its ring of lightning on the beat; the bolts, which run round the dial's
 * rim from the lamps and meet at its foot; and the gate they meet in, as wide as the catch is long. It only reads the run.
 */
(function () {
"use strict";
const K = window.LOOK;
const { TAU, clamp01, lerp, span, easeOut, rgba, glow, strokeLight, ringPath, boltPath, trace, flare, shards } = K;
const CYAN = [30, 222, 248], GOLD = [255, 206, 98], PALE = [255, 232, 178], RED = [255, 44, 82], HOT = [255, 60, 110];
const num = (v) => Math.round(v).toLocaleString("en-GB");
/** 1 just after `at`, falling to 0 over `len` ms. */
const after = (t, at, len) => (at === null || at === undefined || t < at ? 0 : clamp01(1 - (t - at) / len));

/** Where the pulse starts and meets the ring, as shares of the dial. */
const P0 = 0.3, P1 = 0.77;
/** The bolts' run: the first part comes down off the lamps, the rest goes round the rim at one steady speed. */
const DROP = 0.14;

function boltAt(L, u, side) {
  const { x, y, r } = L.dial;
  if (u < DROP) {
    const k = u / DROP;
    const lx = side < 0 ? L.lampX[0] : L.lampX[2];
    return [lerp(lx, x + side * 4, k), lerp(L.lampY, y - r * 1.0, k)];
  }
  const a = -Math.PI / 2 + side * Math.PI * ((u - DROP) / (1 - DROP));
  return [x + Math.cos(a) * r, y + Math.sin(a) * r];
}

function paintBolts(c, L, w, t, seed, low) {
  const { x, y, r } = L.dial;
  const u = clamp01((t - w.launch) / (w.meet - w.launch));
  const f = Math.floor(t / 70);
  for (const side of [-1, 1]) {
    const [hx, hy] = boltAt(L, u, side);
    if (u > DROP) {
      const now = -Math.PI / 2 + side * Math.PI * ((u - DROP) / (1 - DROP));
      const tail = Math.min(Math.abs(now + Math.PI / 2), 1.05);
      const a0 = side > 0 ? now - tail : now;
      const a1 = side > 0 ? now : now + tail;
      trace(c, ringPath(x, y, r, 4.2, seed + f + side, a0, a1, 6));
      strokeLight(c, HOT, "#FFF1F5", 3.4, 0.95, 9);
      if (!low) {
        trace(c, ringPath(x, y, r * 1.02, 8, seed + f * 3 + side * 5, a0, a1, 9));
        strokeLight(c, HOT, "#FFB3C6", 1.2, 0.7, 4);
      }
    }
    if (u < DROP * 2.2) {
      const lx = side < 0 ? L.lampX[0] : L.lampX[2];
      const [ex, ey] = boltAt(L, Math.min(u, DROP), side);
      trace(c, boltPath(lx, L.lampY, ex, ey, 14, seed + f + side * 9, 5));
      strokeLight(c, HOT, "#FFF1F5", 2.8, 1 - span(u, DROP * 1.2, DROP * 2.2), 7);
    }
    glow(c, hx, hy, 40, HOT, 0.85);
    glow(c, hx, hy, 17, [255, 244, 248], 1);
    flare(c, hx, hy, 26, 5, 5, "#FFFFFF", 0.95);
    flare(c, hx, hy, 5, 26, 5, "#FFFFFF", 0.95);
  }
}

/** The gate at the dial's foot: as wide each way as a catch may be early (or late). */
function paintGate(c, L, run, w, t, live) {
  const { x, y, r } = L.dial;
  const speed = (Math.PI / (1 - DROP)) / (w.meet - w.launch);
  const half = Math.max(0.045, run.level.catchMs * speed);
  const mid = Math.PI / 2;
  const a = live ? 1 : 0.62;
  c.lineCap = "butt";
  for (const [lw, al] of [[22, 0.16], [15, 0.3], [9, 0.75]]) {
    c.strokeStyle = rgba([255, 214, 110], al * a);
    c.lineWidth = lw;
    c.beginPath();
    c.arc(x, y, r, mid - half, mid + half);
    c.stroke();
  }
  c.strokeStyle = rgba([255, 250, 226], a);
  c.lineWidth = 2.6;
  c.beginPath();
  for (const s of [-1, 1]) {
    const b = mid + s * half;
    c.moveTo(x + Math.cos(b) * (r - 13), y + Math.sin(b) * (r - 13));
    c.lineTo(x + Math.cos(b) * (r + 13), y + Math.sin(b) * (r + 13));
  }
  c.stroke();
  if (live) glow(c, x, y + r, 46, [255, 214, 110], 0.55);
}

/** The pulse in the dial: a ring running out from the middle that meets the ring of lightning on the beat. */
function paintPulse(c, L, run, t) {
  const { x, y, r } = L.dial;
  const b = run.beat;
  const p = run.prev;
  if (b) {
    const start = p ? p.t : b.t - run.period;
    const len = Math.max(120, b.t - start);
    const pace = (P1 - P0) / len;
    const win = run.window();
    // The window: a gold band where the pulse has to be when you tap.
    const inner = P1 - pace * win.early;
    c.strokeStyle = rgba([255, 214, 110], 0.26);
    c.lineWidth = r * (P1 - inner);
    c.beginPath();
    c.arc(x, y, r * ((inner + P1) / 2), 0, TAU);
    c.stroke();
    const at = P0 + pace * (t - start);
    const near = clamp01((at - P0) / (P1 - P0));
    const on = at >= inner;
    if (at > P0 && at < P1 + 0.03) K.ringLight(c, x, y, r * Math.min(P1, at), on ? GOLD : CYAN, on ? "#FFFDEB" : "#EFFFFF", lerp(1.6, 4.4, near * near), lerp(6, 14, near), lerp(0.08, 1, near ** 1.4));
  }
}

function warnStrip(c, L, run, w, t) {
  const lit = w.lights.filter((l) => t >= l).length;
  if (!lit) return;
  c.save();
  K.rrect(c, L.strip.x + 7, L.strip.y + 5.6, L.strip.w - 14, L.strip.h - 11.6, 6);
  c.fillStyle = K.linear(c, L.strip.x, 0, L.strip.x + L.strip.w, 0, [[0, "rgba(96,8,26,0.1)"], [0.25, "rgba(110,8,30,0.26)"], [0.5, "rgba(130,10,34,0.42)"], [0.75, "rgba(110,8,30,0.26)"], [1, "rgba(96,8,26,0.1)"]]);
  c.fill();
  c.clip();
  for (let j = 0; j < lit; j++) {
    c.save();
    c.translate(L.lampX[j], L.lampY);
    c.scale(1.7, 1);
    glow(c, 0, 0, L.lampR * 3, [220, 14, 52], 0.62);
    c.restore();
  }
  c.restore();
  // A false alarm dies away over the time a real one's bolts would take.
  const fade = !w.real && t > w.launch ? 1 - 0.75 * clamp01((t - w.launch) / (w.meet - w.launch)) : 1;
  for (let j = lit; j < 3; j++) K.paintDeadLamp(c, L, L.lampX[j]);
  K.paintLamps(c, L, lit, RED, "#FF7F96", fade);
  K.paintChevrons(c, L, w.real, fade, t / 1000);
}

/** One frame. `v`: run, t, fx, L, foot, px, still, low, ready, shown, end ({p, win}) and best. */
window.drawConsole = function (c, v) {
  const { run, t, fx, L, foot, px, low } = v;
  K.newBolts();
  const end = v.end;
  const secs = (t + (end ? end.p * 3500 : 0)) / 1000;
  const seed = run.seed & 1023;
  const full = run.rules.full;
  K.sheet(c, `cb2-console:${foot.toFixed(1)}`, foot, (g) => K.paintConsole(g, L, foot), px);

  const into = end ? span(end.p, 0.015, 0.1) : 0;
  const live = !end;
  const deposit = live && fx.bank ? after(t, fx.bank.t + 420, 380) || (t - fx.bank.t < 420 ? clamp01((t - fx.bank.t) / 70) : 0) : 0;
  const caught = live && fx.catch ? (t - fx.catch.t < 620 ? 1 : after(t, fx.catch.t + 620, 420)) : 0;
  const wipe = live && fx.wipe && fx.wipe.lost > 0 ? (t - fx.wipe.t < 520 ? 1 : after(t, fx.wipe.t + 520, 480)) : 0;
  const lateBank = fx.bank && fx.bank.late;
  const gold = Math.max(deposit * (lateBank ? 1 : 0.35), caught, end && end.win ? into : 0);
  const red = Math.max(wipe, end && !end.win ? into : 0);
  const beatAge = fx.beat ? after(t, fx.beat, 190) : 0;
  const heat = clamp01((run.notch / (CB.NOTCHES * (CB.TOP - 1))) * 0.92 + (run.notch ? 0.05 : 0));
  const w = live ? run.warning(t) : null;
  const bolts = live ? run.running(t) : null;

  K.lights(c, L, { cyan: (1 - gold) * (1 - red), gold, red }, secs, seed, foot, px);
  const R = K.runs(L);
  const fed = live && fx.hit ? after(t, fx.hit.t + 90, 200) || (t >= fx.hit.t && t - fx.hit.t < 90 ? 1 : 0) : 0;
  if (fed > 0) { K.poly(c, R.toCharge); strokeLight(c, CYAN, "#F4FFFF", 5, fed, 10); }
  const paid = Math.max(deposit, end && end.win ? into : 0);
  if (paid > 0) { K.poly(c, R.toBank); strokeLight(c, GOLD, "#FFFBE6", 5, paid, 10); }
  if (caught > 0 || (end && end.win)) { K.poly(c, R.toCharge); strokeLight(c, GOLD, "#FFFBE6", 5, Math.max(caught, end ? into : 0), 10); }
  if (end && end.win) K.dim(c, L, foot, 0.55 * into, "under");
  K.sheet(c, `cb2-front:${foot.toFixed(1)}`, foot, (g) => K.paintFront(g, L), px, K.frontParts(L, foot));

  // The side banks light with what is held and jump on the beat.
  if (run.held > 0 && red < 0.5) {
    const col = gold > 0.5 ? GOLD : CYAN;
    for (const y of L.modules) for (const x of [20.4, 369.6]) {
      glow(c, x, y + 4.6, 16 + 10 * beatAge, col, 0.42 + 0.4 * beatAge);
      c.fillStyle = gold > 0.5 ? "#FFF3A8" : "#22E6FA";
      for (let i = 0; i < 4; i++) { K.rrect(c, x - 6.2, y - 6.2 + i * 6, 12.4, 3.2, 1.2); c.fill(); }
    }
  }

  const { x, y, r } = L.dial;
  if (red > 0) {
    c.save();
    c.globalAlpha = red * (end ? lerp(1, 0.4, span(end.p, 0.5, 0.88)) : 1);
    K.stamp(c, `cb2-fault:${r.toFixed(1)}`, x - r, y - r, r * 2, r * 2, (g) => { g.translate(r - x, r - y); K.paintFault(g, L); }, px);
    c.restore();
  }
  const share = Math.min(1, v.shown / full);
  // Past full, on a catch, the dial goes round again in gold.
  const over = clamp01((v.shown - full) / full);
  if (red < 1) {
    if (gold > 0.5) K.paintCells(c, L, end ? 1 : deposit > 0 && lateBank ? 1 : share, true, 1 - red, px);
    else {
      K.paintCells(c, L, share, false, 1 - red, px);
      if (over > 0) K.paintCells(c, L, over, true, 1 - red, px);
      if (deposit > 0) K.paintCells(c, L, 1, true, deposit * 0.55, px);
    }
    // The ring of lightning is the multiplier. It kicks on every beat, tapped or not.
    if (!end && red < 0.5) paintPulse(c, L, run, t);
    if (beatAge > 0 && !bolts) {
      const hit = fx.hit && Math.abs(fx.hit.t - fx.beat) < 200;
      const col = hit && fx.hit.dead ? GOLD : CYAN;
      K.ringLight(c, x, y, r * lerp(0.8, P1, beatAge), col, "#FFFFFF", 2 + 5 * beatAge, 10 + 18 * beatAge, beatAge * 0.95);
      glow(c, x, y, r * 0.9, col, 0.3 * beatAge);
    }
    K.paintRing(c, L, bolts ? heat * 0.35 : heat, secs, seed, CYAN, "#D8FDFF", (1 - red) * (1 - 0.9 * gold), low, px);
    if (gold > 0) K.paintRing(c, L, end ? 0.72 : 0.6, secs, seed + 3, PALE, "#FFFFFF", gold * (1 - red), low, px);
  }

  // The figures.
  if (live) {
    if (deposit > 0 && run.held === 0) {
      K.words(c, "Banked", x, y - r * 0.29, 15, "#A9B8C6", 700);
      K.litKept(c, "banked", `+${num(fx.bank.paid)}`, x, y, r * 0.262, [255, 190, 84], "#EFC87E", 1, r * 1.24, px);
      if (lateBank) K.lit(c, "+25%", x, y + r * 0.3, r * 0.112, GOLD, "#F4CB7C");
    } else if (caught > 0) {
      const pop = 1 + 0.3 * after(t, fx.catch.t, 260);
      c.save();
      c.translate(x, y);
      c.scale(pop, pop);
      K.lit(c, num(v.shown), 0, 0, r * 0.31, GOLD, "#FFF6DC", 1, r * 1.22);
      K.words(c, "Caught", 0, -r * 0.3, 17, "#FFE9BE", 800);
      K.lit(c, fx.catch.now < fx.catch.was * 2 ? "To the limit" : "Doubled", 0, r * 0.3, r * 0.115, GOLD, "#FFDF9A");
      c.restore();
    } else {
      const col = red > 0.3 ? RED : CYAN;
      K.litKept(c, red > 0.3 ? "value-red" : "value", num(v.shown), x, y + 1, r * 0.286, col, "#FFFFFF", 1, r * 1.22, px);
      const up = fx.up ? after(t, fx.up, 260) : 0;
      const down = fx.down ? after(t, fx.down, 380) : 0;
      const m = `×${run.mult}`;
      if (up > 0 || down > 0) K.lit(c, m, x, y + r * 0.31, r * (0.135 + 0.06 * up), down > 0 ? RED : CYAN, down > 0 ? "#FF6C84" : "#DFFBFF", 1);
      else K.litKept(c, "mult", m, x, y + r * 0.31, r * 0.135, col, red > 0.3 ? "#FF4A68" : "#35DDF4", 1, r * 0.5, px);
      // Good beats to the next step.
      if (run.mult < CB.TOP) for (let i = 0; i < CB.NOTCHES; i++) {
        c.fillStyle = i < run.notch % CB.NOTCHES ? "#35DDF4" : "#223546";
        c.fillRect(x - 14.5 + i * 15.5, y + r * 0.425, 13, 3.2);
      }
      if (run.held >= full) K.lit(c, "Dial full", x, y - r * 0.32, 16, GOLD, "#FFDF9A");
      else if (v.named && w && !w.real) K.words(c, "False alarm", x, y - r * 0.32, 15, "#FFB9C5", 700);
      else if (v.named && w && w.real) K.words(c, "Real surge", x, y - r * 0.32, 15, "#FFB9C5", 800);
    }
    // The vault.
    const filled = Math.floor(clamp01(run.secured / Math.max(1, v.best)) * 29);
    c.save();
    K.rrect(c, L.screen.x, L.screen.y, L.screen.w, L.screen.h, 8);
    c.clip();
    c.translate(195, L.totalY + 6);
    c.scale(1.9, 1);
    glow(c, 0, 0, L.screen.h * 0.86, [206, 134, 36], 0.3 + 0.14 * deposit);
    c.restore();
    K.litKept(c, "total", num(v.total), 195, L.totalY, L.totalSize, GOLD, "#FFD98C", 1, L.screen.w - 24, px);
    if (filled > 0) K.stamp(c, `cb2-bar:${filled}:${L.h.toFixed(1)}`, L.bar.x - 16, L.bar.y - 16, L.bar.w + 32, L.bar.h + 32, (g) => { g.translate(16 - L.bar.x, 16 - L.bar.y); K.paintBar(g, L, filled); }, px);
  } else {
    c.fillStyle = "#040509";
    K.rrect(c, L.screen.x, L.screen.y, L.screen.w, L.screen.h, 8);
    c.fill();
    K.paintBraid(c, L, secs, 1, end.win ? into : 0.45 * into * (1 - 0.4 * span(end.p, 0.5, 0.85)), px);
  }

  if (caught > 0 || (deposit > 0 && lateBank) || (end && end.win)) K.paintLamps(c, L, 3, GOLD, "#FFFDF0", Math.max(caught, lateBank ? deposit : 0, end ? into : 0));
  else if (w) warnStrip(c, L, run, w, t);

  // The controls. The pad's ring closes with the pulse; while bolts run in it closes on their meeting instead.
  const stunned = live && t < run.stun && wipe > 0;
  const held = run.held > 0;
  const catching = bolts && held ? bolts : null;
  let ring = 0.9;
  let band = null;
  if (catching) {
    const len = catching.meet - catching.launch;
    ring = lerp(0.9, 0.49, clamp01((t - catching.launch) / len));
    const half = (0.41 / len) * run.level.catchMs;
    band = { out: 0.49 + half, in: 0.49 - half };
  } else if (run.beat && live) {
    const from = run.prev ? run.prev.t : run.beat.t - run.period;
    const pace = 0.41 / Math.max(120, run.beat.t - from);
    const win = run.window();
    ring = lerp(0.9, 0.49, clamp01((t - from) * (pace / 0.41)));
    band = { out: 0.49 + pace * win.early, in: 0.49 - pace * win.late };
  } else if (live) ring = 0.49 + 0.05 * (1 + Math.sin(t / 260));
  if (end) ring = lerp(0.73, 0.81, into);
  const press = live ? after(t, fx.press, 130) : 0;
  const goldPad = Math.max(caught, end && end.win ? into : 0);
  const asleep = bolts && !held;
  K.paintCharge(c, L, { lit: end ? 1 - into : stunned || asleep ? 0.25 : 1, gold: goldPad, press, out: into }, ring, {
    lit: 1, hit: end ? 0 : Math.max(fed * 0.8, 0), miss: live && fx.miss && after(t, fx.miss.t, 240) > 0 ? 1 : 0, band, follow: null, groove: live ? clamp01((run.streak - 4) / 8) : 0,
  }, px);
  K.paintBank(c, L, { lit: end ? 1 - into : held || deposit > 0 ? 1 : 0.35, gold: Math.max(deposit, end && end.win ? into : 0), press: live && fx.bank ? after(t, fx.bank.t, 140) : 0, out: into }, px);

  // The bolts and their gate, over everything on the dial.
  if (bolts) {
    if (held) paintGate(c, L, run, bolts, t, t >= run.liveFrom(bolts));
    paintBolts(c, L, bolts, t, seed, low);
  } else if (w && w.real && held && t >= w.lights[0]) paintGate(c, L, run, w, t, false);

  if (caught > 0) {
    const k = clamp01((t - fx.catch.t) / 620);
    const burst = after(t, fx.catch.t, 420);
    glow(c, x, y + r, 120, PALE, burst);
    flare(c, x, y + r, 190 * (0.5 + 0.5 * easeOut(k)), 8, 8, "#FFFFFF", burst);
    flare(c, x, y + r, 10, 120, 12, "#FFFFFF", burst);
    if (!v.still) {
      K.rays(c, x, y, low ? 14 : 34, r * 0.72, r * lerp(0.9, 1.3, easeOut(k)), seed + 3, PALE, "#FFFBEA", burst);
      shards(c, x, y + r * 0.6, low ? 16 : 44, r * 1.5, k, seed + 5, ["#FFF4C8", "#FFD877", "#FFFFFF"], 1.1);
    }
  }
  if (wipe > 0) K.strike(c, L, secs, wipe, 2.4, low, px);

  // One line under the dial: how the last press fell.
  if (live) {
    const at = { x: L.gain.x, y: Math.min(L.gain.y, L.charge.y - L.charge.r - 13) };
    const say = fx.say;
    if (say && t - say.t < say.len) K.words(c, say.s, at.x, at.y, say.size ?? 17, rgba(say.col, 1 - span(t - say.t, say.len - 180, say.len)), 800, 300);
    else if (v.ready) K.words(c, v.ready, at.x, at.y, 16, "rgba(255,222,120,0.95)", 700, 330);
  }
  if (end) {
    if (end.win) {
      const top = L.charge.y - L.charge.r;
      c.fillStyle = K.linear(c, 0, top, 0, foot, [[0, "rgba(3,4,8,0)"], [0.3, `rgba(3,4,8,${(0.3 * into).toFixed(3)})`], [0.75, `rgba(3,4,8,${(0.5 * into).toFixed(3)})`], [1, `rgba(3,4,8,${(0.7 * into).toFixed(3)})`]]);
      c.fillRect(0, top, 390, foot - top);
      K.winFinish(c, L, end.p, secs, low, px);
    } else {
      K.dim(c, L, foot, 0.12 * into + 0.6 * span(end.p, 0.54, 0.9), "all");
      K.lossFinish(c, L, end.cause, end.p, secs, low, px);
    }
  }
  K.additive(c, false);
};
})();
