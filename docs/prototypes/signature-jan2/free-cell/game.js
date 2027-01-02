function game(r) {
  let deck = shuffle(
    range(36).map((i) => Math.floor(i / 9) * 13 + (i % 9)),
    r,
  );
  // Seed a buried ace with a legal extraction, then distribute the other low cards.
  const plant = (v, i) => {
    let j = deck.indexOf(v);
    [deck[i], deck[j]] = [deck[j], deck[i]];
  };
  let suit0 = r(4),
    step = 2 + r(5),
    tip = 13 * ((suit0 + 1) % 4) + step;
  plant(13 * suit0, 3);
  plant(tip, 4);
  plant(13 * suit0 + step + 1, 9);
  for (let k = 1; k <= 3; k++) plant(13 * ((suit0 + k) % 4), [13, 18, 22][k - 1] - r(2));
  let state = {
    cols: shuffle(
      range(8).map((i) => deck.splice(0, i < 4 ? 5 : 4)),
      r,
    ).concat([[], []]),
    home: [0, 0, 0, 0],
    swaps: 0,
  };
  const suit = (i) => Math.floor(i / 13);
  const fits = (a, b) => b == null || ((a % 13) + 1 === b % 13 && suit(a) % 2 !== suit(b) % 2);
  function home(s) {
    let changed = true;
    while (changed) {
      changed = false;
      for (let col of s.cols) {
        let v = col.at(-1);
        if (v != null && v % 13 === s.home[suit(v)]) {
          s.home[suit(v)]++;
          col.pop();
          changed = true;
        }
      }
    }
  }
  home(state);
  function move(s, i, j, exchange) {
    if (i === j || i < 0 || j < 0) return;
    let a = s.cols[i],
      b = s.cols[j],
      v = a.at(-1);
    if (v == null) return;
    if (exchange) {
      if (i < 8 || j >= 8 || b.length < 2 || !fits(b.at(-1), v)) return;
    } else if (j >= 8 ? b.length || i >= 8 : !fits(v, b.at(-1))) return;
    let u = { cols: s.cols.map((c) => c.slice()), home: s.home.slice(), swaps: s.swaps };
    u.cols[i].pop();
    if (exchange) {
      u.cols[i].push(u.cols[j].splice(-2, 1, v)[0]);
      u.swaps++;
    }
    if (!exchange) u.cols[j].push(v);
    home(u);
    return u;
  }
  const filed = (s) => s.home.reduce((a, b) => a + b);
  let turns = 0,
    from = -1,
    trail = [],
    flash = 0;
  function play(i, j, e) {
    let u = move(state, i, j, e);
    if (!u) return;
    trail.push(state);
    if (e) flash = 32;
    state = u;
    turns++;
  }
  function id(x, y) {
    return y < 100 ? (x < 115 ? 8 + Math.floor(x / 58) : -1) : Math.floor(x / 45);
  }
  const seen = new Set();
  function key(s) {
    return s.cols.map((c) => c.join(".")).join("|");
  }
  function options(s) {
    let out = [];
    for (let i = 0; i < 10; i++)
      for (let j = 0; j < 10; j++)
        for (let e = 0; e <= (i >= 8 ? 1 : 0); e++) {
          let u = move(s, i, j, e);
          if (u && !seen.has(key(u))) out.push({ i, j, e, u });
        }
    return out;
  }
  return {
    seconds: 60,
    get done() {
      return filed(state) === 36;
    },
    score: () =>
      Math.floor((filed(state) * 150) / 36) +
      (filed(state) === 36 ? Math.max(0, 50 - 3 * Math.max(0, turns - 25)) : 0),
    get hint() {
      return "Build down in alternating colours. Drag a cell under a fitting tip to steal the card beneath. Tap twice for ordinary moves.";
    },
    input(k, x, y) {
      if (k === "down") {
        if (y >= 426) {
          if (trail.length) {
            state = trail.pop();
            turns++;
          }
          from = -1;
          return;
        }
        let i = id(x, y);
        if (from >= 0 && i !== from) {
          play(from, i, false);
          from = -1;
        } else from = i;
      }
      if (k === "up" && from >= 0) {
        let j = id(x, y);
        if (j !== from) {
          play(from, j, from >= 8);
          from = -1;
        }
      }
      if (k === "cancel") from = -1;
    },
    step() {
      flash--;
    },
    draw() {
      felt();
      state.cols.forEach((col, i) => {
        let x = i < 8 ? 22.5 + i * 45 : 29 + (i - 8) * 58,
          y = i < 8 ? 138 : 53;
        box(x - 20, y - 32, 40, 64, from === i ? gold : "#115443");
        if (i < 8 && from >= 8 && move(state, from, i, true))
          box(x - 22, y - 34 + Math.min(29, 245 / col.length) * (col.length - 2), 44, 36, cyan);
        if (i >= 8) label("+", x, y, 22);
        col.forEach((v, j) =>
          card(
            x,
            y + j * Math.min(29, 245 / col.length),
            v,
            40,
            63,
            false,
            from === i && j === col.length - 1,
          ),
        );
      });
      state.home.forEach((n, i) => {
        if (n) card(153 + 55 * i, 53, i * 13 + n - 1, 44, 64);
        else label("♣♥♠♦"[i], 153 + 55 * i, 53, 24);
      });
      label(flash > 0 ? "Stolen!" : filed(state) + " / 36 home", 72, 451, 16, cyan);
      label(turns + " moves", 204, 451);
      box(266, 429, 88, 44, panel);
      label("Undo", 310, 451);
    },
    bot(l, b, t) {
      if (t % [143, 78, 54][l]) return;
      seen.add(key(state));
      function worth(s) {
        let free = s.cols.slice(8).filter((c) => !c.length).length;
        let value = filed(s) * 9 + free * 2;
        for (let c of s.cols.slice(0, 8)) {
          if (!c.length) value += 4;
          else
            value -= c.reduce(
              (z, v, j) => z + (c.length - j - 1) / (1 + (v % 13) - s.home[suit(v)]),
              0,
            );
        }
        return value;
      }
      let best = -Infinity,
        pick;
      for (let o of shuffle(options(state), b)) {
        if (!l && o.e) continue;
        let v = worth(o.u) + b([14, 5, 1][l]);
        if (l === 2) v += Math.max(worth(o.u), ...options(o.u).map((p) => worth(p.u))) * 1.6;
        if (v > best) {
          best = v;
          pick = o;
        }
      }
      if (pick) play(pick.i, pick.j, pick.e);
      else if (trail.length) {
        state = trail.pop();
        turns++;
      }
    },
  };
}
