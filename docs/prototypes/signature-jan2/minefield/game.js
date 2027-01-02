function game(r) {
  const cells = range(64),
    row = (i) => i >> 3;
  const adj = cells.map((i) =>
    cells.filter(
      (j) => i !== j && Math.abs(row(i) - row(j)) <= 1 && Math.abs((i % 8) - (j % 8)) <= 1,
    ),
  );
  let mines,
    clues,
    open,
    flags,
    faults,
    links,
    from = -1,
    to = -1,
    flash = 0,
    prev = [];
  function reveal(i) {
    if (open.has(i) || flags.has(i)) return;
    if (mines.has(i)) {
      faults++;
      flags.add(i);
      return;
    }
    open.add(i);
    if (!clues[i]) adj[i].forEach(reveal);
  }
  const hidden = (i) => !open.has(i) && !flags.has(i);
  function info(i) {
    return { n: clues[i] - adj[i].filter((j) => flags.has(j)).length, u: adj[i].filter(hidden) };
  }
  function compare(i, j) {
    if (!open.has(i) || !open.has(j)) return;
    let a = info(i),
      b = info(j);
    if (i === j) {
      if (a.u.length && (!a.n || a.n === a.u.length))
        return { safe: a.n ? [] : a.u, bombs: a.n ? a.u : [] };
      return;
    }
    if (a.u.length > b.u.length) [a, b] = [b, a];
    if (!a.u.length || a.u.some((h) => !b.u.includes(h))) return;
    let extra = b.u.filter((h) => !a.u.includes(h));
    if (extra.length && (a.n === b.n || b.n - a.n === extra.length))
      return { safe: a.n === b.n ? extra : [], bombs: a.n === b.n ? [] : extra };
  }
  function actions() {
    let out = [];
    let ids = [...open].filter((i) => info(i).u.length);
    for (let i of ids)
      for (let j of ids)
        if (i <= j) {
          let c = compare(i, j);
          if (c) out.push({ i, j, c });
        }
    return out;
  }
  function apply({ i, j, c }) {
    c.bombs.forEach((x) => flags.add(x));
    c.safe.forEach(reveal);
    if (i !== j) links++;
    prev = c.bombs.concat(c.safe);
    flash = 24;
  }
  function start() {
    open = new Set();
    flags = new Set();
    faults = links = flash = 0;
    reveal(0);
    reveal(63);
  }
  for (let attempt = 0; ; attempt++) {
    mines = new Set(
      shuffle(
        cells.filter((i) => ![0, 63, ...adj[0], ...adj[63]].includes(i)),
        r,
      ).slice(0, 12),
    );
    clues = adj.map((a) => a.filter((i) => mines.has(i)).length);
    start();
    if (open.size > 36) continue;
    for (let a; (a = actions().sort((u, v) => Number(v.i !== v.j) - Number(u.i !== u.j))[0]);)
      apply(a);
    if (open.size === 52 && links >= 4) break;
  }
  start();
  const initial = open.size;
  const id = (x, y) =>
    x < 12 || x >= 348 || y < 68 || y >= 404
      ? -1
      : Math.floor((x - 12) / 42) + 8 * Math.floor((y - 68) / 42);
  const X = (i) => 33 + 42 * (i % 8),
    Y = (i) => 89 + row(i) * 42;
  return {
    seconds: 37,
    get done() {
      return open.size === 52;
    },
    score: () =>
      Math.floor((150 * (open.size - initial)) / (52 - initial)) +
      (open.size === 52 ? Math.max(0, Math.min(5, links) * 10 - 10 * faults) : 0),
    get hint() {
      return "Drag between numbers. If one hidden set contains the other, the difference can open or flag the extra tiles. Tap to dig or chord.";
    },
    input(k, x, y) {
      let i = id(x, y);
      if (k === "down") from = i;
      to = i;
      if (k === "up") {
        if (from === i && hidden(i) && i >= 0) reveal(i);
        else {
          let c = compare(from, i);
          if (c) apply({ i: from, j: i, c });
        }
      }
      if (k === "up" || k === "cancel") from = to = -1;
    },
    step() {
      flash--;
    },
    draw() {
      box(0, 0, 360, 480, "#0c2034");
      label(
        "Links " + links + " / 5      Hits " + faults + "     Safe " + open.size + " / 52",
        180,
        31,
      );
      let a = open.has(from) ? info(from).u : [],
        b = open.has(to) ? info(to).u : [];
      cells.forEach((i) => {
        let x = X(i),
          y = Y(i);
        box(
          x - 20,
          y - 20,
          40,
          40,
          flash > 0 && prev.includes(i)
            ? cyan
            : open.has(i)
              ? "#f9f4eb"
              : a.includes(i) && b.includes(i)
                ? "#8356c5"
                : a.includes(i) || b.includes(i)
                  ? gold
                  : "#214867",
          3,
        );
        if (flags.has(i)) label("⚑", x, y, 25, red);
        if (open.has(i) && clues[i])
          label(clues[i], x, y, 22, ["", "#1263ab", "#147561", "#c73247"][clues[i]] || ink);
      });
      if (open.has(from) && open.has(to)) line(X(from), Y(from), X(to), Y(to), "#2d89e0aa", 5);
      label("Purple shared    •    Gold extra", 180, 440, 16);
    },
    bot(l, b, t) {
      if (t % [155, 122, 92][l]) return;
      let opts = shuffle(actions(), b);
      if (l === 2) opts.sort((a, b) => Number(b.i !== b.j) - Number(a.i !== a.j));
      if (!l || (l === 1 && opts.some((o) => o.i === o.j) && b(10) < 6))
        opts = opts.filter((o) => o.i === o.j);
      if (opts.length) apply(opts[0]);
      else {
        let unknown = cells.filter(hidden);
        reveal(unknown[b(unknown.length)]);
      }
    },
  };
}
