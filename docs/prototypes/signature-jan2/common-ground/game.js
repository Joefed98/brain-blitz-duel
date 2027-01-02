function game(r) {
  const icons = Array.from("🍋🍄⚓🍇🍒🍐🍍🌙🍎🥝🌿🍦🐾🔑⭐🌷🎩🎈🎲🔔");
  let rounds = range(10).map(() => {
    let a = shuffle(icons.slice(), r);
    let pair = [shuffle(a.slice(0, 8), r), shuffle(a.slice(7, 15), r)];
    if (pair[0][0] === pair[1][0]) pair[1].reverse();
    return pair;
  });
  let n = 0,
    shift = [0, 0],
    side = -1,
    start = 0,
    dx = 0,
    strokes = 0,
    clean = 0,
    flash = 0;
  const ix = (i) => (8 - (shift[i] % 8)) % 8;
  function input(k, x, y) {
    if (flash || n >= 10) return;
    if (k === "down") {
      side = +(y >= 240);
      start = x;
      dx = 0;
    }
    if (side < 0) return;
    dx = (x - start) / 38;
    if (k === "up") {
      let d = Math.round(dx);
      if (d) {
        shift[side] += d;
        strokes++;
      }
      side = -1;
      dx = 0;
      if (rounds[n][0][ix(0)] === rounds[n][1][ix(1)]) {
        clean += +(strokes <= 2);
        flash = 26;
      }
    } else if (k === "cancel") {
      side = -1;
      dx = 0;
    }
  }
  return {
    seconds: 28,
    input,
    get done() {
      return n === 10;
    },
    score: () => 15 * (n + Number(flash > 0)) + 5 * clean,
    get hint() {
      return "Slide each disc sideways. Bring the one shared picture to both gold marks. Two strokes earn a perfect pair.";
    },
    step() {
      if (flash && !--flash) {
        n++;
        shift = [0, 0];
        strokes = 0;
      }
    },
    draw() {
      box(0, 0, 360, 480, "#441f3b");
      if (n >= 10) return;
      for (let i = 0; i < 2; i++) {
        let y = 120 + i * 240,
          s = i ? -1 : 1;
        dot(180, y, 116, gold);
        dot(180, y, 112, "#fff1d8");
        dot(180, y + s * 84, 27, flash ? cyan : "#cc8637");
        dot(180, y + s * 84, 22, white);
        rounds[n][i].forEach((v, j) => {
          let a = ((j + shift[i] + (side === i ? dx : 0)) * Math.PI) / 4;
          label(v, 180 + 84 * Math.sin(a), y + s * 84 * Math.cos(a), 30, ink);
        });
        label(i ? "Moves " + strokes : n + 1 + " / 10", 180, y, 17, ink);
      }
    },
    bot(l, b, t) {
      if (flash || t % [91, 85, 73][l]) return;
      let a = rounds[n],
        v = a[0].find((h) => a[1].includes(h));
      let side = a[0][ix(0)] === v ? 1 : 0;
      let d = ((ix(side) - a[side].indexOf(v) + 12) % 8) - 4;
      if (b(100) < [35, 18, 5][l]) d += b(2) ? 1 : -1;
      if (!d) d = 1;
      input("down", 180, side ? 350 : 110);
      input("up", 180 + 38 * clamp(d, -4, 4), side ? 350 : 110);
    },
  };
}
