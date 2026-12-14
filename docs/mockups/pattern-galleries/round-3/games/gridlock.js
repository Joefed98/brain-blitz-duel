/* Pattern galleries round 3: Gridlock. Joe: keep TODAY's cars (the painted toy cars and ribbed vans of today's lot: a
   rounded body, a roof between a dark rear window and windscreen, thin side windows, tyres showing at the sides, white
   headlights and red tail lights) but drawn with round 2's clean lighting, and a gold car far more gold. Round 2's lot
   stays (today's grey frame, the sunk asphalt, today's lanes behind the cars, the gate). The finishes are in the world:
   the gold car drives out through the gate; at a loss the cars in its row are ringed red. Mockup only: lots are
   illustrative, not proved by the game's solver. */
(function () {
  "use strict";
  const { S, H, rng, svg, buttons, GAMES } = window.PG;
  const at = (x, y) => `translate(${x} ${y})`;
  const LOOP = 4000;

  // Today's six body paints (blue, teal, red, violet, green, silver, in today's order), each a lit four-stop gradient
  // from the top: highlight, body, body in shade, the skirt.
  const PAINTS = [
    ["#cfe3ff", "#5d97e6", "#3f72c2", "#1f3f78"], ["#d4f5ea", "#62c2a8", "#3f9a82", "#1d5446"],
    ["#ffd2cf", "#e4605d", "#bf4140", "#6e1c1e"], ["#e9e2ff", "#9d8ae0", "#7a66c0", "#3e2f7a"],
    ["#d8f6cf", "#62bd5e", "#459b42", "#1f561f"], ["#ffffff", "#ccd0d8", "#a5abb7", "#5d6474"],
  ];
  // Today's paints in turn, but never the same paint on two cars that touch.
  function paintLot(d) {
    const cellsOf = (c) => Array.from({ length: c[2] }, (_, k) => [c[0] + (c[3] === "h" ? k : 0), c[1] + (c[3] === "v" ? k : 0)]);
    const own = new Map();
    d.cars.forEach((c, i) => cellsOf(c).forEach(([x, y]) => own.set(x + "," + y, i)));
    const paint = [];
    d.cars.forEach((c, i) => {
      const near = new Set();
      for (const [x, y] of cellsOf(c)) for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const o = own.get(x + a + "," + (y + b));
        if (o !== undefined && o !== i && paint[o] !== undefined) near.add(paint[o]);
      }
      let k = i % PAINTS.length;
      for (let t = 0; t < PAINTS.length && near.has(k); t++) k = (k + 1) % PAINTS.length;
      paint[i] = k;
    });
    return paint.map((k) => "p" + k);
  }

  const GL = {
    easy: { cols: 6, rows: 6, exit: 2, gold: [0, 2], par: 6, moves: 3, time: 58,
      cars: [[3, 1, 3, "v"], [5, 0, 3, "v"], [1, 0, 2, "h"], [0, 4, 3, "h"], [4, 4, 2, "v"], [1, 5, 2, "h"], [2, 1, 2, "v"]] },
    normal: { cols: 7, rows: 7, exit: 3, gold: [0, 3], par: 14, moves: 8, time: 51,
      cars: [[2, 2, 2, "v"], [4, 3, 3, "v"], [0, 0, 3, "h"], [6, 0, 2, "v"], [0, 4, 2, "v"], [1, 6, 3, "h"], [2, 5, 2, "h"],
        [6, 3, 3, "v"], [3, 0, 2, "h"], [1, 4, 3, "h"], [4, 1, 2, "h"], [4, 6, 2, "h"]] },
    expert: { cols: 7, rows: 9, exit: 4, gold: [0, 4], par: 44, moves: 21, time: 38,
      cars: [[2, 4, 2, "v"], [3, 1, 2, "h"], [4, 4, 2, "v"], [6, 4, 2, "v"], [0, 1, 3, "v"], [1, 2, 2, "h"], [3, 6, 3, "h"],
        [0, 6, 2, "v"], [1, 7, 3, "h"], [5, 1, 2, "v"], [3, 2, 2, "v"], [4, 7, 3, "h"], [0, 5, 2, "h"], [0, 0, 3, "h"],
        [3, 0, 3, "h"], [6, 0, 2, "v"], [0, 8, 2, "h"], [2, 8, 3, "h"], [5, 8, 2, "h"]] },
  };
  // The finish on Expert's lot: the three cars that stood in the gold car's row slid out of it, the gold car at the gate.
  GL.win = { ...GL.expert, gold: [5, 4], moves: 41, time: 9,
    cars: GL.expert.cars.map((c, i) => (i === 0 ? [2, 5, 2, "v"] : i === 2 ? [4, 2, 2, "v"] : i === 3 ? [6, 5, 2, "v"] : c)) };
  GL.loss = { ...GL.expert, moves: 52, time: 0 };

  function checkLot(d) {
    const grid = new Map();
    const put = (x, y, who) => {
      if (x < 0 || y < 0 || x >= d.cols || y >= d.rows) console.warn("gridlock: car off the lot", who, x, y);
      const k = x + "," + y;
      if (grid.has(k)) console.warn("gridlock: overlap at", k, who, grid.get(k));
      grid.set(k, who);
    };
    put(d.gold[0], d.gold[1], "gold"); put(d.gold[0] + 1, d.gold[1], "gold");
    d.cars.forEach((c, i) => { for (let k = 0; k < c[2]; k++) put(c[0] + (c[3] === "h" ? k : 0), c[1] + (c[3] === "v" ? k : 0), i); });
  }

  /* One of today's cars or vans, top down, inside its own box. Drawn along u (the length, front at the far end: right
     for a car across the lot, down for one along it, as today's) and v (the width); the light stays at the top left
     whichever way the car points, so the gradients are in screen space. */
  function drawCar(api, cell, x, y, len, dir, paint, opts = {}) {
    const c = cell, horiz = dir === "h";
    const L = len * c, w = horiz ? L : c, h = horiz ? c : L;
    const R = (u, v, lu, lv, attrs) => S("rect", horiz ? { x: u, y: v, width: lu, height: lv, ...attrs } : { x: v, y: u, width: lv, height: lu, ...attrs });
    const outer = S("g", { transform: at(x * c, y * c) });
    const g = S("g");
    outer.append(g);
    const u0 = c * 0.08, u1 = L - c * 0.08, v0 = c * 0.14, v1 = c * 0.86, bl = u1 - u0, bw = v1 - v0, rx = c * 0.17;
    const gold = !!opts.gold;
    if (gold) g.append(S("ellipse", { cx: w / 2, cy: h / 2 + c * 0.05, rx: w * 0.56, ry: h * 0.62, fill: "#FFC93A", opacity: 0.5, filter: api.ref("bigblur") }));
    // Contact shadow on the asphalt.
    g.append(R(u0 + c * 0.02, v0 + c * 0.06, bl, bw, { rx, fill: "#000", opacity: 0.5, filter: api.ref("soft") }));
    // Tyres, showing just past the body's sides (today's cars).
    const tyre = c * 0.24;
    for (const tu of len >= 3 ? [u0 + c * 0.25, u1 - c * 1.35, u1 - c * 0.5] : [u0 + c * 0.22, u1 - c * 0.46])
      for (const tv of [v0 - c * 0.045, v1 - c * 0.035]) g.append(R(tu, tv, tyre, c * 0.08, { rx: c * 0.03, fill: "#17191e" }));
    const fill = api.ref(gold ? "gold" : paint);
    const edge = gold ? "#6a3f02" : PAINTS[+paint.slice(1)][3];
    const shine = gold ? 0.95 : 0.55;
    const body = (bu0, bu1) => {
      g.append(R(bu0, v0, bu1 - bu0, bw, { rx, fill, stroke: edge, "stroke-opacity": gold ? 0.9 : 0.55, "stroke-width": gold ? 1.3 : 1 }));
      // A clean top light: a soft rim round the body's top and a bright specular line along its top edge.
      g.append(R(bu0 + 1.2, v0 + 1.2, bu1 - bu0 - 2.4, bw - 2.4, { rx: rx - 1, fill: "none", stroke: "#fff", "stroke-opacity": gold ? 0.6 : 0.35, "stroke-width": 1.1 }));
      if (horiz) g.append(S("rect", { x: bu0 + c * 0.14, y: v0 + c * 0.045, width: bu1 - bu0 - c * 0.28, height: c * 0.05, rx: c * 0.025, fill: "#fff", opacity: shine }));
      else g.append(S("rect", { x: v0 + c * 0.05, y: bu0 + c * 0.14, width: c * 0.05, height: bu1 - bu0 - c * 0.28, rx: c * 0.025, fill: "#fff", opacity: shine * 0.8 }));
    };
    const glass = (gu, lu, inset = 0.11) => {
      g.append(R(gu, v0 + c * inset, lu, bw - 2 * c * inset, { rx: c * 0.035, fill: api.ref("glass") }));
      g.append(R(gu + lu * 0.18, v0 + c * (inset + 0.03), lu * 0.3, bw - 2 * c * (inset + 0.03), { rx: c * 0.015, fill: "#fff", opacity: 0.28 }));
    };
    if (len >= 3) {
      // A van: today's ribbed cargo box behind a short cab with its windscreen.
      const cab0 = u1 - c * 0.84;
      body(u0, cab0 - c * 0.04);
      const ribs = 5;
      for (let k = 1; k < ribs; k++) {
        const uu = u0 + ((cab0 - c * 0.04 - u0) * k) / ribs;
        g.append(R(uu - 0.8, v0 + c * 0.05, 1.6, bw - c * 0.1, { fill: edge, opacity: 0.5 }));
        g.append(R(uu + 0.8, v0 + c * 0.05, 1, bw - c * 0.1, { fill: "#fff", opacity: 0.3 }));
      }
      body(cab0, u1);
      glass(u1 - c * 0.38, c * 0.15, 0.1);
      g.append(R(cab0 + c * 0.1, v0 + c * 0.12, c * 0.22, bw - c * 0.24, { rx: c * 0.05, fill: "#fff", opacity: 0.12 }));
    } else {
      body(u0, u1);
      // The roof between the rear window and the windscreen, a touch lighter, with today's thin side windows.
      const rw = u0 + bl * 0.27, ws = u1 - bl * 0.36;
      g.append(R(rw, v0 + c * 0.1, ws - rw + c * 0.16, bw - c * 0.2, { rx: c * 0.06, fill: "#fff", opacity: 0.13 }));
      glass(rw, c * 0.13);
      glass(ws, c * 0.17);
      for (const sv of [v0 + c * 0.07, v1 - c * 0.105]) g.append(R(rw + c * 0.16, sv, ws - rw - c * 0.19, c * 0.035, { rx: c * 0.017, fill: "#1a2433", opacity: 0.75 }));
      if (gold) {
        // Today's gold car carries twin stripes on the bonnet and the boot.
        for (const sv of [c * 0.5 - c * 0.105, c * 0.5 + c * 0.045]) {
          g.append(R(u0 + c * 0.05, sv, rw - u0 - c * 0.08, c * 0.06, { rx: c * 0.02, fill: "#7a4a06", opacity: 0.85 }));
          g.append(R(ws + c * 0.2, sv, u1 - ws - c * 0.25, c * 0.06, { rx: c * 0.02, fill: "#7a4a06", opacity: 0.85 }));
        }
      }
    }
    // Lights: white heads at the front corners, red tails at the back.
    for (const lv of [v0 + c * 0.06, v1 - c * 0.18]) {
      g.append(R(u1 - c * 0.075, lv, c * 0.055, c * 0.12, { rx: c * 0.02, fill: "#FFF8DE", stroke: "#000", "stroke-opacity": 0.15, "stroke-width": 0.6 }));
      g.append(R(u0 + c * 0.02, lv, c * 0.05, c * 0.12, { rx: c * 0.02, fill: "#ff4b55" }));
    }
    const out = { outer, g, w, h, lights: [] };
    if (gold) {
      // Rich metal: a sheen that crosses the body every loop, and a star glint on the roof's corner.
      const clip = S("clipPath", { id: `${api.id}-goldclip` }, R(u0, v0, bl, bw, { rx }));
      api.def(clip);
      const sh = S("rect", { x: 0, y: -c * 0.3, width: c * 0.55, height: h + c * 0.6, fill: api.ref("sheen") });
      g.append(S("g", { "clip-path": `url(#${api.id}-goldclip)` }, sh));
      out.sheen = sh;
      const gx = u0 + bl * 0.3, gy = v0 + c * 0.1, r = c * 0.13;
      const glint = S("path", { d: `M 0 ${-r} Q ${r * 0.12} ${-r * 0.12} ${r} 0 Q ${r * 0.12} ${r * 0.12} 0 ${r} Q ${-r * 0.12} ${r * 0.12} ${-r} 0 Q ${-r * 0.12} ${-r * 0.12} 0 ${-r} z`,
        fill: "#fffbe8" });
      const gw = S("g", { transform: at(horiz ? gx : gy, horiz ? gy : gx) }, S("g", {}, glint));
      g.append(gw);
      out.glint = gw.firstChild;
      // Hazard lights (shown only at a loss): amber blinkers on the four corners.
      for (const [lu, lv] of [[u1 - c * 0.12, v0 - c * 0.03], [u1 - c * 0.12, v1 - c * 0.1], [u0 - c * 0.01, v0 - c * 0.03], [u0 - c * 0.01, v1 - c * 0.1]]) {
        const l = R(lu, lv, c * 0.13, c * 0.13, { rx: c * 0.065, fill: "#FFB21E", stroke: "#FFF3C4", "stroke-width": 1, filter: api.ref("amber"), opacity: 0 });
        g.append(l); out.lights.push(l);
      }
    }
    return out;
  }

  const RIM = 8;
  // The rim takes up the quarter pixels the squares lose, so the board is exactly the width it is given.
  const fitRim = (W, cols, base) => (W - 24 - cols * Math.floor((4 * (W - 24 - 2 * base)) / cols) / 4) / 2;
  // Every finish runs on one 4 s loop (WAAPI, so PG.freezeAt can stop it), started once the phone is on the page.
  const loop = (list, el, frames) => list.push(() => el.animate(frames, { duration: LOOP, iterations: Infinity, fill: "both" }));

  function glBoard(d, cell, state, rim) {
    const W = d.cols * cell, Hh = d.rows * cell, TW = W + rim * 2, TH = Hh + rim * 2;
    const api = svg(TW, TH);
    const anims = [];
    // Today's grey frame, lit from above: a light top bevel, a darker foot.
    api.lin("frame", [[0, "#d3d6dc"], [0.08, "#b4b8c0"], [0.92, "#8e939d"], [1, "#6b707a"]]);
    api.lin("asph", [[0, "#6a6e77"], [1, "#4c5059"]]);
    api.rad("lamp", [[0, "#fff", 0.16], [1, "#fff", 0]], 0.3, 0.05, 0.85);
    api.lin("glass", [[0, "#9fc8ea"], [0.3, "#3d5f80"], [1, "#101b2b"]]);
    api.lin("sheen", [[0, "#fff", 0], [0.5, "#fff", 0.9], [1, "#fff", 0]], 0, 0, 1, 0);
    // The gold car: deep metallic gold, a bright top, a warm dark skirt.
    api.lin("gold", [[0, "#FFF3BF"], [0.1, "#FFDD62"], [0.3, "#F4B81C"], [0.55, "#D8930B"], [0.8, "#A86808"], [1, "#5E3602"]]);
    api.lin("lane", [[0, "#F2C75C", 0], [1, "#F2C75C", 0.55]], 0, 0, 1, 0);
    PAINTS.forEach((p, i) => api.lin("p" + i, [[0, p[0]], [0.2, p[1]], [0.7, p[2]], [1, p[3]]]));
    api.shadow("board", 6, 8, 0.5);
    api.blur("soft", cell * 0.06);
    api.blur("bigblur", cell * 0.25);
    api.glow("redglow", 3, 1.6);
    api.glow("amber", 3.5, 1.8);
    api.glow("greenglow", 3, 1.6);
    api.inner("sunk", 3, 3, 0.75);
    const root = api.root;
    root.append(S("rect", { x: 0, y: 0, width: TW, height: TH, rx: 12, fill: api.ref("frame"), filter: api.ref("board") }));
    root.append(S("rect", { x: 0.75, y: 0.75, width: TW - 1.5, height: TH - 1.5, rx: 11.5, fill: "none", stroke: "#fff", "stroke-opacity": 0.45, "stroke-width": 1.5 }));
    const lot = S("g", { transform: at(rim, rim) });
    root.append(lot);
    lot.append(S("rect", { x: 0, y: 0, width: W, height: Hh, rx: 5, fill: api.ref("asph"), filter: api.ref("sunk") }));
    const r = rng(d.cols * 31 + d.rows);
    for (let i = 0; i < d.cols * d.rows * 3; i++) lot.append(S("circle", { cx: r() * W, cy: r() * Hh, r: 0.5 + r() * 0.8, fill: "#fff", opacity: 0.04 + r() * 0.05 }));
    // Today's lanes, drawn behind the cars: a painted line between every row and column.
    for (let x = 1; x < d.cols; x++) lot.append(S("line", { x1: x * cell, y1: 3, x2: x * cell, y2: Hh - 3, stroke: "#e9ecf2", "stroke-opacity": 0.42, "stroke-width": 1.5 }));
    for (let y = 1; y < d.rows; y++) lot.append(S("line", { x1: 3, y1: y * cell, x2: W - 3, y2: y * cell, stroke: "#e9ecf2", "stroke-opacity": 0.42, "stroke-width": 1.5 }));
    lot.append(S("rect", { x: 0, y: 0, width: W, height: Hh, rx: 5, fill: api.ref("lamp") }));
    // Today's gold chevrons, painted on the asphalt before the gate (under the cars).
    for (let k = 0; k < 2; k++) {
      lot.append(S("path", { d: `M ${W - cell * 0.3 + k * cell * 0.12} ${d.exit * cell + cell * 0.36} l ${cell * 0.08} ${cell * 0.14} l ${-cell * 0.08} ${cell * 0.14}`,
        fill: "none", stroke: "#F2C75C", "stroke-width": 2.4, "stroke-linecap": "round", "stroke-linejoin": "round", opacity: 0.9 }));
    }
    // At a win the exit lane lights gold as the car leaves.
    if (state === "win") {
      const lane = S("rect", { x: 0, y: d.exit * cell + 2, width: W, height: cell - 4, fill: api.ref("lane") });
      lot.append(lane);
      loop(anims, lane, [{ opacity: 0 }, { opacity: 0, offset: 0.1 }, { opacity: 1, offset: 0.3 }, { opacity: 0.8, offset: 0.9 }, { opacity: 0 }]);
    }
    // The gate: a gap in the frame on the right of the gold car's row, today's gold chevrons on it.
    const gy = rim + d.exit * cell;
    root.append(S("rect", { x: rim + W - 2, y: gy + 3, width: rim + 2, height: cell - 6, fill: "#4c5059" }));
    for (const cy of [gy + 2.5, gy + cell - 2.5]) {
      root.append(S("circle", { cx: rim + W + rim / 2, cy, r: 2.6, fill: "#2b3a30" }));
      const lamp = S("circle", { cx: rim + W + rim / 2, cy, r: 2.6, fill: "#22E36B", filter: api.ref("greenglow"), opacity: 0 });
      root.append(lamp);
      if (state === "win") loop(anims, lamp, [{ opacity: 0 }, { opacity: 0, offset: 0.06 }, { opacity: 1, offset: 0.12 }, { opacity: 1, offset: 0.92 }, { opacity: 0 }]);
    }

    checkLot(d);
    const ahead = new Set();
    d.cars.forEach((c, i) => {
      for (let k = 0; k < c[2]; k++) {
        const x = c[0] + (c[3] === "h" ? k : 0), y = c[1] + (c[3] === "v" ? k : 0);
        if (y === d.exit && x > d.gold[0] + 1) ahead.add(i);
      }
    });
    const paints = paintLot(d);
    d.cars.forEach((c, i) => {
      const car = drawCar(api, cell, c[0], c[1], c[2], c[3], paints[i]);
      if (state === "loss" && !ahead.has(i))
        loop(anims, car.outer, [{ filter: "none" }, { filter: "none", offset: 0.08 }, { filter: "saturate(0.3) brightness(0.6)", offset: 0.28 }, { filter: "saturate(0.3) brightness(0.6)", offset: 0.94 }, { filter: "none" }]);
      lot.append(car.outer);
    });
    if (state === "loss") {
      // The cars still in the gold car's row, ringed red where they stand.
      d.cars.forEach((c, i) => {
        if (!ahead.has(i)) return;
        const w = c[3] === "h" ? c[2] * cell : cell, h = c[3] === "h" ? cell : c[2] * cell;
        const o = S("rect", { x: c[0] * cell + 2, y: c[1] * cell + 2, width: w - 4, height: h - 4, rx: cell * 0.2, fill: "#FF3B5C", "fill-opacity": 0.05,
          stroke: "#FF3B5C", "stroke-width": 3, filter: api.ref("redglow") });
        lot.append(o);
        loop(anims, o, [{ opacity: 0 }, { opacity: 0, offset: 0.1 }, { opacity: 1, offset: 0.24 }, { opacity: 0.55, offset: 0.42 }, { opacity: 1, offset: 0.6 },
          { opacity: 0.55, offset: 0.78 }, { opacity: 1, offset: 0.92 }, { opacity: 0 }]);
      });
    }
    // The gold car, above the gate so it can drive out through the gap, clipped to the lot and the gate.
    const top = S("g", { transform: at(rim, rim) });
    const gclip = S("clipPath", { id: `${api.id}-exitclip` },
      S("rect", { x: -rim, y: -rim, width: W + rim, height: Hh + 2 * rim }), S("rect", { x: W - 2, y: d.exit * cell + 3, width: rim + 2, height: cell - 6 }));
    api.def(gclip);
    const gold = drawCar(api, cell, d.gold[0], d.gold[1], 2, "h", "gold", { gold: true });
    top.append(S("g", { "clip-path": `url(#${api.id}-exitclip)` }, gold.outer));
    root.append(top);
    loop(anims, gold.sheen, [{ transform: `translateX(${-cell * 0.8}px) skewX(-20deg)` }, { transform: `translateX(${gold.w + cell * 0.4}px) skewX(-20deg)`, offset: 0.55 },
      { transform: `translateX(${gold.w + cell * 0.4}px) skewX(-20deg)` }]);
    loop(anims, gold.glint, [{ transform: "scale(0.2) rotate(0deg)", opacity: 0 }, { transform: "scale(0.2)", opacity: 0, offset: 0.5 },
      { transform: "scale(1.1) rotate(45deg)", opacity: 1, offset: 0.6 }, { transform: "scale(0.2) rotate(90deg)", opacity: 0, offset: 0.72 }, { transform: "scale(0.2) rotate(90deg)", opacity: 0 }]);
    if (state === "win") {
      const dx = (d.cols - d.gold[0]) * cell + rim + 2;
      loop(anims, gold.g, [{ transform: "translateX(0)", easing: "cubic-bezier(.5,0,.75,.6)" }, { transform: "translateX(0)", offset: 0.14, easing: "cubic-bezier(.45,0,.8,.7)" },
        { transform: `translateX(${dx}px)`, offset: 0.6 }, { transform: `translateX(${dx}px)` }]);
      // Speed streaks behind the car as it pulls away.
      for (let k = 0; k < 3; k++) {
        const yy = cell * (0.3 + k * 0.2);
        const l = S("line", { x1: -cell * (0.25 + k * 0.2), y1: yy, x2: -cell * 0.04, y2: yy, stroke: "#FFE7A3", "stroke-width": 2, "stroke-linecap": "round", opacity: 0 });
        gold.g.append(l);
        loop(anims, l, [{ opacity: 0 }, { opacity: 0, offset: 0.2 }, { opacity: 0.85, offset: 0.3 }, { opacity: 0.85, offset: 0.55 }, { opacity: 0, offset: 0.6 }, { opacity: 0 }]);
      }
    }
    if (state === "loss") for (const [k, l] of gold.lights.entries())
      loop(anims, l, [0, 0.12, 0.2, 0.32, 0.44, 0.56, 0.68, 0.8, 0.92, 1].map((o, j) => ({ opacity: j > 1 && j < 9 && j % 2 === 0 ? 1 : 0, offset: o, easing: "steps(1, end)" })));
    const el = H("div", "");
    el.style.cssText = `width:${TW}px;height:${TH}px;position:relative`;
    el.append(root);
    return { el, anims };
  }

  GAMES.gridlock = {
    name: "Gridlock", endLevel: "expert",
    frames: { win: [0.08, 0.34, 0.47, 0.8], loss: [0.04, 0.24, 0.47, 0.7] },
    text: {
      joe: "prefers TODAY's car designs, but likes how clean round 2 is: keep today's car shapes and details with round 2's clean lighting; the gold car much more gold.",
      pick: `<b>Round 3:</b> today's cars, redrawn cleanly: the rounded toy body with its tyres showing at the sides, a lighter roof
        between a dark rear window and windscreen, thin side windows, white headlights and red tail lights; today's ribbed vans with
        their short cab. Lit as round 2 (a top light, a specular line along the top edge, a soft shadow on the asphalt) in today's six
        paints. The gold car is deep metallic gold with today's twin stripes, a bright top, a warm dark edge, a sheen and a glint.
        Round 2's lot, today's grey frame and lanes kept. No words on the board: the finishes are in the world. Sizes as round 2
        (6×6, 7×7, 7×9 Expert, which still needs a <span class="stamp">new stamp</span>; today 7×7).`,
      stamp: true,
      notes: { easy: "6×6, par 6", normal: "7×7, par 14 (today's size)", expert: "7×9: two rows more than today, par 44",
        win: "The row is clear: the gate lamps go green, the lane lights gold and the gold car drives out through the gate",
        loss: "Time: the other cars dim, the three cars still in the gold car's row are ringed red, the gold car's hazards blink" },
    },
    build(level, state, size) {
      const d = state === "win" ? GL.win : state === "loss" ? GL.loss : GL[level];
      const rim = fitRim(size?.W ?? 375, d.cols, RIM);
      let anims = [];
      return {
        cols: d.cols, rows: d.rows, rim, dockH: 70, moves: d.moves, par: d.par, time: d.time, total: 60,
        board: (cell) => { const b = glBoard(d, cell, state, rim); anims = b.anims; return b.el; },
        dock: (dock) => buttons(dock, ["↶ Undo", "↺ Reset"]),
        after: () => anims.forEach((f) => f()),
      };
    },
  };
})();
