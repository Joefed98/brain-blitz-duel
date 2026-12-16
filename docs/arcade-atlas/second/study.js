// Round Two. Width in design units, height derived from the actual available play area.
function drawStudy(c, base, g, W, H, b, a = false, t = 0) {
  const h = ((H - 52) * 390) / W,
    s = W / 390,
    v = Math.sin(t * 2 * Math.PI),
    u = 1 - Math.cos(t * 2 * Math.PI);
  let seed = 5763 + (b ? 333 : 0);
  const gold = "#ffda80",
    white = "#fff9e7",
    dark = "#071421",
    mint = "#76f0d7",
    red = "#ff604a",
    blue = "#54bfff",
    pi = Math.PI,
    tau = pi * 2,
    colors = [red, gold, mint, blue, "#c390ff", "#ff87aa", "#faffff"];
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
  function star(x, y, r, f = gold, n = 5) {
    let p = [];
    for (let j = 0; j < 2 * n; j++) {
      let t = (j * pi) / n,
        d = j % 2 ? r * 0.47 : r;
      p.push(x + Math.sin(t) * d, y - Math.cos(t) * d);
    }
    poly(p, f);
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
  const ink = "#0c142c",
    sun = "#ffcd55",
    sea = "#42e6d3",
    paper = "#fff2d3",
    rose = "#ff5886",
    night = "#152248";
  function clip(x, y, w, z, r, fn) {
    c.save();
    box(x, y, w, z, null, r);
    c.clip();
    fn();
    c.restore();
  }
  function native(y, z, x = 0, w = 390) {
    clip(x, y, w, z, 0, () => c.drawImage(base, 0, -52 / s, 390, H / s));
  }
  function bottom(z) {
    native(h - z, z);
  }
  function top(z) {
    native(0, z);
  }
  function bar(l, r) {
    let w = Math.max(80, l.length * 8.7 + 14),
      q = Math.max(74, r.length * 8.7 + 14);
    for (let [X, Z, S] of [
      [8, w, l],
      [382 - q, q, r],
    ]) {
      box(X, 9, Z, 27, "#060d21e8", 7);
      text(S, X + Z / 2, 23, 13, white);
    }
  }
  function loop(n, fn) {
    for (let i = 0; i < n; i++) fn(i);
  }
  function pixel(x, y, z, pattern, pal) {
    let rows = pattern.split("/");
    rows.forEach((row, j) =>
      [...row].forEach((p, i) => {
        if (p !== ".")
          box(
            Math.round(x - (z * rows[0].length) / 2) + i * z,
            Math.round(y - (z * rows.length) / 2) + j * z,
            z + 0.06,
            z + 0.06,
            pal[p],
          );
      }),
    );
  }
  function bits(x, y, r, p, q) {
    pixel(x, y, r, "...a.../..aba../..aba../aabbbaa/..aba../..aba../...a...", {
      a: p,
      b: q,
    });
  }
  function stars(n, col) {
    loop(n, (i) => {
      let x = rnd() * 390,
        y = rnd() * h;
      if (i % 15 === 1) bits(x, y, 1, col, white);
      else box(x | 0, y | 0, 2, 2, col);
    });
  }
  function disc(x, y, r, p, q) {
    oval(x, y + 2, r, ink);
    oval(x, y, r, p, ink, 1);
    oval(x, y - r * 0.13, r * 0.86, q);
    oval(x - r * 0.27, y - r * 0.52, r * 0.2, "#ffffffaf", null, 0, r * 0.1);
  }
  function ripple(x, y, r, f) {
    oval(x, y, r, null, f, 2);
  }
  function arc(x, y, r, start, end, col, width = 1) {
    c.beginPath();
    c.arc(x, y, r, start, end);
    fill(null, col, width);
  }
  function side(fn) {
    for (let d of [1, -1])
      loc(d < 0 ? 390 : 0, 0, 0, () => {
        c.scale(d, 1);
        fn(d);
      });
  }
  function stripes(x, y, w, z, col, n = 5) {
    for (let j = 0; j < n; j++) box(x + (j * w) / n, y, (w / n) * 0.5, z, col);
  }
  function grid(x, y, w, z, n, m, color) {
    for (let i = 0; i <= n; i++)
      line([x + (i * w) / n, y, x + (i * w) / n, y + z], color);
    for (let i = 0; i <= m; i++)
      line([x, y + (i * z) / m, x + w, y + (i * z) / m], color);
  }
  function bevel(x, y, w, z, col, lite, shadow, r = 3) {
    box(x, y + 3, w, z, shadow, r);
    box(x, y, w, z, col, r);
    box(x + 2, y + 1, w - 4, 2, lite, 1);
  }
  function mountain(y, col, N = 12) {
    let p = [-30, h];
    for (let i = 0; i <= N; i++)
      p.push((390 * i) / N, y + Math.sin(i * 1.5) * 19 + rnd() * 40);
    poly([...p, 410, h], col);
  }
  function cloud(x, y, k, f) {
    loc(x, y, 0, () => {
      c.scale(k, k);
      box(-38, -7, 76, 15, f, 8);
      oval(-6, -9, 15, f);
      oval(12, -6, 10, f);
    });
  }
  function pl(x, y, col = white) {
    line([x - 4, y, x + 4, y], col, 1.8);
    line([x, y - 4, x, y + 4], col, 1.8);
  }
  function hand(x, y, k, f) {
    oval(x, y, k, f, ink, 1.4);
  }
  function badge(x, y, txt, f = paper) {
    let w = txt.length * 8 + 14;
    box(x - w / 2, y - 11, w, 22, ink, 5);
    text(txt, x, y, 12, f);
  }
  c.save();
  c.translate(0, 52);
  c.scale(s, s);
  c.lineCap = "round";
  c.lineJoin = "round";
  clip(0, 0, 390, h, 0, () => {
    box(0, 0, 390, h, ink);
    // Port lights. Two-pixel clusters, with a half-tone sunset behind the course.
    if (g === "hover") {
      const sky = a
        ? ["#1e1932", "#453059", "#7c4263", "#c15d57", "#fe9858"]
        : ["#121235", "#211d54", "#403182", "#7052a6", "#cf739c"];
      sky.forEach((col, i) => {
        let y = i ? [0, 0.42, 0.55, 0.65, 0.74][i] * h : 0;
        box(0, y, 390, h, col);
        if (i)
          for (let j = 0; j < 6; j++)
            for (let x = (j % 2) * 3; x < 390; x += 6)
              box(x, y - 3 * j, 3, 3, sky[i - 1] + "88");
      });
      stars(80, "#a494df");
      let Y = h * 0.62;
      for (let j = -29; j < 30; j++) {
        let n = Math.round(Math.sqrt(29 ** 2 - j * j)) * 3;
        box(
          (a ? 115 : 267) - n,
          Y + j * 3,
          n * 2,
          3,
          j < 0 ? "#ffca7a" : j % 4 ? "#fe9971" : "#0000",
        );
      }
      for (let i = 0; i < 3; i++) {
        let x = 0;
        while (x < 390) {
          let w = 12 + 6 * Math.floor(rnd() * 6),
            y = (h - ((0.28 - 0.07 * i) * h + rnd() * 84)) | 0,
            f = ["#69428b", "#392763", "#191938"][i];
          box(x, y, w, h, f);
          box(x + 4, y - 6, w - 10, 7, f);
          if (rnd() < 0.4) {
            box(x + 6, y - 34, 3, 32, f);
            box(x + 6, y - 34, 3, 3, rose);
          }
          for (let j = 4; j < w - 5; j += 6)
            for (let m = y + 6; m < h; m += 10)
              if (rnd() < 0.3)
                box(x + j, m, 3, 5, ["#dc8172", "#ac6098", "#584878"][i]);
          x += w + 3;
        }
      }
      const hot = a ? "#81f7fd" : "#76f4ca",
        z = b ? 61 : 92;
      for (let [x, y] of [
        [-1, 0.41],
        [202, 0.49],
        [375, b ? 0.36 : 0.58],
      ])
        for (let d of [-1, 1])
          loc(x - 26 * Math.sin(t * tau), h * y + z * d, 0, () => {
            c.scale(1, d);
            box(-23, 0, 46, h, ink, 0, ink, 2);
            box(-19, 2, 38, h, a ? "#005983" : "#136576");
            box(-15, 2, 6, h, hot);
            box(10, 2, 8, h, "#123f55");
            for (let k = 21; k < h; k += 45) {
              box(-20, k, 40, 4, ink);
              box(-20, k + 4, 39, 3, "#39aaae");
              box(1, k + 13, 4, 20, "#10364b");
              box(10, k + 9, 4, 4, hot);
            }
            box(-27, -1, 54, 22, ink, 2);
            box(-24, 2, 48, 4, white);
            box(-24, 6, 48, 4, hot);
            for (let i = -2; i <= 2; i++)
              for (let j = 0; j < 3; j++)
                box(i * 8 - j * 2, 12 + j * 2, 5, 2, sun);
          });
      let y = h * (b ? 0.46 : 0.5) + v * 25;
      for (let i = 1; i <= 10; i++)
        box(
          105 - 10 * i,
          y + 7 + Math.round(4 * Math.sin(i * 0.45 + tau * t)),
          i < 6 ? 6 : 3,
          3,
          i < 5 ? white : "#fea359",
        );
      for (let j = 0; j < 3; j++)
        pixel(
          184 + 45 * j,
          h * 0.49 - 12 - j * (b ? 13 : 3),
          3,
          "...1.../..121../.12221./1223221/.12221./..121../...1...",
          { 1: "#bb530c", 2: sun, 3: white },
        );
      pixel(
        111,
        y,
        3,
        "......11111....../....112222211..../...12334444221.../...12345545421.../..1244454544421../.1162222222222611/12333333333333321/11766766766766711/..1117777777111../.....1222221...../......11111......",
        {
          1: "#090d29",
          2: sun,
          3: white,
          4: "#4cddee",
          5: ink,
          6: "#ff8149",
          7: "#d0384d",
        },
      );
      clip(6, 6, 171, 26, 7, () => top(33));
      clip(253, 6, 132, 56, 8, () => top(63));
    }
    if (g === "pinball") {
      const cyan = a ? "#ff7f47" : "#49eeff",
        pink = a ? "#79f0bc" : "#ff4ca8",
        brass = "#ffe569";
      c.save();
      c.scale(1, h / 820);
      const steel = grad(
        0,
        0,
        370,
        0,
        "#638ab3",
        white,
        "#677d9b",
        white,
        "#8498c2",
      );
      box(0, 0, 390, 820, "#0b1020");
      box(9, 38, 371, 795, a ? "#193133" : "#231843", 110);
      clip(13, 40, 337, 793, 88, () => {
        for (let i = 0; i < 26; i++)
          loc(185, 425, (i * pi) / 13, () =>
            poly([0, 0, -25, 500, 26, 500], "#b473ff0f"),
          );
        // silk-screen sunburst, chevron inlays
        for (let d of [-1, 1])
          for (let j = 0; j < 3; j++)
            line(
              [
                180 + d * (90 + 10 * j),
                245,
                180 + d * (128 + 10 * j),
                396,
                180 + d * (33 + 10 * j),
                630,
              ],
              a ? "#28625a" : "#392365",
              4,
            );
        for (let j = 0; j < 4; j++)
          line(
            [152, 610 + 16 * j, 181, 595 + 16 * j, 210, 610 + 16 * j],
            j === 0 ? pink : "#7f518b",
            4,
          );
      });
      const rail = (p, col, w = 9) => {
        line(p, "#040519", w + 7);
        line(p, steel, w + 3);
        line(p, "#181734", w);
        line(p, col, w * 0.58);
        line(p, "#fff8f8", 1.4);
      };
      let arch = [10, 635];
      for (let i = 0; i <= 32; i++) {
        let q = (i * pi) / 32;
        arch.push(196 - 186 * Math.cos(q), 160 - 120 * Math.sin(q));
      }
      rail([...arch, 382, 814], cyan, 8);
      rail([352, 814, 352, 151, 378, 137], cyan, 7);
      function screw(x, y) {
        oval(x, y, 5, "#657698", ink, 2);
        line([x - 2, y + 1, x + 2, y - 1], white, 1.5);
      }
      for (let x of [86, 126, 166, 206, 246, 286])
        rail([x, 86, x, 112], cyan, 5);
      for (let j = 0; j < 5; j++) {
        let x = 106 + 40 * j;
        box(
          x - 13,
          126,
          26,
          31,
          j < (b ? 5 : 3) ? pink : "#11132d",
          5,
          steel,
          2,
        );
        text("JOULZ"[j], x, 142, 17, white);
      }
      for (let [p, col] of [
        [[72, 300, 64, 240, 62, 182, 68, 136, 84, 102], cyan],
        [
          [
            307, 300, 316, 248, 312, 206, 290, 186, 220, 196, 150, 200, 96, 196,
            54, 182, 29, 214, 29, 330,
          ],
          pink,
        ],
      ]) {
        line(p, "#060818", 27);
        line(p, col, 21);
        line(p, ink, 17);
        line(p, col + "55", 15);
        for (let i = 2; i < p.length; i += 2) {
          let dx = p[i] - p[i - 2],
            dy = p[i + 1] - p[i - 1],
            n = Math.hypot(dx, dy) / 9;
          for (let j = 0; j < n; j++)
            loc(
              p[i - 2] + (dx * j) / n,
              p[i - 1] + (dy * j) / n,
              Math.atan2(dy, dx),
              () => box(-1, -9, 2, 18, col + "b0"),
            );
        }
      }
      for (let [x, y] of [
        [306, 184],
        [71, 365],
        [284, 365],
      ]) {
        oval(x, y, 13, ink, brass, 2);
        text("LOCK", x, y - 23, 11, brass);
      }
      for (let [x, y] of [
        [140, 320],
        [240, 320],
        [190, 382],
      ]) {
        oval(x, y + 6, 24, "#0a0921");
        oval(x, y, 23, steel);
        oval(x, y, 20, ink);
        ripple(x, y, 17, pink);
        oval(x, y, 13, pink);
        star(x, y, 11, white);
        arc(x, y, 21, 3.6, 5.3, white, 2);
      }
      text("JACKPOT", 190, 429, 18, pink);
      for (let i = 0; i < 4; i++) {
        let x = 148 + 28 * i;
        bevel(
          x - 10,
          463,
          20,
          10,
          i === 3 ? "#855161" : brass,
          white,
          "#ab4263",
        );
      }
      text("×2    ×3    ×4    ×5", 184, 561, 13, brass);
      for (let d of [-1, 1])
        loc(181, 0, 0, () => {
          c.scale(d, 1);
          rail([133, 302, 133, 545, 86, 640, 132, 610, 133, 545], cyan, 6);
          rail([132, 547, 86, 640], pink, 5);
          rail([171, 635, 68, 740, 68, 820], cyan, 6);
          for (let [x, y] of [
            [133, 544],
            [132, 610],
            [171, 635],
          ])
            screw(x, y);
          let end = d === -1 && t ? 767 - 61 * Math.pow(1 - u / 2, 9) : 767;
          line([68, 740, 18, end], "#0a071e", 23);
          line([68, 740, 18, end], brass, 16);
          line([68, 737, 18, end - 3], white, 6);
          screw(68, 740);
        });
      for (let [x, y] of [
        [199 + 39 * v, 709 - 134 * u],
        ...(b
          ? [
              [283, 441],
              [61, 464],
            ]
          : []),
      ]) {
        oval(x, y + 5, 10, "#080420aa");
        oval(
          x,
          y,
          9,
          radial(x - 4, y - 4, 15, white, "#bddeff", "#374565", "#d5e8ff"),
          white,
        );
      }
      box(360, 665, 14, 129, "#3f4472", 4);
      stripes(359, 660, 17, 130, steel, 3);
      loop(14, (i) => box(357, 672 + i * 9, 20, 4, steel));
      c.restore();
      clip(6, 3, 119, 26, 6, () => top(30));
      clip(6, 30, 145, 26, 6, () => top(57));
      native(0, 57, 302, 88);
      native(h - 58, 52, 8, 94);
      native(h - 58, 52, 260, 89);
      if (b && W === 375) native(h * 0.64, h * 0.31, 351, 29);
    }
    if (g === "breaker") {
      box(0, 0, 390, h, "#101636");
      stars(55, "#384578");
      for (let y = h * 0.62; y < h; y += 13) box(0, y, 390, 1, "#223565");
      for (let i = -10; i <= 10; i++)
        line([195 + i * 23, h * 0.62, 195 + i * 49, h], "#223565");
      let cols = b ? 12 : 6,
        w = 384 / cols;
      for (let j = 0; j < 9; j++)
        for (let i = 0; i < cols; i++) {
          if (j > 2 && rnd() < (b ? 0.18 : 0.41)) continue;
          let x = Math.round(4 + i * w),
            y = 56 + j * 22,
            co = [
              "#fe5069",
              "#ff8840",
              "#ffd55a",
              "#6cd383",
              "#24d7d9",
              "#4d9bf6",
              "#986bf9",
              "#f361bf",
              "#ff8b64",
            ][j];
          box(x, y, w - 2, 20, co);
          box(x + 2, y, w - 6, 3, "#fff9");
          box(x, y + 16, w - 2, 4, "#180a4266");
          box(x + 3, y + 5, 4, 3, white);
          if ((j * cols + i) % 17 === 5) {
            box(x + 3, y + 2, w - 8, 15, ink);
            text(j % 2 ? "↔" : "●●", x + w / 2 - 1, y + 9, 11, gold);
          }
        }
      let x = b ? 90 : 223,
        y = h * 0.61;
      for (let i = 0; i < 6; i++)
        box(x - 4 - i * 4, y + 6 * i, 10 - i, 10 - i, i ? blue + "88" : white);
      let w2 = b ? 39 : 74;
      for (let i = 0; i < 3; i++)
        box(
          192 - w2 / 2 + i * 3,
          h - 41 - i * 4,
          w2 - i * 6,
          5,
          [blue, sea, white][i],
        );
      side((d) => box(0, 43, 3, h - 43, blue));
      top(42);
    }
    if (g === "blockfall") {
      let z = Math.min(37, (h - 45) / 20),
        X = 195 - 5 * z;
      box(0, 0, 390, h, "#131532");
      for (let i = 0; i < 32; i++)
        side(() =>
          pixel(19, 60 + 24 * i, 2, "1...1/.1.1./..1..", { 1: "#433f75" }),
        );
      box(X - 3, 39, z * 10 + 6, z * 20 + 6, "#7d91e4");
      box(X, 42, 10 * z, 20 * z, "#0a1024");
      grid(X, 42, 10 * z, z * 20, 10, 20, "#212943");
      let hues = [
        "#ff6077",
        "#ffc640",
        "#49e5ef",
        "#92d656",
        "#9886ff",
        "#ff8e47",
        "#399aff",
      ];
      function tile(i, j, n) {
        let x = X + i * z,
          y = 42 + j * z,
          k = z / 10;
        box(x + 1, y + 1, z - 2, z - 2, hues[n]);
        box(x + k, y + k, z - 2 * k, k, "#fff9");
        box(x + 1, y + z - 3 * k, z - 2, 3 * k - 1, "#19083456");
        box(x + k, y + 2 * k, k, k * 3, "#fff7");
        pixel(
          x + z / 2,
          y + z * 0.54,
          2,
          [
            "111/.../111",
            "1.1/.1./1.1",
            "111/111/111",
            ".1./111/.1.",
            "1.1/.../1.1",
            "111/.1./.1.",
            ".1./1.1/.1.",
          ][n],
          { 1: "#21174a92" },
        );
      }
      let piles = b
        ? [12, 12, 11, 11, 8, 8, 0, 10, 9, 9]
        : [5, 5, 6, 6, 4, 4, 0, 5, 5, 4];
      piles.forEach((m, i) =>
        loop(m, (j) =>
          tile(i, 19 - j, (Math.floor(i / 2) + Math.floor(j / 2) * 3) % 7),
        ),
      );
      loop(4, (i) => {
        tile(6, 4 + i, 2);
        box(
          X + 6 * z + 2,
          44 + (16 + i) * z,
          z - 4,
          z - 4,
          "#54f4ff30",
          0,
          cyan2(),
          1.5,
        );
      });
      function cyan2() {
        return "#53efff";
      }
      top(38);
    }
    if (g === "snake") {
      box(0, 0, 390, h, "#16122d");
      stars(60, "#5a4974");
      const w = 386 / 19,
        z = (h - 40) / 28;
      grid(2, 37, 386, h - 40, 19, 28, "#67528738");
      let cell = (i, j) => [2 + (i + 0.5) * w, 37 + (j + 0.5) * z];
      function belt(i, j, d) {
        let [x, y] = cell(i, j);
        box(x - w / 2, y - z / 2, w, z, "#263458", 0, "#413e70");
        pixel(
          x,
          y,
          2,
          d ? "..1../.1.1./1...1" : "1..../.1.../..1../.1.../1....",
          { 1: "#94b8ff" },
        );
      }
      for (let j = 0; j < 28; j++)
        for (let i of b ? [2, 9, 15] : [4, 13]) belt(i, j, 1);
      for (let i = 0; i < 19; i++) belt(i, b ? 7 : 10, 0);
      for (let i = 0; i < (b ? 19 : 7); i++) {
        let k = (13 * i + 3) % 19,
          j = (i * 7 + 4 + Math.floor(i / 4) * 5) % 28;
        if (j >= 10 && j < 21 && k < 15) continue;
        pixel(
          ...cell(k, j),
          2,
          "...aaa.../.aabbba../abbcbbba./abbbaabaa/abbabbbaa/.baaabba./..baaaa..",
          { a: "#9d5442", b: "#eb9262", c: paper },
        );
      }
      for (let [i, j] of [
        [7, 2],
        [17, 10],
        [11, 23],
        [2, 22],
      ]) {
        let [x, y] = cell(i, j);
        oval(x, y, 10, ink);
        loop(10, (k) =>
          box(
            x + 10 * Math.cos(k * 0.63) - 1,
            y + 10 * Math.sin(k * 0.63) - 1,
            3,
            3,
            j < 15 ? rose : sea,
          ),
        );
      }
      for (let [i, j] of [
        [13, 12],
        [17, 25],
        [6, 7],
      ])
        pixel(
          ...cell(i, j),
          2,
          "....1..../...121.../111222111/.1222221./..12221../.122.221./.11...11.",
          { 1: sun, 2: white },
        );
      let path = [
        [11, 12],
        [10, 12],
        [9, 12],
        [8, 12],
        [7, 12],
        [7, 13],
        [7, 14],
        [7, 15],
        [8, 15],
        [9, 15],
        [10, 15],
        [11, 15],
        [11, 16],
        [11, 17],
        [11, 18],
      ];
      path.reverse().forEach(([i, j], k) => {
        let [x, y] = cell(i, j);
        pixel(
          x,
          y,
          2,
          "..aaaa../.abbccaa/abccccca/acccccca/acccccca/.acccca./..aaaa..",
          {
            a: "#0b0922",
            b: white,
            c: [blue, "#918cff", rose, "#ff844a", sun][Math.floor(k / 3)],
          },
        );
        if (k === 14) {
          box(x + 1, y - 4, 3, 3, ink);
          box(x + 1, y + 2, 3, 3, ink);
        }
      });
      top(35);
    }
    if (g === "wavefront") {
      box(0, 0, 390, h, "#060d26");
      stars(120, "#415382");
      for (let j = 0; j < 4; j++) {
        let n = 35 + j * 6;
        for (let x = 0; x < 390; x += 6)
          box(
            x,
            h - (n + Math.round(8 * Math.sin(x / 55))) * 2,
            6,
            2,
            ["#1b4575", "#163960", "#152953", "#112047"][j],
          );
      }
      let bugs = [
        "..1.....1../...1...1.../..1222221../.221222122./12222222221/1.2222222.1/1..1...1..1/...1...1...",
        "....111..../..1122211../.122222221./122.222.221/12222222221/.122222221./..1.1.1.1../.1.1.1.1...",
        "1.........1/11..111..11/12112221121/12222222221/.12..2..21./..1222221../..1.1.1.1../.11.....11.",
      ];
      for (let j = 0; j < (b ? 6 : 4); j++)
        for (let i = 0; i < 6; i++) {
          if ((b ? j > 3 : j > 1) && rnd() < 0.24) continue;
          let x = 40 + 61 * i,
            y = 75 + j * 52;
          pixel(x, y, 4, bugs[j % 3], {
            1: [rose, "#5dd7ff", "#ff833c"][j % 3],
            2: [gold, sea, "#ffd291"][j % 3],
          });
          if (b && i % 3 == 0) line([x - 12, y - 20, x + 12, y - 20], gold, 3);
        }
      for (let i = 0; i < (b ? 6 : 3); i++)
        pixel(48 + rnd() * 296, h * (0.56 + 0.23 * rnd()), 3, "1./.1/1./.1", {
          1: rose,
        });
      loop(3, (i) => box(180, h - 98 - i * 47, 4, 16, white));
      pixel(
        182,
        h - 45,
        4,
        "......1....../.....121...../.....121...../..1.12321.1../..112333211../.11222322211./1122211122211/121.12.21.121/1...1...1...1/....4...4....",
        { 1: blue, 2: white, 3: sea, 4: sun },
      );
      top(42);
    }
    if (g === "cross") {
      box(0, 0, 390, h, "#0e1235");
      stars(96, "#445593");
      let z = (h - 164) / 12;
      for (let j = 0; j < 5; j++) {
        let X = 16 + 75 * j;
        box(X, 49, 59, 49, "#193457", 4, sea, 2);
        stripes(X + 7, 55, 46, 4, sea, 8);
        if (j < 2)
          pixel(
            X + 30,
            76,
            3,
            "......1/.....11/1...11./11.11../.111.../..1....",
            { 1: sea },
          );
      }
      function pilot(x, y) {
        pixel(
          x,
          y,
          3,
          "...11111.../..1333331../.132222221./.132442221./.132222221./..1333331../.111111111./12133333121/1.1133311.1/...11.11.../..11...11..",
          { 1: white, 2: "#1c2447", 3: sun, 4: blue },
        );
      }
      for (let j = 0; j < 12; j++) {
        let y = 104 + (j + 0.5) * z,
          step = b ? 117 : 151;
        if (j === 3 || j === 8) {
          box(0, y - z / 2, 390, z, "#572056", 0, rose, 1.5);
          stripes(0, y, 390, 2, "#df7ea7", 18);
          continue;
        }
        if (j > 3 && j < 8) {
          for (let x = -46 + j * 12; x < 390; x += step) {
            let w = step - 27;
            box(x, y - 15, w, 30, "#2d517d", 2, blue, 2);
            for (let k = 0; k < 5; k++) {
              let X = x + 2 + (k * (w - 3)) / 5;
              box(
                X,
                y - 12,
                (w - 5) / 5 - 1,
                24,
                ["#4d7cb7", "#b78453", "#547597"][(k + j) % 3],
              );
              stripes(X + 2, y - 10, (w - 8) / 5, 20, "#1228446b", 3);
            }
          }
        } else {
          stripes(0, y, 390, 1, "#4c507d", 31);
          for (let x = ((j * 53) % step) - 42; x < 436; x += step)
            loc(x, y, 0, () => {
              c.scale(j % 2 ? -1 : 1, 1);
              pixel(
                0,
                0,
                3,
                "..11111111111111..../.12222222222222211../1223333333333222221./12234343334332223331/12222222222222222221/.111111111111111111./...11..........11...",
                {
                  1: "#4c4688",
                  2: [rose, sea, sun, "#b08aff"][j % 4],
                  3: ink,
                  4: white,
                },
              );
              box(-39, -3, 7, 4, "#f39656");
            });
        }
      }
      if (b) pilot(168, 104 + 6.5 * z);
      else pilot(184, 104 + 8.5 * z);
      native(h - 52, 52, 0, 150);
      top(39);
      box(6, 5, 181, 29, ink, 7);
      text("CROSSINGS  2 / 5", 96, 20, 14, paper);
    }
    if (g === "burst") {
      box(0, 0, 390, h, "#051d28");
      grid(0, 35, 390, h - 78, 13, 22, "#124049");
      for (let j = 1; j < 6; j++) {
        ripple(195, h * 0.45, j * 32, "#115055");
      }
      loop(55, (i) => {
        side(() => box(4, 42 + (i * (h - 94)) / 55, i % 5 ? 3 : 10, 1, sea));
      });
      for (let [x, y, r, k] of [
        [224, 0.35, 29, 1],
        [117, 0.51, 20, 0],
        [294, 0.63, 15, 2],
        ...(b
          ? [
              [64, 0.25, 29, 1],
              [218, 0.66, 12, 2],
              [330, 0.24, 21, 0],
              [79, 0.71, 18, 0],
            ]
          : []),
      ]) {
        let Y = y * h,
          f = [sea, blue, sun][k];
        oval(x, Y, r, ink, f, 2);
        for (let i = 0; i < 3; i++)
          loc(x, Y, (i * pi) / 3, () =>
            oval(0, 0, r * 0.84, null, f, 1.6, r * 0.31),
          );
        oval(x, Y, r * 0.22, white);
      }
      box(173, h * 0.57, 4, h * 0.43 - 71, mint);
      bits(175, h * 0.57, 3, mint, white);
      pixel(
        175,
        h - 62,
        3,
        ".....1...../.....1...../....121..../....121..../..1122211../.122212221./12221112221/11111111111",
        { 1: sea, 2: white },
      );
      top(42);
      bottom(39);
    }
    if (g === "rally") {
      box(0, 0, 390, h, "#0d1735");
      box(12, 57, 366, h - 137, "#234677");
      grid(12, 57, 366, h - 137, 10, 16, "#285084");
      let y = h * 0.51;
      for (let k of [-1, 1]) {
        let Y = y + k * h * 0.124;
        line([22, Y, 368, Y], "#97bbdf", 2);
        line([195, y, 195, Y], "#97bbdf", 2);
      }
      for (let j = 0; j < 37; j++) box(13 + j * 10, y, 6, 2, "#d1e0e9");
      side(() => {
        stripes(3, 59, 6, h - 138, blue, 2);
        loop(16, (i) => box(2, 63 + (i * (h - 157)) / 15, 8, 5, sea));
      });
      for (let x of b ? [44, 202, 321] : [124, 238]) {
        bevel(x - 19, 47, 38, 10, rose, white, "#a42869");
        text("×2", x, 69, 12, rose);
      }
      if (b)
        for (let x of [120, 286]) {
          bits(x, h * 0.62, 3, "#ce82ff", white);
          ripple(x, h * 0.62, 14, "#ce82ff");
        }
      for (let i = 0; i < 6; i++)
        box(
          142 - i * 5,
          h * 0.32 + i * 10,
          11 - i,
          11 - i,
          i ? gold + "85" : white,
        );
      let w = b ? 40 : 68;
      bevel(185, h - 99, w, 9, sea, white, "#0c8da2");
      top(43);
    }
    if (g === "beat") {
      let n = b ? 6 : 4,
        w = 390 / n,
        Y = h - 92,
        p = ["#30d7fa", "#ffce59", "#ab8af7", "#68b7ff", "#ff6080", "#55eebe"];
      for (let i = 0; i < n; i++) {
        let x = i * w,
          f = p[i];
        box(x, 37, w, h, f + "16");
        box(x, 37, 2, h, f + "75");
        for (let j = 0; j < (b ? 4 : 3); j++) {
          let y =
            73 +
            (((i * 7 + j * 5) % ((b ? 4 : 3) * n)) / ((b ? 4 : 3) * n)) *
              (Y - 90);
          if (j == 2 && i % 2 == 0) {
            box(x + 15, y - 63, w - 30, 63, f + "84");
            stripes(x + 16, y - 63, w - 31, 62, f + "66", 6);
          }
          bevel(x + 7, y, w - 14, 13, f, white, "#33304d", 1);
          if (j === 1 && i % 2) text("←", x + w / 2, y + 6, 17, ink);
        }
        box(x + 3, Y, w - 6, 54, ink, 0, f);
        pixel(
          x + w / 2,
          Y + 25,
          4,
          ".1111./1....1/1....1/1....1/1....1/.1111.",
          { 1: f },
        );
        for (let j = 0; j <= i; j++)
          box(x + 4, h - 9 - 4 * j, w - 8, 2, f + "aa");
      }
      line([0, Y, 390, Y], white, 2);
      top(42);
    }
    if (g === "swing") {
      let w = h - 55;
      box(
        0,
        0,
        390,
        h,
        lin(0, h, ...(a ? ["#ffe19b", "#f99676"] : ["#fff2bb", "#91ded1"])),
      );
      oval(270, h * 0.31, 52, "#fff6c5");
      for (let j = 0; j < 3; j++) {
        let f = (
          a
            ? ["#e08470", "#9e5361", "#442b4a"]
            : ["#77c8b4", "#369d93", "#115960"]
        )[j];
        loop(6, (i) => {
          let x = i * 88 + rnd() * 34 - 55,
            y = w - (3 - j) * h * 0.155 + rnd() * 100;
          box(x - 13, y, 26, h, f);
          oval(x, y, 76, f, null, 1, 48);
          oval(x + 30, y - 27, 33, f);
        });
        if (!j) {
          for (let i of [206, 226, 252])
            box(i, h * 0.55, 18, h * 0.5, "#ffecc47a");
        }
      }
      function leaf(x, y, r, k, f) {
        loc(x, y, r, () => {
          poly(
            [0, 0, 10 * k, 8 * k, 14 * k, 26 * k, 0, 52 * k, -11 * k, 18 * k],
            f,
          );
          line([0, 0, 1, 30 * k], "#10283845", 2);
        });
      }
      side(() => {
        loop(11, (i) =>
          leaf(
            0,
            w - i * 4,
            -rnd() * 1.7,
            1 + rnd(),
            i % 2 ? "#147365" : "#0a434a",
          ),
        );
        loop(10, (i) =>
          leaf(
            i * 21,
            0,
            rnd() - 0.7,
            1 + rnd() * 0.8,
            i % 2 ? "#226348" : "#144943",
          ),
        );
      });
      box(0, w, 390, 55, a ? "#603555" : "#087d85");
      loop(24, (i) =>
        box(rnd() * 390, w + rnd() * 55, 5 + rnd() * 32, 2, "#fff9d455", 1),
      );
      function vine(x, y, X, Y) {
        line([x, y, X, Y], "#27352a", 5);
        line([x, y, X, Y], "#94ba32", 2);
        loop(5, (i) => {
          let p = i * 0.17 + 0.08;
          leaf(
            x + (X - x) * p,
            y + (Y - y) * p,
            i % 2 ? -1 : 1,
            0.29,
            "#77b735",
          );
        });
      }
      for (let x of [150, 298]) {
        let y = b && x === 150 ? 90 : 112;
        vine(x, 0, x, y);
        oval(x, y, 8, null, ink, 7);
        ripple(x, y, 8, sun);
        oval(x, y, 8, null, sun, 4);
        star(x + 7, y - 6, 5, white, 4);
      }
      if (a)
        loop(4, (i) => cloud(i * 112, h * 0.43 + i * 14, 0.65, "#ffefbb92"));
      let x = b && W === 390 ? 236 + 21 * v : 84 + 29 * v,
        y =
          b && W === 390
            ? 196 - v * 14
            : 80 + Math.sqrt(130 ** 2 - (x + 16) ** 2);
      vine(b && W === 390 ? 150 : -16, 80, x, y);
      loc(x, y, 0.05 + v * 0.15, () => {
        let f = "#652e22",
          q = "#ffc07c";
        arc(-9, 19, 11, 1, 5.7, f, 5);
        line([-1, 12, 13, 31], ink, 6);
        hand(14, 31, 4, q);
        hand(4, 13, 10, f);
        line([4, 9, 21, 5], f, 6);
        hand(22, 5, 4, q);
        poly([0, 6, -20, 2, -15, 9, -22, 13, 5, 9], red);
        hand(4, -2, 14, f);
        hand(-8, 0, 6, q);
        oval(8, 0, 10, q);
        oval(11, 3, 8, q, null, 0, 5);
        oval(6, -2, 2, ink);
        oval(14, -2, 2, ink);
        arc(11, 2, 3, 0.1, 2.8, ink, 1.5);
        hand(0, -9, 4, q);
      });
      if (b) {
        loc(b && W === 390 ? 55 : 287, 202, 0, () => {
          poly(
            [-42, -20, -12, -11, 0, -2, 15, -14, 48, -20, 22, 0, 9, 11, -9, 11],
            "#813343",
            ink,
            2,
          );
          hand(-13, 2, 10, "#df503a");
          poly([-18, 0, -38, 11, -12, 9], sun, ink, 2);
          hand(-15, 0, 2, white);
        });
        badge(W === 390 ? 89 : 210, 248, "◀ PTERODACTYL 4 m", "#ff9b70");
      }
      clip(10, 9, 127, 37, 13, () => top(47));
      clip(10, 49, 101, 36, 13, () => top(86));
      clip(264, 9, 115, 45, 12, () => top(54));
    }
    if (g === "ricochet") {
      box(
        0,
        0,
        390,
        h,
        lin(
          0,
          h,
          ...(a
            ? ["#371c46", "#bb5964", "#ffaf73"]
            : ["#101637", "#304981", "#a09ccc"]),
        ),
      );
      stars(41, "#ffeaad99");
      oval(a ? 166 : 195, h * 0.37, 61, a ? "#ffda93" : "#fff3cd");
      for (let i = 0; i < 4; i++)
        box(98 + i * 41, h * 0.37 + 29 + i * 8, 86, 4, "#ffefe08a", 3);
      for (let i = 0; i < 3; i++)
        mountain(h * (0.66 + i * 0.08), ["#4e5983", "#333765", "#202044"][i]);
      if (a)
        loop(19, (i) =>
          loc(76 + rnd() * 232, rnd() * h, v + rnd() * 4, () =>
            oval(0, 0, 4, "#ffd1cb", null, 0, 2),
          ),
        );
      let y = h * 0.7;
      line([195, y - 37, 195, h], ink, 2);
      loop(5, (i) => {
        let w = 18 + 4 * i,
          z = y + i * 20;
        box(195 - w * 0.66, z, w * 1.32, 26, ink);
        poly(
          [
            195,
            z - 15,
            195 + w,
            z,
            199 + w,
            z - 3,
            195 + w,
            z + 5,
            195 - w,
            z + 5,
            191 - w,
            z - 3,
            195 - w,
            z,
          ],
          ink,
        );
        for (let x of [188, 195, 202]) box(x, z + 9, 3, 6, "#f9ad65");
      });
      side((d) => {
        box(0, 0, 69, h, "#161832");
        loop(24, (i) => {
          let y = i * 42;
          box(0, y, 65, 40, i % 3 ? "#222646" : "#2a2c4e", 2);
          box(i % 2 ? 24 : 49, y, 2, 40, "#171933");
          box(63, y, 5, 40, "#57547b");
        });
        line([69, 0, 69, h], "#ecb98e", 2);
        let y = d === 1 ? 112 : b ? 220 : 284;
        if (d === 1) {
          box(69, 66, 19, 85, "#a6def9", 2);
          poly([70, 68, 87, 68, 70, 132], "#e0f8ff");
        }
        if (d === 1 && b) {
          poly([69, 302, 108, 307, 69, 312], white, ink, 1.5);
        }
        box(65, y - 5, 13, 10, rose, 2, ink, 2);
        poly([78, y - 4, 116, y, 78, y + 5], white, ink, 1.5);
        let z = d === 1 ? h * 0.54 : h * 0.17;
        line([5, z, 47, z, 47, z + 20], ink, 4);
        oval(47, z + 25, 10, "#fe7446", ink, 2, 14);
        box(43, z + 15, 5, 19, "#ffca6a", 3);
        box(40, z + 37, 14, 4, ink);
        line([47, z + 41, 47, z + 49], red, 2);
      });
      if (b)
        for (let i = 0; i < 4; i++)
          poly(
            [171 + i * 12, 0, 177 + i * 12, 87 - (i % 2) * 18, 183 + i * 12, 0],
            paper,
          );
      let x = 302 - 107 * u,
        y1 = h * 0.77 - 46 * v;
      loc(x, y1, -0.15, () => {
        line([3, 6, 16, 17, 10, 24], ink, 7);
        line([-2, 7, -10, 20, -4, 26], ink, 7);
        hand(0, 5, 11, ink);
        poly([8, -1, 27, -22, 34, -19, 44, -34, 36, -12, 27, -13, 10, 5], red);
        box(-13, -1, 25, 6, red, 3);
        hand(-2, -12, 15, ink);
        box(-17, -15, 24, 9, paper, 4);
        for (let j of [-13, -5]) oval(j, -11, 1.6, ink);
        line([0, 4, -13, 1, -17, 7], sun, 3);
      });
      box(70, h - 42, 250, 45, "#141932");
      box(70, h - 42, 250, 3, "#47456c");
      clip(10, 7, 107, W === 375 ? 30 : 37, 11, () => top(45));
      clip(283, 7, 98, W === 375 ? 38 : 48, 11, () => top(56));
    }
    if (g === "skyline") {
      box(0, 0, 390, h, lin(0, h, "#12204b", "#965e99", "#ff9b73"));
      stars(52, "#fff6");
      oval(311, 158, 23, paper);
      for (let i = 0; i < 2; i++)
        loop(12, (j) => {
          let y = h - 45 - rnd() * (210 - i * 80),
            x = j * 38 - 20;
          box(x, y, 37, 300, i ? ink : "#4f487b");
          loop(22, (m) => {
            if (rnd() < 0.23)
              box(
                x + 7 + (m % 3) * 9,
                y + 9 + Math.floor(m / 3) * 12,
                4,
                6,
                "#f99e77",
              );
          });
        });
      let x = b ? 262 : 209,
        z = h * 0.28;
      box(0, 49, 390, 12, "#d88536");
      loop(20, (i) =>
        line([i * 20, 50, i * 20 + 10, 60, i * 20 + 20, 50], ink, 2),
      );
      line([x, 61, x - 20, z, x + 20, z, x, 61], paper, 1);
      box(x - 9, 55, 18, 10, sun);
      function floor(x, y, w, i) {
        box(x - w / 2, y, w, 15, i % 4 ? "#76abc6" : "#ff8764", 1, ink, 1.4);
        box(x - w / 2, y + 1, w, 2, white);
        let n = Math.floor(w / 10);
        loop(n, (j) =>
          box(
            x - w / 2 + 4 + (j * w) / n,
            y + 5,
            5,
            7,
            rnd() > 0.55 ? sun : night,
            1,
          ),
        );
      }
      floor(x, z, 48, 1);
      let n = Math.floor((h * 0.55) / 15);
      loop(n, (i) =>
        floor(
          (b ? 185 : 195) + i * 0.25,
          h - 20 - (n - i) * 15,
          50 + (n - i) * (b ? 1.6 : 2.7),
          i,
        ),
      );
      box(0, h - 19, 390, 19, ink);
      top(48);
      native(h - 60, 44, 0, 83);
    }
    if (g === "flip") {
      top(h);
      let y = 0.32 * h;
      side(() => {
        for (let i = 0; i < 3; i++) {
          let x = 12 + i * 28,
            z = 88 + i * 40;
          line([x, z, 134, y - 52, 134, y + 45, x, h * 0.65], "#ffbf6145", 1.3);
        }
        poly([0, h * 0.67, 130, y + 48, 137, y + 48, 0, h * 0.78], "#10111a62");
        for (let i = 0; i < 3; i++) {
          let x = 17 + 16 * i,
            z = h * 0.79 - i * 33;
          line(
            [x, z + 10, x + 14, z - 14, x + 21, z - 12],
            i === 0 ? "#ffcb70" : "#fabb746e",
            4,
          );
        }
      });
      line([150, y - 41, 150, y - 54, 163, y - 54], mint, 2);
      line([227, y - 54, 240, y - 54, 240, y - 41], mint, 2);
    }
    if (g === "orbit") {
      box(0, 0, 390, h, "#0c1027");
      stars(93, "#9492e7");
      for (let [x, y, r, f, k] of [
        [
          b ? 228 : 308,
          b ? 0.16 : 0.19,
          32,
          b ? "#306bc7" : "#db5839",
          b ? sea : sun,
        ],
        [
          b ? 71 : 153,
          0.43,
          31,
          b ? "#7957ac" : "#306bc7",
          b ? "#e6b8fe" : sea,
        ],
        [b ? 255 : 251, b ? 0.7 : 0.65, 31, "#7147d7", "#e5a5f5"],
      ]) {
        y *= h;
        r = b ? r * 0.88 : r;
        oval(x, y, r * 2.64, null, f + "99", 1);
        loc(x, y, -0.27, () => {
          oval(0, 0, r, f);
          c.clip();
          loop(7, (i) =>
            box(
              i % 2 ? -28 : -36,
              i * 10 - 27,
              36 + rnd() * 35,
              4 + rnd() * 6,
              k,
              4,
            ),
          );
          oval(12, -9, r * 1.08, "#ffffff18");
          arc(10, -10, r * 1.24, 0, pi, "#100d415e", 12);
        });
      }
      loop(6, (i) =>
        oval((b ? 68 : 206) + i * (b ? 15 : 7), h * 0.31 - i * 8, 2, paper),
      );
      loc(b ? 313 : 170, h * (b ? 0.767 : 0.65), b ? 0.75 : -0.23, () => {
        poly([-8, 8, 0, -15, 8, 8, 0, 5], paper);
        oval(0, -1, 3, blue);
        poly([-3, 7, 3, 7, 0, 17], sun);
      });
      native(0, 68, 0, 182);
      if (!b) clip(W === 375 ? 227 : 263, 4, 125, 45, 11, () => top(50));
      native(h * 0.69, h * 0.24, W === 375 ? 312 : 344, W === 375 ? 29 : 39);
    }
    if (g === "bastion") {
      let y = h * 0.23;
      box(0, 0, 390, h, lin(0, y, "#6c94b3", "#ffdeb4"));
      oval(318, y - 54, 19, paper);
      mountain(y - 42, "#867c76");
      box(0, y, 390, h, "#c49669");
      loop(35, (i) => {
        let x = rnd() * 390,
          z = y + rnd() * h * 0.46,
          w = (z - y) * 0.078 + 3;
        poly([x - w, z, x + w, z, x + w * 1.9, z + 3, x, z + 3], "#55374770");
        box(x - w / 2, z - w, w, w, "#725857");
        box(x - w / 2, z - w, w * 0.55, w, "#e0bf8b");
      });
      poly([184, y, 206, y, 405, h * 0.816, -15, h * 0.816], "#59606c");
      for (let j of [1, -1]) {
        line([195 + j * 10, y, 195 + j * 190, h * 0.816], paper, 3);
        loop(11, (i) => {
          let z = (i + 1) ** 2 / 150;
          line(
            [
              195 + j * 54 * z,
              y + z * h * 0.52,
              195 + j * 59 * z,
              y + z * h * 0.57,
            ],
            white,
            z * 4,
          );
        });
      }
      loop(b ? 5 : 3, (i) => {
        let x = 195 + ((i % 3) - 1) * 31,
          z = h * (0.31 + 0.05 * (i % 2) + 0.09 * (i > 2));
        oval(x, z + 22, 14, "#2226", null, 0, 4);
        box(x - 13, z + 6, 26, 11, "#433e4b", 3);
        box(x - 9, z + 6, 18, 7, "#d38356", 2);
        badge(x, z - 7, "HMS"[i % 3], mint);
      });
      ripple(195, h * 0.58, 13, white);
      pl(195, h * 0.58, sun);
      box(185, h * 0.68, 20, h * 0.16, "#313745");
      box(188, h * 0.68, 4, h * 0.13, "#8996a5");
      top(44);
      bottom(h * (W === 375 ? 0.187 : 0.245));
    }
    if (g === "matchup") {
      let z = Math.min(54, (h - 161) / 10),
        w = z * 7,
        X = (390 - w) / 2,
        Y = h < 700 ? 60 : 55;
      box(0, 0, 390, h, "#211a38");
      let palette = [
        "#fe6359",
        "#62b4ff",
        "#54e2ac",
        "#ffc244",
        "#c389fc",
        "#ff80c5",
        "#44dbe8",
        "#fff4d6",
      ];
      function gem(x, y, k, i) {
        loc(x, y, 0, () => {
          c.scale(k, k);
          let p = palette[i],
            P = [
              [
                -16, -9, -10, -15, 10, -15, 16, -9, 16, 9, 10, 15, -10, 15, -16,
                9,
              ],
              [0, -18, 18, 14, -18, 14],
              [0, -19, 17, 0, 0, 19, -17, 0],
              [
                -18, 0, -12, -13, 0, -17, 12, -13, 18, 0, 12, 13, 0, 17, -12,
                13,
              ],
              [],
              [0, -18, 16, -9, 16, 10, 0, 18, -16, 10, -16, -9],
              [
                0, 17, -17, -1, -16, -11, -8, -16, 0, -9, 8, -16, 16, -11, 17,
                -1,
              ],
              [0, -19, 14, 1, 11, 12, 0, 17, -11, 12, -14, 1],
            ][i];
          if (i === 4) {
            star(0, 0, 20, p);
            star(0, -2, 11, "#ffe3ff");
            return;
          }
          poly(P, p, ink, 2);
          poly([0, 0, ...P.slice(0, 6)], "#fff7");
          poly([0, 0, ...P.slice(6), ...P.slice(0, 2)], "#340c562f");
          poly(
            P.map((x) => x * 0.54),
            p,
            "#fffa",
            1,
          );
          oval(-5, -5, 2, white);
        });
      }
      loop(70, (i) => {
        let x = X + (i % 7) * z,
          y = Y + Math.floor(i / 7) * z;
        box(x + 1, y + 1, z - 2, z - 2, i % 2 ? "#342b51" : "#403559", 5);
        if (i == 25 || (b && i == 37)) {
          bevel(x + 6, y + 11, z - 12, z * 0.55, "#a14d28", sun, ink, 5);
          line([x + 6, y + z * 0.5, x + z - 6, y + z * 0.5], sun, 3);
          box(x + z * 0.5 - 4, y + z * 0.5 - 2, 8, 9, sun, 1);
        } else
          gem(x + z / 2, y + z / 2, z / 51, Math.floor(rnd() * (b ? 8 : 6)));
        if ((i * 13) % 37 < (b ? 18 : 10) && i >= 33) {
          box(x + 2, y + 2, z - 4, z - 4, "#b6edff33", 6, "#bdeaff", 2);
          line([x + 5, y + 16, x + 16, y + 5], white, 3);
          line([x + z - 6, y + z - 14, x + z - 14, y + z - 6], white, 2);
        }
      });
      top(h < 700 ? 58 : 51);
      bottom(h < 700 ? 100 : 118);
    }
    if (g === "bubble") {
      box(
        0,
        0,
        390,
        h,
        lin(
          0,
          h,
          ...(a
            ? ["#303173", "#50387a", "#271843"]
            : ["#188fa9", "#096381", "#082c4a"]),
        ),
      );
      let z = Math.min(38, (h - 45) / 18.1),
        X = 195 - z * 5,
        y = h - 119;
      side(() => {
        loop(8, (i) => {
          let x = 8 + rnd() * 61;
          line(
            [x, h - 18, x + 5, h - 46, x - 4, h - 63],
            i % 2 ? "#21afa2" : "#117490",
            6,
          );
          if (i % 2)
            line([x, h - 39, x + 14, h - 50, x + 14, h - 60], "#ff8879", 6);
        });
        loop(8, (i) =>
          oval(
            rnd() * 87,
            h - 129 - rnd() * 143,
            2 + rnd() * 4,
            null,
            "#b5f8ff5c",
            1.5,
          ),
        );
      });
      oval(195, h + 53, 331, "#f9c678", null, 1, 80);
      function token(x, y, i, k = 1) {
        loc(x, y, 0, () => {
          c.scale((k * z) / 38, (k * z) / 38);
          let p = [
              "#ff7059",
              "#ffd743",
              "#4fe7b3",
              "#64c2ff",
              "#cc97fd",
              "#ffae45",
              "#bd7031",
            ][i],
            f = "#172342";
          oval(0, 1, 18.5, f);
          oval(0, -0.5, 17.4, p);
          arc(0, -0.5, 15, 3.85, 4.76, "#fff9", 2);
          arc(0, -1, 15.5, 0.38, 2.73, "#430d5936", 3);
          if (!i) {
            oval(0, 2, 7, f, null, 0, 5);
            for (let d of [-1, 1]) {
              line([d * 4, 2, d * 9, -1, d * 9, -5], f, 2);
              oval(d * 9, -5, 3.3, f);
              line([d * 4, 4, d * 9, 7], f, 2);
              oval(d * 3, 0, 1, white);
            }
          }
          if (i === 1) {
            star(0, 0, 12, f);
            oval(-2, 0, 1, white);
            oval(2, 0, 1, white);
          }
          if (i === 2) {
            oval(-2, 0, 8, f, null, 1, 5.5);
            poly([4, 0, 10, -6, 10, 6], f);
            oval(-5, -1, 1.5, white);
          }
          if (i === 3) {
            arc(0, -1, 7, pi, 2 * pi, f, 1);
            oval(0, -2, 7, f, null, 0, 6);
            for (let x of [-5, 0, 5]) line([x, 0, x + 1, 5, x - 1, 8], f, 2);
            oval(2, -2, 1, white);
          }
          if (i === 4) {
            loop(5, (j) =>
              loc(0, 7, (j - 2) * 0.35, () => line([0, 0, 0, -14], f, 4)),
            );
            line([-4, 8, 4, 8], f, 2);
          }
          if (i === 5) {
            arc(-1, 5, 4, 0.3, 5.6, f, 2.8);
            line([3, 2, -2, -4, 0, -8, 7, -5], f, 4);
            oval(0, -5, 1, white);
          }
          if (i === 6) {
            box(-11, -8, 22, 17, f, 4, sun, 2);
            line([-10, -1, 10, -1], sun, 2);
            box(-2, -2, 4, 6, sun);
          }
        });
      }
      loop(b ? 12 : 9, (j) =>
        loop(10 - (j % 2), (i) => {
          if (b && j === 11 && (i < 2 || i > 6)) return;
          token(
            X + (i + 0.5 + (j % 2) * 0.5) * z,
            53 + z * (0.5 + 0.87 * j),
            [23, 34, 47, 62, 76, 81].includes(j * 10 + i)
              ? 6
              : Math.floor(rnd() * (b ? 6 : 5)),
          );
        }),
      );
      c.setLineDash([9, 6]);
      line([X, h - 222, 390 - X, h - 222], rose, 2);
      c.setLineDash([]);
      for (let i of [-1, 0, 1])
        text(i + 2 + "×", 195 + i * 62, y - 60 + Math.abs(i) * 20, 14, paper);
      oval(195, y, 36, ink, gold, 2);
      oval(195, y, 28, "#a06034", sun, 4);
      token(274, y + 12, b ? 0 : 4, 0.68);
      if (a) loop(4, (i) => star(37 + i * 99, h - 17, 10, rose));
      let p = Math.min(1, t * 1.65);
      if (t > 0.62)
        loop(5, (i) =>
          star(
            157 + Math.cos((i * tau) / 5) * 48 * (t - 0.62) * 2.5,
            53 +
              z * (b ? 10.94 : 8.34) +
              Math.sin((i * tau) / 5) * 48 * (t - 0.62) * 2.5,
            4 * (1 - t) * 3,
            paper,
            4,
          ),
        );
      token(
        195 - 38 * p,
        y - (y - (53 + z * (b ? 10.94 : 8.34))) * p,
        b ? 2 : 1,
        1.1,
      );
      top(W === 375 ? 38 : 48);
    }
    if (g === "inkbridge") {
      box(
        0,
        0,
        390,
        h,
        lin(
          0,
          h,
          ...(a
            ? ["#8060c2", "#f59786", "#ffe4b7"]
            : ["#53b8ed", "#a4e4ff", "#fff6d3"]),
        ),
      );
      oval(a ? 230 : 312, h * 0.21, 34, "#fff3a7");
      for (let [x, y, k] of [
        [0, 0.17, 1.2],
        [245, 0.12, 0.7],
        [330, 0.4, 1.1],
        [40, 0.48, 0.6],
        [118, 0.64, 1],
      ])
        cloud(x + 5 * v, y * h, k, "#ffffffa0");
      loop(3, (i) =>
        loop(7, (j) =>
          cloud(
            -24 + j * 77,
            h * (0.71 + i * 0.12) + rnd() * 47,
            2.6,
            ["#ffffff94", white, "#e7efff"][i],
          ),
        ),
      );
      let y = h * 0.79;
      poly([193, y, 369, y, 333, y + 48, 287, y + 80, 241, y + 61], "#894832");
      poly([193, y, 287, y + 80, 263, y + 3], "#c47441");
      oval(281, y + 3, 88, "#278457", null, 0, 16);
      oval(281, y - 4, 89, "#7ad354", null, 0, 15);
      for (let i = 0; i < 7; i++)
        star(212 + i * 22, y + 3 + rnd() * 4, 4, white);
      let x = b ? 266 : 310;
      hand(x, y - 32, 30, ink);
      oval(x, y - 49, 30, sun, ink, 5, 10);
      oval(x - 6, y - 47, 15, gold, null, 1, 5);
      arc(x, y - 33, 23, 0.6, 1.4, "#475274", 4);
      for (let i = 0; i < 3; i++)
        star(x - 22 + i * 24, y - 63 - (i % 2) * 11, 6, sun, 4);
      loc(b ? 329 : 242, y - 12, 0.02, () => {
        line([-5, 0, -7, 10, 0, 10], ink, 5);
        line([6, 0, 7, 10, 12, 10], ink, 5);
        box(-11, -25, 22, 28, night, 6, ink, 2);
        hand(0, -33, 15, paper);
        hand(-4, -34, 2, ink);
        hand(5, -34, 2, ink);
        box(-15, -22, 30, 6, red, 2);
        box(-17, -49, 34, 9, ink, 4);
        box(-12, -65, 24, 18, "#273d60", 4, ink, 2);
        box(-12, -55, 24, 5, sun);
        line([9, -13, 16, -19, 19, -25], ink, 4);
        hand(20, -26, 4, paper);
      });
      let P = [54, h * 0.29, 140, h * 0.53, x - 41, h * 0.61];
      line(P, ink, 14);
      [
        "#fa5050",
        "#ff912e",
        "#ffda35",
        "#54d66b",
        "#48acff",
        "#8741cf",
      ].forEach((f, i) =>
        line(
          P.map((z, j) => z + (j % 2 ? 1 : -1) * (i - 2.5) * 1.35),
          f,
          2.5,
        ),
      );
      for (let [x, y] of [
        [55, 0.52],
        [135, 0.31],
        [170, 0.42],
        ...(b
          ? [
              [220, 0.47],
              [320, 0.52],
            ]
          : []),
      ])
        loc(x, y * h, 0, () => {
          poly(
            [
              -25, -3, -9, 0, -17, -15, -4, -9, 3, -2, 13, -8, 17, -2, 26, 0,
              14, 3, -5, 8, -17, 5,
            ],
            white,
            ink,
            2,
          );
          oval(12, -3, 1.6, ink);
        });
      box(131, 48, 37, 22, "#bf6927", 4, ink, 2);
      box(134, 50, 8, 18, sun);
      let q = Math.min(t * 5, 4),
        j = Math.min(3, Math.floor(q)),
        p = q - j,
        path = [
          [149, 87],
          [75, h * 0.29],
          [155, h * 0.51],
          [x - 36, h * 0.58],
          [x, y - 59],
        ];
      let [X, Y] = path[j],
        [A, B] = path[j + 1];
      X += (A - X) * p;
      Y += (B - Y) * p;
      oval(X, Y, 17, "#e48728", ink, 2);
      oval(X, Y, 13, sun, paper, 2);
      star(X, Y, 9, "#b9651d");
      top(W === 375 ? 33 : 41);
      bottom(W === 375 ? 72 : 77);
    }
    if (g === "tilt") {
      const discs = [
        {
          n: 13,
          cs: 7680,
          inside: [
            0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 1, 1, 1,
            0, 0, 0, 0, 0, 1, 1, 1, 1, 1, 1, 1, 1, 1, 0, 0, 0, 1, 1, 1, 1, 1, 1,
            1, 1, 1, 1, 1, 0, 0, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 0, 0, 1, 1, 1,
            1, 1, 1, 1, 1, 1, 1, 1, 0, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 0,
            1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 0, 0, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1,
            1, 0, 0, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 0, 0, 0, 1, 1, 1, 1, 1, 1,
            1, 1, 1, 0, 0, 0, 0, 0, 1, 1, 1, 1, 1, 1, 1, 0, 0, 0, 0, 0, 0, 0, 0,
            0, 1, 0, 0, 0, 0, 0, 0,
          ],
          wallR: [
            1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 0, 1, 0, 1, 0, 0, 1,
            1, 1, 1, 1, 1, 1, 1, 1, 1, 0, 0, 1, 0, 1, 1, 1, 1, 0, 0, 1, 1, 1, 1,
            0, 1, 0, 1, 1, 1, 1, 0, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 1, 1, 0, 1, 1,
            0, 1, 1, 0, 1, 0, 0, 1, 1, 0, 1, 0, 1, 1, 1, 1, 1, 1, 0, 1, 0, 1, 1,
            0, 1, 0, 1, 0, 0, 1, 0, 0, 0, 1, 1, 1, 0, 0, 0, 1, 0, 1, 1, 0, 0, 1,
            1, 1, 1, 0, 0, 1, 0, 1, 0, 0, 1, 1, 0, 1, 1, 1, 1, 1, 0, 1, 0, 0, 1,
            1, 0, 1, 1, 1, 1, 1, 1, 0, 0, 0, 0, 1, 0, 1, 1, 1, 1, 1, 1, 1, 1, 1,
            1, 1, 1, 1, 1, 1, 1, 1,
          ],
          wallD: [
            1, 1, 1, 1, 1, 1, 0, 1, 1, 1, 1, 1, 1, 1, 1, 1, 0, 0, 0, 0, 1, 0, 0,
            1, 1, 1, 1, 1, 0, 0, 0, 0, 0, 1, 1, 1, 1, 1, 1, 1, 0, 1, 1, 0, 0, 1,
            0, 0, 0, 0, 0, 1, 1, 0, 1, 0, 1, 1, 0, 1, 1, 1, 1, 0, 1, 1, 0, 1, 0,
            0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 1, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 1,
            0, 1, 0, 1, 1, 1, 1, 1, 1, 1, 0, 1, 1, 1, 1, 0, 1, 0, 0, 0, 1, 0, 0,
            0, 1, 1, 1, 0, 0, 0, 1, 1, 0, 1, 0, 1, 1, 1, 1, 1, 1, 1, 1, 0, 1, 1,
            0, 0, 1, 1, 1, 1, 1, 1, 1, 1, 1, 0, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1,
            1, 1, 1, 1, 1, 1, 1, 1,
          ],
          pits: [20, 140],
          start: 84,
          exit: 53,
          exitDir: 2,
          br: 3148,
          crevice: -1,
          gateDir: -1,
          lock: -1,
          stars: [],
          starXY: [],
          start2: -1,
          exit2: -1,
          exitDir2: -1,
          keys: [50],
          gates: [100, 2],
          ice: [
            0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
            0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
            0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
            1, 0, 0, 0, 0, 1, 1, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 1, 1, 1, 0,
            0, 0, 1, 1, 0, 0, 0, 0, 0, 1, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0,
            0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
            0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
            0, 0, 0, 0, 0, 0, 0, 0,
          ],
          quick: [],
          par: 1166,
          quickAt: [],
          keyReach: 3456,
        },
        {
          n: 15,
          cs: 7680,
          inside: [
            0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1,
            1, 1, 1, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 1, 1, 1, 1, 1, 0, 0, 0, 0,
            0, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 0, 0, 0, 1, 1, 1, 1, 1, 1, 1, 1,
            1, 1, 1, 1, 1, 0, 0, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 0, 0, 1,
            1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 0, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1,
            1, 1, 1, 1, 1, 0, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 0, 0, 1, 1,
            1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 0, 0, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1,
            1, 1, 1, 0, 0, 0, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 0, 0, 0, 0, 0, 1,
            1, 1, 1, 1, 1, 1, 1, 1, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 1, 1, 1, 0,
            0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0,
          ],
          wallR: [
            1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 0, 0, 0, 1,
            0, 0, 1, 1, 1, 1, 1, 1, 1, 1, 0, 1, 0, 1, 0, 1, 1, 0, 1, 1, 1, 1, 1,
            1, 0, 0, 1, 1, 0, 1, 1, 1, 1, 0, 1, 1, 1, 1, 0, 0, 0, 1, 1, 1, 0, 1,
            0, 1, 0, 0, 1, 1, 1, 0, 1, 0, 0, 0, 1, 0, 1, 0, 1, 0, 1, 1, 1, 1, 0,
            1, 1, 1, 0, 0, 1, 0, 0, 1, 0, 1, 1, 1, 0, 0, 1, 0, 0, 1, 0, 0, 0, 0,
            1, 1, 1, 0, 1, 1, 1, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 1, 1, 1, 0, 1,
            0, 0, 0, 0, 1, 0, 0, 1, 0, 0, 1, 1, 1, 0, 1, 0, 1, 0, 1, 0, 0, 1, 0,
            1, 0, 1, 1, 1, 1, 0, 1, 1, 0, 0, 0, 0, 1, 0, 0, 1, 1, 1, 1, 1, 1, 0,
            0, 1, 0, 1, 1, 1, 0, 1, 1, 1, 1, 1, 1, 1, 1, 0, 0, 1, 0, 0, 0, 1, 1,
            1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1,
          ],
          wallD: [
            1, 1, 1, 1, 1, 1, 1, 0, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 0, 0,
            1, 0, 1, 1, 1, 1, 1, 1, 1, 1, 1, 0, 0, 1, 1, 0, 0, 0, 0, 1, 1, 1, 1,
            1, 0, 1, 1, 0, 0, 1, 0, 0, 0, 1, 0, 1, 1, 1, 0, 1, 1, 0, 1, 0, 0, 1,
            1, 1, 0, 1, 0, 1, 1, 1, 0, 0, 0, 1, 1, 0, 0, 1, 0, 1, 0, 0, 1, 1, 1,
            1, 0, 1, 0, 1, 0, 1, 1, 1, 0, 0, 0, 1, 1, 0, 0, 1, 0, 1, 1, 1, 1, 0,
            1, 1, 0, 0, 1, 1, 0, 1, 0, 1, 1, 1, 0, 1, 1, 0, 1, 1, 1, 1, 1, 1, 0,
            1, 1, 0, 1, 1, 1, 1, 0, 0, 1, 0, 1, 1, 1, 0, 0, 0, 0, 1, 0, 1, 1, 1,
            1, 0, 1, 1, 1, 1, 1, 1, 0, 1, 1, 1, 1, 0, 1, 0, 1, 1, 1, 1, 1, 1, 1,
            1, 0, 0, 1, 0, 0, 0, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 0, 1, 1, 1, 1,
            1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1,
          ],
          pits: [52, 7, 33, 119],
          start: 112,
          exit: 23,
          exitDir: 3,
          br: 3148,
          crevice: -1,
          gateDir: -1,
          lock: -1,
          stars: [],
          starXY: [],
          start2: 96,
          exit2: 105,
          exitDir2: 1,
          keys: [83],
          gates: [205, 3],
          ice: [
            0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
            0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 0, 0, 0, 0,
            0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
            1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
            0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
            0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 0, 1, 1, 1, 0, 0, 0, 0, 0,
            0, 0, 1, 1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 0,
            0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0,
            0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 0,
            0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0,
          ],
          quick: [],
          par: 1980,
          quickAt: [],
          keyReach: 3456,
        },
      ];
      let m = discs[+b],
        n = m.n,
        w = 324 / n,
        y = h * 0.5;
      box(0, 0, 390, h, a ? "#2a202d" : "#0f1b31");
      oval(195, y + 9, 193, "#050c1e");
      oval(195, y, 192, a ? "#fc9778" : "#99c6df", ink, 3);
      oval(195, y, 187, ink);
      loop(a ? 36 : 72, (i) =>
        loc(195, y, (i * tau) / (a ? 36 : 72), () =>
          line(
            [0, -185, 0, i % 6 ? -182 : -179],
            i % 6 ? "#abc2d6" : paper,
            1.5,
          ),
        ),
      );
      poly([189, y - 202, 201, y - 202, 195, y - 193], sun);
      loc(195, y, v * 0.16, () => {
        oval(
          0,
          0,
          177,
          a ? "#723543" : "#19505b",
          a ? "#ffb678" : "#458190",
          3,
        );
        function xy(i) {
          return [((i % n) - n / 2) * w, (Math.floor(i / n) - n / 2) * w];
        }
        function wall(p) {
          line(
            p.map((z, j) => (j % 2 ? z + 3 : z)),
            "#08102999",
            4.3,
          );
          line(p, a ? "#ffbd8a" : "#ffecbc", 3);
        }
        m.inside.forEach((k, i) => {
          if (!k) return;
          let [x, y] = xy(i);
          box(x, y, w, w, m.ice?.[i] ? "#87c5ff" : "#ffffff06");
          if (!m.inside[i - n]) wall([x, y, x + w, y]);
          if (!m.inside[i - 1] || i % n === 0) wall([x, y, x, y + w]);
          if (m.wallR[i] || !m.inside[i + 1] || i % n === n - 1)
            wall([x + w, y, x + w, y + w]);
          if (m.wallD[i] || !m.inside[i + n]) wall([x, y + w, x + w, y + w]);
        });
        function at(i, fn) {
          if (i >= 0) {
            let [x, y] = xy(i);
            fn(x + w / 2, y + w / 2);
          }
        }
        m.pits.forEach((i) =>
          at(i, (x, y) => oval(x, y, w * 0.29, "#030817", "#55848b", 2)),
        );
        m.keys.forEach((i) =>
          at(i, (x, y) => {
            oval(x - 3, y - 2, 4, null, sun, 3);
            line([x, y + 1, x + 5, y + 6, x + 7, y + 4], sun, 3);
          }),
        );
        for (let j = 0; j < m.gates.length; j += 2)
          at(m.gates[j], (x, y) =>
            loc(x, y, ((m.gates[j + 1] + 1) * pi) / 2, () => {
              line([-w / 2, -w / 2, w / 2, -w / 2], sun, 4);
              dotline([-w / 2, -w / 2, w / 2, -w / 2], ink, 2);
            }),
          );
        for (let [i, j, f] of [
          [m.start, m.exit, "#48a1ff"],
          [m.start2, m.exit2, "#ff8239"],
        ]) {
          at(j, (x, y) => {
            oval(x, y, w * 0.47, ink, f, 5);
            ripple(x, y, w * 0.36, white);
          });
          at(i, (x, y) => ball(x + v * 1.6, y, w * 0.407, f));
        }
      });
      badge(66, 35, b ? "Maze 1 / 4" : "Maze 1 / 3");
      badge(158, 35, b ? "Par 25 s" : "Par 13 s");
      badge(235, 35, "Clean", sun);
    }
    if (["freecell", "tripeaks", "fivehands", "mahjong"].includes(g)) {
      let fc = g === "freecell",
        tp = g === "tripeaks",
        mj = g === "mahjong",
        compact = W === 375;
      let deck = Array.from({ length: 52 }, (_, i) => i);
      for (let i = 51; i > 0; i--) {
        let j = Math.floor(rnd() * (i + 1));
        [deck[i], deck[j]] = [deck[j], deck[i]];
      }
      function card(x, y, w, z, n, back = false) {
        let suit = Math.floor(n / 13),
          p = "♠♥♣♦"[suit],
          col = suit % 2 ? "#c32444" : "#122239",
          r = n % 13 === 9 ? "10" : "A23456789TJQK"[n % 13];
        box(x, y + 3, w, z, "#03081980", 5);
        box(
          x,
          y,
          w,
          z,
          back ? "#1e4265" : "#fffdf3",
          5,
          back ? paper : "#9c9086",
          1.2,
        );
        if (back) {
          box(x + 4, y + 4, w - 8, z - 8, null, 3, "#fdd79d", 1);
          clip(x + 6, y + 6, w - 12, z - 12, 2, () => {
            for (let i = -8; i <= 11; i++)
              for (let j of [-1, 1])
                line(
                  [x, y + 12 * i, x + w, y + 12 * i + j * w],
                  "#7cd0cf69",
                  1,
                );
          });
          oval(x + w / 2, y + z / 2, w * 0.25, night, gold, 1);
          poly(
            [
              x + w * 0.29,
              y + z * 0.56,
              x + w * 0.52,
              y + z * 0.4,
              x + w * 0.69,
              y + z * 0.56,
            ],
            gold,
          );
          return;
        }
        let q = Math.min(23, w * 0.38, z * 0.29);
        text(r, x + 3, y + q * 0.77, r === "10" ? q * 0.73 : q, col, "left");
        if (tp) text(p, x + q * 0.6, y + q * 1.78, q, col);
        else text(p, x + w - 3, y + q * 0.75, q, col, "right");
        let X = x + w * 0.53,
          Y = y + z * 0.64;
        if (n % 13 > 9 && z > 56) {
          poly(
            [
              X - 10,
              Y - 11,
              X - 4,
              Y - 6,
              X,
              Y - 13,
              X + 5,
              Y - 6,
              X + 11,
              Y - 11,
              X + 8,
              Y - 1,
              X - 7,
              Y - 1,
            ],
            "#bd8f36",
          );
          text(p, X, Y + 8, 19, col);
        } else text(p, X, Y, Math.min(w * 0.6, z * 0.49), col);
      }
      if (fc) {
        box(0, 0, 390, h, lin(0, h, "#19334c", "#125463"));
        let w = compact ? 41 : 47,
          x = 195 - w * 4,
          z = w * 1.77,
          y = 40;
        let homes = b ? [13] : [0, 13];
        deck = deck.filter((i) => i % 13 < (b ? 12 : 10) && !homes.includes(i));
        for (let i = 0; i < 8; i++) {
          let X = x + w * i;
          box(X, y, w - 1, z, "#081c3399", 4, "#8badb6");
          text(
            i < 4 ? "FREE" : "♠♥♣♦"[i - 4],
            X + w * 0.5,
            y + z / 2,
            i < 4 ? 10 : 23,
            "#a2c2ca",
          );
          if (homes.includes((i - 4) * 13)) card(X, y, w - 1, z, (i - 4) * 13);
        }
        loop(b ? 6 : 5, (j) =>
          loop(8, (i) => {
            if (deck.length)
              card(
                x + w * i,
                y + z + 7 + (j * (h - 170 - 2 * z)) / (b ? 5 : 4),
                w,
                z,
                deck.pop(),
              );
          }),
        );
        top(compact ? 29 : 33);
        bottom(compact ? 65 : 123);
      } else if (tp) {
        box(0, 0, 390, h, lin(0, h, "#143651", "#347989"));
        mountain(h * 0.72, "#236073");
        mountain(h * 0.84, "#19445c");
        let w = compact ? 82 : 98,
          z = w * 1.37,
          step = (w * 0.92 * 3) / 9,
          dy = h * 0.083;
        for (let j = 0; j < 4; j++)
          for (let i = 0; i < (j === 3 ? 10 : 3 * (j + 1)); i++) {
            let k =
              j === 3
                ? i
                : i + (3 - j) * 0.5 + Math.floor(i / (j + 1)) * (2 - j);
            card(
              195 + (k - 4.5) * step - w / 2,
              h * 0.06 + j * dy,
              w,
              z,
              deck.pop(),
              j < 3,
            );
          }
        let y = h * 0.59;
        text("RUN   0", 85, y - 32, 14, sun);
        text("best   0", 184, y - 32, 13);
        for (let i of [-1, 1]) {
          let x = 195 + i * w * 0.74;
          text(i === -1 ? "STOCK  " + (b ? 14 : 23) : "DISCARD", x, y, 12);
          card(x - w * 0.5, y + 14, w, z, deck.pop(), i === -1);
        }
        top(compact ? 30 : 33);
      } else if (mj) {
        box(0, 0, 390, h, "#353454");
        for (let i = 0; i < 13; i++)
          for (let j = 0; j < 23; j++)
            for (let k = 1; k < 4; k++)
              arc(
                32 * i + (j % 2) * 16,
                j * 32 + 48,
                k * 6,
                pi,
                tau,
                "#d0baff19",
                1,
              );
        let tiles = [
          [
            [3, 0, 0, 0, 1],
            [5, 0, 0, 33, 0],
            [7, 0, 0, 16, 1],
            [1, 2, 0, 3, 0],
            [3, 2, 0, 1, 0],
            [5, 2, 0, 13, 0],
            [7, 2, 0, 4, 0],
            [9, 2, 0, 7, 0],
            [1, 4, 0, 16, 0],
            [3, 4, 0, 22, 0],
            [5, 4, 0, 14, 0],
            [7, 4, 0, 9, 0],
            [9, 4, 0, 2, 0],
            [2, 6, 0, 23, 0],
            [4, 6, 0, 2, 0],
            [6, 6, 0, 26, 0],
            [8, 6, 0, 32, 0],
            [2, 8, 0, 6, 0],
            [4, 8, 0, 17, 0],
            [6, 8, 0, 23, 0],
            [8, 8, 0, 32, 0],
            [1, 10, 0, 3, 0],
            [3, 10, 0, 0, 0],
            [5, 10, 0, 10, 0],
            [7, 10, 0, 10, 0],
            [9, 10, 0, 20, 0],
            [1, 12, 0, 7, 0],
            [3, 12, 0, 11, 0],
            [5, 12, 0, 20, 0],
            [7, 12, 0, 31, 0],
            [9, 12, 0, 15, 0],
            [3, 14, 0, 19, 1],
            [5, 14, 0, 26, 0],
            [7, 14, 0, 22, 1],
            [0, 7, 0, 8, 1],
            [10, 7, 0, 21, 1],
            [2, 2, 1, 21, 1],
            [4, 2, 1, 31, 0],
            [6, 2, 1, 26, 0],
            [8, 2, 1, 22, 1],
            [2, 4, 1, 28, 0],
            [4, 4, 1, 3, 0],
            [6, 4, 1, 1, 0],
            [8, 4, 1, 1, 0],
            [2, 6, 1, 6, 0],
            [4, 6, 1, 26, 0],
            [6, 6, 1, 17, 0],
            [8, 6, 1, 18, 0],
            [2, 8, 1, 9, 0],
            [4, 8, 1, 18, 0],
            [6, 8, 1, 23, 0],
            [8, 8, 1, 13, 0],
            [2, 10, 1, 30, 0],
            [4, 10, 1, 22, 0],
            [6, 10, 1, 30, 0],
            [8, 10, 1, 5, 0],
            [2, 12, 1, 19, 1],
            [4, 12, 1, 5, 0],
            [6, 12, 1, 12, 0],
            [8, 12, 1, 28, 1],
            [3, 5, 2, 11, 1],
            [5, 5, 2, 12, 0],
            [7, 5, 2, 4, 1],
            [3, 7, 2, 23, 0],
            [5, 7, 2, 14, 0],
            [7, 7, 2, 33, 0],
            [3, 9, 2, 8, 1],
            [5, 9, 2, 12, 0],
            [7, 9, 2, 3, 1],
            [4, 7, 3, 1, 0],
            [6, 7, 3, 15, 0],
            [5, 7, 4, 12, 1],
          ],
          [
            [3, 0, 0, 32, 1],
            [5, 0, 0, 16, 0],
            [7, 0, 0, 17, 1],
            [1, 2, 0, 3, 0],
            [3, 2, 0, 26, 0],
            [5, 2, 0, 23, 0],
            [7, 2, 0, 23, 0],
            [9, 2, 0, 18, 0],
            [1, 4, 0, 20, 0],
            [3, 4, 0, 29, 0],
            [5, 4, 0, 29, 0],
            [7, 4, 0, 28, 0],
            [9, 4, 0, 18, 0],
            [2, 6, 0, 25, 0],
            [4, 6, 0, 14, 0],
            [6, 6, 0, 14, 0],
            [8, 6, 0, 28, 0],
            [2, 8, 0, 14, 0],
            [4, 8, 0, 3, 0],
            [6, 8, 0, 19, 0],
            [8, 8, 0, 2, 0],
            [1, 10, 0, 25, 0],
            [3, 10, 0, 29, 0],
            [5, 10, 0, 19, 0],
            [7, 10, 0, 18, 0],
            [9, 10, 0, 11, 0],
            [1, 12, 0, 26, 0],
            [3, 12, 0, 15, 0],
            [5, 12, 0, 19, 0],
            [7, 12, 0, 19, 0],
            [9, 12, 0, 26, 0],
            [3, 14, 0, 33, 1],
            [5, 14, 0, 25, 0],
            [7, 14, 0, 10, 1],
            [0, 7, 0, 31, 1],
            [10, 7, 0, 21, 1],
            [2, 2, 1, 16, 0],
            [4, 2, 1, 23, 0],
            [6, 2, 1, 14, 0],
            [8, 2, 1, 26, 0],
            [2, 4, 1, 31, 0],
            [4, 4, 1, 3, 0],
            [6, 4, 1, 2, 0],
            [8, 4, 1, 16, 0],
            [2, 6, 1, 20, 0],
            [4, 6, 1, 11, 0],
            [6, 6, 1, 2, 0],
            [8, 6, 1, 29, 0],
            [2, 8, 1, 28, 0],
            [4, 8, 1, 15, 0],
            [6, 8, 1, 11, 0],
            [8, 8, 1, 9, 0],
            [2, 10, 1, 10, 0],
            [4, 10, 1, 15, 0],
            [6, 10, 1, 9, 0],
            [8, 10, 1, 33, 0],
            [2, 12, 1, 28, 0],
            [4, 12, 1, 10, 0],
            [6, 12, 1, 18, 0],
            [8, 12, 1, 17, 0],
            [3, 2, 2, 15, 1],
            [5, 2, 2, 2, 0],
            [7, 2, 2, 23, 1],
            [3, 4, 2, 16, 0],
            [5, 4, 2, 32, 0],
            [7, 4, 2, 31, 0],
            [3, 6, 2, 17, 0],
            [5, 6, 2, 10, 0],
            [7, 6, 2, 31, 0],
            [3, 8, 2, 9, 0],
            [5, 8, 2, 33, 0],
            [7, 8, 2, 20, 0],
            [3, 10, 2, 20, 0],
            [5, 10, 2, 3, 0],
            [7, 10, 2, 25, 0],
            [3, 12, 2, 9, 1],
            [5, 12, 2, 32, 0],
            [7, 12, 2, 6, 1],
            [4, 5, 3, 33, 0],
            [6, 5, 3, 32, 0],
            [4, 7, 3, 6, 0],
            [6, 7, 3, 17, 0],
            [4, 9, 3, 6, 0],
            [6, 9, 3, 11, 0],
            [5, 5, 4, 21, 1],
            [5, 7, 4, 21, 0],
            [5, 9, 4, 6, 1],
            [5, 7, 5, 21, 1],
          ],
        ];
        let w = compact ? 48 : 61,
          z = w * 1.14,
          topY = (h - z * 8 - 44) / 2;
        for (let [i, j, l, n, open] of tiles[+b].sort(
          (a, b) => a[2] - b[2] || a[1] - b[1],
        )) {
          let x = 195 + (i / 2 - 3) * w - l * 2,
            y = topY + (j * z) / 2 - l * 4,
            X = x + w * 0.5,
            Y = y + z * 0.5;
          box(x, y + 5, w, z, "#128980", 5, ink, 2);
          box(x, y, w, z, open ? "#fffbe9" : "#aca7a2", 5, ink, 1.5);
          box(
            x + 3,
            y + 3,
            w - 6,
            z - 6,
            null,
            4,
            open ? "#e6c887" : "#868288",
          );
          let f = "#962232",
            p = "#144943",
            q = ["#2c4481", p, f];
          if (n < 18) {
            let m = (n % 9) + 1,
              r = m > 6 ? 3 : m > 1 ? 2 : 1;
            loop(m, (k) => {
              let a =
                  X +
                  ((k % r) - (Math.min(r, m - Math.floor(k / r) * r) - 1) / 2) *
                    w *
                    0.22,
                b =
                  Y +
                  (Math.floor(k / r) - (Math.ceil(m / r) - 1) / 2) * z * 0.24;
              if (n < 9) {
                oval(a, b, m === 1 ? w * 0.22 : w * 0.09, q[k % 3]);
                oval(a, b, m === 1 ? 7 : 2, paper);
                if (m === 1) oval(a, b, 4, f);
              } else {
                box(a - 3, b - 6, 6, 13, k === 0 ? f : p, 3);
                line([a - 3, b, a + 3, b], white, 1);
              }
            });
          } else if (n === 33)
            box(
              X - w * 0.29,
              Y - z * 0.32,
              w * 0.58,
              z * 0.64,
              null,
              3,
              night,
              3,
            );
          else {
            let sym =
              n < 27 ? "一二三四五六七八九"[n - 18] : "東南西北中發"[n - 27];
            text(
              sym,
              X,
              Y - (n < 27 ? z * 0.23 : 0),
              w * (n < 27 ? 0.5 : 0.64),
              n === 31 ? f : n === 32 ? p : ink,
              "center",
              700,
              "Noto Serif CJK SC",
            );
            if (n < 27)
              text(
                "萬",
                X,
                Y + z * 0.2,
                w * 0.47,
                f,
                "center",
                700,
                "Noto Serif CJK SC",
              );
          }
        }
        top(compact ? 30 : 33);
        bottom(compact ? 73 : 112);
      } else {
        box(0, 0, 390, h, "#521c39");
        loop(40, (i) => line([0, i * 21, 390, i * 21], "#ffccbc09", 1));
        let w = compact ? 65 : 77,
          z = compact ? 72 : 84,
          X = 195 - 2.5 * w,
          n = b ? 17 : 9;
        for (let i = 0; i < 5; i++)
          for (let j = 0; j < 5; j++) {
            let x = X + w * i,
              y = 38 + j * z;
            box(x, y, w - 2, z - 2, "#320f2999", 5, "#ffce9990");
            if (5 * i + j < n + 5) {
              card(x, y, w - 2, z - 2, deck.pop());
              if (j !== n % 5) box(x, y, w - 2, z - 2, "#46132a48", 5);
            }
          }
        let y = 38 + 5 * z + 18;
        card(195 - w / 2, y, w, z * 1.18, deck.pop());
        text("DECK  " + (47 - n), 253, y + 24, 13, paper, "left");
        text("Taken  " + n, 18, y + z * 1.33, 12, paper, "left");
        loop(n, (i) => {
          let x = 16 + i * 16;
          box(x, y + z * 1.45, 29, 37, paper, 3, ink);
          text(
            "♠♥♣♦"[i % 4],
            x + 7,
            y + z * 1.45 + 12,
            13,
            i % 2 ? "#bf2d43" : ink,
          );
        });
        badge(65, 18, "POINTS  " + (b ? 24 : 4), gold);
        badge(195, 18, "TURN  " + n + "/20", white);
        badge(325, 18, "HANDS  " + (b ? 2 : 0) + "/5", gold);
      }
    }
    if (g === "whack") {
      let n = b ? 5 : 3,
        m = b ? 6 : 4,
        z = (h - 107) / m,
        w = 374 / n;
      box(0, 0, 390, h, lin(0, h, "#0f3545", "#1d7c66", "#50aa6d"));
      loop(37, (i) => {
        let x = rnd() * 390,
          y = rnd() * h;
        line([x - 4, y - 4, x, y, x + 2, y - 6], "#c7ed765e", 2);
      });
      for (let i = 0; i < n * m; i++) {
        let x = 8 + ((i % n) + 0.5) * w,
          y = 96 + (Math.floor(i / n) + 0.65) * z;
        loc(x, y, 0, () => {
          c.scale(w / 126, w / 126);
          oval(0, 6, 58, "#124839", null, 0, 31);
          oval(0, 0, 58, "#e4a14f", "#542c2e", 3, 32);
          oval(0, 0, 53, "#321d2a", null, 0, 26);
          if (
            (b ? [3, 5, 11, 13, 17, 22, 24, 25, 28] : [2, 4, 9, 11]).includes(i)
          ) {
            let f = i % 3 === 0 ? "#f04850" : "#ffcb40",
              y = i % 4 === 0 ? 7 : 0;
            clip(-52, -90, 104, 115, 20, () => {
              box(-39, y - 55, 78, 92, "#ac6441", 33, ink, 3);
              oval(0, y + 3, 29, "#ffd690", null, 0, 22);
              for (let d of [-1, 1]) {
                hand(d * 15, y - 18, 6, ink);
                oval(d * 15 - 1, y - 20, 2, white);
                oval(d * 23, y - 8, 6, "#ff9879", null, 0, 3);
                hand(d * 40, 12, 10, "#bc7748");
              }
              box(-8, y + 1, 16, 13, white, 3, ink);
              line([0, y + 2, 0, y + 12], ink, 2);
              oval(0, y - 4, 10, ink, null, 0, 6);
              c.beginPath();
              c.arc(0, y - 33, 36, pi, tau);
              fill(f, ink, 2);
              box(-44, y - 37, 88, 9, f, 5, ink, 2);
              box(-5, y - 69, 10, 33, "#24142848", 5);
              oval(-19, y - 53, 7, "#ffffff91", null, 0, 4);
            });
          }
        });
      }
      top(85);
    }
    if (g === "tendrop") {
      box(0, 0, 390, h, "#202746");
      loop(4, (i) => {
        box(98 * i, 0, 95, h, i % 2 ? "#242f51" : "#29365b");
        loop(8, (j) => box(i * 98 + 44, 97 * j, 7, 2, "#fff2"));
      });
      let pieces = b
        ? [
            [0, 113, "1"],
            [1, 152, "9"],
            [2, 92, "6"],
            [3, 125, "7"],
            [2, 235, "3"],
            [2, 364, "÷3"],
            [3, 412, "÷3"],
            [0, 486, "×2"],
          ]
        : [
            [0, 121, "4"],
            [1, 284, "×2"],
            [2, 235, "×2"],
            [3, 179, "×2"],
            [0, 473, "×2"],
            [2, 82, "1"],
          ];
      for (let [i, y, p] of pieces) {
        let x = i * 98 + 6,
          f = p.length === 1;
        bevel(
          x,
          y - 33,
          83,
          65,
          f ? "#fff0c8" : p[0] === "÷" ? "#ab73f4" : "#4287ee",
          white,
          ink,
          10,
        );
        text(p, x + 41, y, 40, f ? night : white);
      }
      box(0, h - 22, 390, 5, sun);
      box(0, h - 16, 390, 16, ink);
      top(60);
    }
    if (g === "clayshoot") {
      box(0, 0, 390, h, lin(0, h * 0.72, "#3481ce", "#c3ebfe"));
      let y = h * 0.74;
      cloud(73, 130, 1.7, "#ffffff9a");
      cloud(333, h * 0.48, 1.3, "#ffffff91");
      mountain(y - 30, "#609097");
      mountain(y - 14, "#476d66");
      box(0, y + 6, 390, h, "#74914c");
      loop(24, (i) => oval(i * 18, y + 1, 9 + rnd() * 13, "#365f47"));
      for (let [x, Y] of b
        ? [
            [312, 0.1],
            [279, 0.22],
            [172, 0.37],
            [46, 0.5],
          ]
        : [
            [89, 0.45],
            [250, 0.245],
          ]) {
        let z = Y * h + 35;
        oval(x, z, 27, null, "#fffb", 1);
        loc(x, z, -0.17, () => {
          oval(0, 1, 15, "#8b3b28", null, 0, 8);
          oval(0, -1, 14, "#ff7335", white, 1.2, 7);
          oval(0, -3, 8, "#ffae57", null, 0, 3);
        });
      }
      top(29);
      text(b ? "Clays 0/36" : "Clays 0/25", 195, 54, 25);
      bottom(h * 0.208);
    }
    if (g === "minesweeper") {
      let w = Math.min(38, (h - 117) / 16),
        X = 195 - w * 5,
        Y = 45,
        M = new Set();
      let [hazards, revealed, flags, opening] = [
        [
          [
            10, 14, 35, 51, 60, 67, 85, 95, 99, 100, 101, 107, 112, 113, 136,
            142,
          ],
          [
            93, 104, 103, 102, 94, 92, 84, 83, 82, 91, 81, 90, 80, 71, 70, 72,
            73, 74, 64, 75, 65, 76, 66, 56, 55, 54, 63, 62, 53, 52, 44, 43, 42,
            34, 33, 32, 41, 31, 40, 30, 21, 20, 22, 23, 13, 12, 11, 3, 2, 1, 24,
            45, 46, 61, 36, 37, 48, 59, 69, 79, 89, 88, 78, 68, 58, 49, 39, 38,
            47, 57, 29, 28, 27, 26, 18, 19, 9, 8, 17, 16, 25, 15, 7, 6, 5, 77,
            86, 87, 98, 97, 96, 105,
          ],
          [10, 14, 35, 51, 67, 85, 95, 101],
          54,
        ],
        [
          [
            3, 9, 12, 14, 20, 28, 30, 35, 36, 41, 42, 43, 48, 53, 57, 58, 63,
            67, 76, 77, 81, 83, 84, 102, 106, 108, 120, 121, 122, 126, 127, 135,
            136, 142, 146, 151, 153, 155, 156, 159,
          ],
          [
            55, 66, 65, 64, 56, 54, 46, 45, 44, 73, 74, 75, 47, 33, 86, 85, 87,
            95, 96, 97, 78,
          ],
          [57, 63, 76, 77, 84],
          9,
        ],
      ][+b];
      M = new Set(hazards);
      let count = -opening;
      for (let j = 0; j < 16; j++)
        for (let i = 0; i < 10; i++) {
          let x = X + w * i,
            y = Y + w * j,
            k = i + 10 * j,
            n = 0;
          for (let dx = -1; dx <= 1; dx++)
            for (let dy = -1; dy <= 1; dy++)
              if (i + dx >= 0 && i + dx < 10 && M.has(k + dx + 10 * dy)) n++;
          if (revealed.includes(k)) {
            box(x, y, w - 1, w - 1, "#223752", 4);
            count++;
            if (n)
              text(
                n,
                x + w / 2,
                y + w / 2,
                w * 0.6,
                [
                  white,
                  blue,
                  mint,
                  "#ff8979",
                  "#dfa6ff",
                  sun,
                  paper,
                  rose,
                  white,
                ][n],
              );
          } else {
            bevel(x + 1, y, w - 3, w - 4, "#a4d5dc", "#e6ffff", "#50839c", 5);
            if (flags.includes(k)) {
              line(
                [x + w * 0.36, y + w * 0.72, x + w * 0.36, y + w * 0.19],
                ink,
                2,
              );
              poly(
                [
                  x + w * 0.36,
                  y + w * 0.17,
                  x + w * 0.8,
                  y + w * 0.34,
                  x + w * 0.36,
                  y + w * 0.5,
                ],
                red,
                ink,
                1.3,
              );
            }
          }
        }
      badge(65, 22, "Safe " + count + "/" + (160 - M.size - opening));
      badge(175, 22, "⚑ " + (M.size - flags.length) + " left");
      badge(260, 22, "0 hits");
      badge(335, 22, b ? "Expert" : "Normal", mint);
      bottom(h < 700 ? 69 : 74);
    }
    if (g === "minigolf") {
      let k = W === 375 ? 0.775 : 1;
      box(0, 0, 390, h, "#25473f");
      for (let i = 0; i < 34; i++) line([0, 21 * i, 390, 21 * i], "#1f3c35", 2);
      loc(195, 0, 0, () => {
        c.scale(k, k);
        c.translate(-195, 0);
        let y = W === 375 ? 52 : 33;
        c.translate(0, y - 33);
        let p = [
          56, 33, 334, 33, 376, 76, 376, 641, 337, 684, 55, 684, 14, 641, 14,
          76,
        ];
        poly(p, "#3f9157", ink, 15);
        poly(p, null, "#e8ce94", 9);
        c.save();
        poly(p, "#53ad63");
        c.clip();
        loop(15, (i) => box(0, 33 + i * 46, 390, 23, "#449d55"));
        function sand(x, y, r) {
          oval(x, y + 4, r, "#28714b");
          oval(x, y, r, "#f6d89b", "#deb674", 3, r * 1.1);
          loop(6, (i) =>
            oval(
              x + rnd() * r - r * 0.5,
              y + rnd() * r - r * 0.5,
              1.5,
              "#c89454",
            ),
          );
        }
        if (!b) {
          let P = [];
          for (let x = 0; x < 430; x += 7)
            P.push(x, 299 + Math.sin(x / 28) * 6);
          poly(
            [
              ...P,
              ...P.reduce(
                (A, _, i) => (i % 2 ? A : [P[i], P[i + 1] + 119, ...A]),
                [],
              ),
            ],
            "#2e92bb",
            "#ffe098",
            5,
          );
          loop(17, (i) =>
            box(rnd() * 390, 319 + rnd() * 79, 13, 2, "#81d6dc", 1),
          );
          for (let i = 0; i < 12; i++)
            bevel(
              173,
              283 + 13 * i,
              44,
              12,
              "#bf713a",
              "#ffcb84",
              "#6d3b30",
              1,
            );
          oval(195, 543, 44, "#31794177", null, 0, 37);
        } else {
          for (let [x, y] of [
            [74, 228],
            [307, 228],
            [124, 552],
          ]) {
            sand(x, y, 19);
            sand(x + 7, y + 17, 13);
          }
          for (let [x, y] of [
            [61, 470],
            [319, 316],
          ])
            oval(x, y, 17, ink, "#ddbe87", 5);
        }
        let Y = b ? 385 : 218;
        box(0, Y - 10, 390, 20, "#735348");
        loop(38, (i) => box(i * 11, Y - 5, 9, 10, "#cfaa74", 2));
        for (let x of b ? [143, 239] : [146, 244]) {
          oval(x + 6, Y + 15, 22, "#152d3180");
          disc(x, Y, 20, "#cc963c", "#35609a");
          arc(x, Y, 17, 3.1, 5.2, white, 2);
        }
        let X = b ? 69 : 314;
        bevel(X - 33, Y - 30, 66, 56, "#997059", "#ffde8e", "#4b372e");
        function flag(x, y) {
          oval(x, y, 8, ink, paper, 2);
          line([x, y, x, y - 31], white, 2);
          poly([x, y - 32, x + 21, y - 26, x, y - 19], "#f04848");
        }
        flag(b ? 166 : 127, b ? 181 : 146);
        flag(X, Y);
        let x = b ? 103 : 283;
        oval(x, 648, 26, "#18402d66", null, 1, 9);
        line([x - 25, 655, x, 643], paper, 4);
        oval(x - 27, 655, 9, night, white);
        ball(x, 642, 8, white);
        c.restore();
      });
      top(34);
      bottom(71);
    }
    if (g === "pool") {
      let k = W === 375 ? 0.79 : 1;
      box(0, 0, 390, h, "#171a26");
      loc(195, W === 375 ? 38 : 49, 0, () => {
        c.scale(k, k);
        c.translate(-195, 0);
        box(8, -17, 374, 646, "#060d1c", 23);
        box(13, -21, 364, 646, "#904731", 21, "#ecb16d", 3);
        box(24, -10, 342, 625, "#0c5459", 14, ink, 3);
        box(
          35,
          0,
          320,
          606,
          lin(0, 606, "#298884", "#11626a"),
          10,
          "#63b499",
          2,
        );
        line([36, 480, 354, 480], "#ffffff45");
        for (let d of [27, 363]) {
          for (let y of [0, 303, 606]) {
            oval(d, y, 19, "#050a12", "#db965b", 3);
            arc(d, y, 14, 3.5, 5.8, "#363947", 2);
          }
          loop(8, (i) => {
            if (i % 4 !== 0) star(d === 27 ? 19 : 371, 76 * i, 4, paper, 4);
          });
        }
        let balls = [
          [119, 49],
          [163, 65],
          [312, 110],
          [204, 151],
          [189, 235],
          [112, 350],
          [167, 348],
          [305, 322],
          [261, 457],
          [242, 505],
          [235, 48],
          [272, 71],
          [303, 128],
        ];
        let col = [
          sun,
          "#ab2339",
          "#854ab9",
          "#ed7225",
          "#b92f39",
          "#324ac4",
          "#25a669",
          "#1c1b2a",
          "#e03135",
          white,
          "#36a04c",
          sun,
          red,
        ];
        balls.forEach(([x, y], i) => {
          ball(x, y, 9, col[i]);
          if (i >= 10 || i === 4) line([x - 7, y, x + 7, y], paper, 5);
          if (i !== 9) {
            oval(x, y, 4, white);
            text([1, 7, 4, 5, 15, 2, 6, 8, 3, 0, 14, 9, 11][i], x, y, 5, ink);
          }
        });
        line([118, 618, 230, 519], ink, 9);
        line([118, 618, 230, 519], "#ebb76e", 6);
        line([167, 575, 230, 519], paper, 4);
        dotline([247, 496, 261, 467, 280, 439]);
        ripple(255, 475, 8, white);
      });
      clip(W === 375 ? 59 : 18, 3, W === 375 ? 142 : 184, 25, 10, () =>
        top(30),
      );
      bottom(W === 375 ? 104 : 111);
    }
    if (g === "curling") {
      top(h);
      let y = W === 375 ? 175 : 175;
      box(0, 0, 390, y, "#182441");
      for (let i = 0; i < 7; i++)
        for (let j = 0; j < 25; j++) {
          let x = 16 * j + (i % 2) * 8,
            Y = 10 + i * 21;
          box(
            x - 7,
            Y,
            14,
            14,
            ["#973f53", "#336193", "#f09664", "#6099b5", "#525575"][
              Math.floor(rnd() * 5)
            ],
            6,
          );
          oval(x, Y - 3, 5, "#d3a98f");
          box(x - 6, Y - 8, 12, 5, night, 3);
        }
      box(0, y - 23, 390, 22, white);
      for (let x = 0; x < 390; x += 96) {
        line(
          [x, y - 6, x + 13, y - 19, x + 26, y - 6, x + 39, y - 19],
          blue,
          4,
        );
        text("JOULZ", x + 65, y - 11, 12, night);
      }
      clip(8, 8, 144, 40, 17, () => top(50));
      native(0, y, 239, 151);
    }
    if (g === "racing") {
      top(h);
      let Y = h * 0.19;
      box(0, 0, 390, Y + 38, lin(0, Y + 38, "#26345c", "#dd7471", "#ffcd84"));
      oval(268, Y, 39, "#ffe3a4");
      clip(0, 0, 390, Y + 40, 0, () => {
        mountain(Y - 39, "#896475");
        mountain(Y - 21, "#483758");
        loop(54, (i) => {
          let x = i * 8,
            z = Y + 26;
          poly([x - 9, z, x, z - 11 - rnd() * 37, x + 9, z], ink);
        });
      });
      clip(10, 8, 107, 36, 15, () => top(46));
      clip(270, 8, 109, 37, 15, () => top(46));
      let y = H === 844 ? 532 : 439;
      loc(195, y, 0, () => {
        oval(0, 14, 61, "#1b122881", null, 0, 17);
        for (let d of [-1, 1]) {
          box(d * 44 - 12, -19, 24, 39, ink, 5);
          box(d * 44 - 9, -17, 4, 35, "#394150", 2);
        }
        poly(
          [
            -46, 8, -40, -23, -19, -31, -12, -48, 12, -48, 19, -31, 40, -23, 46,
            8,
          ],
          "#ae182c",
          ink,
          2,
        );
        box(-8, -48, 16, 52, sun);
        hand(0, -43, 11, night);
        box(-9, -46, 18, 5, blue, 2);
        box(-56, -20, 112, 12, "#ed363b", 2, ink, 2);
        box(-53, -19, 106, 2, "#ff9693");
        for (let d of [-1, 1]) {
          box(d * 31 - 9, -4, 18, 6, "#ff694f", 2);
          box(d * 31 - 6, -3, 12, 2, white);
        }
        box(-14, 2, 28, 11, ink, 3);
        box(-5, 4, 10, 6, red);
      });
    }
  });
  c.restore();
  // Use the unaltered integrated header for this exact size and deal.
  c.drawImage(base, 0, 0, W, 52, 0, 0, W, 52);
}
