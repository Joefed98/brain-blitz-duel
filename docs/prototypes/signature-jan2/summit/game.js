function game(r) {
  const slots = [];
  for (let row = 0; row < 4; row++) {
    const start = slots.length;
    for (let i = 0; i < (row === 3 ? 10 : 3 * (row + 1)); i++) {
      let p = Math.floor(i / (row + 1)),
        x = row === 3 ? 22 + i * 35 : 74.5 + p * 105 + ((i % (row + 1)) - row / 2) * 35;
      let child = start + 3 * (row + 1) + i + (row === 2 ? 0 : p);
      slots.push({ x, y: 64 + row * 54, kids: row === 3 ? [] : [child, child + 1] });
    }
  }
  const open = (i) => slots[i].v != null && slots[i].kids.every((j) => slots[j].v == null);
  const near = (u, v) => [1, 12].includes((u - v + 52) % 13);
  let deck = shuffle(range(52), r),
    a = deck.pop(),
    b = null,
    draws = 0,
    joins = 0,
    count = 0,
    flash = 0;
  // Lay cards along a legal route from the foot of the mountain.
  let top = a;
  let order = [];
  while (order.length < 28) {
    let available = range(28).filter(
      (i) => !order.includes(i) && slots[i].kids.every((j) => order.includes(j)),
    );
    order.push(available[r(available.length)]);
  }
  for (let i of order) {
    let k = deck.findIndex((c) => near(c, top));
    if (k < 0) {
      return game(r);
    }
    slots[i].v = top = deck.splice(k, 1)[0];
  }
  function action(i, fork) {
    if (i < 0) {
      if (deck.length) {
        a = deck.pop();
        draws++;
      }
      return;
    }
    if (!open(i)) return;
    let v = slots[i].v;
    if (fork && b === null) {
      b = v;
    } else if (b !== null && near(a, v) && near(b, v)) {
      a = v;
      b = null;
      joins++;
      flash = 24;
    } else if (near(a, v)) a = v;
    else if (b !== null && near(b, v)) b = v;
    else return;
    count++;
    slots[i].v = null;
  }
  let from = -1;
  return {
    seconds: 50,
    get done() {
      return (
        count === 28 ||
        (!deck.length &&
          b !== null &&
          !slots.some((s, i) => open(i) && (near(a, s.v) || near(b, s.v))))
      );
    },
    score: () =>
      count * 5 +
      Math.min(4, joins) * 12 +
      (count === 28 ? Math.max(0, 12 - 2 * Math.max(0, draws - 5)) : 0),
    get hint() {
      return b === null
        ? "Tap one higher or lower. Drag any open card down to start a second pile. A wraps to K."
        : "Play on either pile. A card one away from BOTH joins them. Stock changes the left pile.";
    },
    input(k, x, y) {
      if (k === "down")
        from = slots.findIndex(
          (s, i) => open(i) && Math.abs(s.x - x) < 18 && Math.abs(s.y - y) < 34,
        );
      if (k === "up") {
        if (from >= 0) action(from, y > 300 && b === null);
        else if (x < 100 && y > 315) action(-1);
        from = -1;
      }
    },
    step() {
      flash--;
    },
    draw() {
      felt();
      label("Joined " + joins + " / 4     Cleared " + count + " / 28", 180, 17);
      slots.forEach((s, i) => {
        if (s.v != null) card(s.x, s.y, s.v, 33, 63, !open(i), from === i);
      });
      box(21, 333, 63, 85, panel);
      label("Stock", 53, 355);
      label(deck.length, 53, 389, 22);
      card(159, 376, a, 66, 88);
      if (b !== null) card(268, 376, b, 66, 88);
      else {
        box(235, 332, 66, 88, "#145647");
        label("↓", 268, 360, 25);
        label("Split", 268, 394);
      }
      if (flash > 0) label("Joined!", 214, 298, 22, gold);
      if (deck.length) label("Next " + rank(deck.at(-1)), 54, 444, 14);
    },
    bot(l, brain, t) {
      if (t % [101, 66, 42][l]) return;
      let ids = shuffle(range(28).filter(open), brain);
      const playable = (i) => near(a, slots[i].v) || (b !== null && near(b, slots[i].v));
      let both = ids.find((i) => b !== null && near(a, slots[i].v) && near(b, slots[i].v));
      if (l && both !== undefined) return action(both);
      if (b === null && joins < 4 && brain(10) < [2, 6, 10][l]) {
        let best = ids.find((i) =>
          ids.some((j) => i !== j && near(a, slots[j].v) && near(slots[i].v, slots[j].v)),
        );
        if (l === 2 && best !== undefined) return action(best, true);
        if (l !== 2) return action(ids[0], true);
      }
      let options = ids.filter(playable);
      if (l === 2)
        options.sort(
          (i, j) =>
            ids.filter((h) => near(slots[j].v, slots[h].v)).length -
            ids.filter((h) => near(slots[i].v, slots[h].v)).length,
        );
      if (options.length) action(options[0]);
      else if (b === null) action(ids[0], true);
      else action(-1);
    },
  };
}
