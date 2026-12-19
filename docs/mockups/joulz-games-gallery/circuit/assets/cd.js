/* Circuit Duel gallery mockups: the shared kit and every scene. Plain script (no modules), so the pages open from
   file://. It draws the real game: assets/data.js is deal 1583049006 (Normal) replayed through the real sim
   (scripts/joulz-gallery/circuit-data.ts), the same runs TODAY shows, so every mockup has TODAY's board at that moment.
   One clock drives every phone; window.__freeze(t) draws every phone at time t (the PNGs), and Reduce Motion shows
   each scene's still. Game art is drawn in code (no images). */
(function () {
  "use strict";
  const CD = (window.CD = window.CD || {});
  const D = window.CIRCUIT_DATA;
  CD.D = D;
  const phones = [];
  let frozen = null;
  const t0 = performance.now();
  const reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------------------------------------------------------------- helpers */
  const N = 1, E = 2, S = 4, W = 8, CROSS = 15;
  const DX = { 1: 0, 2: 1, 4: 0, 8: -1 }, DY = { 1: -1, 2: 0, 4: 1, 8: 0 }, OPP = { 1: 4, 2: 8, 4: 1, 8: 2 };
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const seg = (t, a, b) => clamp((t - a) / (b - a), 0, 1);
  const lerp = (a, b, k) => a + (b - a) * k;
  const easeOut = (k) => 1 - Math.pow(1 - clamp(k, 0, 1), 3);
  CD.seg = seg;
  function hash(n) { let x = (n | 0) * 374761393 + 668265263; x = (x ^ (x >>> 13)) * 1274126177; x ^= x >>> 16; return ((x >>> 0) % 100000) / 100000; }
  function rrect(c, x, y, w, h, r) {
    c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r);
    c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
  }
  function mix(a, b, k) {
    const pa = a.match(/\w\w/g).map((h) => parseInt(h, 16)), pb = b.match(/\w\w/g).map((h) => parseInt(h, 16));
    return "rgb(" + pa.map((v, i) => Math.round(lerp(v, pb[i], k))).join(",") + ")";
  }
  const GOLD = "#F2C75C", GOLD_HI = "#FFE9A8", GOLD_DEEP = "#C99A2E", GOLD_DIM = "#7A5A1C", CYAN = "#4FE3FF", RED = "#FF3B5C";
  const STEEL = "#5D6276", STEEL_HI = "#A3A9C0", INK = "#06070B";

  /* Every piece of canvas text goes through CD.text, so the gallery script can read every size and string. */
  window.__canvasText = window.__canvasText || new Map();
  CD.text = function (c, s, x, y, size, o) {
    o = o || {};
    c.save();
    c.font = `${o.weight || 800} ${size}px Archivo, system-ui, sans-serif`;
    if ("letterSpacing" in c && o.track) c.letterSpacing = o.track + "px";
    c.textAlign = o.align || "center";
    c.textBaseline = o.base || "middle";
    if (o.shadow) { c.shadowColor = o.shadow; c.shadowBlur = o.blur == null ? 12 : o.blur; }
    if (o.stroke) { c.lineWidth = o.strokeW || 4; c.strokeStyle = o.stroke; c.lineJoin = "round"; c.strokeText(s, x, y); }
    c.fillStyle = o.color || "#EEF2FF";
    c.fillText(s, x, y);
    c.restore();
    const k = s + "@" + Math.round(size);
    if (!window.__canvasText.has(k)) window.__canvasText.set(k, { s, size });
  };

  /* ---------------------------------------------------------------- layout
     Round 2 (Joe, 14 Dec 2026): the board takes every pixel between the HUD and the OVERDRIVE strip. The width is the
     limit for a square tile (6 across, 8 px margins), so the extra height goes into TALLER tiles (cw x ch, ch >= cw):
     the board stays 6 x 8, full width, and runs down to 14 px above a slim OVERDRIVE strip (room for a source socket on its bottom edge); nothing is left over. Should
     a screen ever give less height than width, the tiles stay square and the board centres (cs = min). */
  CD.layout = function (Wd, H) {
    const A = H - 60;
    const tall = H >= 800;
    const home = tall ? 34 : 0;
    const hudH = tall ? 58 : 48;
    const m = 8;
    const odH = tall ? 52 : 44;
    const odB = A - (home ? home + 8 : 12);
    const odY = odB - odH;
    const by = hudH + 4;
    const cw = (Wd - 2 * m) / 6;
    let ch = (odY - 14 - by) / 8; // 14 px: room for a source socket on the bottom edge
    let bx = m, bw = 6 * cw;
    let cwUse = cw;
    if (ch < cw) { cwUse = ch; bw = 6 * ch; bx = (Wd - bw) / 2; }
    const bh = 8 * ch;
    return { W: Wd, A, tall, home, hudH, m, cw: cwUse, ch, c: Math.min(cwUse, ch), bx, by, bw, bh, od: { x: m, y: odY, w: Wd - 2 * m, h: odH } };
  };

  /* ---------------------------------------------------------------- the backdrop: a PCB that runs to every edge */
  const pcbCache = new Map();
  function pcb(c, L, dpr) {
    const key = L.W + "x" + L.A + "@" + dpr;
    let img = pcbCache.get(key);
    if (!img) {
      img = document.createElement("canvas");
      img.width = Math.round(L.W * dpr); img.height = Math.round(L.A * dpr);
      const g = img.getContext("2d");
      g.scale(dpr, dpr);
      const bg = g.createLinearGradient(0, 0, 0, L.A);
      bg.addColorStop(0, "#0A0B11"); bg.addColorStop(0.5, "#07080C"); bg.addColorStop(1, "#0A0906");
      g.fillStyle = bg; g.fillRect(0, 0, L.W, L.A);
      // Etched traces on a 12 px grid: straight runs with 45 degree bends and vias, a hash of their index.
      g.lineCap = "round"; g.lineJoin = "round";
      for (let i = 0; i < 70; i++) {
        let x = Math.round(hash(i * 11 + 1) * L.W / 12) * 12, y = Math.round(hash(i * 11 + 2) * L.A / 12) * 12;
        const horiz = hash(i * 11 + 3) < 0.5;
        g.strokeStyle = `rgba(226,192,122,${0.06 + 0.05 * hash(i * 11 + 4)})`;
        g.lineWidth = hash(i * 11 + 5) < 0.3 ? 2.5 : 1.5;
        g.beginPath(); g.moveTo(x, y);
        for (let k = 0; k < 3; k++) {
          const len = 24 + Math.round(hash(i * 11 + 6 + k) * 6) * 12;
          if ((k % 2 === 0) === horiz) x += len * (hash(i * 7 + k) < 0.5 ? -1 : 1); else y += len * (hash(i * 5 + k) < 0.5 ? -1 : 1);
          g.lineTo(x, y);
          if (k < 2) { const d = 12 * (hash(i * 3 + k) < 0.5 ? -1 : 1); x += d; y += d; g.lineTo(x, y); }
        }
        g.stroke();
        g.fillStyle = "rgba(226,192,122,0.16)";
        g.beginPath(); g.arc(x, y, 2.6, 0, Math.PI * 2); g.fill();
        g.fillStyle = "#07080C";
        g.beginPath(); g.arc(x, y, 1.1, 0, Math.PI * 2); g.fill();
      }
      const v = g.createRadialGradient(L.W / 2, L.A * 0.45, L.A * 0.2, L.W / 2, L.A * 0.45, L.A * 0.75);
      v.addColorStop(0, "rgba(0,0,0,0)"); v.addColorStop(1, "rgba(0,0,0,0.45)");
      g.fillStyle = v; g.fillRect(0, 0, L.W, L.A);
      pcbCache.set(key, img);
    }
    c.drawImage(img, 0, 0, L.W, L.A);
  }

  /* ---------------------------------------------------------------- wires
     Round 3 (Joe, 14 Dec 2026): every wire sits inside its own tile. A wire is a list of points in the tile's own frame
     (origin at its centre, cw x ch): each end EXACTLY at the middle of a tile edge, a straight a line between two, a
     corner a quarter ellipse round the tile corner the two ends share (radii cw/2 and ch/2, so its tangent at each end is
     square to that edge), sampled finely, each end leaving its edge square. Every stroke on it uses butt ends, so nothing runs past the edge; the widest
     stroke is half the narrow side's 0.32, inside every curve's tightest bend (min(cw,ch)^2 / (2 max) > 0.16 min). The
     gallery script tests every shape at every tile size (CD.wireLines, scripts/joulz-gallery/circuit-gallery.ts). */
  const CORNER_STEPS = 64;
  function wireLines(m, cw, ch) {
    if (ch == null) ch = cw;
    const hx = cw / 2, hy = ch / 2;
    const end = (sd) => [DX[sd] * hx, DY[sd] * hy];
    if (m === CROSS) return [[end(N), end(S)], [end(W), end(E)]];
    const sides = [N, E, S, W].filter((s) => (m & s) !== 0);
    if (sides.length !== 2) return [];
    const [a, b] = sides;
    const pa = end(a), pb = end(b);
    if (OPP[a] === b) return [[pa, pb]];
    const kx = pa[0] + pb[0], ky = pa[1] + pb[1];
    const ta = Math.atan2((pa[1] - ky) / hy, (pa[0] - kx) / hx), tb = Math.atan2((pb[1] - ky) / hy, (pb[0] - kx) / hx);
    let dt = tb - ta;
    while (dt > Math.PI) dt -= 2 * Math.PI;
    while (dt < -Math.PI) dt += 2 * Math.PI;
    const arc = [];
    for (let i = 0; i <= CORNER_STEPS; i++) { const t = ta + (dt * i) / CORNER_STEPS; arc.push([kx + Math.cos(t) * hx, ky + Math.sin(t) * hy]); }
    // Each end leaves its edge square: the first and last steps run straight along the edge's normal (as long as the
    // arc's own first step), so a butt end lies flat on the edge and its stroke never tilts past it.
    const stub = (p, q, sd) => { const d = Math.hypot(q[0] - p[0], q[1] - p[1]); return [p[0] - DX[sd] * d, p[1] - DY[sd] * d]; };
    const pts = [pa, stub(pa, arc[1], a)].concat(arc.slice(2, -2), [stub(pb, arc[CORNER_STEPS - 1], b), pb]);
    return pts.length ? [pts] : [];
  }
  CD.wireLines = wireLines;
  /* The wire as a canvas path. rot (a turn in progress) turns it in the tile's own unit square, so the ends stay on the
     circle inscribed in the tile; the caller clips a turning wire to its tile. */
  function wirePath(c, m, cw, ch, rot) {
    if (ch == null) ch = cw;
    const cs = Math.cos(rot || 0), sn = Math.sin(rot || 0);
    c.beginPath();
    for (const pts of wireLines(m, cw, ch)) pts.forEach(([x, y], i) => {
      let px = x, py = y;
      if (rot) { const ux = x / cw, uy = y / ch; px = (ux * cs - uy * sn) * cw; py = (ux * sn + uy * cs) * ch; }
      i ? c.lineTo(px, py) : c.moveTo(px, py);
    });
  }
  CD.wirePath = wirePath;
  /* The wire looks. Copper when unpowered (dim, a dull sheen); gold when live; gold cooling to amber as its fuse runs;
     a white flash as a new tile is laid; dark ash when the circuit dies. */
  const COPPER = { edge: "#1C0D05", body: "#5A3520", hi: "rgba(196,132,90,0.38)" };
  /* A wire set into its panel: the groove, the wire's dark edge, its body (with glow when powered), the light on top.
     A cross draws its second wire over a bridge gap, so it reads as two wires. Every stroke ends square (butt) on the
     tile's edge; the groove (WIRE_W of the narrow side) is the widest. */
  const WIRE_W = 0.32;
  CD.WIRE_W = WIRE_W;
  function cable(c, m, cw, ch, look, rot) {
    const s = Math.min(cw, ch);
    const parts = m === CROSS ? [N | S, E | W] : [m];
    c.save();
    c.lineCap = "butt"; c.lineJoin = "round";
    parts.forEach((pm, i) => {
      if (i === 1) { // the bridge: the groove of the first wire cut where the second jumps it
        c.save(); c.strokeStyle = "#020203"; c.lineWidth = s * 0.34;
        c.beginPath(); c.moveTo(-cw * 0.2, 0); c.lineTo(cw * 0.2, 0); c.stroke(); c.restore();
      }
      // The groove cut into the panel, with a faint rim.
      c.strokeStyle = "rgba(255,255,255,0.05)"; c.lineWidth = s * WIRE_W; wirePath(c, pm, cw, ch, rot); c.stroke();
      c.strokeStyle = "#020203"; c.lineWidth = s * 0.3; wirePath(c, pm, cw, ch, rot); c.stroke();
      c.strokeStyle = look.edge || "#000"; c.lineWidth = s * (look.w || 0.17); wirePath(c, pm, cw, ch, rot); c.stroke();
      if (look.glow) { c.save(); c.shadowColor = look.glow; c.shadowBlur = look.blur || 14; }
      c.strokeStyle = look.body; c.lineWidth = s * ((look.w || 0.17) - 0.04); wirePath(c, pm, cw, ch, rot); c.stroke();
      if (look.glow) c.restore();
      c.strokeStyle = look.hi; c.lineWidth = s * (look.hiW || 0.04); wirePath(c, pm, cw, ch, rot); c.stroke();
    });
    c.restore();
  }
  CD.cable = cable;
  /* The copper terminals: a small plate on the middle of each edge the wire meets, flush with the tile's edge, so where
     the wire starts and ends is unmistakable. */
  function pads(c, m, cw, ch, colour) {
    const s = Math.min(cw, ch);
    c.fillStyle = colour;
    for (const sd of [N, E, S, W]) {
      if (!(m & sd)) continue;
      const d = 3, w = DX[sd] ? d : s * WIRE_W, hh = DX[sd] ? s * WIRE_W : d;
      const x = DX[sd] ? DX[sd] * (cw / 2 - d / 2) : 0, y = DY[sd] ? DY[sd] * (ch / 2 - d / 2) : 0;
      c.fillRect(x - w / 2, y - hh / 2, w, hh);
    }
  }
  CD.pads = pads;
  /* One tile's wire as the board draws it (origin at the tile's centre): the cable, then its terminals; a wire caught
     mid-turn is clipped to its tile, so even the 0.1 s turn never reaches the next one. */
  function tileWire(c, m, cw, ch, look, rot) {
    c.save();
    if (rot) { c.beginPath(); c.rect(-cw / 2, -ch / 2, cw, ch); c.clip(); }
    cable(c, m, cw, ch, look, rot);
    if (!rot) pads(c, m, cw, ch, look.pad);
    c.restore();
  }
  CD.tileWire = tileWire;
  /* The route preview's dashed light along a tile's wire (butt-ended dashes, so none runs past the edge). */
  function routeWire(c, m, cw, ch) {
    c.save(); c.setLineDash([5, 6]); c.lineCap = "butt"; c.lineJoin = "round";
    c.strokeStyle = GOLD_HI; c.lineWidth = 2.4; wirePath(c, m, cw, ch); c.stroke(); c.restore();
  }
  CD.routeWire = routeWire;
  /* The win's surge: a white-gold light along a tile's wire, a (0..1) its strength. */
  function surgeWire(c, m, cw, ch, a) {
    c.save(); c.lineCap = "butt"; c.lineJoin = "round";
    c.shadowColor = "#FFFFFF"; c.shadowBlur = 22 * a; c.globalAlpha = a;
    c.strokeStyle = "#FFF8E0"; c.lineWidth = Math.min(cw, ch) * 0.16; wirePath(c, m, cw, ch); c.stroke();
    c.restore();
  }
  CD.surgeWire = surgeWire;
  /* The reveal's run, one tile of it: fresh gold, overdrive white-hot, loops cyan, with a light along its top. */
  function runWire(c, m, cell, st) {
    c.save(); c.lineCap = "butt"; c.lineJoin = "round";
    const col = !st.fresh ? CYAN : st.od ? "#FFF6D8" : GOLD;
    c.shadowColor = !st.fresh ? CYAN : st.od ? "#FFFFFF" : GOLD; c.shadowBlur = st.od ? 14 : 9;
    c.strokeStyle = col; c.lineWidth = cell * (st.od ? 0.15 : 0.13); wirePath(c, m, cell); c.stroke();
    c.shadowBlur = 0; c.strokeStyle = st.od ? "#FFFFFF" : "rgba(255,250,230,0.7)"; c.lineWidth = cell * 0.04; wirePath(c, m, cell); c.stroke();
    c.restore();
  }
  CD.runWire = runWire;
  /* A raised panel: a drop shadow, a face lit from above, a bevel (light top and left, dark bottom and right). warm
     (0..1) lights the face from the wire inside it; tone "ahead" gives the panel the pulse heads into a gold face. */
  function panel(c, px, py, cw, ch, o) {
    o = o || {};
    const x = px + 2.5, y = py + 2.5, w = cw - 5, h = ch - 5, r = 8;
    c.save();
    rrect(c, x, y + 2, w, h, r); c.fillStyle = "rgba(0,0,0,0.65)"; c.fill();
    rrect(c, x, y, w, h, r);
    const g = c.createLinearGradient(0, y, 0, y + h);
    if (o.ahead) { g.addColorStop(0, "#3A3018"); g.addColorStop(1, "#1E180B"); }
    else if (o.dead) { g.addColorStop(0, "#14141A"); g.addColorStop(1, "#0B0B10"); }
    else { g.addColorStop(0, "#242736"); g.addColorStop(0.55, "#191B27"); g.addColorStop(1, "#11121A"); }
    c.fillStyle = g; c.fill();
    if (o.warm > 0) {
      const rg = c.createRadialGradient(x + w / 2, y + h / 2, 0, x + w / 2, y + h / 2, Math.max(w, h) * 0.7);
      rg.addColorStop(0, `rgba(242,199,92,${0.2 * o.warm})`); rg.addColorStop(1, "rgba(242,199,92,0)");
      c.fillStyle = rg; c.fill();
    }
    // Bevel: a light top-left edge, a dark bottom-right edge.
    c.lineWidth = 1.2;
    c.strokeStyle = o.ahead ? "rgba(255,226,150,0.35)" : "rgba(255,255,255,0.13)";
    c.beginPath(); c.moveTo(x + 1, y + h - r); c.lineTo(x + 1, y + r); c.arcTo(x + 1, y + 1, x + r, y + 1, r - 1); c.lineTo(x + w - r, y + 1); c.stroke();
    c.strokeStyle = "rgba(0,0,0,0.55)";
    c.beginPath(); c.moveTo(x + w - 1, y + r); c.lineTo(x + w - 1, y + h - r); c.arcTo(x + w - 1, y + h - 1, x + w - r, y + h - 1, r - 1); c.lineTo(x + r, y + h - 1); c.stroke();
    c.restore();
  }
  /* A small spark where two live tiles join: a white-gold star with two short arcs, flickering. */
  function joinSpark(c, x, y, s, seed, k) {
    const fl = 0.6 + 0.4 * hash(seed);
    const r = s * 0.11 * fl * (k == null ? 1 : k);
    c.save();
    const g = c.createRadialGradient(x, y, 0, x, y, r * 2.6);
    g.addColorStop(0, "rgba(255,255,255,0.95)"); g.addColorStop(0.35, "rgba(255,226,150,0.55)"); g.addColorStop(1, "rgba(242,199,92,0)");
    c.fillStyle = g; c.beginPath(); c.arc(x, y, r * 2.6, 0, Math.PI * 2); c.fill();
    c.fillStyle = "#FFFFFF";
    c.beginPath();
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + hash(seed + 3) * 0.6, rr = i % 2 ? r * 0.35 : r * 1.25;
      i ? c.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr) : c.moveTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
    }
    c.closePath(); c.fill();
    c.restore();
  }

  /* ---------------------------------------------------------------- lightning */
  function bolt(c, x1, y1, x2, y2, seed, o) {
    o = o || {};
    const n = o.n || 7, jag = o.jag == null ? 0.22 : o.jag;
    const dx = x2 - x1, dy = y2 - y1, len = Math.hypot(dx, dy) || 1, nx = -dy / len, ny = dx / len;
    const pts = [[x1, y1]];
    for (let i = 1; i < n; i++) {
      const k = i / n, off = (hash(seed * 31 + i) - 0.5) * 2 * jag * len * Math.sin(Math.PI * k);
      pts.push([x1 + dx * k + nx * off, y1 + dy * k + ny * off]);
    }
    pts.push([x2, y2]);
    c.save();
    c.lineCap = "round"; c.lineJoin = "round";
    c.shadowColor = o.glow || GOLD; c.shadowBlur = o.blur || 10;
    c.strokeStyle = o.colour || "rgba(255,240,200,0.9)"; c.lineWidth = o.w || 1.6;
    c.beginPath(); pts.forEach((p, i) => (i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]))); c.stroke();
    c.shadowBlur = 0; c.strokeStyle = "rgba(255,255,255,0.95)"; c.lineWidth = (o.w || 1.6) * 0.45; c.stroke();
    c.restore();
  }


  /* ---------------------------------------------------------------- the board */
  function cellXY(L, x, y) { return [L.bx + (x + 0.5) * L.cw, L.by + (y + 0.5) * L.ch]; }
  CD.cellXY = cellXY;
  /* The look of one wire from its state (sp: ticks since the pulse used it, -1 never; ld: ticks since laid). */
  function wireLook(f, sp, ld, tint) {
    if (tint && tint.kind === "dead") {
      return { edge: "#0A0706", body: mix("5A3520", "141010", tint.k), hi: tint.ember ? `rgba(255,110,60,${0.7 * tint.ember})` : `rgba(214,150,104,${0.45 * (1 - tint.k) + 0.04})`, pad: "#1A1412", warm: 0 };
    }
    if (tint && tint.kind === "power") {
      return { edge: mix("2A1408", "6B4A10", tint.k), body: mix("5A3520", "F2C75C", tint.k), hi: mix("D69668", "FFF6D8", tint.k), glow: tint.k > 0.3 ? GOLD : null, blur: 14 * tint.k, pad: mix("4A2A16", "C99A2E", tint.k), warm: tint.k };
    }
    if (sp >= 0) {
      // Live: glowing gold, cooling to amber as its fuse runs down (4 s), flickering before the tile is replaced.
      const a = clamp(sp / 240, 0, 1);
      const late = a > 0.72 && Math.floor(f.t / 6) % 2 === 1;
      const body = a < 0.3 ? mix("FFF0C4", "F2C75C", a / 0.3) : mix("F2C75C", "D69A3A", (a - 0.3) / 0.7);
      return { edge: "#5A3A08", body: late ? "#A8742C" : body, hi: late ? "rgba(255,200,140,0.5)" : "rgba(255,252,236,0.95)", glow: late ? null : GOLD, blur: 20 * (1 - a) + 6, pad: "#C99A2E", warm: late ? 0.2 : 1 - 0.6 * a };
    }
    const fresh = ld >= 0 && ld < 24 ? 1 - ld / 24 : 0;
    if (fresh) return { edge: mix("2A1408", "8A8070", fresh), body: mix("5A3520", "FFFFFF", fresh), hi: "#FFFFFF", glow: "#FFFFFF", blur: 14 * fresh, pad: "#6A4028", warm: 0.4 * fresh };
    return Object.assign({ pad: "#4A2A16", warm: 0 }, COPPER);
  }

  function board(c, L, f, o) {
    o = o || {};
    const cw = L.cw, ch = L.ch, s = L.c;
    // The tray the panels sit in: dark, recessed, gold-lit while overdrive is held (or by a finish).
    const lit = o.frameLit != null ? o.frameLit : f.od ? 1 : 0;
    rrect(c, L.bx - 5, L.by - 5, L.bw + 10, L.bh + 10, 13);
    c.fillStyle = "#050508"; c.fill();
    c.save();
    if (lit > 0) { c.shadowColor = o.frameColour || GOLD; c.shadowBlur = 18 * lit; }
    c.strokeStyle = lit > 0 ? `rgba(242,199,92,${0.35 + 0.5 * lit})` : "#262836";
    if (o.frameColour && lit > 0) c.strokeStyle = o.frameColour;
    c.lineWidth = 2; c.stroke();
    c.restore();

    const route = f.route || { cells: [], end: null };
    const ahead = route.cells[0] || (!f.p && !f.ended ? { x: f.src.x, y: f.src.y } : null);
    const looks = [];
    for (let y = 0; y < 8; y++)
      for (let x = 0; x < 6; x++) {
        const i = y * 6 + x;
        const m = f.g[i];
        const px = L.bx + x * cw, py = L.by + y * ch;
        const isAhead = ahead && ahead.x === x && ahead.y === y && !f.ended;
        const sp = f.sp[i], ld = f.ld[i], tn = f.tn[i];
        const tint = o.tint ? o.tint(x, y, i) : null;
        const look = wireLook(f, sp, ld, tint);
        looks[i] = look;
        panel(c, px, py, cw, ch, { ahead: isAhead, warm: look.warm, dead: tint && tint.kind === "dead" && tint.k > 0.5 });
        c.save();
        c.translate(px + cw / 2, py + ch / 2);
        const rot = tn >= 0 && tn < 6 ? (-Math.PI / 2) * Math.pow(1 - tn / 6, 2) : 0;
        tileWire(c, m, cw, ch, look, rot);
        c.restore();
        // The fuse: a thin ring in the panel's corner, the time left before a live tile is replaced.
        if (sp >= 0 && !(tint && tint.kind)) {
          const a = clamp(sp / 240, 0, 1);
          c.save();
          c.strokeStyle = a > 0.72 ? "rgba(255,59,92,0.9)" : "rgba(242,199,92,0.75)";
          c.lineWidth = 2; c.lineCap = "round";
          c.beginPath(); c.arc(px + cw - 12, py + 12, 4.5, -Math.PI / 2, -Math.PI / 2 + 2 * Math.PI * (1 - a)); c.stroke();
          c.restore();
        }
        if (isAhead) {
          // The panel the pulse heads into: gold corner brackets (turn it now).
          c.save(); c.strokeStyle = GOLD; c.lineWidth = 2.5; c.shadowColor = GOLD; c.shadowBlur = 8;
          const q = 5, r = s * 0.24;
          for (const [sx, sy] of [[0, 0], [1, 0], [0, 1], [1, 1]]) {
            const cx = px + q + sx * (cw - 2 * q), cy = py + q + sy * (ch - 2 * q), ux = sx ? -1 : 1, uy = sy ? -1 : 1;
            c.beginPath(); c.moveTo(cx, cy + uy * r); c.lineTo(cx, cy); c.lineTo(cx + ux * r, cy); c.stroke();
          }
          c.restore();
        }
      }

    // A spark where two live tiles join (both powered, their wires meeting at the shared edge).
    if (!o.noJoins) {
      for (let y = 0; y < 8; y++)
        for (let x = 0; x < 6; x++) {
          const i = y * 6 + x, m = f.g[i];
          const on = (j) => (o.tint ? (looks[j].glow && looks[j].warm > 0.5) : f.sp[j] >= 0 && f.sp[j] < 230);
          if (!on(i)) continue;
          if (x < 5 && (m & E) && (f.g[i + 1] & W) && on(i + 1)) joinSpark(c, L.bx + (x + 1) * cw, L.by + (y + 0.5) * ch, s, i * 7 + Math.floor(f.t / 3), o.joinK);
          if (y < 7 && (m & S) && (f.g[i + 6] & N) && on(i + 6)) joinSpark(c, L.bx + (x + 0.5) * cw, L.by + (y + 1) * ch, s, i * 11 + Math.floor(f.t / 3), o.joinK);
        }
    }

    // The route ahead: the next two tiles' wire as a faint dashed light; a red ring where it would burn out.
    if (!f.ended && !o.noRoute) {
      for (let k = 1; k < route.cells.length; k++) {
        const r = route.cells[k];
        c.save(); c.translate(...cellXY(L, r.x, r.y)); c.globalAlpha = k === 1 ? 0.85 : 0.5;
        routeWire(c, r.from | r.to, cw, ch); c.restore();
      }
      if (route.end && (f.p || f.wait > 0)) {
        const e = route.end, k = 0.5 + 0.5 * Math.sin(f.t / 5);
        rrect(c, L.bx + e.x * cw + 5, L.by + e.y * ch + 5, cw - 10, ch - 10, 8);
        c.strokeStyle = `rgba(255,59,92,${0.5 + 0.4 * k})`; c.lineWidth = 2.2; c.stroke();
      }
    }

    // The waiting source: a gold socket on the board's edge, its countdown as a ring and a number.
    if (!f.p && !f.ended && !o.noSource) {
      const [cx, cy] = cellXY(L, f.src.x, f.src.y);
      const sx = cx + DX[f.src.side] * (cw / 2), sy = cy + DY[f.src.side] * (ch / 2);
      const total = f.burn ? 120 : 156, k = 1 - clamp(f.wait / total, 0, 1), pul = 0.5 + 0.5 * Math.sin(f.t / 4);
      c.save();
      c.fillStyle = "#0A0B10"; c.beginPath(); c.arc(sx, sy, 13, 0, Math.PI * 2); c.fill();
      c.strokeStyle = "rgba(242,199,92,0.25)"; c.lineWidth = 3; c.beginPath(); c.arc(sx, sy, 11, 0, Math.PI * 2); c.stroke();
      c.strokeStyle = GOLD; c.shadowColor = GOLD; c.shadowBlur = 10;
      c.beginPath(); c.arc(sx, sy, 11, -Math.PI / 2, -Math.PI / 2 + 2 * Math.PI * k); c.stroke();
      c.fillStyle = GOLD_HI; c.shadowBlur = 16 + 8 * pul;
      c.beginPath(); c.arc(sx, sy, 5 + 1.5 * pul, 0, Math.PI * 2); c.fill();
      c.restore();
      const inward = [-DX[f.src.side], -DY[f.src.side]];
      CD.text(c, (f.wait / 60).toFixed(1), sx + inward[0] * 30 + (inward[0] ? 0 : 26), sy + inward[1] * 30, 13, { color: GOLD_HI, stroke: INK, strokeW: 4, weight: 900 });
    }

    // The pulse: a white-hot spark with live arcs; in overdrive bigger, whiter, with more arcs.
    if (f.p && f.p.q && !o.noPulse) {
      const qx = L.bx + f.p.q[0] * cw, qy = L.by + f.p.q[1] * ch;
      const od = f.od === 1, R = s * (od ? 0.5 : 0.4);
      const g = c.createRadialGradient(qx, qy, 0, qx, qy, R);
      g.addColorStop(0, od ? "rgba(255,255,255,0.95)" : "rgba(255,246,214,0.9)");
      g.addColorStop(0.25, od ? "rgba(255,236,170,0.6)" : "rgba(242,199,92,0.45)");
      g.addColorStop(1, "rgba(242,199,92,0)");
      c.fillStyle = g; c.beginPath(); c.arc(qx, qy, R, 0, Math.PI * 2); c.fill();
      const arcs = od ? 5 : 3;
      for (let j = 0; j < arcs; j++) {
        const a = hash(f.t * 13 + j) * Math.PI * 2, d = s * (od ? 0.42 : 0.3) * (0.7 + 0.5 * hash(f.t * 17 + j));
        bolt(c, qx, qy, qx + Math.cos(a) * d, qy + Math.sin(a) * d, f.t * 7 + j, { n: 4, jag: 0.35, w: od ? 1.6 : 1.2 });
      }
      c.save(); c.shadowColor = od ? "#FFFFFF" : GOLD; c.shadowBlur = od ? 26 : 16;
      c.fillStyle = "#FFFFFF"; c.beginPath(); c.arc(qx, qy, s * (od ? 0.14 : 0.115), 0, Math.PI * 2); c.fill();
      c.restore();
      c.fillStyle = od ? "#FFF6D8" : GOLD; c.beginPath(); c.arc(qx, qy, s * 0.06, 0, Math.PI * 2); c.fill();
      // Juice: +1 on each fresh tile, and every 8 in a row a small streak word, both by the pulse.
      if (f.fAge >= 0 && f.fAge < 26 && !o.noJuice) {
        const k = f.fAge / 26;
        c.save(); c.globalAlpha = 1 - k;
        CD.text(c, "+1", qx + s * 0.42, qy - s * 0.3 - 14 * k, 14, { color: GOLD_HI, stroke: INK, strokeW: 4, weight: 900 });
        c.restore();
      }
      if (f.streak > 0 && f.streak % 8 === 0 && f.fAge >= 0 && f.fAge < 50 && !o.noJuice) {
        c.save(); c.globalAlpha = 1 - f.fAge / 50;
        CD.text(c, "STREAK " + f.streak, clamp(qx, L.bx + 50, L.bx + L.bw - 50), qy + s * 0.62 + 8, 14, { color: CYAN, stroke: INK, strokeW: 4, weight: 900 });
        c.restore();
      }
    }
  }
  CD.board = board;

  /* ---------------------------------------------------------------- the burn-out, drawn on its own tile */
  function burnFx(c, L, bx, by, age, o) {
    o = o || {};
    const cell = L.c, px = L.bx + bx * L.cw, py = L.by + by * L.ch, cx = px + L.cw / 2, cy = py + L.ch / 2;
    if (age < 0) return;
    const fl = clamp(1 - age / 45, 0, 1);
    if (fl > 0) {
      rrect(c, px + 2.5, py + 2.5, L.cw - 5, L.ch - 5, 8);
      c.save(); c.shadowColor = RED; c.shadowBlur = 24 * fl; c.fillStyle = `rgba(255,59,92,${0.62 * fl + 0.12})`; c.fill(); c.restore();
    } else {
      rrect(c, px + 2.5, py + 2.5, L.cw - 5, L.ch - 5, 8);
      c.fillStyle = "rgba(255,59,92,0.12)"; c.fill();
    }
    // Scorch cracks out from the centre (they stay while the banner of smoke rises).
    c.save(); c.strokeStyle = `rgba(20,8,8,${0.75})`; c.lineWidth = 1.6; c.lineCap = "round";
    for (let j = 0; j < 6; j++) {
      const a = (j / 6) * Math.PI * 2 + hash(bx * 9 + by + j) * 0.8, r1 = cell * 0.12, r2 = cell * (0.3 + 0.12 * hash(j + 5));
      c.beginPath(); c.moveTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1);
      c.lineTo(cx + Math.cos(a + 0.2) * (r1 + r2) / 2, cy + Math.sin(a + 0.2) * (r1 + r2) / 2);
      c.lineTo(cx + Math.cos(a) * r2, cy + Math.sin(a) * r2); c.stroke();
    }
    c.restore();
    // Sparks thrown out of the tile (falling), then smoke rising.
    const t = age / 60;
    for (let j = 0; j < 16; j++) {
      const a = hash(j * 3 + 1) * Math.PI * 2, sp = cell * (1.2 + 1.6 * hash(j * 3 + 2));
      const x = cx + Math.cos(a) * sp * t, y = cy + Math.sin(a) * sp * t + 140 * t * t;
      const life = 0.5 + 0.6 * hash(j * 3 + 3);
      if (t > life) continue;
      c.fillStyle = j % 3 ? `rgba(255,200,120,${1 - t / life})` : `rgba(255,90,90,${1 - t / life})`;
      c.fillRect(x - 1.5, y - 1.5, 3, 3);
    }
    for (let j = 0; j < 5; j++) {
      const k = seg(age, 6 + j * 6, 90 + j * 6);
      if (k <= 0 || k >= 1) continue;
      const x = cx + (hash(j + 40) - 0.5) * cell * 0.6 + Math.sin(k * 4 + j) * 6, y = cy - k * cell * 1.1;
      const r = cell * (0.14 + 0.3 * k);
      const g = c.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, `rgba(70,68,80,${0.42 * (1 - k)})`); g.addColorStop(1, "rgba(70,68,80,0)");
      c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill();
    }
    if (o.word && age < (o.wordFor || 70)) {
      const k = age / (o.wordFor || 70);
      c.save(); c.globalAlpha = k < 0.8 ? 1 : (1 - k) / 0.2;
      const wy = by === 0 ? cy + L.ch * 0.78 : cy - L.ch * 0.72;
      const wx = clamp(cx, L.bx + 60, L.bx + L.bw - 60);
      CD.text(c, o.word, wx, wy - 6 * k, 15, { color: "#FF6A7E", stroke: INK, strokeW: 5, weight: 900, shadow: "rgba(255,59,92,0.6)", blur: 10 });
      c.restore();
    }
  }
  CD.burnFx = burnFx;

  /* ---------------------------------------------------------------- the HUD: one big figure (fresh tiles) */
  function boltShape(c, x, y, h) {
    const w = h * 0.62;
    c.beginPath();
    c.moveTo(x + w * 0.62, y); c.lineTo(x + w * 0.08, y + h * 0.56); c.lineTo(x + w * 0.46, y + h * 0.56);
    c.lineTo(x + w * 0.3, y + h); c.lineTo(x + w * 0.94, y + h * 0.4); c.lineTo(x + w * 0.54, y + h * 0.4); c.closePath();
  }
  function hud(c, L, f, o) {
    o = o || {};
    const H = L.hudH;
    const g = c.createLinearGradient(0, 0, 0, H + 6);
    g.addColorStop(0, "rgba(4,5,8,0.92)"); g.addColorStop(1, "rgba(4,5,8,0)");
    c.fillStyle = g; c.fillRect(0, 0, L.W, H + 6);
    // Sparks: three bolts, the lost ones dark (a fresh loss cracks red).
    const bh = L.tall ? 24 : 20, total = o.ofSparks || 3;
    for (let i = 0; i < total; i++) {
      const x = 14 + i * (bh * 0.62 + 7), y = (H - bh) / 2 - (L.tall ? 3 : 2);
      const alive = i < f.sparks;
      const justLost = !alive && i === f.sparks && o.lostAge != null && o.lostAge < 50;
      boltShape(c, x, y, bh);
      c.save();
      if (alive) {
        const bg = c.createLinearGradient(x, y, x, y + bh);
        bg.addColorStop(0, "#FFF0C4"); bg.addColorStop(0.5, GOLD); bg.addColorStop(1, GOLD_DEEP);
        c.fillStyle = bg; c.shadowColor = GOLD; c.shadowBlur = o.sparkGlow ? 18 : 8; c.fill();
      } else if (justLost) {
        const k = o.lostAge / 50;
        c.fillStyle = `rgba(255,59,92,${0.9 * (1 - k) + 0.1})`; c.shadowColor = RED; c.shadowBlur = 16 * (1 - k); c.fill();
        c.strokeStyle = INK; c.lineWidth = 1.6; c.beginPath(); c.moveTo(x + 2, y + bh * 0.3); c.lineTo(x + bh * 0.4, y + bh * 0.55); c.lineTo(x + bh * 0.2, y + bh * 0.75); c.stroke();
      } else {
        c.strokeStyle = "#3A3E52"; c.lineWidth = 1.4; c.stroke();
        c.fillStyle = "#13141C"; c.fill();
      }
      c.restore();
    }
    // Fresh tiles: the big figure, centred.
    const big = L.tall ? 38 : 31, cy = L.tall ? 23 : 19;
    const pop = f.fAge >= 0 && f.fAge < 12 ? 1 + 0.08 * (1 - f.fAge / 12) : 1;
    const scale = (o.bigScale || 1) * pop;
    c.save(); c.translate(L.W / 2, cy); c.scale(scale, scale);
    CD.text(c, String(f.fresh), 0, 1, big, { color: o.bigColour || "#FFE29A", weight: 900, shadow: "rgba(242,199,92,0.55)", blur: o.bigGlow || 14 });
    c.restore();
    CD.text(c, "FRESH TILES", L.W / 2, H - (L.tall ? 9 : 7), L.tall ? 12 : 11, { color: "#9AA3C2", weight: 800, track: 1 });
    // Streak: small, right.
    CD.text(c, "×" + f.streak, L.W - 14, L.tall ? 22 : 18, L.tall ? 22 : 19, { color: f.streak >= 8 ? CYAN : "#EEF2FF", weight: 900, align: "right" });
    CD.text(c, "STREAK", L.W - 14, H - (L.tall ? 9 : 7), L.tall ? 12 : 11, { color: "#9AA3C2", weight: 800, align: "right", track: 1 });
  }
  CD.hud = hud;


  /* ---------------------------------------------------------------- the OVERDRIVE strip (round 2: slim, one row)
     The words on the left, the speed on the right, the speed meter as a thin line along the strip's foot. */
  function odPad(c, L, f, o) {
    o = o || {};
    const b = L.od, on = f.od === 1 && !o.off;
    const speed = f.speed / 1000;
    const gold = on || o.power;
    c.save();
    rrect(c, b.x, b.y, b.w, b.h, 12);
    if (o.dead) {
      c.fillStyle = "#0C0B0A"; c.fill(); c.strokeStyle = "#2A2420"; c.lineWidth = 2; c.stroke();
    } else if (gold) {
      const g = c.createLinearGradient(0, b.y, 0, b.y + b.h);
      g.addColorStop(0, "#FBEDC4"); g.addColorStop(0.5, "#E6C67E"); g.addColorStop(1, "#C29A4C");
      c.fillStyle = g; c.shadowColor = GOLD; c.shadowBlur = 22; c.fill(); c.shadowBlur = 0;
      c.strokeStyle = "#FFF4D0"; c.lineWidth = 2; c.stroke();
    } else {
      const g = c.createLinearGradient(0, b.y, 0, b.y + b.h);
      g.addColorStop(0, "#1D180C"); g.addColorStop(1, "#0F0C06");
      c.fillStyle = g; c.fill();
      c.strokeStyle = "rgba(242,199,92,0.85)"; c.lineWidth = 2; c.stroke();
    }
    c.restore();
    // Crackle across the pressed strip, behind its words.
    if (on && !o.still) {
      c.save(); rrect(c, b.x, b.y, b.w, b.h, 12); c.clip();
      for (let j = 0; j < 2; j++) {
        const y1 = b.y + b.h * (0.2 + 0.6 * hash(f.t * 5 + j)), y2 = b.y + b.h * (0.2 + 0.6 * hash(f.t * 5 + j + 9));
        bolt(c, b.x + 6, y1, b.x + b.w - 6, y2, f.t * 3 + j, { n: 12, jag: 0.04, w: 1.1, glow: "#FFFFFF", colour: "rgba(255,255,255,0.45)", blur: 6 });
      }
      c.restore();
    }
    // The speed meter: a thin segmented line along the foot, lit to the pulse's speed (3.8 tiles a second at most).
    const segs = 30, mx = b.x + 14, mw = b.w - 28, my = b.y + b.h - 8, mh = 3;
    const lit = o.dead ? 0 : o.power ? segs : Math.round(segs * clamp(speed / 3.8, 0, 1));
    for (let i = 0; i < segs; i++) {
      const x = mx + (i * mw) / segs, w = mw / segs - 2;
      c.fillStyle = o.power ? "#FFFFFF" : i < lit ? (on ? (i > segs * 0.6 ? "#FFFFFF" : "#3A2C08") : GOLD) : gold ? "rgba(58,44,8,0.25)" : o.dead ? "#1A1714" : "#2E2918";
      rrect(c, x, my, w, mh, 1.5); c.fill();
    }
    // Words: a bolt and the action on the left, the speed on the right.
    const ink = gold ? "#1A1405" : o.dead ? "#4A4440" : GOLD;
    const sub = gold ? "#3A2C08" : o.dead ? "#5A5450" : "#A9A9B8";
    const label = o.label || (on ? "OVERDRIVE 1.9×" : "HOLD FOR OVERDRIVE");
    const line2 = o.sub || `${speed.toFixed(1)} tiles/s`;
    const ty = b.y + (b.h - 6) / 2;
    const bh = L.tall ? 20 : 17;
    boltShape(c, b.x + 14, ty - bh / 2, bh);
    c.save(); c.fillStyle = ink; if (!gold && !o.dead) { c.shadowColor = GOLD; c.shadowBlur = 8; } c.fill(); c.restore();
    const lx = b.x + 14 + bh * 0.62 + 8;
    const big = L.tall ? 17 : 16;
    CD.text(c, label, lx, ty, big, { color: ink, weight: 900, track: 1, align: "left" });
    c.save(); c.font = `900 ${big}px Archivo, system-ui, sans-serif`; if ("letterSpacing" in c) c.letterSpacing = "1px";
    const lw = c.measureText(label).width; c.restore();
    let ss = L.tall ? 14 : 13;
    c.save();
    for (; ss > 11; ss--) { c.font = `800 ${ss}px Archivo, system-ui, sans-serif`; if (lx + lw + 14 + c.measureText(line2).width <= b.x + b.w - 14) break; }
    c.restore();
    CD.text(c, line2, b.x + b.w - 14, ty, ss, { color: sub, weight: 800, align: "right" });
  }
  CD.odPad = odPad;

  /* ---------------------------------------------------------------- the round's score as the header shows it */
  CD.scoreOf = function (f) {
    const lost = 3 - f.sparks;
    return Math.min(120, f.fresh) + Math.min(30, f.odF) + Math.min(30, Math.floor((30 * f.best) / 24)) + (lost === 0 ? 20 : lost === 1 ? 10 : 0);
  };

  /* ---------------------------------------------------------------- a phone */
  CD.phone = function (mount, spec) {
    const Wd = spec.w, H = spec.h;
    const wrap = document.createElement("div");
    wrap.className = "dev";
    if (spec.label !== false) wrap.innerHTML = `<div class="dev-label"><b class="mk">${spec.label || "Mockup"}</b>${Wd} × ${H}</div>`;
    const ph = document.createElement("div");
    ph.className = "ph";
    ph.style.width = Wd + "px"; ph.style.height = H + "px";
    ph.dataset.size = Wd + "x" + H;
    if (spec.id) ph.id = spec.id;
    wrap.appendChild(ph);
    mount.appendChild(wrap);
    const head = spec.header === false ? 0 : 60;
    if (head) {
      ph.insertAdjacentHTML("beforeend",
        `<div class="gf"><div class="gf-l"><div class="gf-name">Circuit Duel</div><div class="gf-sub"><span class="gf-dot"></span>${spec.sub || "Joulz · Round 6 of 6"}</div></div>` +
        `<svg class="gf-ring" viewBox="0 0 48 48" aria-hidden="true"><circle class="trk" cx="24" cy="24" r="20"/><circle class="run" cx="24" cy="24" r="20" stroke-dasharray="125.66" stroke-dashoffset="40" data-ring/></svg>` +
        `<div class="gf-score"><small>Score</small><b data-score>0</b></div></div>`);
    }
    const cv = document.createElement("canvas");
    cv.className = "world";
    const AH = H - head;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    cv.width = Math.round(Wd * dpr); cv.height = Math.round(AH * dpr);
    cv.style.width = Wd + "px"; cv.style.height = AH + "px"; cv.style.top = head + "px";
    ph.appendChild(cv);
    const ovl = document.createElement("div");
    ovl.className = "ovl"; ovl.style.top = head + "px"; ovl.style.height = AH + "px";
    ph.appendChild(ovl);
    const p = { el: ph, ovl, ctx: cv.getContext("2d"), cv, dpr, W: Wd, H: AH, fullH: H, L: CD.layout(Wd, H), spec, state: {} };
    p.ring = ph.querySelector("[data-ring]");
    p.scoreEl = ph.querySelector("[data-score]");
    p.setScore = (v) => { if (p.scoreEl) p.scoreEl.textContent = String(v); };
    p.setTime = (k) => { if (p.ring) p.ring.setAttribute("stroke-dashoffset", String(125.66 * (1 - clamp(k, 0, 1)))); };
    if (spec.scene.setup) spec.scene.setup(p);
    phones.push(p);
    return p;
  };

  function drawAll(t) {
    for (const p of phones) {
      p.ctx.setTransform(p.dpr, 0, 0, p.dpr, 0, 0);
      p.ctx.clearRect(0, 0, p.W, p.H);
      const sc = p.spec.scene;
      sc.draw(p, sc.period ? t % sc.period : t);
    }
  }
  CD.now = () => (frozen != null ? frozen : (performance.now() - t0) / 1000);
  window.__freeze = function (t) { frozen = t; drawAll(t); return true; };
  window.__thaw = function () { frozen = null; };
  window.__phones = phones;
  CD.start = function (still) {
    if (reduce) frozen = still == null ? 1 : still;
    function loop() { drawAll(CD.now()); if (frozen == null) requestAnimationFrame(loop); }
    const go = () => { drawAll(CD.now()); requestAnimationFrame(loop); };
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(go); else go();
  };

  /* ---------------------------------------------------------------- the scenes */
  const timeLeft = (f) => Math.max(0, (4500 - f.t) / 4680);
  function playFrame(p, f, o) {
    o = o || {};
    const c = p.ctx, L = p.L;
    pcb(c, L, p.dpr);
    board(c, L, f, o.board);
    if (f.burn && f.burn.age < 120) burnFx(c, L, f.burn.x, f.burn.y, f.burn.age, { word: "BURNT OUT" });
    hud(c, L, f, Object.assign({ lostAge: f.burn ? f.burn.age : null }, o.hud));
    odPad(c, L, f, o.pad);
    // A burn-out's thin red edge (no banner).
    if (f.burn && f.burn.age < 24) {
      c.save(); c.strokeStyle = `rgba(255,59,92,${0.55 * (1 - f.burn.age / 24)})`; c.lineWidth = 4; c.strokeRect(2, 2, L.W - 4, L.A - 4); c.restore();
    }
    p.setScore(CD.scoreOf(f));
    p.setTime(timeLeft(f));
  }
  function framesScene(frames, still) {
    return { period: frames.length / 30, still, draw(p, t) { playFrame(p, frames[clamp(Math.floor(t * 30), 0, frames.length - 1)]); } };
  }
  const SC = (CD.SCENES = {});
  SC.live = framesScene(D.great.moments.live, 0.65);
  SC.overdrive = framesScene(D.great.moments.overdrive, 0.62);
  // The burn-out: from just before it (tick 846) to the next source counting down.
  SC.burnout = framesScene(D.average.moments.burnout.filter((f) => f.t >= 846), 0.45);

  /* The finishes: the last second of play, then the moment (0 s), the payoff, then RUN BANKED, as #712's. */
  const LEAD = 1.0, MOMENT = 1.4, PAYOFF = 1.7, BANK = 2.4;
  const T_MOMENT = LEAD, T_PAYOFF = LEAD + MOMENT, T_BANK = LEAD + MOMENT + PAYOFF, T_END = T_BANK + BANK;
  CD.FINISH_STILLS = { moment: T_MOMENT + 0.55, payoff: T_PAYOFF + 1.05, banked: T_BANK + 1.2 };

  function bankCard(p, o) {
    p.ovl.insertAdjacentHTML("beforeend",
      `<div class="bank" data-bank style="opacity:0"><div class="bank-k">Circuit Duel · ${o.kicker}</div><div class="bank-t">Run banked</div>` +
      o.rows.map(([k, v]) => `<div class="bank-r"><span>${k}</span><b>${v}</b></div>`).join("") +
      `<div class="bank-s"><span>Score</span><b>${o.score}</b></div></div>`);
    p.bank = p.ovl.querySelector("[data-bank]");
  }
  function rowsOf(R) {
    const tr = R.trace;
    return [["Fresh tiles", tr.fresh], ["Best streak", tr.best], ["Overdrive tiles", tr.odFresh], ["Sparks kept", `${tr.sparks} / ${tr.ofSparks}`]];
  }

  /* The live path at the buzzer, in board pixels: the trace's steps back from the pulse while their tile is still live
     and still holds that wire, each tile's wire turned to run pulse-ward first. Joins are the points between tiles. */
  function livePath(L, R) {
    const F = R.final, steps = R.trace.steps, tiles = [];
    for (let i = steps.length - 1; i >= 0 && tiles.length < 30; i--) {
      const st = steps[i], j = st.y * 6 + st.x, m = st.from | st.to;
      if (F.sp[j] < 0 || F.sp[j] >= 240 || (F.g[j] & m) !== m) break;
      const [cx, cy] = cellXY(L, st.x, st.y);
      let pts = wireLines(m, L.cw, L.ch)[0].map(([x, y]) => [cx + x, cy + y]);
      // Run from the side the pulse left by (st.to) back to the side it came in by (st.from).
      const toPt = [cx + DX[st.to] * L.cw / 2, cy + DY[st.to] * L.ch / 2];
      if (Math.hypot(pts[0][0] - toPt[0], pts[0][1] - toPt[1]) > 0.5) pts = pts.slice().reverse();
      tiles.push(pts);
    }
    // The last tile (the pulse's own) starts at the pulse, not at its exit.
    if (tiles.length && F.p && F.p.q) {
      const q = [L.bx + F.p.q[0] * L.cw, L.by + F.p.q[1] * L.ch];
      let best = 0, bd = 1e9;
      tiles[0].forEach((p, i) => { const d = Math.hypot(p[0] - q[0], p[1] - q[1]); if (d < bd) { bd = d; best = i; } });
      tiles[0] = [q].concat(tiles[0].slice(best + 1));
    }
    const pts = [], joins = [];
    tiles.forEach((t, i) => { if (i) joins.push(t[0]); t.forEach((p, k) => { if (!(i && k === 0)) pts.push(p); }); });
    const len = [0];
    for (let i = 1; i < pts.length; i++) len.push(len[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
    return { pts, len, joins, total: len[len.length - 1] || 0 };
  }
  function pathAt(P, d) {
    d = clamp(d, 0, P.total);
    let i = 1;
    while (i < P.len.length - 1 && P.len[i] < d) i++;
    const a = P.pts[i - 1], b = P.pts[i], seglen = P.len[i] - P.len[i - 1] || 1, k = (d - P.len[i - 1]) / seglen;
    const tx = (b[0] - a[0]) / seglen, ty = (b[1] - a[1]) / seglen;
    return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, tx, ty];
  }
  /* One bold bolt stroke: a gold glow, a gold-white body, a white core. w is the body's width. */
  function boldStroke(c, pts, w, a) {
    if (pts.length < 2) return;
    c.save(); c.lineCap = "round"; c.lineJoin = "round"; c.globalAlpha = a == null ? 1 : a;
    const line = () => { c.beginPath(); pts.forEach((p, i) => (i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]))); };
    c.shadowColor = GOLD; c.shadowBlur = 22; c.strokeStyle = "rgba(242,199,92,0.55)"; c.lineWidth = w * 2.2; line(); c.stroke();
    c.shadowBlur = 12; c.shadowColor = "#FFE9A8"; c.strokeStyle = "#FFE29A"; c.lineWidth = w; line(); c.stroke();
    c.shadowBlur = 0; c.strokeStyle = "#FFFFFF"; c.lineWidth = Math.max(1.2, w * 0.42); line(); c.stroke();
    c.restore();
  }
  /* A fork: a jagged branch off a join, tapering, with one small sub-fork. */
  function forkBolt(c, x, y, ang, len, seed, w) {
    const n = 4, pts = [[x, y]];
    let px = x, py = y, a = ang;
    for (let i = 1; i <= n; i++) {
      a += (hash(seed * 13 + i) - 0.5) * 0.9;
      px += Math.cos(a) * len / n; py += Math.sin(a) * len / n;
      pts.push([px, py]);
    }
    boldStroke(c, pts, w);
    const k = 1 + Math.floor(hash(seed + 5) * 2), sa = ang + (hash(seed + 7) < 0.5 ? -0.8 : 0.8);
    const sub = [pts[k]];
    let qx = pts[k][0], qy = pts[k][1];
    for (let i = 1; i <= 3; i++) { qx += Math.cos(sa + (hash(seed * 3 + i) - 0.5) * 0.8) * len * 0.16; qy += Math.sin(sa + (hash(seed * 3 + i) - 0.5) * 0.8) * len * 0.16; sub.push([qx, qy]); }
    boldStroke(c, sub, w * 0.6);
  }
  /* The bolt along the live wire from distance d0 to d1 (0 = the pulse), jagged a little off the wire, re-struck every
     frame step (seed), forking off at the joins it passes. */
  function pathBolt(c, P, d0, d1, seed, s, o) {
    o = o || {};
    if (d1 - d0 < 2) return;
    const step = s * 0.22, pts = [];
    for (let d = d0, i = 0; ; d += step, i++) {
      const dd = Math.min(d, d1), [x, y, tx, ty] = pathAt(P, dd);
      const off = dd === d0 || dd === d1 ? 0 : (hash(seed * 97 + i) - 0.5) * s * 0.26;
      pts.push([x - ty * off, y + tx * off]);
      if (dd >= d1) break;
    }
    boldStroke(c, pts, o.w || s * 0.085, o.a);
    // Forks at the joins inside [d0, d1].
    P.joins.forEach((j, i) => {
      let jd = 0;
      for (let k = 0; k < P.pts.length; k++) if (P.pts[k] === j || (P.pts[k][0] === j[0] && P.pts[k][1] === j[1])) { jd = P.len[k]; break; }
      if (jd < d0 + 4 || jd > d1 - 4 || hash(seed * 7 + i * 31) > (o.forkP || 0.55)) return;
      const [, , tx, ty] = pathAt(P, jd), side = hash(seed + i * 17) < 0.5 ? -1 : 1;
      const ang = Math.atan2(ty, tx) + side * (0.7 + 0.5 * hash(seed + i * 3));
      forkBolt(c, j[0], j[1], ang, s * (0.6 + 0.45 * hash(seed * 5 + i)), seed * 11 + i, (o.w || s * 0.085) * 0.7);
    });
  }

  /* WIN: still live at the buzzer. The pulse holds; then the whole board powers up. Two finishes for Joe (round 3):
     A, bolts: a bold gold-white bolt traces back along the lit wire from the pulse, forking off at its joins, and in the
     payoff the whole live wire crackles with them. B, calm: no bolts at all; the light runs back along the wire, the
     board turns gold and STILL LIVE carries the win. */
  function winScene(opt) {
    const bolts = !!opt.bolts;
    return {
      period: T_END, still: CD.FINISH_STILLS.payoff,
      setup(p) { bankCard(p, { kicker: "Still live", rows: rowsOf(D.great), score: D.great.score }); },
      draw(p, t) {
        const frames = D.great.moments.win, F = D.great.final, c = p.ctx, L = p.L;
        if (t < T_MOMENT) {
          playFrame(p, frames[clamp(frames.length - 31 + Math.floor(t * 30), 0, frames.length - 1)]);
          p.bank.style.opacity = 0;
          return;
        }
        const k = t - T_MOMENT;
        const qx = L.bx + F.p.q[0] * L.cw, qy = L.by + F.p.q[1] * L.ch;
        const power = t >= T_PAYOFF ? easeOut((t - T_PAYOFF) / 1.2) : 0;
        const tint = power > 0 ? (x, y) => {
          const d = Math.hypot(L.bx + (x + 0.5) * L.cw - qx, L.by + (y + 0.5) * L.ch - qy) / L.c;
          const kk = clamp(power * 9 - d, 0, 1);
          return kk > 0 ? { kind: "power", k: kk } : null;
        } : null;
        pcb(c, L, p.dpr);
        board(c, L, Object.assign({}, F, { od: 0 }), { noRoute: true, noJuice: true, noPulse: true, frameLit: Math.min(1, k * 1.5), tint, joinK: 0.85 });
        const P = (p.state.live = p.state.live || livePath(L, D.great));
        if (!bolts) {
          // B: the light runs back along the lit wire (the trace's last 26 tiles).
          const steps = D.great.trace.steps, n = 26, front = k * 26;
          if (t < T_PAYOFF + 0.6) for (let i = 0; i < n; i++) {
            const st = steps[steps.length - 1 - i], cm = F.g[st.y * 6 + st.x];
            if (F.sp[st.y * 6 + st.x] < 0 || (cm & (st.from | st.to)) !== (st.from | st.to)) continue;
            const a = clamp(1 - Math.abs(i - front) / 5, 0, 1) * (1 - power);
            if (a <= 0) continue;
            c.save(); c.translate(...cellXY(L, st.x, st.y)); surgeWire(c, st.from | st.to, L.cw, L.ch, a); c.restore();
          }
        } else {
          // A: the bolt traces back from the pulse along the wire (0.9 s to the end of the live wire), then the whole
          // live wire crackles, re-struck 12 times a second, until RUN BANKED.
          const seed = Math.floor(t * 12);
          const head = P.total * easeOut(k / 0.9);
          const fade = 1 - seg(t, T_BANK - 0.2, T_BANK + 0.2);
          if (fade > 0) pathBolt(c, P, 0, head, seed, L.c, { a: fade, forkP: power > 0 ? 0.95 : 0.8, w: L.c * (0.085 + 0.02 * power) });
        }
        // Rings out of the pulse, and the pulse held white-hot.
        for (let j = 0; j < 3; j++) {
          const rk = seg(k, j * 0.35, j * 0.35 + 1.1);
          if (rk <= 0 || rk >= 1) continue;
          c.save(); c.strokeStyle = `rgba(255,236,170,${0.7 * (1 - rk)})`; c.lineWidth = 3 * (1 - rk) + 1;
          c.beginPath(); c.arc(qx, qy, L.c * (0.3 + 3.2 * rk), 0, Math.PI * 2); c.stroke(); c.restore();
        }
        const g = c.createRadialGradient(qx, qy, 0, qx, qy, L.c * 0.7);
        g.addColorStop(0, "rgba(255,255,255,1)"); g.addColorStop(0.3, "rgba(255,236,170,0.6)"); g.addColorStop(1, "rgba(242,199,92,0)");
        c.fillStyle = g; c.beginPath(); c.arc(qx, qy, L.c * 0.7, 0, Math.PI * 2); c.fill();
        c.save(); c.shadowColor = "#FFFFFF"; c.shadowBlur = 22; c.fillStyle = "#FFFFFF"; c.beginPath(); c.arc(qx, qy, L.c * 0.13, 0, Math.PI * 2); c.fill(); c.restore();
        // The one word by the pulse: on a dark plate, larger in B, where it carries the win.
        const wa = seg(k, 0.05, 0.3), size = bolts ? 17 : 20;
        // Above or below the pulse, whichever covers less of the live wire (never off the board).
        const wx = clamp(qx, L.bx + 80, L.bx + L.bw - 80);
        const cands = [qy - L.ch * 0.8, qy + L.ch * 0.85].filter((y) => y > L.by + 24 && y < L.by + L.bh - 24);
        const cover = (y) => P.pts.filter(([x, py]) => Math.abs(x - wx) < 80 && Math.abs(py - y) < 22).length;
        const wy = cands.sort((a, b) => cover(a) - cover(b))[0];
        c.save(); c.globalAlpha = wa;
        if (!bolts) {
          c.font = `900 ${size}px Archivo, system-ui, sans-serif`; if ("letterSpacing" in c) c.letterSpacing = "2px";
          const tw = c.measureText("STILL LIVE").width + 28;
          rrect(c, wx - tw / 2, wy - 18, tw, 36, 18); c.fillStyle = "rgba(6,7,11,0.82)"; c.fill();
          c.shadowColor = GOLD; c.shadowBlur = 14 * (0.6 + 0.4 * power); c.strokeStyle = GOLD; c.lineWidth = 1.6; c.stroke();
          c.letterSpacing = "0px";
        }
        c.restore();
        c.save(); c.globalAlpha = wa;
        CD.text(c, "STILL LIVE", wx, wy, size, { color: GOLD_HI, stroke: INK, strokeW: 5, weight: 900, shadow: "rgba(242,199,92,0.8)", blur: 14, track: bolts ? 1 : 2 });
        c.restore();
        hud(c, L, F, { bigScale: 1 + 0.12 * power, bigGlow: 14 + 20 * power, sparkGlow: power > 0 });
        odPad(c, L, F, { off: true, power: power > 0.5, label: power > 0.5 ? "CIRCUIT HELD" : "BUZZER", sub: power > 0.5 ? "75 s live · no burn-outs" : "the pulse made it to the end", still: true });
        const bk = seg(t, T_BANK, T_BANK + 0.35);
        if (bk > 0) { c.fillStyle = `rgba(4,5,8,${0.62 * bk})`; c.fillRect(0, 0, L.W, L.A); }
        p.bank.style.opacity = bk;
        p.setScore(D.great.score); p.setTime(0);
      },
    };
  }
  SC.win = winScene({ bolts: true });
  SC.winCalm = winScene({ bolts: false });

  // LOSS: the last spark burns out. The tile blows; then the power dies across the board from it.
  SC.loss = {
    period: T_END, still: CD.FINISH_STILLS.payoff,
    setup(p) { bankCard(p, { kicker: "Circuit dead", rows: rowsOf(D.average), score: D.average.score }); },
    draw(p, t) {
      const frames = D.average.moments.loss, F = D.average.final, c = p.ctx, L = p.L;
      const B = D.average.trace.burns[D.average.trace.burns.length - 1];
      if (t < T_MOMENT) {
        playFrame(p, frames[clamp(frames.length - 31 + Math.floor(t * 30), 0, frames.length - 1)]);
        p.bank.style.opacity = 0;
        return;
      }
      const k = t - T_MOMENT, age = k * 60;
      const cut = t >= T_PAYOFF ? easeOut((t - T_PAYOFF) / 1.3) : 0;
      const [bxp, byp] = cellXY(L, B.x, B.y);
      const tint = cut > 0 ? (x, y) => {
        const d = Math.hypot(L.bx + (x + 0.5) * L.cw - bxp, L.by + (y + 0.5) * L.ch - byp) / L.c;
        const kk = clamp(cut * 10 - d, 0, 1);
        if (kk <= 0) return null;
        return { kind: "dead", k: kk, ember: kk < 1 ? 1 : hash(x * 7 + y * 13 + Math.floor(t * 6)) < 0.12 ? 0.6 : 0 };
      } : null;
      pcb(c, L, p.dpr);
      if (cut > 0) { c.fillStyle = `rgba(0,0,0,${0.35 * cut})`; c.fillRect(0, 0, L.W, L.A); }
      board(c, L, Object.assign({}, F, { burn: null }), { noRoute: true, noJuice: true, noSource: true, tint, frameLit: 1 - cut, frameColour: "rgba(255,59,92,0.8)" });
      burnFx(c, L, B.x, B.y, age, { word: cut > 0.15 ? "CIRCUIT DEAD" : "LAST SPARK", wordFor: 999 });
      // A burst at the blown tile.
      const bk0 = seg(k, 0, 0.5);
      if (bk0 > 0 && bk0 < 1) {
        const g = c.createRadialGradient(bxp, byp, 0, bxp, byp, L.c * (0.6 + 1.6 * bk0));
        g.addColorStop(0, `rgba(255,220,200,${0.9 * (1 - bk0)})`); g.addColorStop(0.4, `rgba(255,59,92,${0.6 * (1 - bk0)})`); g.addColorStop(1, "rgba(255,59,92,0)");
        c.fillStyle = g; c.beginPath(); c.arc(bxp, byp, L.c * (0.6 + 1.6 * bk0), 0, Math.PI * 2); c.fill();
      }
      hud(c, L, F, { lostAge: Math.min(age, 49), bigColour: cut > 0.5 ? "#C9B07A" : undefined });
      odPad(c, L, F, { off: true, dead: cut > 0.4, label: cut > 0.4 ? "NO POWER" : undefined, sub: cut > 0.4 ? "the last spark burnt out" : undefined, still: true });
      c.save(); c.strokeStyle = `rgba(255,59,92,${0.6 * (1 - seg(k, 0.2, 1.4)) + 0.15 * (1 - cut)})`; c.lineWidth = 4; c.strokeRect(2, 2, L.W - 4, L.A - 4); c.restore();
      const bk = seg(t, T_BANK, T_BANK + 0.35);
      if (bk > 0) { c.fillStyle = `rgba(4,5,8,${0.62 * bk})`; c.fillRect(0, 0, L.W, L.A); }
      p.bank.style.opacity = bk;
      p.setScore(D.average.score); p.setTime(Math.max(0, (4500 - F.t) / 4680));
    },
  };

  /* ---------------------------------------------------------------- the reveal: the run picture, upgraded */
  const RP_PAD = 14;
  CD.RP_PAD = RP_PAD;
  function runPicture(c, size, R) {
    // Round 3: a 14 px margin, so the numbered source sockets on the board's edge are never cut by the canvas.
    const cell = (size - 2 * RP_PAD) / 6, ox = RP_PAD, oy = RP_PAD, F = R.final, tr = R.trace;
    const Lr = { bx: ox, by: oy, c: cell, bw: 6 * cell, bh: 8 * cell };
    rrect(c, ox - 6, oy - 6, Lr.bw + 12, Lr.bh + 12, 12);
    c.fillStyle = "#050508"; c.fill(); c.strokeStyle = "rgba(242,199,92,0.45)"; c.lineWidth = 1.5; c.stroke();
    // Round 2: the same raised panels and copper wire as play, the copper dimmed so the run reads on top.
    for (let y = 0; y < 8; y++)
      for (let x = 0; x < 6; x++) {
        const px = ox + x * cell, py = oy + y * cell;
        panel(c, px, py, cell, cell, {});
        c.save(); c.translate(px + cell / 2, py + cell / 2);
        cable(c, F.g[y * 6 + x], cell, cell, { edge: "#1E0F06", body: "#5A3420", hi: "rgba(214,150,104,0.3)", hiW: 0.03, w: 0.15 });
        c.restore();
      }
    // The run, tile by tile in order: fresh gold, overdrive white-hot, loops cyan.
    c.save(); c.lineCap = "round";
    tr.steps.forEach((st) => {
      c.save(); c.translate(ox + (st.x + 0.5) * cell, oy + (st.y + 0.5) * cell); runWire(c, st.from | st.to, cell, st); c.restore();
    });
    // Which way it ran: a small chevron in every fourth tile, pointing out of the tile.
    const visits = new Map();
    tr.steps.forEach((st) => visits.set(st.y * 6 + st.x, (visits.get(st.y * 6 + st.x) || 0) + 1));
    tr.steps.forEach((st, i) => {
      if (i % 3 !== 1 || visits.get(st.y * 6 + st.x) > 1) return;
      const cx = ox + (st.x + 0.5) * cell, cy = oy + (st.y + 0.5) * cell;
      let mx = cx, my = cy;
      if (OPP[st.from] !== st.to && st.from !== 15) { // a corner: the arc's midpoint
        const kx = cx + (DX[st.from] + DX[st.to]) * cell / 2, ky = cy + (DY[st.from] + DY[st.to]) * cell / 2;
        const ang = Math.atan2(cy - ky, cx - kx); mx = kx + Math.cos(ang) * cell / 2; my = ky + Math.sin(ang) * cell / 2;
      }
      const dx = DX[st.to] - DX[st.from], dy = DY[st.to] - DY[st.from], a = Math.atan2(dy, dx);
      c.save(); c.translate(mx, my); c.rotate(a);
      c.strokeStyle = "#1A1405"; c.lineWidth = 2.2; c.lineJoin = "round";
      c.beginPath(); c.moveTo(-3, -4); c.lineTo(2, 0); c.lineTo(-3, 4); c.stroke();
      c.restore();
    });
    c.restore();
    // Each burn-out: its tile red with a cross.
    tr.burns.forEach((b) => {
      const px = ox + b.x * cell, py = oy + b.y * cell;
      rrect(c, px + 3, py + 3, cell - 6, cell - 6, 8);
      c.save(); c.shadowColor = RED; c.shadowBlur = 12; c.strokeStyle = RED; c.lineWidth = 2.5; c.stroke(); c.restore();
      c.fillStyle = "rgba(255,59,92,0.18)"; c.fill();
      const cx = px + cell / 2, cy = py + cell / 2, r = cell * 0.16;
      c.fillStyle = RED; c.beginPath(); c.arc(cx, cy, r + 4, 0, Math.PI * 2); c.fill();
      c.strokeStyle = "#FFFFFF"; c.lineWidth = 2.4; c.lineCap = "round";
      c.beginPath(); c.moveTo(cx - r * 0.6, cy - r * 0.6); c.lineTo(cx + r * 0.6, cy + r * 0.6); c.moveTo(cx + r * 0.6, cy - r * 0.6); c.lineTo(cx - r * 0.6, cy + r * 0.6); c.stroke();
    });
    // Each source, numbered in order, on the board's edge.
    tr.sources.forEach((s, i) => {
      const sx = ox + (s.x + 0.5) * cell + DX[s.side] * (cell / 2), sy = oy + (s.y + 0.5) * cell + DY[s.side] * (cell / 2);
      c.save(); c.fillStyle = "#0A0B10"; c.beginPath(); c.arc(sx, sy, 11, 0, Math.PI * 2); c.fill();
      c.shadowColor = GOLD; c.shadowBlur = 12; c.fillStyle = GOLD; c.beginPath(); c.arc(sx, sy, 8.5, 0, Math.PI * 2); c.fill(); c.restore();
      CD.text(c, String(i + 1), sx, sy + 0.5, 12, { color: "#1A1405", weight: 900 });
    });
    // The wire still live at the end sparks where its tiles join, as in play.
    for (let y = 0; y < 8; y++)
      for (let x = 0; x < 6; x++) {
        const i = y * 6 + x, m = F.g[i], on = (j) => F.sp[j] >= 0 && F.sp[j] < 230;
        if (!on(i)) continue;
        if (x < 5 && (m & E) && (F.g[i + 1] & W) && on(i + 1)) joinSpark(c, ox + (x + 1) * cell, oy + (y + 0.5) * cell, cell, i * 7, 0.8);
        if (y < 7 && (m & S) && (F.g[i + 6] & N) && on(i + 6)) joinSpark(c, ox + (x + 0.5) * cell, oy + (y + 1) * cell, cell, i * 11, 0.8);
      }
    // Still live at the buzzer: the pulse where the run ended.
    if (F.ended === 1 && F.p && F.p.q) {
      const qx = ox + F.p.q[0] * cell, qy = oy + F.p.q[1] * cell;
      const g = c.createRadialGradient(qx, qy, 0, qx, qy, cell * 0.45);
      g.addColorStop(0, "rgba(255,255,255,1)"); g.addColorStop(0.35, "rgba(255,236,170,0.55)"); g.addColorStop(1, "rgba(242,199,92,0)");
      c.fillStyle = g; c.beginPath(); c.arc(qx, qy, cell * 0.45, 0, Math.PI * 2); c.fill();
    }
  }
  CD.runPicture = runPicture;

  function revealScene(R) {
    return {
      setup(p) {
        const tr = R.trace, tall = p.fullH >= 800;
        const key = [`<span><i class="s"></i>Source</span>`, `<span><i class="f"></i>Fresh wire</span>`];
        if (tr.odFresh) key.push(`<span><i class="o"></i>Overdrive</span>`);
        if (tr.loops) key.push(`<span><i class="l"></i>Loop</span>`);
        if (tr.burns.length) key.push(`<span><i class="b"></i>Burn-out</span>`);
        p.el.insertAdjacentHTML("beforeend",
          `<div class="rv" style="padding-bottom:${tall ? 42 : 14}px">` +
          `<div class="rv-head"><h3>Your run</h3><div class="sc"><b>${R.score}</b><span>points</span></div></div>` +
          `<div class="rv-stats">` +
          `<div class="rv-stat main"><b>${tr.fresh}</b><span>Fresh tiles</span></div>` +
          `<div class="rv-stat"><b>${tr.best}</b><span>Best streak</span></div>` +
          `<div class="rv-stat"><b>${tr.odFresh}</b><span>Overdrive</span></div>` +
          `<div class="rv-stat"><b>${tr.sparks}/${tr.ofSparks}</b><span>Sparks kept</span></div></div>` +
          `<div class="rv-board" style="margin:${tall ? 12 : 8}px 0"><canvas></canvas></div>` +
          `<div class="rv-key">${key.join("")}</div>` +
          (tall ? `<div class="rv-parts" style="margin-top:12px">${R.parts.map((q) => `<span>${q.label} · ${q.detail}</span><b>${q.points} / ${q.max}</b>`).join("")}</div>` +
            `<div class="rv-acts"><span class="q">Back</span><span class="g">Play again</span></div>` : "") +
          `</div>`);
        p.cv.style.display = "none";
        p.rvCanvas = p.el.querySelector(".rv-board canvas");
        p.rvBox = p.el.querySelector(".rv-board");
      },
      period: 1,
      still: 0,
      draw(p) {
        const box = p.rvBox.getBoundingClientRect();
        const scale = p.el.getBoundingClientRect().width / p.W || 1;
        const bw = box.width / scale, bh = box.height / scale;
        const size = Math.floor(Math.min(bw, ((bh - 2 * RP_PAD) * 6) / 8 + 2 * RP_PAD));
        const h = Math.round(((size - 2 * RP_PAD) * 8) / 6 + 2 * RP_PAD);
        if (p.rvSize !== size) {
          p.rvSize = size;
          p.rvCanvas.width = size * p.dpr; p.rvCanvas.height = h * p.dpr;
          p.rvCanvas.style.width = size + "px"; p.rvCanvas.style.height = h + "px";
          const c = p.rvCanvas.getContext("2d");
          c.setTransform(p.dpr, 0, 0, p.dpr, 0, 0);
          runPicture(c, size, R);
        }
      },
    };
  }
  SC.revealWin = revealScene(D.great);
  SC.revealLoss = revealScene(D.average);
})();

/* The picture sheet: TODAY (the real stage, today/) beside the mockup, at 390 x 844 and at 375 x 667. A finish moment
   (`at`) holds its phones at that moment, so each sheet shows its own beat; the page's last sheet of a finish plays. */
(function () {
  const CD = window.CD;
  CD.sheet = function (mountId, o) {
    const host = document.getElementById(mountId);
    const sheet = document.createElement("div");
    sheet.className = "sheet";
    host.appendChild(sheet);
    for (const [w, h] of [[390, 844], [375, 667]]) {
      const t = document.createElement("div");
      t.className = "dev";
      t.innerHTML = `<div class="dev-label"><b>Today</b>${w} × ${h}${o.todayNote ? " · " + o.todayNote : ""}</div>` +
        `<div class="today" style="width:${w}px;height:${h}px">` +
        (o.today ? `<img src="today/today-${o.today}-${w}.png" alt="Today, ${w} by ${h}" width="${w}" height="${h}">` : `<div class="none">${o.none}</div>`) + `</div>`;
      sheet.appendChild(t);
      const scene = o.at == null ? CD.SCENES[o.scene] : Object.assign({}, CD.SCENES[o.scene], {
        period: 0, draw: (p) => CD.SCENES[o.scene].draw(p, CD.FINISH_STILLS[o.at]),
      });
      CD.phone(sheet, { w, h, scene, label: "Mockup", header: !/^reveal/.test(o.scene) });
    }
  };
})();
