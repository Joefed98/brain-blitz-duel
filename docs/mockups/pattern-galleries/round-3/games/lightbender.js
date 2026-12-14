/* Pattern galleries round 2: Lightbender. Today's game upgraded: the same 10×10 purple board with brick walls, silver
   gems, bombs and the emitter on the left; the same mirror / splitter picker, FIRE and shots left. New: lit tiles and
   bricks with depth, gems that light when the beam passes through them, a brighter beam (a white core in a crisp cyan
   glow, drawn live through the mirrors placed), and the "Beam ends here" loss. Mockup only: boards are illustrative,
   not proved by the game's solver. */
(function () {
  "use strict";
  const { S, H, rng, shuffle, svg, buttons, GAMES } = window.PG;
  const at = (x, y) => `translate(${x} ${y})`;
  const TURN = { "/": { E: "N", N: "E", W: "S", S: "W" }, "\\": { E: "S", S: "E", W: "N", N: "W" } };
  const DV = { N: [0, -1], S: [0, 1], E: [1, 0], W: [-1, 0] };
  const N = 10;

  /* A board: the emitter in column 0 fires east; a route of mirrors through six gems out of an edge; brick walls in
     clusters and bombs off the route. */
  function level(seed, wantMirrors) {
    for (let s = seed; s < seed + 5000; s++) {
      const r = rng(s);
      const er = 1 + Math.floor(r() * (N - 2));
      let x = 1, y = er, dir = "E";
      const path = [], seen = new Set(["0," + er]), mirrors = [];
      let since = 0, ok = false;
      for (let step = 0; step < N * N; step++) {
        if (seen.has(x + "," + y)) break;
        seen.add(x + "," + y);
        path.push([x, y]);
        if (since >= 2 && r() < 0.4) {
          const kind = r() < 0.5 ? "/" : "\\";
          const nd = TURN[kind][dir];
          const nx = x + DV[nd][0], ny = y + DV[nd][1];
          if (nx >= 0 && ny >= 0 && nx < N && ny < N && !seen.has(nx + "," + ny)) { mirrors.push([x + "," + y, kind]); dir = nd; since = 0; x = nx; y = ny; continue; }
        }
        since++;
        const nx = x + DV[dir][0], ny = y + DV[dir][1];
        if (nx < 0 || ny < 0 || nx >= N || ny >= N) { ok = true; break; }
        x = nx; y = ny;
      }
      if (!ok || mirrors.length !== wantMirrors || path.length < 22) continue;
      const mset = new Set(mirrors.map((m) => m[0]));
      const straight = path.filter((p) => !mset.has(p + ""));
      // Six gems, spread along the route.
      const gems = [];
      const step = straight.length / 6;
      for (let k = 0; k < 6; k++) gems.push(straight[Math.min(straight.length - 1, Math.floor(step * k + step * (0.3 + r() * 0.4)))]);
      if (new Set(gems.map(String)).size < 6) continue;
      // Bricks in clusters, off the route.
      const bricks = new Set();
      let guard = 0;
      while (bricks.size < 22 && guard++ < 400) {
        let cx = Math.floor(r() * N), cy = Math.floor(r() * N);
        const len = 1 + Math.floor(r() * 3), horiz = r() < 0.55;
        for (let k = 0; k < len; k++) {
          const c = cx + "," + cy;
          if (cx < 0 || cy < 0 || cx >= N || cy >= N || seen.has(c)) break;
          bricks.add(c);
          if (horiz) cx++; else cy++;
        }
      }
      const bombs = new Set();
      guard = 0;
      while (bombs.size < 4 && guard++ < 200) { const c = Math.floor(r() * N) + "," + Math.floor(r() * N); if (!seen.has(c) && !bricks.has(c)) bombs.add(c); }
      return { er, path, mirrors, gems, bricks, bombs };
    }
    throw new Error("lightbender level");
  }

  /* The beam from the emitter through the mirrors given: its corner points, the squares it lights, how it ends. */
  function trace(d, mirrors) {
    const m = new Map(mirrors);
    let x = 1, y = d.er, dir = "E";
    const pts = [[0.5, d.er]], visited = [];
    for (let step = 0; step < 200; step++) {
      const c = x + "," + y;
      if (x < 0 || y < 0 || x >= N || y >= N) { pts.push([x - DV[dir][0] * 0.5, y - DV[dir][1] * 0.5]); return { pts, visited, end: "edge", at: [x, y] }; }
      if (d.bricks.has(c)) { pts.push([x - DV[dir][0] * 0.5, y - DV[dir][1] * 0.5]); return { pts, visited, end: "brick", at: [x, y] }; }
      if (d.bombs.has(c)) { pts.push([x, y]); return { pts, visited, end: "bomb", at: [x, y] }; }
      visited.push(c);
      const k = m.get(c);
      if (k) { pts.push([x, y]); dir = TURN[k][dir]; }
      x += DV[dir][0]; y += DV[dir][1];
    }
    return { pts, visited, end: "loop", at: [x, y] };
  }

  const L = {
    easy: { ...level(5, 3), placed: 1, time: 52, shots: 5, mirrorsLeft: 7 },
    normal: { ...level(41, 4), placed: 2, time: 44, shots: 3, mirrorsLeft: 11 },
    expert: { ...level(77, 5), placed: 3, time: 37, shots: 2, mirrorsLeft: 11 },
  };
  // The loss: the last shot fired with one mirror the wrong way: the beam runs into a brick wall short of the gems left.
  (function makeLoss() {
    const d = L.expert;
    const tries = [];
    for (let i = 1; i < d.mirrors.length; i++) {
      const ms = d.mirrors.map((m, j) => (j === i ? [m[0], m[1] === "/" ? "\\" : "/"] : m));
      const tr = trace(d, ms);
      const lit = d.gems.filter((g) => tr.visited.includes(g + "")).length;
      if (tr.end !== "loop" && lit < 6 && lit >= 2) tries.push({ ms, rank: (tr.end === "brick" ? 0 : tr.end === "bomb" ? 1 : 2) * 10 - lit });
    }
    tries.sort((a, b) => a.rank - b.rank);
    d.loss = tries.length ? tries[0].ms : d.mirrors.slice(0, -1);
  })();

  function board(d, cell, state) {
    const rim = 8, W = N * cell, Hh = N * cell;
    const api = svg(W + rim * 2, Hh + rim * 2);
    api.lin("frame", [[0, "#5a3fa8"], [1, "#24124f"]]);
    api.lin("tile", [[0, "#4a2f9a"], [1, "#35207a"]]);
    api.lin("tileLit", [[0, "#6a4bd0"], [1, "#4a2f9a"]]);
    api.lin("brick", [[0, "#e08a5a"], [0.5, "#c2602f"], [1, "#8c3a18"]]);
    api.lin("mirror", [[0, "#ffffff"], [0.45, "#d7dcf0"], [0.55, "#8a93ad"], [1, "#f4f6ff"]], 0, 0, 1, 0);
    api.rad("gemOff", [[0, "#f4f6ff"], [0.45, "#b9c0d4"], [1, "#5d6478"]], 0.38, 0.32, 0.75);
    api.rad("gemOn", [[0, "#ffffff"], [0.5, "#c8fbff"], [1, "#27d8f0"]], 0.4, 0.35, 0.7);
    api.rad("bomb", [[0, "#7d8598"], [0.45, "#2c3242"], [1, "#07090f"]], 0.36, 0.3, 0.7);
    api.lin("lamp", [[0, "#ffe9a8"], [0.5, "#d9a53a"], [1, "#7a5208"]]);
    api.shadow("obj", cell * 0.07, cell * 0.05, 0.6);
    api.glow("glow", cell * 0.09, 1.6);
    api.glow("lit", cell * 0.14, 2);
    const root = api.root;
    root.append(S("rect", { width: W + rim * 2, height: Hh + rim * 2, rx: 12, fill: api.ref("frame") }));
    root.append(S("rect", { x: 1, y: 1, width: W + rim * 2 - 2, height: Hh + rim * 2 - 2, rx: 11, fill: "none", stroke: "#fff", "stroke-opacity": 0.22 }));
    const b = S("g", { transform: at(rim, rim) });
    root.append(b);
    b.append(S("rect", { width: W, height: Hh, rx: 4, fill: "#1c0f42" }));

    const mirrors = state === "win" ? d.mirrors : state === "loss" ? d.loss : d.mirrors.slice(0, d.placed);
    const tr = trace(d, mirrors);
    const onBeam = new Set(tr.visited);

    // Tiles: today's purple squares, raised a little and lit from the top; the squares on the beam glow faintly.
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const c = x + "," + y, g = 1.2;
      b.append(S("rect", { x: x * cell + g, y: y * cell + g, width: cell - 2 * g, height: cell - 2 * g, rx: cell * 0.1, fill: api.ref(onBeam.has(c) && state !== "loss" ? "tileLit" : "tile") }));
      b.append(S("rect", { x: x * cell + g + 1, y: y * cell + g, width: cell - 2 * g - 2, height: 1.2, rx: 0.6, fill: "#fff", opacity: 0.18 }));
    }
    // Brick walls: each square a stack of lit bricks with mortar, a cap on top and a shadow at the foot.
    for (const c of d.bricks) {
      const [x, y] = c.split(",").map(Number);
      const g = S("g", { transform: at(x * cell, y * cell), filter: api.ref("obj") });
      g.append(S("rect", { x: 0.8, y: 0.8, width: cell - 1.6, height: cell - 1.6, rx: 2, fill: api.ref("brick") }));
      const rows = 3, bh = (cell - 1.6) / rows;
      for (let k = 1; k < rows; k++) g.append(S("line", { x1: 0.8, y1: 0.8 + k * bh, x2: cell - 0.8, y2: 0.8 + k * bh, stroke: "#5a2410", "stroke-width": 1.2 }));
      for (let k = 0; k < rows; k++) {
        const off = k % 2 ? 0.25 : 0.5;
        for (const f of k % 2 ? [0.25, 0.75] : [0.5]) g.append(S("line", { x1: cell * f, y1: 0.8 + k * bh, x2: cell * f, y2: 0.8 + (k + 1) * bh, stroke: "#5a2410", "stroke-width": 1.2 }));
        g.append(S("rect", { x: 1.5, y: 1.4 + k * bh, width: cell - 3, height: 1.1, fill: "#ffd2b0", opacity: 0.45 + 0 * off }));
      }
      b.append(g);
    }
    // Bombs, today's hazard.
    for (const c of d.bombs) {
      const [x, y] = c.split(",").map(Number);
      const g = S("g", { transform: at(x * cell + cell / 2, y * cell + cell / 2 + cell * 0.05), filter: api.ref("obj") });
      g.append(S("circle", { r: cell * 0.28, fill: api.ref("bomb") }));
      g.append(S("rect", { x: -cell * 0.08, y: -cell * 0.36, width: cell * 0.16, height: cell * 0.1, rx: 1.5, fill: "#8a93a3" }));
      g.append(S("path", { d: `M 0 ${-cell * 0.36} q ${cell * 0.08} ${-cell * 0.1} ${cell * 0.18} ${-cell * 0.06}`, stroke: "#c9a46a", "stroke-width": 1.6, fill: "none" }));
      g.append(S("circle", { cx: cell * 0.18, cy: -cell * 0.42, r: cell * 0.05, fill: "#FFB43A" }));
      g.append(S("ellipse", { cx: -cell * 0.1, cy: -cell * 0.1, rx: cell * 0.08, ry: cell * 0.05, fill: "#fff", opacity: 0.45 }));
      b.append(g);
    }
    // The emitter: a brass lamp in column 0, facing east.
    {
      const g = S("g", { transform: at(cell / 2, d.er * cell + cell / 2), filter: api.ref("obj") });
      g.append(S("rect", { x: -cell * 0.38, y: -cell * 0.3, width: cell * 0.56, height: cell * 0.6, rx: cell * 0.12, fill: api.ref("lamp") }));
      g.append(S("rect", { x: cell * 0.12, y: -cell * 0.2, width: cell * 0.26, height: cell * 0.4, rx: cell * 0.06, fill: "#3a2a06" }));
      g.append(S("circle", { cx: cell * 0.28, cy: 0, r: cell * 0.11, fill: "#F2FEFF", filter: api.ref("glow") }));
      g.append(S("rect", { x: -cell * 0.32, y: -cell * 0.26, width: cell * 0.4, height: 1.4, fill: "#fff", opacity: 0.6 }));
      b.append(g);
    }

    // The beam: a crisp white core in a cyan glow, three layers, no blur on the core.
    const beamD = tr.pts.map((p, k) => `${k ? "L" : "M"} ${p[0] * cell + cell / 2 - (k === 0 ? 0 : 0)} ${p[1] * cell + cell / 2}`).join(" ");
    const outer = S("path", { d: beamD, stroke: "#22E4FF", "stroke-width": cell * 0.3, fill: "none", "stroke-linejoin": "round", "stroke-linecap": "round", opacity: 0.22 });
    const mid = S("path", { d: beamD, stroke: "#5FF0FF", "stroke-width": cell * 0.16, fill: "none", "stroke-linejoin": "round", "stroke-linecap": "round", filter: api.ref("glow"), opacity: 0.95 });
    const core = S("path", { d: beamD, stroke: "#FFFFFF", "stroke-width": Math.max(2, cell * 0.07), fill: "none", "stroke-linejoin": "round", "stroke-linecap": "round" });
    b.append(outer, mid, core);
    if (state === "win") requestAnimationFrame(() => {
      const len = core.getTotalLength();
      for (const p of [outer, mid, core]) { p.style.strokeDasharray = `${len} ${len}`; p.style.setProperty("--len", len); p.style.animation = "lb-beam 4s linear infinite"; }
    });

    // Mirrors placed: silver plates on brass turntables.
    api.rad("base", [[0, "#f6dfa6"], [0.6, "#a7782e"], [1, "#4f350c"]], 0.4, 0.35, 0.7);
    for (const [c, kind] of mirrors) {
      const [x, y] = c.split(",").map(Number);
      const g = S("g", { transform: at(x * cell + cell / 2, y * cell + cell / 2), filter: api.ref("obj") });
      g.append(S("circle", { r: cell * 0.36, fill: api.ref("base") }));
      g.append(S("circle", { r: cell * 0.28, fill: "#1a1206", opacity: 0.5 }));
      const plate = S("g", { transform: `rotate(${kind === "/" ? -45 : 45})` });
      plate.append(S("rect", { x: -cell * 0.42, y: -cell * 0.07, width: cell * 0.84, height: cell * 0.14, rx: 2, fill: api.ref("mirror"), stroke: "#2c3242", "stroke-width": 0.8 }));
      plate.append(S("rect", { x: -cell * 0.38, y: -cell * 0.045, width: cell * 0.76, height: 1.3, fill: "#fff" }));
      g.append(plate);
      b.append(g);
    }

    // Gems: today's silver gems; on the beam they light white-cyan, in order along it on the win.
    const order = d.gems.map((g) => tr.visited.indexOf(g + ""));
    const gemShape = (r) => Array.from({ length: 12 }, (_, k) => { const a = (k / 12) * Math.PI * 2 - Math.PI / 2, rr = k % 2 ? r * 0.78 : r; return `${k ? "L" : "M"} ${(Math.cos(a) * rr).toFixed(2)} ${(Math.sin(a) * rr).toFixed(2)}`; }).join(" ") + " Z";
    d.gems.forEach((gm, i) => {
      const g = S("g", { transform: at(gm[0] * cell + cell / 2, gm[1] * cell + cell / 2) });
      g.append(S("path", { d: gemShape(cell * 0.32), fill: api.ref("gemOff"), stroke: "#e8ecff", "stroke-width": 0.8, filter: api.ref("obj") }));
      const on = S("g");
      on.append(S("circle", { r: cell * 0.44, fill: "#5FF0FF", opacity: 0.35, filter: api.ref("lit") }));
      on.append(S("path", { d: gemShape(cell * 0.34), fill: api.ref("gemOn"), stroke: "#fff", "stroke-width": 1 }));
      on.append(S("path", { d: `M ${-cell * 0.12} ${-cell * 0.14} L 0 ${-cell * 0.26} L ${cell * 0.1} ${-cell * 0.12} Z`, fill: "#fff", opacity: 0.85 }));
      if (state === "win") {
        const f = order[i] / Math.max(1, tr.visited.length);
        on.style.opacity = 0;
        on.style.animation = "lb-light 4s ease-out infinite";
        on.style.animationDelay = `${(0.24 + f * 1.36 - 0.4).toFixed(2)}s`;
        g.append(on);
      } else if (order[i] >= 0) g.append(on);
      else if (state === "loss") g.append(S("circle", { r: cell * 0.44, fill: "none", stroke: "#FF5A6E", "stroke-width": 2, "stroke-dasharray": "4 3" }));
      b.append(g);
    });

    // Where the beam ends: on a live board a small stop mark; on the loss a red ring that pulses, with the label.
    const end = tr.pts[tr.pts.length - 1];
    const ex = end[0] * cell + cell / 2, ey = end[1] * cell + cell / 2;
    if (state === "loss") {
      const g = S("g", { transform: at(ex, ey) });
      const star = S("path", { d: Array.from({ length: 16 }, (_, k) => { const a = (k / 16) * Math.PI * 2, rr = k % 2 ? cell * 0.1 : cell * 0.3; return `${k ? "L" : "M"} ${Math.cos(a) * rr} ${Math.sin(a) * rr}`; }).join(" ") + " Z", fill: "#FFFFFF", filter: api.ref("glow"), class: "svgfx" });
      star.style.animation = "lb-spark 0.6s ease-in-out infinite";
      const ring = S("circle", { r: cell * 0.46, fill: "none", stroke: "#FF3B5C", "stroke-width": 3 });
      ring.style.animation = "pulse 1.1s ease-in-out infinite";
      g.append(star, ring);
      b.append(g);
    } else if (state !== "win" && tr.end !== "edge") {
      b.append(S("circle", { cx: ex, cy: ey, r: cell * 0.12, fill: "#FFFFFF", filter: api.ref("glow") }));
    }

    const el = H("div", "");
    el.style.cssText = `width:${W + rim * 2}px;height:${Hh + rim * 2}px;position:relative`;
    el.append(root);
    return { el, tr, end: [ex + rim, ey + rim], lit: order.filter((o) => o >= 0).length };
  }

  function dock(dk, d, state) {
    const shots = state === "win" ? d.shots - 1 : state === "loss" ? 0 : d.shots;
    const mirrorsLeft = d.mirrorsLeft - (state === "win" ? d.mirrors.length : state === "loss" ? d.loss.length : d.placed);
    const tool = (sel, icon, n, label) => `<button class="btn" type="button" aria-label="${label}" style="flex:none;width:76px;height:44px;${sel ? "border-color:var(--jz-gold);box-shadow:inset 0 0 0 1px var(--jz-gold), 0 3px 0 var(--jz-bg-raised)" : ""}">${icon}<span style="font-size:14px;color:var(--jz-text-2)">×${n}</span></button>`;
    const mirrorIcon = `<svg width="20" height="20" viewBox="0 0 20 20"><line x1="4" y1="16" x2="16" y2="4" stroke="#E9ECF8" stroke-width="3" stroke-linecap="round"/></svg>`;
    const splitIcon = `<svg width="20" height="20" viewBox="0 0 20 20"><path d="M10 2 L18 10 L10 18 L2 10 Z" fill="#B26BFF" stroke="#E9DAFF" stroke-width="1.4"/><line x1="5" y1="10" x2="15" y2="10" stroke="#fff" stroke-width="1.6"/></svg>`;
    const row = H("div", "", `${tool(true, mirrorIcon, mirrorsLeft, "Mirror")}${tool(false, splitIcon, 1, "Splitter")}
      <div style="flex:1"></div>
      <div style="display:flex;flex-direction:column;align-items:flex-end;line-height:1.1"><span style="font-size:11px;font-weight:700;letter-spacing:0.12em;color:var(--jz-text-3)">SHOTS LEFT</span><span style="font-size:22px;font-weight:800;font-variant-numeric:tabular-nums;color:${shots ? "var(--jz-text)" : "var(--jz-loss)"}">${shots}</span></div>`);
    row.style.cssText = "display:flex;gap:8px;align-items:center;height:44px";
    dk.append(row);
    const btns = buttons(dk, [{ html: "FIRE" }, "↶ Undo", "Reset"]);
    const fire = btns.firstChild;
    fire.style.cssText = "flex:1.6;background:linear-gradient(180deg,#FFD978,#E2B23A);color:var(--jz-on-gold);border-color:#F2C75C;letter-spacing:0.12em;font-weight:800";
    if (state === "loss") fire.disabled = true;
  }

  GAMES.lightbender = {
    name: "Lightbender", endLevel: "expert",
    text: {
      joe: "today's purple and brick palette and full-width board; add the brighter beam and the \"Beam ends here\" loss.",
      pick: `<b>Upgrade of today's:</b> the same 10×10 purple board (full width), brick walls, silver gems, bombs, the emitter in the left column, and the mirror / splitter picker, FIRE and shots left in the dock. New: tiles and bricks lit with depth (a light top edge, mortar, a shadow at the foot); gems light white-cyan when the beam passes through; the beam is <b>brighter and crisp</b>: a solid white core inside a cyan glow, drawn live through the mirrors placed so you see where it goes before you FIRE. The big figure counts mirrors placed against par, so the Mirrors / Par chips go; Gems n/6 is shown by the gems themselves. Look only, no new stamp.`,
      stamp: false,
      notes: {
        easy: "10×10 (today's), par 3: one mirror placed, the beam shown live",
        normal: "10×10, par 4: two mirrors placed",
        expert: "10×10, par 5: three placed, two shots left",
        win: "FIRE: the beam draws out and each gem lights as it reaches it",
        loss: "Last shot, one mirror the wrong way: \"Beam ends here\" at the wall, the gems it missed ringed",
      },
    },
    build(level, state) {
      const d = L[level];
      const moves = state === "win" ? d.mirrors.length : state === "loss" ? d.loss.length + 1 : d.placed;
      let res = null;
      return {
        cols: N, rows: N, rim: 8, dockH: 6 + 44 + 8 + 52 + 12, moves, par: d.mirrors.length, unit: "mirrors",
        time: state === "win" ? 14 : state === "loss" ? 0 : d.time, total: 60,
        board: (cell) => { res = board(d, cell, state); return res.el; },
        dock: (dk) => dock(dk, d, state),
        juice: state === "win" ? { kind: "win", text: "All six lit", x: (c, b) => parseFloat(b.style.width) / 2, y: () => -14 }
          : state === "loss" ? { kind: "loss", text: "Beam ends here", still: true,
            x: (c, b) => Math.max(78, Math.min(parseFloat(b.style.width) - 78, res.end[0])),
            y: (c) => res.end[1] + (res.end[1] > c * 2.5 ? -c * 0.85 : c * 0.85) } : null,
      };
    },
  };
})();
