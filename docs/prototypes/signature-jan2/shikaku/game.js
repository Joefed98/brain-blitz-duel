function game(r) {
  const area = (p) => (p[2] - p[0]) * (p[3] - p[1]);
  function split(p, d, k) {
    let a = p.slice(),
      b = p.slice();
    a[d + 2] = b[d] = k;
    return [a, b];
  }
  const board = [0, 0, 8, 8],
    cuts = range(14).map((i) => [i % 2, 1 + Math.floor(i / 2)]);
  let clues = [];
  function build(p) {
    const options = cuts.filter(
      ([d, k]) => k > p[d] && k < p[d + 2] && split(p, d, k).every((q) => area(q) >= 2),
    );
    if (area(p) > 4 + r(5) && options.length) {
      split(p, ...options[r(options.length)]).forEach(build);
    } else clues.push([p[0] + r(p[2] - p[0]), p[1] + r(p[3] - p[1]), area(p)]);
  }
  build(board);
  const inside = (p) => clues.filter(([x, y]) => x >= p[0] && x < p[2] && y >= p[1] && y < p[3]);
  const balanced = (p) => inside(p).reduce((a, v) => a + v[2], 0) === area(p);
  let pieces = [board],
    past = [],
    start,
    guide,
    bad = 0,
    strokes = 0,
    flash = 0;
  function slice(d, k, ps = pieces) {
    return ps.flatMap((p) => {
      if (k <= p[d] || k >= p[d + 2]) return [p];
      let pair = split(p, d, k);
      return balanced(pair[0]) ? pair : [p];
    });
  }
  function solve(p) {
    if (inside(p).length === 1) return true;
    return cuts.some((c) => {
      let a = slice(...c, [p]);
      return a.length === 2 && a.every(solve);
    });
  }
  function cut(d, k) {
    let ps = slice(d, k);
    strokes++;
    if (ps.length === pieces.length) {
      bad = 20;
      return;
    }
    flash = ps.length - pieces.length;
    past.push(pieces);
    pieces = ps;
  }
  // Keep a deal only if a sequence of whole-board strokes can finish it.
  function route(ps) {
    if (ps.length === clues.length) return true;
    return cuts
      .map((c) => slice(...c, ps))
      .filter((a) => a.length > ps.length)
      .sort((a, b) => b.length - a.length)
      .some((a) => a.every(solve) && route(a));
  }
  if (!route(pieces)) return game(r);
  const done = () => pieces.length === clues.length;
  const covered = () =>
    pieces.filter((p) => inside(p).length === 1).reduce((a, p) => a + area(p), 0);
  function undo() {
    if (past.length) {
      pieces = past.pop();
      strokes++;
    }
  }
  return {
    seconds: 60,
    get done() {
      return done();
    },
    score: () =>
      Math.floor((150 * covered()) / 64) +
      (done() ? Math.max(0, 50 - 5 * Math.max(0, strokes - 9)) : 0),
    get hint() {
      return "Swipe along a grid line. A piece splits if each half’s numbers add up to its area. Leave one number per piece.";
    },
    input(k, x, y) {
      if (k === "down") {
        if (y > 419) {
          undo();
          return;
        }
        start = [x, y];
        return;
      }
      if (!start) return;
      let d = +(Math.abs(x - start[0]) > Math.abs(y - start[1]));
      if (Math.hypot(x - start[0], y - start[1]) > 20)
        guide = [d, clamp(Math.round((start[d] - (d ? 69 : 12)) / 42), 1, 7)];
      if (k === "up" || k === "cancel") {
        if (k === "up" && guide) cut(...guide);
        guide = start = null;
      }
    },
    step() {
      bad--;
    },
    draw() {
      box(0, 0, 360, 480, "#152337");
      label(
        bad > 0 ? "No balanced cut" : covered() + " / 64     Last cut split " + flash,
        180,
        33,
        17,
        bad > 0 ? red : white,
      );
      pieces.forEach((p, j) => {
        box(
          13 + 42 * p[0],
          70 + 42 * p[1],
          42 * (p[2] - p[0]) - 2,
          42 * (p[3] - p[1]) - 2,
          inside(p).length === 1 ? ["#82ded2", "#ffc37e", "#c3a4ff", "#f9a7b0"][j % 4] : "#eef2ff",
          2,
        );
      });
      for (let [d, k] of cuts) {
        let on = guide && guide[0] === d && guide[1] === k;
        let v = 42 * k;
        line(
          12 + (d ? 0 : v),
          69 + (d ? v : 0),
          12 + (d ? 336 : v),
          69 + (d ? v : 336),
          on ? "#1481b1" : "#29336666",
          on ? 5 : 1,
        );
      }
      for (let [x, y, n] of clues) label(n, 33 + x * 42, 90 + y * 42, 21, ink);
      label(strokes + " strokes", 87, 446);
      box(223, 422, 120, 46, panel);
      label("Undo", 283, 445);
    },
    bot(l, b, t) {
      if (t % [216, 176, 142][l]) return;
      let opts = shuffle(cuts.slice(), b)
        .map((c) => ({ c, p: slice(...c) }))
        .filter((o) => o.p.length > pieces.length);
      if (l === 2) opts = opts.filter((o) => o.p.every(solve) && route(o.p));
      if (l) opts.sort((a, b) => b.p.length - a.p.length);
      if (!opts.length) undo();
      else if (!l && b(5) === 0) cut(...cuts[b(14)]);
      else cut(...opts[0].c);
    },
  };
}
