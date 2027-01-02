function game(r) {
  const colors = [
    "#fe475c",
    "#ff9839",
    "#ffdd41",
    "#61dd60",
    "#29ddec",
    "#5294ff",
    "#ab79ff",
    "#ff66c9",
  ];
  const wall = range(72).map((i) => r(7) > 0),
    total = wall.filter(Boolean).length;
  let x = 180,
    y = 405,
    p = x,
    v = 0,
    held = true,
    down = false,
    anchor = -1,
    cut = 0,
    flash = 0,
    last = 0,
    wait = 0;
  const row = (i) => Math.floor(i / 9),
    X = (i) => 20 + (i % 9) * 40,
    Y = (i) => 47 + row(i) * 21;
  function span(i) {
    return anchor >= 0 && row(i) == row(anchor)
      ? wall.flatMap((b, j) => (b && (j - i) * (j - anchor) < 0 ? [j] : []))
      : [];
  }
  function aim(a) {
    let dx = (a - x) / 50,
      u = x;
    for (let h = 401; h > 27; h -= 4) {
      u += dx;
      if (u < 5 || u > 355) {
        u = clamp(u, 5, 355);
        dx = -dx;
      }
      let i = Math.floor((h - 37) / 21) * 9 + Math.floor(u / 40);
      if (wall[i]) return i;
    }
    return -1;
  }
  function fire(a) {
    if (!held) return;
    v = clamp((a - x) / 50, -3.6, 3.6);
    held = false;
    wait = 0;
  }
  function input(k, a) {
    if (k === "down") aiming = held;
    down = aiming && (k === "down" || k === "move");
    if (k === "cancel") return;
    if (held && aiming) {
      last = a;
      if (k === "up") fire(a);
    } else p = clamp(a, 40, 320);
  }
  let dy = -4,
    aiming = false;
  return {
    seconds: 48,
    input,
    get hint() {
      return held
        ? "Drag sideways to aim. Release to fire. Hit the same row beyond the ring to rip out everything between."
        : "Slide under the ball to catch. Lift, then aim the next shot.";
    },
    score: () =>
      Math.floor((140 * (total - wall.filter(Boolean).length)) / total) + Math.min(60, cut * 5),
    get done() {
      return !wall.includes(true);
    },
    step() {
      flash--;
      if (held) {
        dy = -4;
        return;
      }
      x += v;
      y += dy;
      if (x < 5 || x > 355) {
        x = clamp(x, 5, 355);
        v = -v;
      }
      if (y < 8) dy = 4;
      const i = Math.floor((y - 37) / 21) * 9 + Math.floor(x / 40);
      if (dy < 0 && wall[i]) {
        let ripped = span(i);
        ripped.forEach((j) => (wall[j] = false));
        cut += ripped.length;
        wall[i] = false;
        anchor = i;
        flash = ripped.length ? 20 : 0;
        dy = 4;
      }
      if (y >= 405 && dy > 0) {
        if (Math.abs(x - p) > 45) {
          anchor = -1;
          p = 180;
        }
        x = p;
        y = 405;
        held = true;
        last = x;
        dy = -4;
      }
    },
    draw() {
      box(0, 0, 360, 480, "#090e2d");
      for (let j = 0; j < 360; j += 36) line(j, 0, j, 480, "#152045", 1);
      wall.forEach((b, i) => {
        if (b) {
          box(X(i) - 19, Y(i) - 9, 38, 18, colors[row(i)], 3);
          line(X(i) - 14, Y(i) - 6, X(i) + 14, Y(i) - 6, white, 1);
        }
      });
      if (anchor >= 0) {
        dot(X(anchor), Y(anchor), 9, white);
        dot(X(anchor), Y(anchor), 6, ink);
        if (flash > 0) line(0, Y(anchor), 360, Y(anchor), white, 6);
      }
      if (held && down) {
        let i = aim(last);
        line(x, y, x + clamp(last - x, -180, 180) * 0.6, y - 120, cyan);
        if (i >= 0) dot(X(i), Y(i), 5, ink);
      }
      box(p - 40, 411, 80, 11, gold);
      dot(x, y, 6, white);
      label("Ripped  " + cut, 180, 453, 16, cyan);
    },
    bot(l, b) {
      if (held) {
        if (++wait < [48, 30, 18][l]) return;
        const choices = range([3, 14, 65][l]).map(() => x + b(351) - 175);
        let best = -1,
          a = x;
        for (let u of choices) {
          u = clamp(u, 0, 359);
          let i = aim(u),
            value = i < 0 ? -1 : 1 + span(i).length * 10 + (l === 2 ? Math.abs((i % 9) - 4) : 0);
          if (value > best) {
            best = value;
            a = u;
          }
        }
        fire(a);
      } else if (dy > 0 && y > 290 && b(10) < [1, 3, 8][l]) p = clamp(x, 40, 320);
    },
  };
}
