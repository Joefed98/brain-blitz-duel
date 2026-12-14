/* Pattern galleries round 2: Topsy-Turvy. Today's game upgraded: the same 9×9 dark board, raised grey blocks,
   coloured ring holes and glossy balls, with the ring legend above, drawn as a real slab in 3D that tips toward each
   tilt and rolls the balls. Input only: on a phone a swipe on the board tips it (the arrow pad leaves the screen and
   the board takes its space; arrows stay an option under Settings › Controls, and the arrow keys on a computer).
   Mockup only: boards are illustrative, not proved by the game's solver (a small stand-in of its tilt rule runs). */
(function () {
  "use strict";
  const { S, H, rng, shuffle, svg, buttons, GAMES } = window.PG;
  const at = (x, y) => `translate(${x} ${y})`;
  const D4 = { U: [0, -1], D: [0, 1], L: [-1, 0], R: [1, 0] };
  const N = 9;
  const BALLS = [["#FFF3C4", "#F2B52A", "#6e4b0c"], ["#C9FFF6", "#16C2AE", "#06504a"], ["#FFD1EC", "#F0479A", "#6e0c3d"], ["#E6D4FF", "#8A4FE0", "#331168"],
    ["#D4E8FF", "#2F7DE1", "#0e2c66"], ["#FFD9C4", "#F0702A", "#6e2a0c"], ["#EDFFC9", "#7CC72A", "#38560a"], ["#FFFFFF", "#C9D3EA", "#5b6478"]];

  function roll(walls, balls, homes, locked, dir) {
    // Every free ball rolls until a wall, the edge or another ball; a ball that reaches its own hole drops in and then
    // blocks (today's rule).
    const [dx, dy] = D4[dir];
    const order = balls.map((b, i) => i).sort((a, b) => (balls[b][0] * dx + balls[b][1] * dy) - (balls[a][0] * dx + balls[a][1] * dy));
    const pos = balls.map((p) => p.slice()), lock = locked.slice();
    for (const i of order) {
      if (lock[i]) continue;
      for (;;) {
        const nx = pos[i][0] + dx, ny = pos[i][1] + dy;
        if (nx < 0 || ny < 0 || nx >= N || ny >= N || walls.has(nx + "," + ny) || pos.some((p, j) => j !== i && p[0] === nx && p[1] === ny)) break;
        pos[i] = [nx, ny];
        if (homes[i][0] === nx && homes[i][1] === ny) { lock[i] = true; break; }
      }
    }
    return { pos, lock };
  }
  function level(seed, par, nBalls) {
    for (let s = seed; s < seed + 20000; s++) {
      const r = rng(s);
      const walls = new Set();
      while (walls.size < 17) walls.add(Math.floor(r() * N) + "," + Math.floor(r() * N));
      const free = [];
      for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (!walls.has(x + "," + y)) free.push([x, y]);
      const starts = shuffle(free, r).slice(0, nBalls);
      let pos = starts.map((p) => p.slice());
      const seq = [], none = starts.map(() => [-9, -9]);
      for (let m = 0; m < par; m++) {
        const d = shuffle(["U", "D", "L", "R"], r).filter((x) => x !== seq[seq.length - 1])[0];
        pos = roll(walls, pos, none, starts.map(() => false), d).pos;
        seq.push(d);
      }
      if (pos.some((p, i) => Math.abs(p[0] - starts[i][0]) + Math.abs(p[1] - starts[i][1]) < 2)) continue;
      if (new Set(pos.map(String)).size < nBalls) continue;
      let st = { pos: starts.map((p) => p.slice()), lock: starts.map(() => false) };
      const homes = pos, frames = [st];
      for (const d of seq) { st = roll(walls, st.pos, homes, st.lock, d); frames.push(st); }
      if (!st.lock.every(Boolean)) continue;
      return { walls, starts, homes, seq, frames, par };
    }
    throw new Error("topsy level");
  }
  const T = {
    easy: { ...level(3, 3, 3), moves: 1, time: 59, board: "Board 1 of 2" },
    normal: { ...level(11, 4, 6), moves: 2, time: 52, board: "Board 1 of 3" },
    expert: { ...level(29, 4, 8), moves: 2, time: 41, board: "Board 1 of 3" },
  };
  const REST = 7; // the slab leans back a little at rest, pivoting on its front edge
  const TIP = { U: [REST + 7, 0], D: [REST - 6, 0], L: [REST, -6], R: [REST, 6] };

  function slab(d, cell, state, phoneEl, rim) {
    const W = N * cell, edge = 12, side = W + rim * 2;
    const stage = H("div", "tt-stage");
    stage.style.cssText = `width:${side}px;height:${side}px;position:relative;perspective:1500px;perspective-origin:50% 0%`;
    const tray = H("div", "tt-tray");
    tray.style.cssText = `width:${side}px;height:${side}px;transform-origin:50% 100%`;
    stage.append(tray);
    const api = svg(side, side);
    api.lin("frame", [[0, "#3a4566"], [1, "#151b2c"]]);
    api.lin("tile", [[0, "#1d2438"], [1, "#121726"]]);
    api.lin("blockTop", [[0, "#b3b9c6"], [1, "#868d9c"]]); // today's mid-grey blocks, lit from the top
    api.lin("blockFront", [[0, "#5f6575"], [1, "#363b48"]]);
    api.rad("hole", [[0, "#000"], [0.75, "#05070d"], [1, "#2a3350"]]);
    api.glow("ring", cell * 0.1, 1.6);
    const root = api.root;
    root.append(S("rect", { width: side, height: side, rx: 12, fill: api.ref("frame") }));
    root.append(S("rect", { x: 1, y: 1, width: side - 2, height: side - 2, rx: 11, fill: "none", stroke: "#fff", "stroke-opacity": 0.22 }));
    const b = S("g", { transform: at(rim, rim) });
    root.append(b);
    b.append(S("rect", { width: W, height: W, rx: 4, fill: "#090c16" }));
    // Today's dark squares, each a soft tile lit from the top.
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      b.append(S("rect", { x: x * cell + 1.4, y: y * cell + 1.4, width: cell - 2.8, height: cell - 2.8, rx: cell * 0.14, fill: api.ref("tile") }));
      b.append(S("rect", { x: x * cell + 3, y: y * cell + 1.6, width: cell - 6, height: 1, rx: 0.5, fill: "#fff", opacity: 0.08 }));
    }
    // Holes: today's coloured dashed rings round a dark hole.
    d.homes.forEach((h, i) => {
      const cx = h[0] * cell + cell / 2, cy = h[1] * cell + cell / 2, c = BALLS[i];
      b.append(S("circle", { cx, cy, r: cell * 0.36, fill: api.ref("hole") }));
      b.append(S("circle", { cx, cy, r: cell * 0.38, fill: "none", stroke: c[1], "stroke-width": 2.2, "stroke-dasharray": `${cell * 0.13} ${cell * 0.07}`, filter: api.ref("ring") }));
      b.append(S("circle", { cx, cy, r: cell * 0.08, fill: c[1], opacity: 0.55 }));
      if (state === "win") {
        const fl = S("circle", { cx, cy, r: cell * 0.46, fill: "none", stroke: c[0], "stroke-width": 3, filter: api.ref("ring") });
        fl.style.opacity = 0; fl.style.animation = "tt-socket 4s infinite"; fl.style.animationDelay = `${i * 0.12}s`;
        b.append(fl);
      }
    });
    // Today's grey blocks, raised: a light top over a darker front face.
    const lift = cell * 0.16;
    for (const k of d.walls) {
      const [x, y] = k.split(",").map(Number);
      b.append(S("rect", { x: x * cell + 1.5, y: y * cell + 1.5 + lift * 0.4, width: cell - 3, height: cell - 3, rx: cell * 0.12, fill: "#000", opacity: 0.45 }));
      b.append(S("rect", { x: x * cell + 1.5, y: y * cell + 1.5, width: cell - 3, height: cell - 3, rx: cell * 0.12, fill: api.ref("blockFront") }));
      b.append(S("rect", { x: x * cell + 1.5, y: y * cell + 1.5 - lift, width: cell - 3, height: cell - 3, rx: cell * 0.12, fill: api.ref("blockTop") }));
      b.append(S("rect", { x: x * cell + 4, y: y * cell + 2.5 - lift, width: cell - 8, height: 1.6, rx: 0.8, fill: "#fff", opacity: 0.4 }));
    }
    tray.append(root);
    root.style.position = "absolute"; root.style.inset = "0";
    // The slab's thickness: front and side faces folded down, so the board is a real object that tips.
    const front = H("div", ""), leftF = H("div", ""), rightF = H("div", "");
    front.style.cssText = `position:absolute;left:0;right:0;bottom:0;height:${edge}px;transform-origin:bottom;transform:rotateX(-90deg);border-radius:0 0 10px 10px;background:linear-gradient(#2a3350,#0b0f1c)`;
    leftF.style.cssText = `position:absolute;top:0;bottom:0;left:0;width:${edge}px;transform-origin:left;transform:rotateY(90deg);background:linear-gradient(90deg,#0b0f1c,#2a3350)`;
    rightF.style.cssText = `position:absolute;top:0;bottom:0;right:0;width:${edge}px;transform-origin:right;transform:rotateY(-90deg);background:linear-gradient(90deg,#2a3350,#0b0f1c)`;
    tray.append(front, leftF, rightF);

    const idx = state === "win" ? d.seq.length : state === "loss" ? d.seq.length - 2 : d.moves;
    const st = d.frames[Math.min(idx, d.frames.length - 1)];
    const size = cell * 0.7;
    const balls = [], shadows = [];
    BALLS.slice(0, d.starts.length).forEach((c) => {
      const sh = H("div", "tt-shadow");
      sh.style.width = size * 0.9 + "px"; sh.style.height = size * 0.45 + "px";
      const ball = H("div", "tt-ball");
      ball.style.width = size + "px"; ball.style.height = size + "px";
      ball.style.background = `radial-gradient(circle at 34% 30%, #fff 0 7%, ${c[0]} 15%, ${c[1]} 55%, ${c[2]} 100%)`;
      ball.style.boxShadow = "inset -3px -4px 7px rgb(0 0 0 / 0.35)";
      ball.innerHTML = `<div class="spin"></div>`;
      tray.append(sh, ball);
      balls.push(ball); shadows.push(sh);
    });
    function place(s) {
      s.pos.forEach((p, i) => {
        const x = rim + p[0] * cell + (cell - size) / 2, y = rim + p[1] * cell + (cell - size) / 2;
        balls[i].style.left = x + "px"; balls[i].style.top = y + "px";
        shadows[i].style.left = x + size * 0.08 + "px"; shadows[i].style.top = y + size * 0.66 + "px";
        balls[i].classList.toggle("home", !!s.lock[i] && state !== "win");
        shadows[i].classList.toggle("home", !!s.lock[i] && state !== "win");
      });
    }
    const setTilt = ([rx, ry]) => { tray.style.transform = `rotateX(${rx}deg) rotateY(${ry}deg)`; };
    setTilt([REST, 0]);
    place(st);
    if (state === "win") {
      // The last tilt, held at two and a half times a normal tip so the lean reads in a still.
      const t = TIP[d.seq[d.seq.length - 1]];
      setTilt([REST + (t[0] - REST) * 2.5, t[1] * 2.5]);
      balls.forEach((el, i) => { el.style.animation = "tt-drop 4s ease-in infinite"; el.style.animationDelay = `${i * 0.12}s`; });
      shadows.forEach((el, i) => { el.style.animation = "tt-shadow-drop 4s ease-in infinite"; el.style.animationDelay = `${i * 0.12}s`; });
    } else if (state !== "loss" && d.moves > 0) {
      // Caught mid-tip: the board leans the way of the last tilt.
      setTilt(TIP[d.seq[d.moves - 1]].map((v, k) => (k === 0 ? REST + (v - REST) * 0.5 : v * 0.5)));
    }
    if (state === "loss") {
      st.pos.forEach((p, i) => {
        if (st.lock[i]) return;
        const ring = H("div", "");
        ring.style.cssText = `position:absolute;left:${rim + p[0] * cell + 2}px;top:${rim + p[1] * cell + 2}px;width:${cell - 4}px;height:${cell - 4}px;border-radius:50%;border:3px solid var(--jz-loss);box-shadow:0 0 8px var(--jz-loss);animation:pulse 1s ease-in-out infinite`;
        tray.append(ring);
      });
    }
    // Live play: a swipe on the board tips it; the arrow keys too on a computer.
    let cur = { pos: st.pos.map((p) => p.slice()), lock: st.lock.slice() };
    const history = [], first = cur;
    let spin = 0;
    function tilt(dir) {
      if (state === "win" || state === "loss") return;
      history.push(cur);
      setTilt(TIP[dir]);
      const next = roll(d.walls, cur.pos, d.homes, cur.lock, dir);
      spin += 180;
      balls.forEach((el, i) => { if (next.pos[i] + "" !== cur.pos[i] + "") el.firstChild.style.transform = `rotate(${dir === "L" || dir === "U" ? -spin : spin}deg)`; });
      setTimeout(() => place(next), 90);
      cur = next;
      setTimeout(() => setTilt([REST, 0]), 560);
      bump(1);
    }
    function bump(k) {
      const fig = phoneEl()?.querySelector(".fig .n");
      if (!fig) return;
      const n = Math.max(0, Number(fig.textContent) + k);
      fig.textContent = n;
      fig.closest(".fig").dataset.tone = n < d.par ? "under" : n === d.par ? "at" : "over";
    }
    stage._tilt = tilt;
    stage._undo = () => { if (history.length) { cur = history.pop(); place(cur); bump(-1); } };
    stage._reset = () => { if (history.length) { bump(-history.length); history.length = 0; cur = first; place(cur); } };
    return stage;
  }

  // Today's legend above the board: one ring per ball, filled once that ball is home; the board count beside it.
  function legend(d, state, cell) {
    const idx = state === "win" ? d.seq.length : state === "loss" ? d.seq.length - 2 : d.moves;
    const st = d.frames[Math.min(idx, d.frames.length - 1)];
    const el = H("div", "");
    el.style.cssText = "position:absolute;left:0;right:0;top:-34px;height:26px;display:flex;align-items:center;justify-content:space-between;padding:0 4px";
    const rings = d.starts.map((_, i) => {
      const c = BALLS[i], home = state === "win" || st.lock[i];
      return `<span style="width:18px;height:18px;border-radius:50%;border:2px dashed ${c[1]};display:inline-block;${home ? `background:radial-gradient(circle at 35% 30%, #fff 0 10%, ${c[0]} 20%, ${c[1]} 60%, ${c[2]});border-style:solid` : ""}"></span>`;
    }).join("");
    el.innerHTML = `<span style="font-size:13px;font-weight:700;color:var(--jz-text-2);white-space:nowrap">${d.board}</span><span style="display:flex;gap:5px">${rings}</span>`;
    return el;
  }

  GAMES.topsy = {
    name: "Topsy-Turvy", endLevel: "expert",
    text: {
      joe: "today's dark board and coloured holes, in 3D, tipping, filling the width. Swipe only on screen: remove the arrow buttons and let the board grow into that space (arrows stay as an option under Controls; keys on a computer). Note: input only, no new stamp.",
      pick: `<b>Upgrade of today's:</b> the same 9×9 dark board, raised grey blocks, coloured ring holes and glossy balls, with today's ring legend above (each ring fills as its ball drops home) and "Board n of N" beside it. Drawn as a slab with real thickness that leans back slightly and tips toward each tilt, balls rolling with a turning band. <b>Swipe only on screen:</b> the arrow pad is gone and the board takes its place, full width; the arrows stay an option under Settings › Controls, and the arrow keys work on a computer. The big figure counts tilts against par, so the Tilts / Par chips go. Input only, no new stamp.`,
      stamp: false,
      notes: {
        easy: "9×9, three balls, par 3 (board 1 of 2); caught mid-tip",
        normal: "9×9, six balls, par 4 (board 1 of 3)",
        expert: "9×9, eight balls, par 4 (board 1 of 3)",
        win: "The last tip: the slab leans, every ball drops into its hole and the rings flare",
        loss: "Time: the balls not home ringed red",
      },
    },
    build(level, state, size) {
      const d = T[level];
      // The rim takes the width's remainder, so 9 quarter-pixel squares and the rim fill exactly today's width.
      const inner = (size?.W ?? 390) - 24, rim = (inner - 2.25 * Math.floor((inner - 16) / 2.25)) / 2;
      const moves = state === "win" ? d.par : state === "loss" ? d.par + 2 : d.moves;
      let stage = null, phoneEl = null;
      const left = state === "loss" ? d.frames[d.seq.length - 2].lock.filter((x) => !x).length : 0;
      return {
        cols: N, rows: N, rim, extraH: 34 + 14, dockH: 6 + 52 + 8 + 16 + 12, moves, par: d.par, unit: "tilts",
        time: state === "win" ? 18 : state === "loss" ? 0 : d.time, total: 60,
        board: (cell) => {
          stage = slab(d, cell, state, () => phoneEl, rim);
          stage.append(legend(d, state, cell));
          stage.style.marginTop = "34px";
          return stage;
        },
        dock: (dk) => {
          const row = buttons(dk, ["↶ Undo", "Reset"]);
          row.children[0].onclick = () => stage._undo();
          row.children[1].onclick = () => stage._reset();
          dk.append(H("div", "hint", "Swipe the board to tip it · arrows under Settings › Controls"));
        },
        after(el, board) {
          phoneEl = el;
          const play = el.querySelector(".play");
          let start = null;
          play.style.touchAction = "none";
          play.addEventListener("pointerdown", (e) => { start = [e.clientX, e.clientY]; });
          play.addEventListener("pointerup", (e) => {
            if (!start) return;
            const dx = e.clientX - start[0], dy = e.clientY - start[1];
            start = null;
            if (Math.max(Math.abs(dx), Math.abs(dy)) < 24) return;
            board._tilt(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? "R" : "L") : (dy > 0 ? "D" : "U"));
          });
          if (document.body.classList.contains("solo")) {
            window.addEventListener("keydown", (e) => { const k = { ArrowUp: "U", ArrowDown: "D", ArrowLeft: "L", ArrowRight: "R" }[e.key]; if (k) board._tilt(k); });
          }
          if (state === "easy") {
            // The first board's one-time swipe hint: a finger trail across the board.
            const hint = H("div", "");
            hint.style.cssText = "position:absolute;left:50%;top:58%;width:120px;height:44px;transform:translate(-50%,-50%);pointer-events:none;opacity:0.9";
            hint.innerHTML = `<svg width="120" height="44" viewBox="0 0 120 44"><path d="M 10 30 Q 60 8 104 22" fill="none" stroke="#fff" stroke-width="3" stroke-dasharray="2 7" stroke-linecap="round"/>
              <path d="M 96 14 L 108 23 L 95 30" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/><circle cx="10" cy="30" r="8" fill="#fff" opacity="0.5"/></svg>`;
            play.append(hint);
          }
        },
        juice: state === "win" ? { kind: "win", text: "All home", x: (c, b) => parseFloat(b.style.width) / 2, y: () => -50 }
          : state === "loss" ? { kind: "loss", text: `Time · ${left} left`, still: true, x: (c, b) => parseFloat(b.style.width) / 2, y: () => -50 } : null,
      };
    },
  };
})();
