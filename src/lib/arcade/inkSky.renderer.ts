// Round 4 gallery painters, fitted to the live obstacle rectangles and pot mouth.
type Point = [number, number];
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
function randomSource() {
  let seed = 77;
  return () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
}
export function skyBackdrop(
  g: CanvasRenderingContext2D,
  W: number,
  H: number,
  sunset: number,
  bottom = H,
) {
  const sky = g.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, sunset > 0.5 ? "#2a2f6e" : "#3d7fd6");
  sky.addColorStop(0.45, sunset > 0.5 ? "#c4607a" : "#7cb8f0");
  sky.addColorStop(0.78, sunset > 0.5 ? "#f2a25e" : "#cfe6fb");
  sky.addColorStop(1, sunset > 0.5 ? "#f7c98a" : "#f3e8d6");
  g.fillStyle = sky;
  g.fillRect(0, 0, W, H);
  const sx = W * 0.82,
    sy = H * (sunset > 0.5 ? 0.52 : 0.2),
    sun = g.createRadialGradient(sx, sy, 0, sx, sy, W * 0.6);
  sun.addColorStop(0, "rgba(255,248,220,0.95)");
  sun.addColorStop(0.08, "rgba(255,236,180,0.8)");
  sun.addColorStop(0.3, "rgba(255,214,150,0.25)");
  sun.addColorStop(1, "rgba(255,214,150,0)");
  g.fillStyle = sun;
  g.fillRect(0, 0, W, H);
  /* far cloud bank, then the sea of clouds the island floats on, down to the bottom edge */
  /* soft, shaded puffs: lit from the sun's side, a cooler underside, feathered edges */
  const puff = (x: number, y: number, r: number, col: string) => {
    const m = col.match(/[\d.]+/g) || [255, 255, 255, 1],
      a = col.startsWith("#") ? 1 : +(m[3] ?? 1);
    const rgb = col.startsWith("#")
      ? [
          parseInt(col.slice(1, 3), 16),
          parseInt(col.slice(3, 5), 16),
          parseInt(col.slice(5, 7), 16),
        ]
      : m.slice(0, 3).map(Number);
    const gr = g.createRadialGradient(x - r * 0.25, y - r * 0.35, r * 0.1, x, y, r);
    gr.addColorStop(0, `rgba(255,255,255,${a})`);
    gr.addColorStop(0.55, `rgba(${rgb.join(",")},${a * 0.95})`);
    gr.addColorStop(0.85, `rgba(${rgb.map((v) => Math.round(v * 0.86)).join(",")},${a * 0.6})`);
    gr.addColorStop(1, `rgba(${rgb.join(",")},0)`);
    g.fillStyle = gr;
    g.beginPath();
    g.arc(x, y, r, 0, 7);
    g.fill();
  };
  const rr = randomSource();
  for (let i = 0; i < 26; i++)
    puff(
      rr() * W,
      H * 0.62 + rr() * 30,
      18 + rr() * 26,
      sunset > 0.5 ? "rgba(255,200,170,0.35)" : "rgba(255,255,255,0.45)",
    );
  g.fillStyle = sunset > 0.5 ? "rgba(246,206,172,0.9)" : "rgba(250,250,255,0.9)";
  g.fillRect(0, H * 0.86, W, H * 0.14);
  for (let band = 0; band < 3; band++) {
    const y0 = H * (0.78 + band * 0.08);
    for (let i = 0; i < 11; i++)
      puff(
        (i / 10) * W + (rr() - 0.5) * 40,
        y0 + rr() * 20,
        44 + rr() * 30 + band * 10,
        band === 2
          ? sunset > 0.5
            ? "#f6d2b0"
            : "#ffffff"
          : sunset > 0.5
            ? `rgba(250,${200 + band * 15},${180 + band * 15},0.85)`
            : `rgba(255,255,255,${0.7 + band * 0.12})`,
      );
  }
  // Overlapping puffs continue under the dock, through the safe inset.
  if (bottom > H) {
    g.fillStyle = sunset > 0.5 ? "#f9d6bc" : "#ebf1fa";
    g.fillRect(0, H, W, bottom - H);
    for (let y = H; y < bottom + 46; y += 43) {
      for (let x = -20; x < W + 62; x += 58) {
        puff(x + rr() * 23, y + rr() * 24, 53 + rr() * 26, sunset > 0.5 ? "#f8d5b6" : "#ffffff");
      }
    }
  }
}
export function island(g: CanvasRenderingContext2D, ix: number, iy: number, iw: number) {
  const rr = randomSource();
  const depth = Math.min(80, 730 - iy);
  const rock = g.createLinearGradient(0, iy, 0, iy + 70);
  rock.addColorStop(0, "#7a5a3c");
  rock.addColorStop(1, "#3a2818");
  g.fillStyle = rock;
  g.beginPath();
  g.moveTo(ix - iw / 2, iy);
  g.quadraticCurveTo(ix - iw * 0.2, iy + depth * 0.925, ix + iw * 0.05, iy + depth);
  g.quadraticCurveTo(ix + iw * 0.3, iy + depth * 0.75, ix + iw / 2, iy);
  g.fill();
  const grass = g.createLinearGradient(0, iy - 12, 0, iy + 10);
  grass.addColorStop(0, "#7ad65a");
  grass.addColorStop(1, "#2f8a3a");
  g.fillStyle = grass;
  g.beginPath();
  g.ellipse(ix, iy, iw / 2, 13, 0, 0, 7);
  g.fill();
  for (let i = 0; i < 40; i++) {
    g.strokeStyle = `rgba(30,110,40,${0.4 + rr() * 0.4})`;
    g.lineWidth = 1.4;
    const x = ix - iw / 2 + 8 + rr() * (iw - 16);
    g.beginPath();
    g.moveTo(x, iy - 4);
    g.lineTo(x + (rr() - 0.5) * 4, iy - 10 - rr() * 6);
    g.stroke();
  }
}
export function sideBird(ctx: CanvasRenderingContext2D, frame: number) {
  const EDGE = "#26313F",
    BEAK = "#F5B82E";
  const f = [0, 0.5, 1, 0.5][frame] ?? 0;
  ctx.save();
  ctx.translate(17, 13);
  ctx.lineJoin = "round";
  ctx.lineCap = "round";
  const lw = 1.35;
  /* the wing: shoulder P, tip T swinging from high behind (f 0) to low (f 1); trailing edge in three feather tips */
  const wing = (P: Point, T: Point, R: Point, sc = 1.6) => {
    ctx.beginPath();
    ctx.moveTo(P[0], P[1]);
    {
      const dx = T[0] - P[0],
        dy = T[1] - P[1],
        dl = Math.hypot(dx, dy) || 1;
      let nx = -dy / dl,
        ny = dx / dl;
      if (nx < 0) {
        nx = -nx;
        ny = -ny;
      }
      ctx.quadraticCurveTo((P[0] + T[0]) / 2 + nx * 2, (P[1] + T[1]) / 2 + ny * 2, T[0], T[1]);
    }
    const n = 3;
    for (let i = 1; i <= n; i++) {
      const u0 = (i - 1) / n,
        u1 = i / n;
      const x0 = lerp(T[0], R[0], u0),
        y0 = lerp(T[1], R[1], u0),
        x1 = lerp(T[0], R[0], u1),
        y1 = lerp(T[1], R[1], u1);
      const nx = -(y1 - y0),
        ny = x1 - x0,
        nl = Math.hypot(nx, ny) || 1;
      ctx.quadraticCurveTo((x0 + x1) / 2 + (nx / nl) * sc, (y0 + y1) / 2 + (ny / nl) * sc, x1, y1);
    }
    ctx.closePath();
  };
  const up = 1 - f;
  const T: Point = [lerp(-2.5, -6.5, up), lerp(7.5, -12.5, up)]; // the wing spans y -13 to 7: round 3's 20 units          // wingtip
  const R: Point = [lerp(-8.5, -6.5, up), lerp(1, -0.4, up)];
  const sc = 0.4 + 1.2 * clamp(up * 1.6, 0, 1); // feather tips flatten as the wing comes down                       // where the trailing edge meets the back
  /* the far wing, a pale hint behind the body */
  if (f < 0.5) {
    ctx.globalAlpha = clamp((0.5 - f) * 4, 0, 1);
    ctx.fillStyle = "#dde3ec";
    ctx.strokeStyle = EDGE;
    ctx.lineWidth = lw * 0.8;
    wing([3.5, -2.6], [T[0] + 3, lerp(T[1], -2.6, 0.18)], [-3.5, -1.8]);
    ctx.fill();
    ctx.stroke();
    ctx.globalAlpha = 1;
  }
  /* tail: a short forked wedge */
  ctx.fillStyle = "#ffffff";
  ctx.strokeStyle = EDGE;
  ctx.lineWidth = lw;
  ctx.beginPath();
  ctx.moveTo(-9.5, -1.6);
  ctx.lineTo(-17, -4.2);
  ctx.lineTo(-14.6, 0.4);
  ctx.lineTo(-17, 4.2);
  ctx.lineTo(-9.5, 2.2);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  /* body: a white teardrop, then the head */
  ctx.beginPath();
  ctx.moveTo(-11, 0.2);
  ctx.quadraticCurveTo(-7, -4.4, 1, -4);
  ctx.quadraticCurveTo(6.5, -3.6, 7.5, 0);
  ctx.quadraticCurveTo(6, 4.4, -1, 4.2);
  ctx.quadraticCurveTo(-8, 3.8, -11, 0.2);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(7.4, -2.4, 3.9, 0, 7);
  ctx.fill();
  ctx.stroke();
  /* today's soft grey under the belly, so the white reads on pale sky and cloud */
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(-11, 0.2);
  ctx.quadraticCurveTo(-7, -4.4, 1, -4);
  ctx.quadraticCurveTo(6.5, -3.6, 7.5, 0);
  ctx.quadraticCurveTo(6, 4.4, -1, 4.2);
  ctx.quadraticCurveTo(-8, 3.8, -11, 0.2);
  ctx.clip();
  ctx.fillStyle = "rgba(38,49,63,0.16)";
  ctx.beginPath();
  ctx.ellipse(-1, 4.4, 9, 2.8, 0, 0, 7);
  ctx.fill();
  ctx.restore();
  /* beak (today's yellow), pointing the way it flies; the eye */
  ctx.fillStyle = BEAK;
  ctx.strokeStyle = EDGE;
  ctx.lineWidth = lw * 0.75;
  ctx.beginPath();
  ctx.moveTo(10.6, -3.6);
  ctx.lineTo(14.6, -2);
  ctx.lineTo(10.6, -0.6);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = "#1C2430";
  ctx.beginPath();
  ctx.arc(8.6, -3.3, 1.05, 0, 7);
  ctx.fill();
  ctx.fillStyle = "#fff";
  ctx.beginPath();
  ctx.arc(8.95, -3.65, 0.38, 0, 7);
  ctx.fill();
  /* the near wing over the body: white, a soft grey near its root, feather lines on the down-beat side */
  ctx.fillStyle = "#ffffff";
  ctx.strokeStyle = EDGE;
  ctx.lineWidth = lw;
  wing([2.2, -1.8], T, R, sc);
  ctx.fill();
  ctx.save();
  ctx.clip();
  ctx.fillStyle = "rgba(38,49,63,0.12)";
  ctx.beginPath();
  ctx.ellipse(-1, lerp(-1, 1.5, f), 4, 2.6, 0, 0, 7);
  ctx.fill();
  ctx.restore();
  wing([2.2, -1.8], T, R, sc);
  ctx.stroke();
  ctx.strokeStyle = "rgba(38,49,63,0.45)";
  ctx.lineWidth = 0.6;
  if (f < 0.55)
    for (const u of [0.34, 0.67]) {
      const ex = lerp(T[0], R[0], u),
        ey = lerp(T[1], R[1], u);
      ctx.beginPath();
      ctx.moveTo(lerp(ex, 2.2, 0.15), lerp(ey, -1.8, 0.15));
      ctx.lineTo(lerp(ex, 2.2, 0.55), lerp(ey, -1.8, 0.55));
      ctx.stroke();
    }
  ctx.restore();
}
// Only the decorative belly below the rim varies. Easy retains the full 110-unit mouth.
export function skyPotDepth(w: number) {
  return Math.min(60, w * 0.7);
}
export function skyPot(ctx: CanvasRenderingContext2D, x: number, rim: number, w: number) {
  const h = skyPotDepth(w) * 1.25,
    bw = w * 1.25,
    y = rim + h * 0.58;
  ctx.save();
  /* gold heaped inside */
  const gold = ctx.createRadialGradient(x - w * 0.1, y - h * 0.62, 2, x, y - h * 0.5, w * 0.5);
  gold.addColorStop(0, "#fff2b8");
  gold.addColorStop(0.5, "#f0b93a");
  gold.addColorStop(1, "#9a6a14");
  ctx.fillStyle = gold;
  ctx.beginPath();
  ctx.ellipse(x, y - h * 0.58, w * 0.44, h * 0.26, 0, Math.PI, 0);
  ctx.fill();
  /* cast-iron body */
  const body = ctx.createLinearGradient(x - w / 2, 0, x + w / 2, 0);
  body.addColorStop(0, "#111317");
  body.addColorStop(0.35, "#3a3f48");
  body.addColorStop(1, "#0b0c0f");
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.moveTo(x - w * 0.5, y - h * 0.58);
  ctx.bezierCurveTo(x - bw * 0.66, y - h * 0.15, x - bw * 0.36, y + h * 0.16, x, y + h * 0.16);
  ctx.bezierCurveTo(
    x + bw * 0.36,
    y + h * 0.16,
    x + bw * 0.66,
    y - h * 0.15,
    x + w * 0.5,
    y - h * 0.58,
  );
  ctx.fill();
  /* a lit edge down the belly and three little feet */
  ctx.strokeStyle = "rgba(150,160,180,0.45)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x - w * 0.44, y - h * 0.48);
  ctx.bezierCurveTo(
    x - bw * 0.58,
    y - h * 0.15,
    x - bw * 0.36,
    y + h * 0.08,
    x - bw * 0.12,
    y + h * 0.13,
  );
  ctx.stroke();
  ctx.fillStyle = "#0b0c0f";
  for (const fx of [-0.3, 0, 0.3]) {
    ctx.beginPath();
    ctx.ellipse(x + fx * bw, y + h * 0.17, bw * 0.06, h * 0.05, 0, 0, 7);
    ctx.fill();
  }
  ctx.strokeStyle = "#4a505a";
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.ellipse(x, y - h * 0.58, w * 0.5, h * 0.08, 0, 0, 7);
  ctx.stroke();
  ctx.strokeStyle = "rgba(255,255,255,0.22)";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.ellipse(x, y - h * 0.58 - 1.5, w * 0.5, h * 0.08, 0, Math.PI * 1.05, Math.PI * 1.7);
  ctx.stroke();
  // The coin bounces off four-unit caps at the two ends of the opening.
  for (const side of [-1, 1]) {
    ctx.fillStyle = "#474E59";
    ctx.beginPath();
    ctx.arc(x + (side * w) / 2, rim, 4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

/** The two wings trade places across the body. Both stay in the 52 × 32 flight envelope. */
export function flightBird(c: CanvasRenderingContext2D, frame: number) {
  const beat = [0, 3, 6, 3][frame] ?? 0;
  c.save();
  c.lineWidth = 1.9;
  c.lineJoin = "round";
  c.lineCap = "round";
  c.strokeStyle = "#202941";
  const fill = (paint: string | CanvasGradient) => {
    c.fillStyle = paint;
    c.fill();
    c.stroke();
  };
  c.beginPath();
  c.moveTo(22, 17);
  c.quadraticCurveTo(13, 11, 12 + beat, 1);
  c.quadraticCurveTo(26, 2, 32, 15);
  c.lineTo(22, 17);
  fill("#e2eaf8");
  const body = c.createLinearGradient(0, 7, 0, 24);
  body.addColorStop(0, "white");
  body.addColorStop(0.65, "#fff");
  body.addColorStop(1, "#A3BAD6");
  c.beginPath();
  c.moveTo(16, 14);
  c.lineTo(1, 10);
  c.lineTo(6, 16);
  c.lineTo(1, 22);
  c.lineTo(16, 19);
  c.bezierCurveTo(24, 27, 43, 23, 44, 15);
  c.bezierCurveTo(45, 5, 35, 4, 32, 11);
  c.quadraticCurveTo(23, 10, 16, 14);
  fill(body);
  c.beginPath();
  c.moveTo(44, 12);
  c.lineTo(51, 15);
  c.lineTo(44, 17);
  c.closePath();
  fill("#FFBF25");
  c.fillStyle = "#172036";
  c.beginPath();
  c.arc(39, 11.8, 2.1, 0, 7);
  c.fill();
  c.fillStyle = "#fff";
  c.beginPath();
  c.arc(39.6, 11, 0.7, 0, 7);
  c.fill();
  c.beginPath();
  if (frame === 0 || frame === 3) {
    c.moveTo(31, 16);
    c.quadraticCurveTo(25, 4, 9 + beat, 1);
    c.quadraticCurveTo(7 + beat, 5, 14 + beat, 8);
    c.quadraticCurveTo(9 + beat, 10, 17 + beat, 13);
    c.quadraticCurveTo(16 + beat, 17, 25, 19);
    fill("#fff");
    c.beginPath();
    c.moveTo(23, 22);
    c.quadraticCurveTo(22, 28, 15, 31);
    c.quadraticCurveTo(12, 28, 16, 19);
    fill("#EDF3FF");
  } else {
    c.moveTo(31, 17);
    c.quadraticCurveTo(28, 29, 12 + beat, 31);
    c.quadraticCurveTo(10 + beat, 29, 15 + beat, 26);
    c.quadraticCurveTo(9 + beat, 26, 14 + beat, 22);
    c.quadraticCurveTo(11 + beat, 19, 22, 16);
    fill("#fff");
  }
  c.restore();
}

/** Soft distant clouds. Solid bounce clouds use the game's separate capsule painter. */
export function cloudBank(c: CanvasRenderingContext2D, w: number, h: number, dusk: boolean) {
  for (const [x, y, r] of [
    [0.04, 0.17, 23],
    [0.61, 0.12, 15],
    [0.77, 0.32, 23],
    [0.27, 0.42, 28],
    [0.96, 0.5, 16],
    [0.09, 0.59, 19],
    [0.53, 0.56, 13],
  ] as const) {
    c.save();
    c.translate(x * w, y * h);
    c.globalAlpha = 0.78;
    for (const [u, v, f] of [
      [-1, 0, 0.68],
      [-0.5, -0.42, 0.76],
      [0.87, -0.06, 0.72],
      [0.14, -0.5, 0.98],
      [0.03, 0, 0.85],
    ] as const) {
      const X = u * r,
        Y = v * r,
        R = f * r;
      const g = c.createRadialGradient(X + R * 0.24, Y - R * 0.34, 0, X, Y, R);
      g.addColorStop(0, "white");
      g.addColorStop(0.56, dusk ? "#fff3e8" : "#F1F8FF");
      g.addColorStop(0.9, dusk ? "#d8c4d8" : "#CDDDF5");
      g.addColorStop(1, "rgba(243,248,255,0)");
      c.fillStyle = g;
      c.beginPath();
      c.arc(X, Y, R, 0, 7);
      c.fill();
    }
    c.restore();
  }
}
