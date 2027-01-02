/*
 * Return to Sender prototype: the drawing. The signed look (src/lib/arcade/sender.renderer.ts, the 30 Dec 2026 state) redrawn by
 * hand for this page from the game's own pictures. It only reads the game; it never changes it.
 *
 * What is new here is how the well reads with several missiles in it:
 *  - each has its own lane, and the one that goes next is always the one on the outside;
 *  - only that one is at full light and has a line, the well's heart takes its colour, and only its ship is ringed;
 *  - dots over the well say what comes after it, and turn gold as the volley goes home;
 *  - three marks close round a missile, one a lap: a closed ring is a heavy shot.
 */
var Draw = (function () {
  "use strict";
  var S = globalThis.Sender, W = S.W, H = S.H, TAU = Math.PI * 2;
  var HUES = [[47, 168, 255], [255, 106, 31], [255, 63, 174], [238, 242, 255], [164, 104, 255]];
  var GOLD = [255, 181, 46], PALE = [255, 226, 160], HOME = [255, 222, 110], RED = [255, 88, 72], YELLOW = [255, 222, 64], WHITE = [255, 255, 255];
  var ROW = { gun: [0, 72, 36], twin: [72, 80, 40], heavy: [152, 80, 40], flag: [232, 116, 64] };
  var art = {}, still = false;

  /* ------------------------------------------------ light */
  function rgba(c, a) {
    return "rgba(" + c[0] + "," + c[1] + "," + c[2] + "," + Math.max(0, Math.min(1, a)).toFixed(3) + ")";
  }
  function hash(a, b) {
    var h = (Math.round(a) * 374761393 + Math.round(b) * 668265263) | 0;
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  }
  function c01(v) {
    return v < 0 ? 0 : v > 1 ? 1 : v;
  }
  function out(k) {
    return 1 - Math.pow(1 - c01(k), 3);
  }
  function span(v, a, b) {
    return c01((v - a) / (b - a));
  }
  var dots = {};
  function glow(c, x, y, r, rgb, a) {
    if (a <= 0.004 || r <= 0) return;
    var key = rgb.join(), s = dots[key];
    if (!s) {
      s = dots[key] = document.createElement("canvas");
      s.width = s.height = 64;
      var g = s.getContext("2d"), f = g.createRadialGradient(32, 32, 0, 32, 32, 32);
      [[0, 1], [0.25, 0.62], [0.5, 0.26], [0.75, 0.07], [1, 0]].forEach(function (q) { f.addColorStop(q[0], rgba(rgb, q[1])); });
      g.fillStyle = f;
      g.fillRect(0, 0, 64, 64);
    }
    var was = c.globalAlpha;
    c.globalAlpha = was * c01(a);
    c.drawImage(s, x - r, y - r, r * 2, r * 2);
    c.globalAlpha = was;
  }
  function add(c, on) {
    c.globalCompositeOperation = on ? "lighter" : "source-over";
  }
  function ring(c, x, y, r, w, rgb, a) {
    if (r <= 0 || a <= 0.004) return;
    c.beginPath();
    c.arc(x, y, r, 0, TAU);
    [[7, 0.06], [3.4, 0.14], [1.6, 0.4]].forEach(function (q) {
      c.strokeStyle = rgba(rgb, q[1] * a);
      c.lineWidth = w * q[0];
      c.stroke();
    });
    c.strokeStyle = rgba(WHITE, 0.9 * a);
    c.lineWidth = w * 0.6;
    c.stroke();
  }
  function tail(c, pts, w, rgb, a) {
    var n = pts.length;
    if (n < 2) return;
    c.lineCap = c.lineJoin = "round";
    var parts = Math.min(7, n - 1);
    for (var q = 0; q < parts; q++) {
      var from = Math.floor((q * (n - 1)) / parts), to = Math.floor(((q + 1) * (n - 1)) / parts) + 1, f = (q + 1) / parts;
      c.beginPath();
      for (var i = from; i < to; i++) i === from ? c.moveTo(pts[i][0], pts[i][1]) : c.lineTo(pts[i][0], pts[i][1]);
      [[3.4, 0.07], [1.7, 0.18], [0.8, 0.5]].forEach(function (z) {
        c.strokeStyle = rgba(rgb, z[1] * a * f * f);
        c.lineWidth = w * z[0] * (0.25 + 0.75 * f);
        c.stroke();
      });
    }
  }
  function sparks(c, x, y, n, reach, k, rgb, a, seed, w) {
    if (k <= 0 || a <= 0.004) return;
    var o = out(k);
    c.lineCap = "round";
    c.strokeStyle = rgba(rgb, a * 0.8);
    c.lineWidth = w || 1.5;
    c.beginPath();
    for (var i = 0; i < n; i++) {
      var t = hash(seed, i * 4) * TAU, d = reach * (0.15 + 0.85 * Math.sqrt(hash(seed, i * 4 + 1))) * o, l = reach * (0.06 + 0.16 * hash(seed, i * 4 + 2)) * o;
      c.moveTo(x + Math.cos(t) * d, y + Math.sin(t) * d);
      c.lineTo(x + Math.cos(t) * (d + l), y + Math.sin(t) * (d + l));
    }
    c.stroke();
  }
  function fireball(c, x, y, r, k, seed, rest) {
    if (k <= 0 || (k >= 1 && !rest)) return;
    var grow = rest ? 1 : 0.45 + 0.55 * out(k * 1.6), a = rest ? 1 : c01((1 - k) * 2.2);
    add(c, true);
    glow(c, x, y, r * 2.3 * grow, [255, 138, 42], 0.55 * a);
    add(c, false);
    if (art.fire) {
      c.save();
      c.translate(x, y);
      c.rotate(seed * 1.7 + (rest ? 0 : k * 0.35));
      c.globalAlpha *= a;
      var R = r * 1.25 * grow;
      c.drawImage(art.fire, (Math.abs(seed) % 3) * 256, 0, 256, 256, -R, -R, R * 2, R * 2);
      c.restore();
    }
    add(c, true);
    glow(c, x, y, r * 0.8 * grow, [255, 240, 192], 0.75 * a);
    sparks(c, x, y, Math.round(r * 0.7), r * 1.75, rest ? 1 : k, [255, 176, 80], a, seed + 31, 1.5);
    add(c, false);
  }
  function words(c, text, x, y, px, rgb, a, grow) {
    c.save();
    c.translate(x, y);
    c.scale(grow || 1, grow || 1);
    c.globalAlpha *= a;
    c.font = "850 " + px + "px Archivo, system-ui, sans-serif";
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.lineJoin = "round";
    c.strokeStyle = "rgba(1,12,10,0.9)";
    c.lineWidth = px * 0.27;
    c.strokeText(text, 0, 0);
    c.fillStyle = rgba(rgb, 1);
    c.fillText(text, 0, 0);
    c.restore();
  }

  /* ------------------------------------------------ the sky, kept as a picture the size of the screen */
  var back = null;
  function sky(g, view, dusk) {
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.fillStyle = "#03130d";
    g.fillRect(0, 0, view.cw, view.ch);
    g.setTransform(view.k, 0, 0, view.k, view.x, view.y);
    var pic = dusk ? art.dusk : art.sky, left = -view.x / view.k, right = (view.cw - view.x) / view.k, foot = (view.ch - view.y) / view.k, col;
    for (col = Math.floor(left / W); col * W < right; col++) {
      g.save();
      g.translate(col & 1 ? (col + 1) * W : col * W, 0);
      g.scale(col & 1 ? -1 : 1, 1);
      if (pic) {
        g.drawImage(pic, 0, 0, W, H);
        if (foot > H) g.drawImage(pic, 0, pic.height - 3, pic.width, 2, 0, H - 1, W, foot - H + 1);
      }
      g.restore();
    }
    if (!dusk) {
      var f = g.createLinearGradient(0, 0, 0, H);
      [[0, "rgba(1,22,20,0.28)"], [0.22, "rgba(1,22,20,0.5)"], [0.68, "rgba(1,22,20,0.56)"], [0.88, "rgba(1,18,16,0.3)"], [1, "rgba(1,18,16,0.12)"]].forEach(function (q) { f.addColorStop(q[0], q[1]); });
      g.fillStyle = f;
      g.fillRect(left, 0, right - left, foot);
    }
    var v = g.createRadialGradient(W / 2, H * 0.48, H * 0.3, W / 2, H * 0.5, H * 0.72);
    v.addColorStop(0, "rgba(2,3,10,0)");
    v.addColorStop(1, "rgba(2,3,10,0.34)");
    g.fillStyle = v;
    g.fillRect(left, 0, right - left, foot);
    [[0, left], [W, right]].forEach(function (e) {
      if (Math.abs(e[1] - e[0]) < 1) return;
      var s = g.createLinearGradient(e[0], 0, e[0] + (e[1] > e[0] ? 70 : -70), 0);
      s.addColorStop(0, "rgba(1,10,7,0.12)");
      s.addColorStop(1, "rgba(1,10,7,0.6)");
      g.fillStyle = s;
      g.fillRect(Math.min(e[0], e[1]), 0, Math.abs(e[1] - e[0]), foot);
    });
  }
  function layers(view) {
    back = { day: document.createElement("canvas"), dusk: document.createElement("canvas") };
    ["day", "dusk"].forEach(function (n) {
      back[n].width = view.cw;
      back[n].height = view.ch;
      sky(back[n].getContext("2d"), view, n === "dusk");
    });
  }

  /* ------------------------------------------------ the pieces */
  function ship(c, kind, colour, x, y, a) {
    var r = ROW[kind], was = c.globalAlpha;
    c.globalAlpha = was * (a === undefined ? 1 : a);
    if (art.kit) c.drawImage(art.kit, colour * 288, r[0] * 2, 288, r[1] * 2, x - 72, y - r[2], 144, r[1]);
    c.globalAlpha = was;
  }
  function missile(c, m, a, x, y, size) {
    var s = (m.big ? 4 / 3 : 1) * size;
    c.save();
    c.translate(x, y);
    c.rotate(a + Math.PI / 2);
    if (art.kit) c.drawImage(art.kit, m.colour * 288 + 100, 696, 88, 88, -22 * s, -22 * s, 44 * s, 44 * s);
    c.restore();
  }
  function dome(c, k, left, hurt, cheer) {
    var x = S.domeX(k), y = S.DOME_Y;
    if (art.kit) c.drawImage(art.kit, (left ? 0 : 720) + k * 240, 792, 240, 144, x - 60, y - 52, 120, 72);
    if (!left) return;
    add(c, true);
    glow(c, x, y - 18, 62 + 30 * cheer, [255, 226, 96], 0.32 + 0.6 * cheer);
    add(c, false);
    c.beginPath();
    c.arc(x, y, S.DOME_R, Math.PI, 0);
    c.strokeStyle = "rgba(190,255,150,0.25)";
    c.lineWidth = 6;
    c.stroke();
    c.strokeStyle = left < S.DOME_HITS ? "rgba(255,190,170,0.85)" : "rgba(232,255,206,0.85)";
    c.lineWidth = 1.6;
    c.stroke();
    if (left < S.DOME_HITS) {
      var ox = x + (hash(k, 5) - 0.5) * 26, oy = y - 30;
      c.save();
      c.beginPath();
      c.arc(x, y, S.DOME_R - 0.5, Math.PI, 0);
      c.clip();
      c.lineCap = "round";
      [[3.6, "rgba(255,120,90,0.28)"], [1.3, "rgba(255,240,232,0.95)"]].forEach(function (ink) {
        c.beginPath();
        for (var j = 0; j < 7; j++) {
          var an = (j / 7) * TAU + hash(k, j) * 0.5, px = ox, py = oy;
          c.moveTo(px, py);
          for (var i = 0; i < 4; i++) {
            an += (hash(k * 9 + j, i + 20) - 0.5) * 1.2;
            px += Math.cos(an) * (7 + 5 * hash(j, i));
            py += Math.sin(an) * (7 + 5 * hash(j, i));
            c.lineTo(px, py);
          }
        }
        c.strokeStyle = ink[1];
        c.lineWidth = ink[0];
        c.stroke();
      });
      c.restore();
    }
    if (hurt > 0) {
      c.beginPath();
      c.arc(x, y, S.DOME_R, Math.PI, 0);
      c.fillStyle = "rgba(255,240,230," + (0.7 * hurt).toFixed(3) + ")";
      c.fill();
    }
  }

  function well(c, s, front) {
    var w = s.well;
    if (!w) return;
    var x = w.x, y = w.y, R = S.REACH, open = still ? 1 : out(w.t / 9), q;
    if (art.sky && open > 0.5) {
      // The sky bent and turned inside the ring.
      c.save();
      c.beginPath();
      c.arc(x, y, R * open, 0, TAU);
      c.clip();
      for (q = 4; q > 0; q--) {
        var k = 1 + 0.5 * Math.pow(1 - q / 4.5, 1.5);
        c.save();
        if (q < 4) {
          c.beginPath();
          c.arc(x, y, (R * q) / 4, 0, TAU);
          c.clip();
        }
        c.translate(x, y);
        c.rotate((1 - q / 4.5) * 1.2);
        c.scale(k, k);
        c.translate(-x, -y);
        c.drawImage(art.sky, 0, 0, W, H);
        c.restore();
      }
      c.restore();
    }
    c.beginPath();
    c.arc(x, y, R * open, 0, TAU);
    var g = c.createRadialGradient(x, y, 0, x, y, R * open);
    g.addColorStop(0, "rgba(1,14,14,0.6)");
    g.addColorStop(0.8, "rgba(1,14,14,0.7)");
    g.addColorStop(1, "rgba(1,14,14,0.35)");
    c.fillStyle = g;
    c.fill();
    var turn = still ? 0 : (w.t / 26) * (w.dir || 1), hue = front ? HUES[front.colour] : null, off = w.off > 0;
    add(c, true);
    glow(c, x, y, R * 1.2 * open, GOLD, off ? 0.08 : 0.2);
    c.lineCap = "round";
    // Fewer streaks the more it holds, so what swings in it stays clear.
    var streaks = Math.max(6, 22 - s.held.length * 5);
    for (q = 0; q < streaks; q++) {
      var r = (28 + hash(41, q) * 70) * open, from = hash(42, q) * TAU + turn * (60 / (r + 20));
      c.beginPath();
      c.arc(x, y, r, from, from + 0.7 + 22 / (r + 8));
      c.strokeStyle = rgba([255, 207, 112], 0.06 + hash(43, q) * 0.14);
      c.lineWidth = 0.6 + hash(44, q) * 1.6;
      c.stroke();
    }
    var left = c01(1 - w.strain / s.o.hold), late = left < 0.28 && !still ? 0.5 + 0.5 * Math.sin(s.t / 2.4) : 0;
    if (off) {
      // The thumb is off: the rim runs down the blink. Back before it is gone and the rest stay.
      var time = c01(1 - w.off / s.feel.blink);
      c.beginPath();
      c.arc(x, y, R, -Math.PI / 2 - Math.PI * time, -Math.PI / 2 + Math.PI * time);
      c.strokeStyle = "rgba(255,255,255,0.95)";
      c.lineWidth = 4;
      c.stroke();
      ring(c, x, y, R * open, 0.7, PALE, 0.4);
    } else ring(c, x, y, R * open, left < 0.28 ? 1.6 + 1.4 * late : 1.3, left < 0.28 ? [255, 70, 50] : GOLD, 0.85);
    // The heart is the colour of the one that goes next.
    glow(c, x, y, 30, hue || PALE, 0.9);
    add(c, false);
    c.beginPath();
    c.arc(x, y, 9, 0, TAU);
    c.fillStyle = hue ? rgba(hue, 1) : "#fff6dc";
    c.fill();
    c.strokeStyle = "#fff6dc";
    c.lineWidth = 2;
    c.stroke();
    c.beginPath();
    c.arc(x, y, 15, -Math.PI / 2, -Math.PI / 2 + TAU * left);
    c.strokeStyle = late ? rgba([255, 130, 90], 0.6 + 0.4 * late) : "#ffdf94";
    c.lineWidth = 3.4;
    c.stroke();
  }

  /** What comes next, over the well: gold for home already, then the front one large, then the rest in order. */
  function order(c, s, front) {
    var w = s.well;
    if (!w || !s.held.length) return;
    var v = null, k, list = [];
    for (k in s.volleys) if (s.volleys[k].well === w.id && !s.volleys[k].lost) v = s.volleys[k];
    if (v) for (k = 0; k < v.home; k++) list.push({ gold: true });
    var held = s.held.slice();
    if (front) {
      held.splice(held.indexOf(front), 1);
      held.unshift(front);
    }
    held.forEach(function (m, i) { list.push({ rgb: HUES[m.colour], big: i === 0 }); });
    if (list.length < 2) return;
    var y = w.y - S.REACH - 15, x = w.x - (list.length - 1) * 10;
    list.forEach(function (d, i) {
      c.beginPath();
      c.arc(x + i * 20, y, d.big ? 7.5 : 5, 0, TAU);
      c.fillStyle = rgba(d.gold ? HOME : d.rgb, 1);
      c.strokeStyle = "rgba(1,10,7,0.85)";
      c.lineWidth = 4;
      c.stroke();
      c.fill();
      if (d.big) {
        c.strokeStyle = "#fff";
        c.lineWidth = 2;
        c.stroke();
      }
    });
  }

  /** One mark a lap round a missile; all three make a whole ring, and a heavy shot. */
  function lapMarks(c, m, x, y, bright, size) {
    var n = S.laps(m), r = (S.missileR(m) + 6) * size, i, heavy = n >= S.HEAVY_LAPS;
    if (heavy) {
      add(c, true);
      glow(c, x, y, 34 * size, HOME, 0.75 * bright);
      add(c, false);
    }
    for (i = 0; i < 3; i++) {
      var a = -Math.PI / 2 + (i * TAU) / 3 + 0.14, b = a + TAU / 3 - 0.28, k = c01(n - i);
      c.beginPath();
      c.arc(x, y, r, a, b);
      c.strokeStyle = "rgba(255,255,255," + (0.22 * bright).toFixed(3) + ")";
      c.lineWidth = 1.4;
      c.stroke();
      if (k <= 0) continue;
      c.beginPath();
      c.arc(x, y, r, a, a + (b - a) * k);
      c.strokeStyle = rgba(heavy ? HOME : [255, 236, 190], bright);
      c.lineWidth = heavy ? 3.6 : 2.6;
      c.stroke();
    }
  }

  function track(m, s) {
    var pts = [], t, w = s.well;
    if (w && s.held.indexOf(m) >= 0) {
      for (t = Math.min(0.9 + 0.45 * S.laps(m), m.swept, 2.2); t > 0.04; t -= 0.12) pts.push([w.x + Math.cos(m.th - w.dir * t) * m.r, w.y + Math.sin(m.th - w.dir * t) * m.r]);
    } else
      for (t = m.power !== undefined ? 60 + 26 * m.power : 58; t > 0; t -= 9) pts.push([m.x - Math.cos(m.a) * t, m.y - Math.sin(m.a) * t]);
    pts.push([m.x, m.y]);
    return pts;
  }

  function line(c, s, m, go) {
    var home = go.home && s.o.gold, far = s.o.line, x = m.x, y = m.y, cos = Math.cos(go.a), sin = Math.sin(go.a);
    s.ships.forEach(function (q) {
      var along = (q.x - x) * cos + (q.y - y) * sin, off = Math.abs((q.y - y) * cos - (q.x - x) * sin);
      if (along > 0 && off < S.SHIP_R[q.kind]) far = Math.min(far, (along - S.SHIP_R[q.kind]) * 0.6);
    });
    if (far < 12) return;
    var from = S.missileR(m) + 9;
    c.lineCap = "round";
    c.beginPath();
    c.moveTo(x + cos * from, y + sin * from);
    c.lineTo(x + cos * (from + far), y + sin * (from + far));
    c.strokeStyle = "rgba(1,10,7,0.7)";
    c.lineWidth = home ? 9 : 6.5;
    c.stroke();
    c.strokeStyle = home ? rgba(HOME, 1) : "rgba(255,255,255,0.9)";
    c.lineWidth = home ? 5 : 3;
    c.stroke();
  }

  function shipRing(c, q, rgb, w) {
    c.beginPath();
    c.arc(q.x, q.y, S.SHIP_R[q.kind] + 9, 0, TAU);
    c.strokeStyle = "rgba(1,10,7,0.6)";
    c.lineWidth = w + 3;
    c.stroke();
    c.strokeStyle = rgba(rgb, 1);
    c.lineWidth = w;
    c.stroke();
  }
  function toughness(c, q) {
    var r = S.SHIP_R[q.kind];
    if (q.armour) {
      // Armour: two steel plates across the ship's front. Only a heavy shot goes through.
      [[8, "rgba(3,12,12,0.85)"], [4.6, "#c8d4e6"], [1.4, "#ffffff"]].forEach(function (k) {
        c.lineCap = "butt";
        c.strokeStyle = k[1];
        c.lineWidth = k[0];
        if (q.armour > 1) {
          c.beginPath();
          c.arc(q.x, q.y, r + 3, Math.PI * 0.53, Math.PI * 0.86);
          c.stroke();
        }
        c.beginPath();
        c.arc(q.x, q.y, r + 3, Math.PI * 0.14, Math.PI * 0.47);
        c.stroke();
      });
    }
    if (q.hp >= q.most && q.kind !== "flag") return;
    var bw = q.kind === "flag" ? 13 : 9, x0 = q.x - (q.most * bw + (q.most - 1) * 3) / 2, y = q.y - r - 16;
    for (var k = 0; k < q.most; k++) {
      c.fillStyle = "rgba(3,16,11,0.8)";
      c.fillRect(x0 + k * (bw + 3) - 1, y - 1, bw + 2, 5);
      c.fillStyle = k < q.hp ? rgba(HUES[q.plan.colour], 1) : "rgba(190,205,180,0.35)";
      c.fillRect(x0 + k * (bw + 3), y, bw, 3);
    }
  }

  function comingDown(s) {
    var soon = [Infinity, Infinity, Infinity];
    s.falling.concat(s.shots).forEach(function (m) {
      var fall = Math.sin(m.a) * m.v;
      if (fall <= 0) return;
      var t = (S.DOME_Y - 24 - m.y) / fall, x = m.x + Math.cos(m.a) * m.v * t;
      for (var k = 0; k < 3; k++) if (t < 60 && Math.abs(x - S.domeX(k)) < S.DOME_R) soon[k] = Math.min(soon[k], Math.max(0, t));
    });
    return soon;
  }

  function moments(c, s) {
    s.said.forEach(function (m) {
      var age = s.t - m.t, x = m.x, y = m.y, k;
      if (m.k === "sunk" && age < 56) {
        var big = m.kind === "flag" ? 74 : 40;
        fireball(c, x, y, big, (age + 1) / 56, m.t);
        if (m.own) {
          add(c, true);
          ring(c, x, y, big * 0.6 + big * 1.5 * out(age / 40), 2.6, [255, 201, 74], 1 - span(age, 14, 44));
          add(c, false);
        }
      } else if ((m.k === "hit" || m.k === "burst" || m.k === "strip") && age < 30) {
        fireball(c, x, y, m.k === "burst" ? 15 : 22, (age + 1) / 30, m.t);
        if (m.k === "strip") {
          add(c, true);
          sparks(c, x, y, 26, 76, (age + 1) / 30, [214, 226, 245], 1 - age / 30, m.t, 2.4);
          add(c, false);
        }
      } else if (m.k === "armour" && age < 26) {
        k = (age + 1) / 26;
        add(c, true);
        ring(c, x, y, 8 + 20 * out(k), 1.8, [200, 214, 240], 1 - k);
        sparks(c, x, y, 14, 46, k, [225, 235, 255], 1 - k, m.t, 1.5);
        add(c, false);
      } else if ((m.k === "crack" || m.k === "dome") && age < 60) {
        fireball(c, x, y - (m.k === "crack" ? 32 : 14), m.k === "crack" ? 24 : 46, (age + 1) / 60, m.t + m.n);
        add(c, true);
        ring(c, x, y - 16, 20 + 70 * out(age / 50), 2, [255, 110, 70], 1 - span(age, 8, 50));
        add(c, false);
      } else if (m.k === "throw" && age < 18) {
        k = (age + 1) / 18;
        add(c, true);
        ring(c, x, y, 8 + (m.heavy ? 44 : 26) * out(k), m.heavy ? 2.6 : 1.6, m.heavy ? HOME : HUES[m.colour], 1 - k);
        add(c, false);
      } else if (m.k === "blink" && age < 16) {
        k = (age + 1) / 16;
        add(c, true);
        ring(c, x, y, S.REACH - 10 * (1 - out(k)), 2.4, GOLD, 1 - k);
        add(c, false);
      } else if (m.k === "lift" && age < 22) {
        k = (age + 1) / 22;
        add(c, true);
        ring(c, x, y, S.REACH + 26 * out(k), 1.6, GOLD, 0.9 * (1 - k));
        add(c, false);
      } else if (m.k === "snap" && age < 40) {
        k = (age + 1) / 40;
        add(c, true);
        ring(c, x, y, S.REACH * (1 - k * k), 2.4, [255, 100, 70], 1 - k);
        sparks(c, x, y, 34, 100, k, [255, 170, 110], 1 - k, m.t, 1.8);
        add(c, false);
        words(c, "Snapped", x, Math.max(260, y - 118), 20, RED, 1 - span(age, 24, 40));
      } else if (m.k === "catch" && age < 16) {
        add(c, true);
        ring(c, x, y, 10 + 18 * out(age / 16), 1.4, HUES[m.colour], 1 - age / 16);
        add(c, false);
      } else if (m.k === "chain" && age < 46) {
        words(c, m.n + " of " + m.of + " home", S.clamp(x, 70, W - 70), y + 4, 19, HOME, 1 - span(age, 28, 46), still ? 1 : 0.8 + 0.2 * out(age / 8));
      } else if (m.k === "wide" && age < 16) {
        add(c, true);
        glow(c, x, y, 26, HUES[m.colour], 0.8 * (1 - age / 16));
        add(c, false);
      }
    });
  }

  /** The full house. `age` in real milliseconds since the last one struck home. */
  function fullHouse(c, f, age, s) {
    var a = 1 - span(age, 1900, 2500), dim = Math.min(span(age, 0, 120), a), i, n = f.paths.length;
    c.fillStyle = "rgba(0,8,8," + (0.62 * dim).toFixed(3) + ")";
    c.fillRect(-900, -100, 2200, 1100);
    add(c, true);
    f.paths.forEach(function (p, j) {
      // Each one's way home, drawn again in its own colour, one after another.
      var k = still ? 1 : out((age - 90 - j * 110) / 260), from = f.from, pts = [], t;
      if (k <= 0) return;
      var mx = (from.x + p.x) / 2 + (p.x < from.x ? -1 : 1) * 46, my = (from.y + p.y) / 2;
      for (t = 0; t <= k + 0.001; t += 0.05) pts.push([(1 - t) * (1 - t) * from.x + 2 * (1 - t) * t * mx + t * t * p.x, (1 - t) * (1 - t) * from.y + 2 * (1 - t) * t * my + t * t * p.y]);
      tail(c, pts, 13, HUES[p.colour], 1.9 * a);
      if (k > 0.96) {
        var late = age - 350 - j * 110;
        glow(c, p.x, p.y, 120, HUES[p.colour], 0.8 * a);
        ring(c, p.x, p.y, 24 + 70 * out(late / 700), 3, HOME, a * (1 - 0.6 * span(late, 200, 900)));
        if (!still) sparks(c, p.x, p.y, 22, 96, c01(late / 800), HUES[p.colour], a * (1 - 0.7 * span(late, 300, 1000)), j * 7 + 3, 2.2);
      }
    });
    for (i = 0; i < 3; i++) if (s.domes[i]) glow(c, S.domeX(i), S.DOME_Y - 18, 80, [255, 226, 96], 0.75 * a * span(age, 400, 700));
    var big = age - 90 - n * 110;
    if (!still) for (i = 0; i < 3; i++) if (big > i * 130) ring(c, W / 2, 350, 40 + 330 * out((big - i * 130) / 900), 3.4, HOME, a * (1 - span(big - i * 130, 200, 900)));
    glow(c, W / 2, 350, 260, HOME, 0.35 * a * c01(big / 120));
    add(c, false);
    // The city sends up its own lights.
    if (!still)
      for (i = 0; i < 3; i++) {
        if (!s.domes[i]) continue;
        var up = age - 500 - i * 160, x = S.domeX(i), y = 690 - 150 * out(up / 420);
        if (up <= 0) continue;
        add(c, true);
        if (up < 420) glow(c, x, y, 16, HOME, 0.9);
        else sparks(c, x, y, 30, 62, c01((up - 420) / 620), i === 1 ? HOME : [214, 255, 140], a * (1 - span(up, 760, 1240)), i + 50, 2);
        add(c, false);
      }
    if (big > 0) {
      words(c, "Full house!", W / 2, 338, 54, HOME, a, still ? 1 : 0.6 + 0.4 * out(big / 220) + 0.02 * Math.sin(age / 90));
      words(c, "All " + n + " back where they came from", W / 2, 384, 17, WHITE, a * span(big, 140, 300));
    }
  }

  /* ------------------------------------------------ one frame */
  function frame(c, view, s, fx) {
    var p = s.ended ? (still ? 1 : c01((fx.endAge || 0) / 1700)) : 0, lost = s.ended === 2, front = S.frontOf(s) || s.held[0] || null, i;
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.globalAlpha = 1;
    if (back) {
      c.drawImage(back.day, 0, 0);
      if (lost) {
        c.globalAlpha = span(p, 0, 0.3);
        c.drawImage(back.dusk, 0, 0);
        c.globalAlpha = 1;
      }
    }
    c.setTransform(view.k, 0, 0, view.k, view.x, view.y);
    if (!lost) well(c, s, front);

    var go = front && s.well && S.ready(front) && !(s.well.off > 0) ? S.aim(s, front) : null;
    // Gold is a promise that it goes down, so not while its ship still wears armour this shot would not get through.
    if (go && go.home && go.ship.armour && S.laps(front) < S.HEAVY_LAPS) go.home = false;
    add(c, true);
    s.falling.concat(s.shots).forEach(function (m) {
      var thrown = m.power !== undefined;
      tail(c, track(m, s), (m.big ? 13 : 9) * (thrown ? 0.8 + 0.22 * m.power : 1), HUES[m.colour], thrown ? 1.5 + 0.2 * m.power : 1.5);
      glow(c, m.x, m.y, thrown ? 30 + 5 * m.power : 22, HUES[m.colour], 0.8);
      if (thrown) glow(c, m.x, m.y, 20, m.heavy ? HOME : [255, 240, 200], 0.85);
    });
    s.held.forEach(function (m) {
      var next = m === front;
      tail(c, track(m, s), (m.big ? 12 : 8) * (next ? 1.1 : 0.7), HUES[m.colour], next ? 1.7 : 0.75);
      glow(c, m.x, m.y, next ? 32 : 16, HUES[m.colour], next ? 0.95 : 0.4);
    });
    add(c, false);

    var hurt = [0, 0, 0];
    s.said.forEach(function (m) { if (m.k === "crack") hurt[m.n] = still ? 0 : c01(1 - (s.t - m.t) / 10); });
    var soon = s.ended ? [Infinity, Infinity, Infinity] : comingDown(s), cheer = fx.full ? 1 - span(fx.fullAge, 900, 2400) : 0;
    for (i = 0; i < 3; i++) {
      dome(c, i, s.domes[i], hurt[i], cheer);
      if (!s.domes[i] || soon[i] === Infinity) continue;
      var close = 1 - soon[i] / 60;
      c.beginPath();
      c.arc(S.domeX(i), S.DOME_Y, S.DOME_R, Math.PI, 0);
      c.fillStyle = rgba(RED, 0.12 + 0.2 * close);
      c.fill();
      c.strokeStyle = rgba(RED, 0.5 + 0.5 * close);
      c.lineWidth = 3;
      c.stroke();
    }

    var mine = front && s.well ? S.shipOf(s, front.colour) : null;
    if (mine) shipRing(c, mine, go && go.home && s.o.gold ? HOME : HUES[front.colour], go && go.home && s.o.gold ? 4 : 2.6);
    s.ships.forEach(function (q) {
      var r = S.SHIP_R[q.kind];
      add(c, true);
      glow(c, q.x, q.y, r * 1.5, HUES[q.plan.colour], q === mine ? 0.65 : 0.3);
      add(c, false);
      ship(c, q.kind, q.plan.colour, q.x, q.y);
      add(c, true);
      if (q.load && !s.ended) glow(c, q.x, q.y + r * 0.8, 34, WHITE, 0.75 * q.load);
      if (q.hit && s.t - q.hit < 12) glow(c, q.x, q.y, r * 1.3, WHITE, 0.9 * (1 - (s.t - q.hit) / 12));
      add(c, false);
      toughness(c, q);
    });

    s.falling.forEach(function (m) { missile(c, m, m.a, m.x, m.y, 1); });
    for (i = s.held.length - 1; i >= 0; i--) {
      var m = s.held[i], next = m === front, a = S.wrap(m.th + (s.well.dir * Math.PI) / 2), turn = c01(m.heldT / 14);
      a = m.a + S.wrap(a - m.a) * turn;
      c.globalAlpha = next ? 1 : 0.72;
      missile(c, m, a, m.x, m.y, next ? 1.12 : 0.82);
      if (S.ready(m)) lapMarks(c, m, m.x, m.y, next ? 1 : 0.45, next ? 1.12 : 0.82);
      c.globalAlpha = 1;
    }
    s.shots.forEach(function (m) {
      lapMarks(c, m, m.x, m.y, 0.9, 1);
      missile(c, m, m.a, m.x, m.y, 1.05);
    });
    if (go && !s.ended) line(c, s, front, go);
    if (!s.ended) order(c, s, front);
    if (!still || s.ended) moments(c, s);
    else moments(c, { t: s.t, said: s.said.filter(function (q) { return q.k === "chain" || q.k === "snap"; }) });
    if (fx.full) fullHouse(c, fx.full, fx.fullAge, s);
    if (s.ended) finish(c, s, p, fx);
    if (fx.hint) hint(c, fx.hint);

    // The ships still to come, along the top.
    var n = s.plan.ships, step = Math.min(12, 190 / n), rr = Math.min(3.4, step * 0.33);
    for (i = 0; i < n; i++) {
      var x = W - 14 - (n - 1 - i) * step;
      if (i < s.sunk) glow(c, x, 18, rr * 3, YELLOW, 0.6);
      c.beginPath();
      c.arc(x, 18, rr, 0, TAU);
      c.fillStyle = i < s.sunk ? rgba(YELLOW, 1) : "rgba(120,135,180,0.5)";
      c.fill();
    }
  }
  function hint(c, h) {
    h.lines.forEach(function (t, i) { words(c, t, W / 2, 292 + i * 24, i ? 15 : 20, i ? [214, 230, 214] : WHITE, h.a); });
  }
  function finish(c, s, p, fx) {
    var i, x, y;
    if (s.ended === 1) {
      var last = null;
      s.said.forEach(function (m) { if (m.k === "sunk") last = m; });
      x = last ? last.x * 0.65 + (W / 2) * 0.35 : W / 2;
      y = last ? Math.max(170, last.y) : 200;
      var k = span(p, 0.02, 0.5), rest = p > 0.3;
      add(c, true);
      glow(c, x, y, 330, [255, 138, 74], 0.5 * span(p, 0.02, 0.1));
      add(c, false);
      fireball(c, x, y, 92 * out(span(p, 0.02, 0.3)), rest ? 0.5 : p * 2.2, 5, rest);
      if (last) ship(c, last.kind, last.colour, x, y, 0.8 - 0.35 * span(p, 0.2, 0.7));
      fireball(c, x - 67, y - 40, 40 * out(span(p, 0.08, 0.36)), rest ? 0.5 : p * 2, 8, rest);
      fireball(c, x + 73, y + 45, 46 * out(span(p, 0.13, 0.4)), rest ? 0.5 : p * 1.8, 13, rest);
      add(c, true);
      ring(c, x, y, 168 * out(k), 2.6, [255, 176, 112], 0.8);
      sparks(c, x, y, 60, 178, k, PALE, 0.8, 19, 1.6);
      add(c, false);
    } else if (s.ended === 2) {
      for (i = 0; i < 3; i++) {
        var from = [0.06, 0, 0.12][i], on = p > from + 0.26;
        for (var q = 0; q < 8; q++) glow(c, S.domeX(i) + (hash(i, q) - 0.5) * 70, 700 - hash(i, q + 9) * 90 * span(p, from + 0.1, 0.9), 34 + 30 * hash(i, q + 3), [20, 12, 16], 0.6 * span(p, from + 0.1, 0.9));
        fireball(c, S.domeX(i), S.DOME_Y - 14, (i === 1 ? 66 : 42) * out(span(p, from, from + 0.26)), on ? 0.5 : c01((p - from) * 2), i + 4, on);
      }
      add(c, true);
      glow(c, W / 2, 740, 300, [255, 106, 42], 0.5 * span(p, 0, 0.1));
      sparks(c, W / 2, 740, 90, 230, span(p, 0, 0.55), [255, 192, 112], 1 - 0.4 * span(p, 0.6, 1), 23, 1.7);
      add(c, false);
    } else {
      var g = c.createLinearGradient(0, 0, 0, 690), u = span(p, 0.05, 0.7);
      g.addColorStop(0, "rgba(1,10,7," + 0.62 * u + ")");
      g.addColorStop(0.6, "rgba(1,10,7," + 0.5 * u + ")");
      g.addColorStop(1, "rgba(1,10,7,0)");
      c.fillStyle = g;
      c.fillRect(-900, 0, 2200, 690);
    }
  }

  return { frame: frame, layers: layers, art: art, words: words, calm: function (v) { still = v; } };
})();
globalThis.Draw = Draw;
