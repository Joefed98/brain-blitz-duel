function game(r) {
  const faces = shuffle([...Array.from("🍄🍋🍇🍒🍍🍎🍐🥝🌙🍦⚓🌿")], r);
  const a = shuffle([...faces, ...faces], r),
    removed = new Set(),
    mem = new Map();
  let pick = [],
    busy = 0,
    t = 0,
    doubles = 0,
    miss = 0,
    good = false;
  function tap(i) {
    if (t < 240 || busy || i < 0 || i >= 24 || removed.has(i) || pick.includes(i)) return;
    pick.push(i);
    if (pick.length === 2 && a[pick[0]] === a[i]) {
      busy = 22;
      good = true;
    }
    if (pick.length === 4) {
      good = a[pick[1]] === a[pick[2]] && a[pick[0]] === a[i];
      if (good) doubles++;
      else miss++;
      busy = good ? 30 : 56;
    }
  }
  let capacity = 0;
  function see(i) {
    mem.delete(i);
    mem.set(i, a[i]);
    if (mem.size > capacity) mem.delete(mem.keys().next().value);
  }
  return {
    seconds: 39,
    get done() {
      return removed.size === 24;
    },
    score: () =>
      removed.size * 6 +
      Math.min(4, doubles) * 10 +
      (removed.size === 24 ? Math.max(0, 16 - miss * 3) : 0),
    get hint() {
      return t < 240
        ? "Look for pairs. After the flip, try two different pictures, then their twins in reverse."
        : pick.length >= 2
          ? "Close the middle pair, then the outside pair. A broken chain turns all four back."
          : "Tap twins, or turn two different cards and close both in reverse order for a double.";
    },
    step(now) {
      t = now;
      if (busy && !--busy) {
        if (good)
          pick.forEach((i) => {
            removed.add(i);
            mem.delete(i);
          });
        pick = [];
        good = false;
      }
    },
    input(k, x, y) {
      if (k === "down" && y >= 36 && y < 456)
        tap(Math.floor(x / 90) + 4 * Math.floor((y - 36) / 70));
    },
    draw() {
      box(0, 0, 360, 480, "#381631");
      label(
        t < 240
          ? "Remember  " + Math.ceil((240 - t) / 60)
          : "Doubles " + doubles + "    Misses " + miss,
        180,
        17,
      );
      a.forEach((v, i) => {
        if (removed.has(i)) return;
        let x = 45 + (i % 4) * 90,
          y = 71 + 70 * Math.floor(i / 4),
          open = t < 240 || pick.includes(i);
        box(x - 41, y - 32, 82, 64, open ? (busy ? (good ? cyan : red) : "#ffefce") : "#a04c86");
        label(open ? v : "✦", x, y, open ? 31 : 24, open ? ink : "#edb3da");
        if (pick.includes(i)) label(pick.indexOf(i) + 1, x - 29, y - 18, 14, ink);
      });
    },
    bot(l, b, now) {
      capacity = [6, 12, 19][l];
      if (now === 0) shuffle(range(24), b).slice(0, capacity).forEach(see);
      if (now < 241 || busy || now % [44, 32, 22][l]) return;
      let choices = shuffle(
        range(24).filter((i) => !removed.has(i) && !pick.includes(i)),
        b,
      );
      let mate = (i) => choices.find((j) => mem.get(j) === a[i] && j !== i);
      let pairs = choices.filter((i) => mem.has(i) && mate(i) !== undefined);
      let next;
      if (!pick.length) next = pairs[0];
      else if (pick.length === 1 && l && mate(pick[0]) !== undefined)
        next = pairs.find((i) => a[i] !== a[pick[0]]);
      if (pick.length) next ??= mate(pick[pick.length === 2 ? 1 : 0]);
      next ??= choices.find((i) => !mem.has(i)) ?? choices[0];
      tap(next);
      see(next);
    },
  };
}
