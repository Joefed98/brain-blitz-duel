function game(r) {
  const colors = ["#ef405b", "#3ccb86", "#529afe", "#c278ff", "#ffbc39"],
    shapes = ["■", "◆", "▲", "★", "●"];
  const X = (i) => 30 + (i % 6) * 60,
    Y = (i) => 106 + 60 * Math.floor(i / 6);
  const swap = (a, i, j) => {
    [a[i], a[j]] = [a[j], a[i]];
  };
  function matches(a) {
    let set = new Set();
    for (let i = 0; i < 36; i++)
      for (let d of [1, 6]) {
        if (d === 1 && i % 6 > 3) continue;
        if (a[i] === a[i + d] && a[i] === a[i + 2 * d]) {
          set.add(i);
          set.add(i + d);
          set.add(i + 2 * d);
        }
      }
    return [...set];
  }
  function moves(a) {
    let out = [];
    for (let i = 0; i < 36; i++)
      for (let d of [1, 6]) {
        if (i + d >= 36 || (d === 1 && i % 6 === 5)) continue;
        swap(a, i, i + d);
        let m = matches(a);
        swap(a, i, i + d);
        if (m.length) out.push([i, i + d, m.length]);
      }
    return out;
  }
  let a = [],
    held = -1,
    gem = -1,
    clock = 0,
    count = 0,
    sets = 0,
    big = 0,
    flash = 0,
    hot = [];
  function deal() {
    do {
      a = [];
      for (let i = 0; i < 36; i++) {
        do {
          a[i] = r(5);
        } while (
          (i % 6 >= 2 && a[i] === a[i - 1] && a[i] === a[i - 2]) ||
          (i >= 12 && a[i] === a[i - 6] && a[i] === a[i - 12])
        );
      }
    } while (!moves(a).length);
  }
  deal();
  let q = range(6).map(() => range(500).map(() => r(5)));
  function clear(m) {
    count += m.length;
    hot = m;
    flash = 16;
    for (let j = 0; j < 6; j++) {
      let dest = 30 + j;
      for (let i = dest; i >= 0; i -= 6)
        if (!m.includes(i)) {
          a[dest] = a[i];
          dest -= 6;
        }
      while (dest >= 0) {
        a[dest] = q[j].pop();
        dest -= 6;
      }
    }
  }
  function settle() {
    let m;
    while ((m = matches(a)).length) clear(m);
    if (!moves(a).length) deal();
    gem = held = -1;
    clock = 0;
  }
  function act(i, j) {
    if (i < 0 || j < 0) return;
    if (clock) {
      let old = a[i],
        before = matches(a);
      a[i] = gem;
      let m = matches(a);
      if (m.includes(i) && old !== gem) {
        sets++;
        if (m.filter((j) => !before.includes(j)).length >= 4) big++;
        settle();
      } else a[i] = old;
    } else if (
      Math.abs(i - j) === 6 ||
      (Math.abs(i - j) === 1 && Math.floor(i / 6) === Math.floor(j / 6))
    ) {
      swap(a, i, j);
      let m = matches(a);
      if (!m.length) {
        swap(a, i, j);
        return;
      }
      gem = a[m.includes(j) ? j : i];
      clear(m);
      clock = 100;
    }
  }
  return {
    seconds: 42,
    get done() {
      return count >= 285 && sets >= 20 && big >= 8;
    },
    score: () =>
      Math.min(Math.floor((count * 100) / 285), 100) +
      Math.min(sets, 20) * 3 +
      Math.min(big, 8) * 5,
    get hint() {
      return clock
        ? "Tap a different gem to recut it as the one above. It must make a line. Tap the tray to skip."
        : "Swipe neighbours to match three. Save one jewel from the line and set it again after the drop.";
    },
    input(k, x, y) {
      let i = y < 76 || y >= 436 ? -1 : Math.floor(x / 60) + 6 * Math.floor((y - 76) / 60);
      if (k === "down") held = i;
      if (k === "up") {
        if (clock && i < 0) settle();
        else act(clock ? i : held, i);
        held = -1;
      }
      if (k === "cancel") held = -1;
    },
    step() {
      flash--;
      if (clock && !--clock) settle();
    },
    draw() {
      box(0, 0, 360, 480, "#211334");
      function jewel(i, x, y, size) {
        dot(x, y, size * 0.49, "#39204b");
        label(shapes[i], x, y, size, colors[i]);
        dot(x - 4, y - 5, 2, white);
      }
      for (let i = 0; i < 36; i++) {
        box(
          X(i) - 28,
          Y(i) - 28,
          56,
          56,
          held === i ? gold : hot.includes(i) && flash > 0 ? "#653e8c" : "#130e26",
        );
        jewel(a[i], X(i), Y(i), 38);
      }
      if (clock) {
        jewel(gem, 180, 32, 45);
        box(10, 62, 3.4 * clock, 5, gold);
        label("Set me", 100, 32);
      } else q.forEach((col, i) => jewel(col.at(-1), X(i), 32, 25));
      label("Cleared " + count + "     Recuts " + sets + "   Big " + big, 180, 458);
    },
    bot(l, b, t) {
      if (clock) {
        if (clock !== [18, 42, 62][l]) return;
        let best = 0,
          j = -1;
        for (let i of shuffle(range(36), b).slice(0, [5, 12, 36][l])) {
          let old = a[i];
          if (old === gem) continue;
          a[i] = gem;
          let m = matches(a);
          a[i] = old;
          if (m.includes(i) && m.length > best) {
            best = m.length;
            j = i;
          }
        }
        if (j >= 0) act(j, j);
        else settle();
      } else if (t % [75, 51, 78][l] === 0) {
        let opts = shuffle(moves(a), b);
        if (l) opts.sort((u, v) => v[2] - u[2]);
        act(...opts[0]);
      }
    },
  };
}
