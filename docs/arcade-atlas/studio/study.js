const ids =
    "hover breaker pinball blockfall snake burst cross wavefront swing ricochet skyline flip matchup bubble inkbridge freecell tripeaks fivehands mahjong whack tendrop clayshoot minesweeper tilt rally beat orbit bastion minigolf pool curling racing".split(
      " ",
    ),
  titles = [
    "Hover",
    "Breaker",
    "Pinball",
    "Blockzone",
    "Meteor",
    "Fission",
    "Spacewalk",
    "Wavefront",
    "Grappler",
    "Moon Climb",
    "High Rise",
    "Roofbound",
    "Gemstone",
    "Coral Pop",
    "Rainbow Bridge",
    "Free Cell",
    "Summit",
    "Five Hands",
    "Mahjong Solitaire",
    "Bonk",
    "Tenfall",
    "Pull!",
    "Minefield",
    "Tilt",
    "Rally",
    "Tempo",
    "Orbit",
    "Iron Wall",
    "Crazy Golf",
    "Cue Ball",
    "Curl Champ",
    "Apex",
  ];
const gold = "#ffda80",
  white = "#fff9e7",
  dark = "#071421",
  mint = "#76f0d7",
  red = "#ff604a",
  blue = "#54bfff",
  pi = Math.PI,
  tau = pi * 2,
  colors = [red, gold, mint, blue, "#c390ff", "#ff87aa", "#faffff"];
let phase = 0,
  c,
  W,
  H,
  h,
  g,
  b,
  a,
  seed,
  art = [],
  sprites = [],
  win;
function rnd() {
  seed = (seed * 16807) % 2147483647;
  return seed / 2147483647;
}
function grad(x, y, X, Y, ...cols) {
  let gr = c.createLinearGradient(x, y, X, Y);
  cols.forEach((s, i) => gr.addColorStop(i / (cols.length - 1), s));
  return gr;
}
function lin(y, h, ...cl) {
  return grad(0, y, 0, y + h, ...cl);
}
function fill(f, s, l = 1) {
  if (f) {
    c.fillStyle = f;
    c.fill();
  }
  if (s) {
    c.strokeStyle = s;
    c.lineWidth = l;
    c.stroke();
  }
}
function box(x, y, w, h, f, r = 0, s, l) {
  c.beginPath();
  c.roundRect(x, y, w, h, r);
  fill(f, s, l);
}
function oval(x, y, r, f, s, l = 1, k = r) {
  c.beginPath();
  c.ellipse(x, y, r, k, 0, 0, tau);
  fill(f, s, l);
}
function poly(p, f, s, l, close = true) {
  c.beginPath();
  for (let i = 0; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]);
  if (close) c.closePath();
  fill(f, s, l);
}
function line(p, s, l = 1) {
  poly(p, null, s, l, false);
}
function text(
  t,
  x,
  y,
  z = 14,
  f = white,
  align = "center",
  weight = 700,
  font = "DejaVu Sans",
) {
  c.fillStyle = f;
  c.font = weight + " " + z + 'px "' + font + '"';
  c.textAlign = align;
  c.textBaseline = "middle";
  c.fillText(String(t), x, y);
}
function loc(x, y, rot, fn) {
  c.save();
  c.translate(x, y);
  c.rotate(rot);
  fn();
  c.restore();
}
function radial(x, y, r, ...cols) {
  let gr = c.createRadialGradient(x, y, 0, x, y, r);
  cols.forEach((s, i) => gr.addColorStop(i / (cols.length - 1), s));
  return gr;
}
function glow(x, y, r, col) {
  oval(x, y, r, radial(x, y, r, col, col.slice(0, 7) + "00"));
}
function ball(x, y, r, col) {
  oval(x, y + 2, r, "#0009");
  oval(
    x,
    y,
    r,
    radial(x - r * 0.29, y - r * 0.35, 1.5 * r, white, col, col, "#13162a"),
    "#0c1528",
    1,
  );
  oval(x - r * 0.3, y - r * 0.42, r * 0.17, "#fff9");
}
function stamp(i, x, y, w, rot = 0) {
  let im = sprites[i];
  loc(x, y, rot, () => {
    let sc = w / Math.max(im.width, im.height);
    c.drawImage(
      im,
      (-im.width * sc) / 2,
      (-im.height * sc) / 2,
      im.width * sc,
      im.height * sc,
    );
  });
}
function bg(n, alpha = 1) {
  let im = art[Math.floor(n / 2)],
    sw = im.width / 2;
  c.save();
  c.globalAlpha = alpha;
  c.drawImage(im, (n % 2) * sw + 4, 0, sw - 8, im.height, 0, 0, 390, h);
  c.restore();
}
function star(x, y, r, f = gold, n = 5) {
  let p = [];
  for (let j = 0; j < 2 * n; j++) {
    let t = (j * pi) / n,
      d = j % 2 ? r * 0.47 : r;
    p.push(x + Math.sin(t) * d, y - Math.cos(t) * d);
  }
  poly(p, f);
}
function sparks(x, y, r, n, col = gold) {
  for (let i = 0; i < n; i++) {
    let t = rnd() * tau,
      d = r * (0.36 + rnd() * 0.7);
    star(x + d * Math.cos(t), y + d * Math.sin(t), rnd() * 4 + 1, col, 4);
  }
}
function dotline(p, s = white, l = 3) {
  c.setLineDash([0.5, 8]);
  line(p, s, l);
  c.setLineDash([]);
}
function tag(s, x, y, col = white, z = 12) {
  let w = s.length * z * 0.72 + 19;
  box(x - w / 2, y - 13, w, 26, "#080f1de8", 7, "#ffffff50");
  text(s, x, y, z, col);
}
function buttons(...labels) {
  let w = 374 / labels.length;
  labels.forEach((s, i) => {
    box(
      10 + i * w,
      h - 60,
      w - 4,
      46,
      i == labels.length - 1 ? gold : "#122233",
      9,
      "#ffffff55",
    );
    text(
      s,
      8 + w * (i + 0.5),
      h - 37,
      14,
      i == labels.length - 1 ? dark : white,
    );
  });
}
function hud(left, right, accent = gold) {
  c.save();
  box(
    0,
    0,
    390,
    92,
    lin(0, 92, "#050b16ff", "#050b16e8", "#050b1690", "#050b1600"),
  );
  text(titles[ids.indexOf(g)], 15, 21, 16, white, "left");
  text(b ? "0:14" : "0:37", 195, 21, 16);
  text(
    (b ? 115 : 49) + ((ids.indexOf(g) * 17 + 9) % 64),
    338,
    21,
    19,
    accent,
    "right",
  );
  for (let j = -1; j <= 1; j++) oval(367, 21 + j * 6, 1.7, white);
  box(14, 40, 362, 3, "#ffffff33", 2);
  box(14, 40, b ? 91 : 231, 3, accent, 2);
  for (let [s, x, al] of [
    [left, 14, "left"],
    [right, 376, "right"],
  ]) {
    let w = s.length * 8.5 + 18;
    box(al === "left" ? x : x - w, 51, w, 25, "#09101ed9", 6);
    text(
      s,
      x + (al === "left" ? 9 : -9),
      64,
      12.5,
      al === "left" ? white : accent,
      al,
    );
  }
  c.restore();
}
function bars(n, y = 90) {
  for (let i = 0; i < n; i++)
    box(15 + (i * 360) / n, y, 360 / n - 4, 4, i < 5 ? gold : "#ffffff55", 2);
}
function scene() {
  box(0, 0, 390, h, "#091325");
  if (g === "hover") {
    bg(a ? 18 : 0);
    const Y = h * (b ? 0.54 : 0.44) - Math.sin(phase * tau) * 48;
    for (let [x, y] of [
      [-4, 0.58],
      [222, b ? 0.43 : 0.52],
      [382, 0.64],
    ])
      for (let sign of [-1, 1]) {
        loc(x, h * y + sign * (b ? 78 : 104), 0, () => {
          c.scale(1, sign);
          box(
            -23,
            0,
            46,
            h,
            grad(
              -22,
              0,
              22,
              0,
              "#be5444",
              "#432336",
              "#28182e",
              "#180f29",
              "#66304b",
            ),
            0,
            "#160e22",
            3,
          );
          for (let k = 20; k < h; k += 52) {
            box(-22, k, 44, 3, "#100f24");
            box(-17, k + 6, 4, 13, "#f78554");
            line([-6, k + 5, -6, k + 23, 10, k + 33, 10, k + 49], "#985141", 1);
          }
          box(-28, 3, 56, 21, "#29172c", 3, gold, 2);
          for (let j = -2; j < 3; j++)
            line([j * 9 - 4, 17, j * 9 + 1, 10], gold, 3);
          box(-30, -2, 60, 6, white, 3);
          glow(0, 2, 50, "#ff902abb");
        });
      }
    for (let i = 0; i < 3; i++)
      stamp(
        16,
        185 + i * 47,
        h * (b ? 0.43 : 0.52) - Math.sin(i * 1.7) * 12,
        24,
      );
    for (let i = 0; i < 17; i++)
      oval(103 - i * 6, Y + 9 + i * i * 0.12, 3 - i * 0.14, white);
    glow(111, Y, 46, "#ffbf54bd");
    stamp(0, 111, Y, 62, -0.14);
    sparks(101, Y + 11, 25, 8);
    hud("GATES  " + (b ? "37 / 42" : "14 / 42"), "GOLD  6 / 10    ×3");
  }
  if (g === "pinball") {
    bg(a ? 21 : 4);
    box(0, 0, 390, h, "#06181a89");
    let y = (t) => 85 + t * (h - 98);
    function rail(p, d = 10, col = gold) {
      for (let [l, f] of [
        [d + 6, "#071011"],
        [d + 2, "#9b5f37"],
        [d, col],
        [d * 0.48, white],
      ])
        line(p, f, l);
    }
    box(9, 87, 344, h - 109, null, 63, "#060d13", 16);
    box(9, 87, 344, h - 109, null, 63, gold, 5);
    box(364, 125, 19, h - 151, "#082529", 10, gold, 2);
    for (let i = 0; i < 5; i++) {
      let x = 81 + i * 50;
      oval(x, y(0.09), 18, i < 3 ? gold : "#12252a", gold, 2);
      text("JOULZ"[i], x, y(0.09), 18, i < 3 ? dark : white);
    }
    for (let side of [-1, 1]) {
      loc(181, 0, 0, () => {
        c.scale(side, 1);
        rail([161, y(0.64), 139, y(0.73), 76, y(0.8)], 6);
        rail([120, y(0.71), 95, y(0.59), 83, y(0.705), 120, y(0.71)], 6, mint);
        rail([137, y(0.52), 137, y(0.25), 114, y(0.18), 84, y(0.18)], 7);
        rail([113, y(0.48), 113, y(0.27), 87, y(0.23)], 4);
        oval(126, y(0.46), 16, dark, gold, 3);
        for (let k = 0; k < 3; k++) star(126, y(0.39 - k * 0.04), 7, mint);
        rail([78, y(0.84), 20, y(side == 1 && b ? 0.78 : 0.89)], 15, red);
      });
    }
    for (let [x, t] of [
      [124, 0.3],
      [233, 0.3],
      [178, 0.43],
    ]) {
      let z = y(t) - 6 * Math.sin(phase * tau);
      glow(x, z, 43 + Math.sin(phase * pi) * 25, "#fff094aa");
      oval(x, z, 27, "#133439", gold, 4);
      ball(x, z, 21, "#c0331c");
      star(x, z, 14, white);
    }
    tag("JACKPOT", 180, y(0.54));
    for (let j = 0; j < 5; j++)
      oval(132 + j * 24, y(0.625), 7, j < 3 ? gold : dark, gold);
    for (let [x, t] of [
      [207, 0.74],
      ...(b
        ? [
            [68, 0.5],
            [253, 0.21],
          ]
        : []),
    ]) {
      t -= 0.42 * Math.sin(pi * phase);
      line([x + 20, y(t) - 30, x, y(t)], "#ffffff88", 4);
      oval(x, y(t), 13, dark);
      ball(x, y(t), 10, "#c9e6ee");
    }
    text("◀  HOLD", 78, h - 33);
    text("HOLD  ▶", 278, h - 33);
    hud("RAMPS  2 / 3", "TARGETS  3 / 4    " + (b ? "×3" : "×1"), mint);
  }
  if (g === "swing") {
    bg(a ? 20 : 2);
    box(0, 0, 390, h, "#06242742");
    let Y = h * 0.51;
    for (let x of [43, 201, 337]) {
      let end = x == 43 ? Y + 8 : x == 201 ? Y - 39 : Y - 111;
      let X = x == 201 ? 145 + Math.sin(phase * tau) * 70 : x;
      line([x, 0, X, end], "#172d24", 9);
      line([x - 2, 0, X - 2, end], "#d7aa52", 3);
      dotline([x + 2, 0, X + 2, end], "#885830", 2);
      oval(X, end, 14, null, dark, 8);
      oval(X, end, 14, null, gold, 4);
      glow(X, end, 32, "#ffe45075");
    }
    for (let x of [-7, 375]) {
      let y = Y + (x < 0 ? 157 : 84);
      box(x - 30, y, 65, h, "#1b3026");
      for (let i = -1; i <= 1; i++)
        line([x + i * 15, y, x + i * 18, h], "#64411d", 6);
      box(x - 64, y - 8, 128, 22, "#422415", 6);
      box(x - 63, y - 9, 126, 8, "#efc568", 3);
      for (let j = 0; j < 23; j++)
        oval(
          x - 60 + rnd() * 118,
          y + 17 + rnd() * 19,
          8,
          j % 2 ? "#1a4931" : "#376326",
        );
    }
    if (b)
      for (let x of [80, 290]) {
        poly(
          [x - 20, 0, x + 20, 0, x + 9, Y - 192, x, Y - 133, x - 10, Y - 167],
          "#163431",
          gold,
          2,
        );
      }
    let swing = Math.sin(phase * tau) * 70;
    stamp(2, 124 + swing, Y + 3, 95, 0.17 - swing / 220);
    sparks(142 + swing, Y - 37, 29, 9);
    tag("×12", 98 + swing, Y + 75);
    hud("STRETCH  35 / 51", "GATES  4 / 5", gold);
  }
  if (g === "ricochet") {
    bg(a ? 19 : 1);
    for (let j of [0, 1])
      loc(j * 390, 0, 0, () => {
        c.scale(j ? -1 : 1, 1);
        box(0, 0, 58, h, grad(0, 0, 58, 0, "#101226", "#25314b", "#111d32"));
        for (let i = 0; i < h; i += 29) {
          line([0, i, 58, i], "#060e20", 3);
          line([0, i + 2, 58, i + 2], "#435068", 1);
          box((i % 2) * 23 + 15, i, 2, 29, "#081222");
        }
        for (let i = j ? 150 : 230; i < h; i += b ? 180 : 270) {
          poly([0, i + 34, 78, i + 34, 61, i, 0, i], "#151828", "#dc6542", 3);
          line([4, i + 8, 54, i + 8], gold, 3);
          if (b)
            for (let k = 0; k < 3; k++)
              poly(
                [57, i - 25 - k * 17, 82, i - 33 - k * 17, 57, i - 41 - k * 17],
                white,
                "#25233d",
                1,
              );
        }
      });
    let y = h * 0.46 - Math.sin(phase * pi) * 82;
    for (let k = 0; k < 14; k++)
      oval(
        64 + k * 8,
        y + 95 - k * 12 + k * k * 0.36,
        1.4 + k * 0.15,
        "#ffded3",
      );
    stamp(1, 184 + Math.sin(phase * tau) * 83, y, 85, -0.2 + phase * 0.33);
    for (let [x, t] of [
      [272, 0.34],
      [105, 0.76],
      ...(b ? [[236, 0.62]] : []),
    ]) {
      glow(x, h * t, 55, "#ff923ac4");
      stamp(3, x, h * t, 57);
    }
    for (let j = 0; j < 22; j++)
      loc(65 + rnd() * 255, 92 + rnd() * (h - 92), rnd() * 3, () =>
        oval(0, 0, 4, "#ff795b", null, 0, 1.6),
      );
    hud(
      "HEIGHT  " + (b ? "328" : "128") + " m",
      "FLOW  ×" + (b ? 8 : 3),
      "#ffb094",
    );
  }
  if (g === "bubble") {
    bg(a ? 22 : 3);
    let R = 18.5,
      dy = 32,
      top = 103;
    if (b) {
      box(0, 80, 390, 31, "#4c4764", 2, "#959cb4", 2);
      top += 29;
    }
    for (let j = 0; j < (b ? 12 : 9); j++)
      for (let i = 0; i < 10 - (j % 2); i++) {
        let x = 28 + i * 37 + (j % 2) * 18.5,
          y = top + j * dy;
        if (j > (b ? 8 : 5) && Math.abs(i - 5) < (j - (b ? 8 : 5)) * 0.92)
          continue;
        if ((i + j * 4) % 27 == 9) {
          stamp(7, x, y, 37);
          continue;
        }
        let n =
          (Math.floor(i / 2) +
            Math.floor(j / 2) * 3 +
            Math.floor(rnd() * 1.6)) %
          (b ? 6 : 5);
        ball(x, y, R, colors[n]);
        text(["✦", "●", "◆", "▲", "✚", "♥"][n], x, y + 2, 14, "#182039");
      }
    box(
      0,
      h - 144,
      390,
      144,
      lin(h - 144, 144, "#001a3500", "#001733cc", "#001733eb"),
    );
    let q = h - 63;
    dotline([195, q, 278, top + dy * (b ? 11 : 8)], white, 3);
    line([0, q - 86, 390, q - 86], red, 2);
    for (let x of [10, 380])
      poly([x - 7, q - 92, x + 7, q - 92, x, q - 80], red);
    if (phase) {
      let u = Math.min(1, phase * 1.4);
      ball(195 + 83 * u, q - (q - top - dy * 8) * u, 18, red);
      if (u === 1) sparks(278, top + dy * 8, phase * 57, 23);
    }
    stamp(4, 195, q, 105);
    ball(195, q + 5, 18, red);
    star(195, q + 5, 8, dark, 4);
    tag("NEXT", 288, q - 23);
    ball(286, q + 8, 15, mint);
    text("◆", 286, q + 8, 13, dark);
    tag("× 2", 98, q);
    hud("BUBBLES  " + (b ? "79 / 110" : "31 / 86"), "CHESTS  2 / 6", mint);
  }
}
const available = ["hover", "ricochet", "swing", "pinball", "bubble"];
g = new URLSearchParams(location.search).get("g");
if (!available.includes(g)) g = "hover";
const title = document.getElementById("name"),
  back = document.getElementById("back"),
  play = document.getElementById("play");
title.textContent = titles[ids.indexOf(g)];
back.href = "../" + g + ".html";
const load = (src) =>
  new Promise((resolve, reject) => {
    let im = new Image();
    im.onload = () => resolve(im);
    im.onerror = reject;
    im.src = src;
  });
async function ready() {
  const idx = available.indexOf(g);
  let m = [0, 0, 1, 2, 1][idx];
  art[m] = await load("set" + m + ".webp");
  for (let i of [[0, 16], [1, 3], [2], [], [7, 4]][idx])
    sprites[i] = await load("piece" + i + ".webp");
  h = 844;
  W = 390;
  c = document.querySelector("canvas").getContext("2d");
  c.scale(2, 2);
  c.lineCap = c.lineJoin = "round";
  function paint(t) {
    phase = t;
    seed = 7013;
    scene();
  }
  paint(0);
  play.disabled = false;
  let id;
  play.onclick = () => {
    cancelAnimationFrame(id);
    let start = performance.now();
    function frame(now) {
      let t = Math.min(1, (now - start) / 2400);
      paint(t);
      if (t < 1) id = requestAnimationFrame(frame);
    }
    id = requestAnimationFrame(frame);
  };
  document.querySelector("input").oninput = (e) => {
    cancelAnimationFrame(id);
    paint(e.target.value / 100);
  };
}
ready();
