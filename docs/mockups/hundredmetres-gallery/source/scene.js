/* Hundred Metres redesign (mockup only, Dec 2026): a floodlit stadium on the broadcast camera, side on, with Captain Joulz
   (the real renderer, HMCaptain from captain.ts) as the runner. Rules, deal and scoring unchanged (sprintRev 1). */
const Q = new URLSearchParams(location.search);
const SIZES = { "375x667": [375, 667], "390x844": [390, 844] };
const SIZE = SIZES[Q.get("size")] ? Q.get("size") : "390x844";
const [W, H] = SIZES[SIZE];
const TOP = 52; // the game frame's header
const PADS = H > 700 ? 150 : 118; // the thumb pads' strip at the bottom of the world
const WB = H - PADS; // the world's bottom edge (the pads sit on the near apron below it)
const PXM = W / 15; // pixels per metre on the broadcast camera
const HURDLES = [13, 21.5, 30, 38.5, 47, 55.5, 64, 72.5, 81, 89.5];
const RUNNER_X = Math.round(W * 0.34);
/* The camera's three-quarter slant: a line across the track (a distance line, a hurdle) runs this far right per pixel up
   the track, so a hurdle's far upright stands right of its near one and its top bar reads as a board across the lane. */
const SLANT = 0.62;

function el(parent, cls, style = {}, text) {
  const e = document.createElement("div");
  if (cls) e.className = cls;
  for (const k in style) e.style[k] = typeof style[k] === "number" ? style[k] + "px" : style[k];
  if (text != null) e.textContent = text;
  parent.appendChild(e);
  return e;
}
function rng(seed) {
  let s = seed >>> 0 || 1;
  return () => ((s = (s * 16807) % 2147483647) / 2147483647);
}
/* Lanes: eight, the far one thinnest; the runner in lane 6 (index 5). Returns each lane's top and height. */
function lanes() {
  const top = TOP + Math.round((WB - TOP) * 0.52);
  const total = WB - 18 - top;
  const w = [];
  for (let i = 0; i < 8; i++) w.push(1 + i * 0.16);
  const sum = w.reduce((a, b) => a + b, 0);
  let y = top;
  return w.map((k) => {
    const h = (total * k) / sum;
    const l = { y, h };
    y += h;
    return l;
  });
}
const LANES = lanes();
const MY = 5; // the runner's lane (lane 6)

/* The whole stadium for a camera centred so the runner (at `pos` metres) sits at RUNNER_X. o: pos, blur (speed streaks),
   flash (photographers' flashes), dimFrom (metres past which the track is dimmed), trail ([from, to, inRhythm] runs on
   the runner's lane), knocked (hurdle indexes knocked), cleared, strip (the next take-off window [from, to] in metres),
   finish (draw the line and tape), tape ("whole" | "broken"), board (draw the video board's frame), lights. */
function stadium(ctx, o) {
  const camX = o.pos - RUNNER_X / PXM; // metres at the left edge
  const R = rng(1234);
  // Sky: deep night to a violet glow where the floodlights wash the haze.
  const sky = ctx.createLinearGradient(0, TOP, 0, LANES[0].y);
  sky.addColorStop(0, "#03040E");
  sky.addColorStop(0.45, "#0B1030");
  sky.addColorStop(1, "#2A1A48");
  ctx.fillStyle = sky;
  ctx.fillRect(0, TOP, W, LANES[0].y - TOP);
  for (let i = 0; i < 40; i++) {
    ctx.fillStyle = `rgba(255,255,255,${0.15 + R() * 0.5})`;
    ctx.fillRect(R() * W, TOP + R() * (WB - TOP) * 0.18, 1, 1);
  }
  // The stands: three tiers rising to a roof, parallax at a third of the track's speed.
  const standTop = TOP + (WB - TOP) * 0.16, standBot = LANES[0].y - (WB - TOP) * 0.07;
  const par = (camX * PXM) / 3;
  ctx.fillStyle = "#0A0C1C";
  ctx.beginPath();
  ctx.moveTo(0, standTop + 10);
  ctx.lineTo(W, standTop - 6);
  ctx.lineTo(W, standBot);
  ctx.lineTo(0, standBot);
  ctx.fill();
  // Roof edge with its lamps.
  ctx.fillStyle = "#151935";
  ctx.beginPath();
  ctx.moveTo(0, standTop + 4);
  ctx.lineTo(W, standTop - 12);
  ctx.lineTo(W, standTop - 4);
  ctx.lineTo(0, standTop + 12);
  ctx.fill();
  // The crowd: seat by seat, warm under the lights, a few phones lit; tiers split by dark walkways.
  const tiers = 3, tierH = (standBot - standTop - 14) / tiers;
  const CR = rng(77);
  const shirts = ["#E8453C", "#F2C75C", "#3D8BFF", "#FFFFFF", "#2ECC71", "#FF7FA8", "#1F2A4D", "#FF8A3D", "#8E80FF", "#C9D2E8"];
  for (let t = 0; t < tiers; t++) {
    const y0 = standTop + 14 + t * tierH;
    const rows = Math.max(3, Math.floor(tierH / 7));
    for (let r = 0; r < rows - 1; r++) {
      const y = y0 + r * (tierH / rows) + 2;
      const sz = 3 + t * 0.9;
      const light = 0.22 + 0.4 * ((t + r / rows) / tiers);
      for (let x = -((par * (1 + t * 0.15)) % (sz + 2)) - 4; x < W + 4; x += sz + 1.5) {
        const k = CR();
        if (k < 0.06) continue; // an empty seat
        ctx.globalAlpha = light * (0.7 + CR() * 0.3);
        ctx.fillStyle = shirts[Math.floor(CR() * shirts.length)];
        const bob = o.cheer && CR() < 0.4 ? -2 : 0;
        ctx.fillRect(x, y + bob + sz * 0.5, sz, sz * 0.9);
        ctx.fillStyle = CR() < 0.5 ? "#E7B48F" : CR() < 0.5 ? "#8A5A3C" : "#C68E6A";
        ctx.fillRect(x + sz * 0.15, y + bob, sz * 0.7, sz * 0.6);
        if (o.cheer && CR() < 0.12) { ctx.fillRect(x + sz * 0.2, y - sz * 0.9, 1.2, sz * 0.9); }
        if (CR() < 0.012) { ctx.globalAlpha = 1; ctx.fillStyle = "#DDF4FF"; ctx.fillRect(x, y - 1, 2, 3); }
      }
    }
    ctx.globalAlpha = 1;
    ctx.fillStyle = "rgba(4,5,14,0.85)";
    ctx.fillRect(0, y0 + tierH - 4, W, 3);
  }
  ctx.globalAlpha = 1;
  const wash = ctx.createLinearGradient(0, standTop, 0, standBot);
  wash.addColorStop(0, "rgba(10,12,30,0.55)");
  wash.addColorStop(1, "rgba(255,200,140,0.10)");
  ctx.fillStyle = wash;
  ctx.fillRect(0, standTop, W, standBot - standTop);
  // Motion streaks over the crowd at speed.
  if (o.blur) {
    ctx.globalAlpha = 0.18;
    for (let i = 0; i < 26; i++) {
      ctx.fillStyle = shirts[i % shirts.length];
      ctx.fillRect(R() * W, standTop + 10 + R() * (standBot - standTop - 20), 30 + R() * 60, 1.5);
    }
    ctx.globalAlpha = 1;
  }
  // Photographers' flashes.
  if (o.flash) {
    for (let i = 0; i < 18; i++) {
      const x = R() * W, y = standTop + 20 + R() * (standBot - standTop - 30), r = 6 + R() * 10;
      const g = ctx.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, "rgba(255,255,255,0.95)");
      g.addColorStop(0.3, "rgba(220,240,255,0.5)");
      g.addColorStop(1, "rgba(220,240,255,0)");
      ctx.fillStyle = g;
      ctx.fillRect(x - r, y - r, r * 2, r * 2);
    }
  }
  // Floodlight towers: two banks of lamps with their bloom, the light falling across the stands and track.
  for (const fx of [W * 0.12, W * 0.86]) {
    const fy = TOP + (WB - TOP) * 0.06;
    ctx.fillStyle = "#1B2040";
    ctx.fillRect(fx - 1.5, fy, 3, standTop - fy + 30);
    const bloom = ctx.createRadialGradient(fx, fy, 0, fx, fy, W * 0.42);
    bloom.addColorStop(0, "rgba(255,250,225,0.85)");
    bloom.addColorStop(0.12, "rgba(255,240,200,0.30)");
    bloom.addColorStop(1, "rgba(255,240,200,0)");
    ctx.fillStyle = bloom;
    ctx.fillRect(fx - W * 0.42, fy - W * 0.42, W * 0.84, W * 0.84);
    // The beam falling to the track.
    const beam = ctx.createLinearGradient(fx, fy, fx, LANES[0].y);
    beam.addColorStop(0, "rgba(255,244,210,0.16)");
    beam.addColorStop(1, "rgba(255,244,210,0)");
    ctx.fillStyle = beam;
    ctx.beginPath();
    ctx.moveTo(fx - 18, fy);
    ctx.lineTo(fx + 18, fy);
    ctx.lineTo(W / 2 + (fx - W / 2) * 0.2 + 120, LANES[0].y);
    ctx.lineTo(W / 2 + (fx - W / 2) * 0.2 - 120, LANES[0].y);
    ctx.fill();
    ctx.fillStyle = "#2a2f52";
    ctx.fillRect(fx - 20, fy - 7, 40, 14);
    for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) {
      ctx.fillStyle = "#FFFBEA";
      ctx.fillRect(fx - 17 + i * 9, fy - 5 + j * 6, 7, 4);
    }
  }
  // Light falling on the track from the towers (one soft pool).
  // The video board high in the stand (its picture is drawn by the frame, in DOM, when o.board).
  if (o.board) {
    const b = boardRect();
    ctx.fillStyle = "#05060C";
    ctx.fillRect(b.x - 4, b.y - 4, b.w + 8, b.h + 8);
    ctx.fillStyle = "#2a2f52";
    ctx.fillRect(b.x - 4, b.y + b.h + 4, 4, standBot - b.y - b.h);
    ctx.fillRect(b.x + b.w, b.y + b.h + 4, 4, standBot - b.y - b.h);
  }
  // LED advertising boards along the track's edge (parallax with the track).
  const adY = standBot, adH = LANES[0].y - standBot - 4;
  ctx.fillStyle = "#05060C";
  ctx.fillRect(0, adY, W, adH + 4);
  const boardW = 7 * PXM;
  for (let bx = -((camX * PXM) % boardW) - boardW; bx < W + boardW; bx += boardW) {
    const k = Math.round((bx + camX * PXM) / boardW);
    const g = ctx.createLinearGradient(0, adY, 0, adY + adH);
    const hue = ["#FF8A3D", "#F2C75C", "#22E4FF"][((k % 3) + 3) % 3];
    g.addColorStop(0, hue);
    g.addColorStop(1, "#7A2E10");
    ctx.fillStyle = k % 2 ? "#111735" : g;
    ctx.fillRect(bx + 1, adY + 1, boardW - 2, adH - 2);
    ctx.fillStyle = k % 2 ? "#F2C75C" : "#05060C";
    ctx.font = `900 ${Math.max(10, Math.round(adH * 0.62))}px Archivo, sans-serif`;
    ctx.textBaseline = "middle";
    ctx.textAlign = "center";
    ctx.fillText(k % 2 ? "100 M" : "JOULZ", bx + boardW / 2, adY + adH / 2 + 1);
    ctx.textAlign = "left";
  }
  // The track: tartan with a grain, lanes divided by white lines, the runner's lane lit.
  const tY = LANES[0].y, tB = WB;
  const tg = ctx.createLinearGradient(0, tY, 0, H);
  tg.addColorStop(0, "#8E3A22");
  tg.addColorStop(0.5, "#B24A2A");
  tg.addColorStop(1, "#7E3019");
  ctx.fillStyle = tg;
  ctx.fillRect(0, tY, W, H - tY);
  const GR = rng(99);
  ctx.globalAlpha = 0.16;
  for (let i = 0; i < 900; i++) {
    ctx.fillStyle = GR() < 0.5 ? "#000" : "#FFD9B0";
    ctx.fillRect(GR() * W, tY + GR() * (H - tY), 1, 1);
  }
  ctx.globalAlpha = 1;
  // The floodlights' pool on the track round the runner.
  const pool = ctx.createRadialGradient(RUNNER_X + 30, LANES[MY].y, 0, RUNNER_X + 30, LANES[MY].y, W * 0.7);
  pool.addColorStop(0, "rgba(255,236,200,0.20)");
  pool.addColorStop(1, "rgba(255,236,200,0)");
  ctx.fillStyle = pool;
  ctx.fillRect(0, tY, W, H - tY);
  const my = LANES[MY];
  ctx.fillStyle = "rgba(255,220,150,0.10)";
  ctx.fillRect(0, my.y, W, my.h);
  ctx.strokeStyle = "rgba(255,255,255,0.75)";
  for (let i = 0; i <= 8; i++) {
    const y = i < 8 ? LANES[i].y : tB - 18 + LANES[7].h * 0 ;
    ctx.lineWidth = 1 + i * 0.12;
    ctx.beginPath();
    ctx.moveTo(0, Math.round(i < 8 ? LANES[i].y : LANES[7].y + LANES[7].h) + 0.5);
    ctx.lineTo(W, Math.round(i < 8 ? LANES[i].y : LANES[7].y + LANES[7].h) + 0.5);
    ctx.stroke();
  }
  // Lane numbers at the start.
  // Distance lines every 10 m across all lanes, numbered on the near apron.
  // Screen x of distance m on the track's top line; a point lower down the track sits SLANT px left per px down. The
  // camera is set so the runner's feet (on his lane) are at RUNNER_X.
  const footOff = (LANES[MY].y + LANES[MY].h * 0.85 - LANES[0].y) * SLANT;
  const sx = (m) => (m - camX) * PXM + footOff;
  const lx = (m, y) => sx(m) - (y - LANES[0].y) * SLANT;
  const band = (a, b, y0, y1) => {
    ctx.beginPath();
    ctx.moveTo(lx(a, y0), y0); ctx.lineTo(lx(b, y0), y0); ctx.lineTo(lx(b, y1), y1); ctx.lineTo(lx(a, y1), y1);
    ctx.closePath();
  };
  for (let m = 0; m <= 100; m += 10) {
    const x = sx(m);
    if (x < -20 || x > W + 20) continue;
    ctx.strokeStyle = m === 100 ? "rgba(255,255,255,0.95)" : "rgba(255,255,255,0.35)";
    ctx.lineWidth = m === 100 ? 4 : 1.5;
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const l = LANES[i], lean = (l.y + l.h - LANES[0].y) * SLANT;
      ctx.moveTo(x - lean + l.h * SLANT, l.y);
      ctx.lineTo(x - lean, l.y + l.h);
    }
    ctx.stroke();
  }
  // The rhythm trail on the runner's lane (the loss; green in rhythm, grey off the beat, as the reveal's key), and the dimmed track ahead.
  if (o.trail) for (const [a, b, good] of o.trail) {
    ctx.fillStyle = good ? "rgba(61,220,132,0.75)" : "rgba(143,155,191,0.5)";
    band(a, b, my.y + my.h * 0.62, my.y + my.h * 0.84);
    ctx.fill();
  }
  // The take-off window before the next hurdle: a gold strip on the runner's lane.
  if (o.strip) {
    const y0 = my.y + my.h * 0.12, y1 = my.y + my.h * 0.9, ym = (y0 + y1) / 2;
    const g = ctx.createLinearGradient(lx(o.strip[0], ym), 0, lx(o.strip[1], ym), 0);
    g.addColorStop(0, "rgba(242,199,92,0.12)");
    g.addColorStop(0.5, "rgba(255,214,120,0.5)");
    g.addColorStop(1, "rgba(242,199,92,0.12)");
    ctx.fillStyle = g;
    band(o.strip[0], o.strip[1], y0, y1);
    ctx.fill();
    ctx.strokeStyle = "rgba(255,236,170,0.9)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(lx(o.strip[0], y0), y0); ctx.lineTo(lx(o.strip[0], y1), y1);
    ctx.moveTo(lx(o.strip[1], y0), y0); ctx.lineTo(lx(o.strip[1], y1), y1);
    ctx.stroke();
  }
  if (o.dimFrom != null) {
    ctx.fillStyle = "rgba(4,4,12,0.45)";
    band(o.dimFrom, o.dimFrom + 100, tY, LANES[7].y + LANES[7].h);
    ctx.fill();
  }
  // Hurdles in every lane, each spanning its lane (far lanes smaller and dimmer); the runner's knocked ones lie over, red.
  for (let hI = 0; hI < HURDLES.length; hI++) {
    for (let i = 0; i < 8; i++) {
      const mine = i === MY;
      hurdle(ctx, sx(HURDLES[hI]), LANES[i], {
        mine,
        knocked: mine && (o.knocked || []).includes(hI),
        cleared: mine && (o.cleared || []).includes(hI),
        alpha: mine ? 1 : 0.62 + i * 0.045,
      });
    }
  }
  // The finish: a tape across the runner's lane between two posts (whole, or broken with its ends flying).
  if (o.finish) {
    const x = sx(100) - (my.y + my.h - LANES[0].y) * SLANT;
    const ty = my.y - my.h * 1.2;
    ctx.fillStyle = "#E8ECF5";
    ctx.fillRect(x - 1, ty - 4, 3, my.y + my.h - ty + 4);
    if (o.tape === "whole") {
      // Whole: the tape taut at chest height across the lane to the near post.
      const nx = x - my.h * SLANT * 1.0, ny = ty + my.h * 1.0;
      ctx.fillStyle = "#E8ECF5";
      ctx.fillRect(nx - 1, ny - 4, 3, my.y + my.h + my.h * 0.9 - ny + 4);
      ctx.strokeStyle = "#FF3B5C";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(x, ty);
      ctx.lineTo(nx, ny);
      ctx.stroke();
    }
    if (o.tape === "broken") {
      ctx.strokeStyle = "#FF3B5C";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(x, ty);
      ctx.quadraticCurveTo(x + 26, ty + 18, x + 40, ty + 4);
      ctx.moveTo(x, ty + 2);
      ctx.quadraticCurveTo(x - 30, ty - 16, x - 46, ty - 2);
      ctx.stroke();
    }
    // The finish line's chequer on the near apron.
    for (let k = 0; k < 6; k++) for (let j = 0; j < 2; j++) {
      ctx.fillStyle = (k + j) % 2 ? "#fff" : "#111";
      ctx.fillRect(lx(100, WB - 16) - 6 + j * 6 - 4, WB - 16, 6, 6);
    }
  }
  // The near apron (in front of lane 8) the pads sit on: a darker tartan with a white kerb.
  ctx.fillStyle = "rgba(0,0,0,0.25)";
  ctx.fillRect(0, LANES[7].y + LANES[7].h + 1, W, H);
  ctx.fillStyle = "#E8ECF5";
  ctx.fillRect(0, LANES[7].y + LANES[7].h + 1, W, 2);
  // A vignette to the edges.
  const v = ctx.createRadialGradient(W / 2, (TOP + WB) / 2, Math.min(W, H) * 0.3, W / 2, (TOP + WB) / 2, H * 0.75);
  v.addColorStop(0, "rgba(0,0,0,0)");
  v.addColorStop(1, "rgba(0,0,0,0.45)");
  ctx.fillStyle = v;
  ctx.fillRect(0, TOP, W, H - TOP);
  return { sx, my };
}
/* One hurdle across a lane, seen side on with the lanes receding: two silver uprights on the lane's near and far
   lines, a lit striped top bar between them, L-shaped feet pointing back to the start, a ground rail, and the shadow the
   floodlights cast forward on the tartan. x is the hurdle's distance line at the screen (metres already mapped). */
function hurdle(ctx, x, l, o) {
  const leanAt = (y) => (y - LANES[0].y) * SLANT; // the distance lines' slant
  const k = l.h / LANES[MY].h;
  const H = CAPT_H * 0.56 * k; // the hurdle's height (a men's 106 cm hurdle against the Captain)
  const nearY = l.y + l.h * 0.9, farY = l.y + l.h * 0.12;
  const nx = x - leanAt(nearY), fx = x - leanAt(farY);
  if (Math.max(nx, fx) < -40 || Math.min(nx, fx) > W + 40) return;
  const foot = H * 0.42; // the feet point back towards the start
  const legW = Math.max(1.6, 3.2 * k), bar = Math.max(3, H * 0.22);
  ctx.save();
  ctx.globalAlpha = o.alpha;
  if (o.knocked) {
    // Knocked over: lying forward on the track, the bar flat beyond the feet, red, with its uprights tipped.
    const d = H * 0.85;
    ctx.fillStyle = "rgba(0,0,0,0.35)";
    ctx.beginPath();
    ctx.moveTo(fx + 2, farY + 2); ctx.lineTo(fx + d + 4, farY + 2); ctx.lineTo(nx + d + 4, nearY + 3); ctx.lineTo(nx + 2, nearY + 3);
    ctx.fill();
    ctx.strokeStyle = "#B9C2D6"; ctx.lineWidth = legW;
    ctx.beginPath();
    ctx.moveTo(fx, farY); ctx.lineTo(fx + d, farY - bar * 0.4);
    ctx.moveTo(nx, nearY); ctx.lineTo(nx + d, nearY - bar * 0.4);
    ctx.stroke();
    ctx.fillStyle = "#FF3B5C";
    ctx.beginPath();
    ctx.moveTo(fx + d, farY - bar * 1.2); ctx.lineTo(nx + d, nearY - bar * 1.2); ctx.lineTo(nx + d + bar * 0.6, nearY); ctx.lineTo(fx + d + bar * 0.6, farY);
    ctx.fill();
    ctx.restore();
    return;
  }
  // The shadow: the floodlights are high behind the camera, so it falls forward and a little down the lane.
  const sh = H * 0.55;
  const shg = ctx.createLinearGradient(nx, nearY, nx + sh, nearY);
  shg.addColorStop(0, "rgba(20,4,0,0.55)");
  shg.addColorStop(1, "rgba(20,4,0,0.12)");
  ctx.fillStyle = shg;
  ctx.beginPath();
  ctx.moveTo(fx, farY + 1);
  ctx.lineTo(fx + sh, farY + 2 + 2 * k);
  ctx.lineTo(nx + sh, nearY + 2 + 2 * k);
  ctx.lineTo(nx, nearY + 1);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "rgba(20,4,0,0.35)";
  ctx.beginPath();
  ctx.ellipse(nx - foot / 2, nearY + 1, foot / 2 + 2, Math.max(1.5, 2.5 * k), 0, 0, Math.PI * 2);
  ctx.ellipse(fx - foot / 2, farY + 1, foot / 2 + 2, Math.max(1, 2 * k), 0, 0, Math.PI * 2);
  ctx.fill();
  // The feet and the ground rail joining their back ends.
  const metal = (x0, y0, x1, y1, w) => {
    ctx.lineCap = "round";
    ctx.strokeStyle = "#3A4258"; ctx.lineWidth = w + 1.2;
    ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
    ctx.strokeStyle = "#C9D1E2"; ctx.lineWidth = w;
    ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
    ctx.strokeStyle = "rgba(255,255,255,0.85)"; ctx.lineWidth = Math.max(0.6, w * 0.35);
    ctx.beginPath(); ctx.moveTo(x0 - w * 0.2, y0); ctx.lineTo(x1 - w * 0.2, y1); ctx.stroke();
  };
  metal(fx - foot, farY, nx - foot, nearY, legW * 0.8);
  metal(fx, farY, fx - foot, farY, legW);
  // The far upright (behind the bar), then the bar, then the near upright and foot in front.
  metal(fx, farY, fx, farY - H, legW);
  // The top bar: a board across the lane, lit from above (a bright top edge and a soft bloom), black and white bands.
  const fT = farY - H, nT = nearY - H;
  const bandN = 5;
  ctx.save();
  if (o.mine) { ctx.shadowColor = o.cleared ? "rgba(255,214,120,0.9)" : "rgba(255,250,230,0.7)"; ctx.shadowBlur = 8 * k; }
  ctx.fillStyle = o.cleared ? "#F2C75C" : "#F4F6FB";
  ctx.beginPath();
  ctx.moveTo(fx - 1, fT - bar); ctx.lineTo(nx - 1, nT - bar); ctx.lineTo(nx - 1, nT); ctx.lineTo(fx - 1, fT);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  for (let b = 1; b < bandN; b += 2) {
    const t0 = b / bandN, t1 = (b + 1) / bandN;
    const ax = fx + (nx - fx) * t0, ay = fT + (nT - fT) * t0, bx = fx + (nx - fx) * t1, by = fT + (nT - fT) * t1;
    ctx.fillStyle = o.cleared ? "#6B4E12" : "#161A26";
    ctx.beginPath();
    ctx.moveTo(ax - 1, ay - bar); ctx.lineTo(bx - 1, by - bar); ctx.lineTo(bx - 1, by); ctx.lineTo(ax - 1, ay);
    ctx.fill();
  }
  // The lit top edge and the dark underside.
  ctx.strokeStyle = "rgba(255,255,255,0.95)"; ctx.lineWidth = Math.max(0.8, 1.4 * k);
  ctx.beginPath(); ctx.moveTo(fx - 1, fT - bar + 0.5); ctx.lineTo(nx - 1, nT - bar + 0.5); ctx.stroke();
  ctx.strokeStyle = "rgba(0,0,0,0.45)"; ctx.lineWidth = Math.max(0.8, 1.2 * k);
  ctx.beginPath(); ctx.moveTo(fx - 1, fT); ctx.lineTo(nx - 1, nT); ctx.stroke();
  metal(nx, nearY, nx, nT, legW);
  metal(nx, nearY, nx - foot, nearY, legW);
  ctx.restore();
}
function boardRect() {
  const w = Math.round(W * 0.56), h = Math.round(w * 0.5);
  return { x: Math.round(W * 0.42), y: TOP + Math.round((WB - TOP) * 0.10), w, h };
}
/* The runner: Captain Joulz on the runner's lane, its feet on the lane's lower third. h is the figure's height. */
const CAPT_H = Math.round(W * 0.135);
function runner(ctx, o) {
  const my = LANES[MY];
  const foot = my.y + my.h * 0.85 - (o.air || 0);
  // His shadow on the lane.
  ctx.fillStyle = "rgba(0,0,0,0.38)";
  ctx.beginPath();
  ctx.ellipse(RUNNER_X + 4, my.y + my.h * 0.86, CAPT_H * 0.26 * (1 - (o.air || 0) / 140), 3, 0, 0, Math.PI * 2);
  ctx.fill();
  if (o.speedLines) {
    ctx.strokeStyle = "rgba(255,226,150,0.55)";
    ctx.lineWidth = 1.5;
    for (let i = 0; i < 4; i++) {
      const y = foot - CAPT_H * (0.25 + i * 0.17);
      ctx.beginPath();
      ctx.moveTo(RUNNER_X - CAPT_H * 0.45 - i * 5, y);
      ctx.lineTo(RUNNER_X - CAPT_H * 0.95 - i * 9, y);
      ctx.stroke();
    }
  }
  HMCaptain.draw(ctx, o.kind || "run", RUNNER_X, foot, CAPT_H, o.phase ?? 0.25, o.lean || 0);
  if (o.dust) {
    const R = rng(5);
    for (let i = 0; i < 14; i++) {
      ctx.fillStyle = `rgba(230,160,120,${0.3 + R() * 0.4})`;
      ctx.beginPath();
      ctx.arc(RUNNER_X + 10 + R() * 30, my.y + my.h * 0.8 - R() * 12, 1.5 + R() * 3, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}
