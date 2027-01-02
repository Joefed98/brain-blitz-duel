function game(r) {
  const patterns = range(64)
    .map((i) => i.toString(2).padStart(6, "0"))
    .reverse();
  const runs = (s) => (s.match(/1+/g) || [""]).map((m) => m.length).join(" ");
  const options = (s) => patterns.filter((p) => runs(p) === runs(s));
  const transpose = (a) => range(6).map((j) => a.map((s) => s[j]).join(""));
  let pool = patterns.filter((p) => p.includes("11") && options(p).length >= 3);
  let art = range(6).map(() => pool[r(pool.length)]);
  let rows = art.map(options),
    cols = transpose(art).map(options),
    pos = rows.map((u) => r(u.length));
  const board = () => rows.map((u, i) => u[pos[i]]);
  function good() {
    return transpose(board()).map((s, j) => cols[j].includes(s));
  }
  const count = () => good().filter(Boolean).length;
  if (count() >= 3) return game(r);
  let snapshot = 0,
    moves = 0,
    sel = -1,
    start = 0,
    orig = 0,
    past = [];
  function change(i, j) {
    if (pos[i] !== j) {
      past.push(pos.slice());
      moves++;
      pos[i] = j;
    }
  }
  function solution(prefix = []) {
    if (prefix.length === 6) return prefix;
    let i = prefix.length;
    for (let j of range(rows[i].length)) {
      let next = [...prefix, j];
      if (cols.every((v, x) => v.some((p) => next.every((k, y) => p[y] === rows[y][k][x])))) {
        let result = solution(next);
        if (result) return result;
      }
    }
  }
  let answer;
  const tried = new Set();
  return {
    seconds: 48,
    get done() {
      return sel < 0 && count() === 6;
    },
    score: () =>
      sel >= 0
        ? snapshot
        : count() * 25 + (count() === 6 ? Math.max(0, 50 - Math.max(0, moves - 6) * 6) : 0),
    get hint() {
      return "Slide a row left or right through its legal patterns. A tap advances one. Match every column’s runs to reveal the mosaic.";
    },
    input(k, x, y) {
      if (k === "down") {
        if (y >= 412) {
          if (past.length) {
            pos = past.pop();
            moves++;
          }
          return;
        }
        if (y < 110 || y >= 398) return;
        snapshot = count() * 25;
        sel = Math.floor((y - 110) / 48);
        start = x;
        orig = pos[sel];
      }
      if (sel < 0) return;
      let n = rows[sel].length,
        d = Math.round((x - start) / 36);
      pos[sel] = (orig + d + 10 * n) % n;
      if (k === "up" || k === "cancel") {
        let next = pos[sel];
        pos[sel] = orig;
        if (k === "up") change(sel, Math.abs(x - start) < 9 ? (orig + 1) % n : next);
        sel = -1;
      }
    },
    step() {},
    draw() {
      box(0, 0, 360, 480, "#292747");
      let g = good();
      label("Columns " + count() + " / 6      Moves " + moves, 180, 21);
      cols.forEach((v, j) => {
        box(60 + j * 48, 42, 45, 61, g[j] ? cyan : panel);
        runs(v[0])
          .split(" ")
          .forEach((a, k) => label(a, 82 + j * 48, 55 + k * 18, 16, g[j] ? ink : white));
      });
      board().forEach((s, i) => {
        label(runs(s), 29, 134 + i * 48, 16, sel === i ? gold : white);
        for (let j = 0; j < 6; j++) {
          let x = 59 + j * 48,
            y = 111 + i * 48;
          box(
            x,
            y,
            46,
            46,
            s[j] === "1"
              ? ["#f2a944", "#f4bd59", "#e88458", "#d96055", "#42adae", "#25829b"][i]
              : "#dedcca",
            5,
          );
          line(x + 4, y + 4, x + 41, y + 4, "#ffffff77");
        }
        if (i === sel) line(54, 110 + i * 48, 350, 110 + i * 48, gold);
      });
      label("One gap between runs or more", 120, 442, 14);
      box(248, 418, 100, 48, panel);
      label("Undo", 298, 442);
    },
    bot(l, b, t) {
      if (t % [265, 234, 215][l]) return;
      if (l === 2) {
        answer ??= solution();
        let i = pos.findIndex((v, j) => answer[j] !== v);
        change(i, (answer[i] + (b(5) === 0 ? 1 : 0)) % rows[i].length);
        return;
      }
      tried.add(pos.join());
      let best = -Infinity,
        pick;
      for (let i of shuffle(range(6), b)) {
        let old = pos[i];
        for (let j = 0; j < rows[i].length; j++) {
          pos[i] = j;
          if (j === old || tried.has(pos.join())) continue;
          let value = count() * 4 + b(l ? 5 : 9);
          if (l)
            transpose(board()).forEach(
              (s, x) =>
                (value -= Math.min(
                  ...cols[x].map((p) => range(6).filter((k) => p[k] !== s[k]).length),
                )),
            );
          if (value > best) {
            best = value;
            pick = [i, j];
          }
        }
        pos[i] = old;
      }
      if (pick) change(...pick);
    },
  };
}
