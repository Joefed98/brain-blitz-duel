function game(r) {
  const calls = range(10).map(() => r(3)),
    side = r(2);
  let x = 180,
    y = 372,
    v = 0,
    dy = 0,
    mode = "serve",
    hand = -1,
    pass = false,
    hits = 0,
    combos = 0,
    angle = 0,
    dir = 1,
    flash = 0,
    drain = 0;
  const target = () => 50 + ((side + hits) % 2) * 180 + calls[hits] * 40;
  function hold(s) {
    mode = "hold";
    hand = s;
    x = 90 + 180 * s;
    y = 372;
    angle = 180;
    dir = s ? -1 : 1;
  }
  function input(k, a, b) {
    let s = +(a >= 180);
    if (k === "cancel") {
      hand = -1;
      if (mode === "hold") {
        mode = "serve";
        pass = false;
      }
      return;
    }
    if (drain > 0) return;
    if (k === "down" && mode === "serve") {
      hold(s);
      return;
    }
    if (k === "down" || k === "move") {
      hand = s;
      if (mode === "hold" && s !== +(x >= 180)) {
        mode = "pass";
        v = s ? 5 : -5;
      }
    } else {
      hand = -1;
      if (mode === "hold") {
        mode = "flight";
        dy = -9;
        v = (angle - x) / 36;
      }
    }
  }
  return {
    seconds: 27,
    input,
    get done() {
      return hits === 10;
    },
    get hint() {
      return drain > 0
        ? "Drained. Press again when ready."
        : mode === "serve"
          ? "Hold either half. Slide across to pass. Release when the dotted line meets the green ramp."
          : mode === "flight"
            ? "Hold the side where the ball will land. A pass before a green hit doubles it."
            : mode === "pass"
              ? "Keep holding the receiving side until the ball settles."
              : "Lift to shoot green. Slide across for a pass first.";
    },
    score: () => 10 * (hits + combos),
    step() {
      flash--;
      drain--;
      if (mode === "pass") {
        x += v;
        y = 372 - 30 * Math.sin(((x - 90) * Math.PI) / 180);
        if (x === 90 || x === 270) {
          if (hand === +(x >= 180)) {
            pass = true;
            hold(hand);
          } else {
            mode = "serve";
            pass = false;
          }
        }
      } else if (mode === "hold") {
        angle += dir * 5;
        if (angle >= 330 || angle <= 30) dir = -dir;
      } else if (mode === "flight") {
        x += v;
        y += dy;
        if (x < 16 || x > 344) {
          x = clamp(x, 16, 344);
          v = -v;
        }
        if (y <= 48 && dy < 0) {
          if (Math.abs(target() - x) <= 18) {
            hits++;
            combos += +pass;
            flash = 24;
          }
          dy = 3;
          pass = false;
        } else if (dy > 0) {
          dy += 0.054;
          for (let a of [105, 255]) {
            let d = Math.hypot(x - a, y - 185);
            if (d < 36 && y < 185) {
              v = x < a ? -7 : 7;
              x = a + Math.sign(v) * 36;
            }
          }
          if (y >= 372) {
            if (hand === +(x >= 180)) hold(hand);
            else {
              mode = "serve";
              x = 180;
              y = 414;
              drain = 45;
            }
          }
        }
      }
    },
    draw() {
      box(0, 0, 360, 480, "#190f36");
      for (let j = 0; j < 2; j++) {
        let a = j * 180;
        line(9 + 342 * j, 40, 9 + 342 * j, 327, cyan, 5);
        dot(105 + 150 * j, 185, 29, "#df36ad");
        dot(105 + 150 * j, 185, 24, ink);
        label("★", 105 + 150 * j, 185, 20, "#ff61ca");
        for (let i = 0; i < 3; i++)
          box(a + 33 + i * 40, 30, 34, 34, target() === a + 50 + i * 40 ? "#49fbaa" : "#7438b2");
        line(a + (j ? 122 : 58), 374, a + (j ? 19 : 161), hand === j ? 362 : 414, gold, 11);
        label(j ? "Right" : "Left", a + 90, 451, 16, hand === j ? gold : white);
      }
      if (mode === "hold")
        for (let i = 1; i <= 18; i++)
          dot(x + ((angle - x) * i) / 18, 372 - i * 18, 2, pass ? gold : white);
      label(
        flash > 0 ? "Ramp!" : hits + " / 10     Passes " + combos,
        180,
        271,
        19,
        flash > 0 ? cyan : white,
      );
      dot(x, y, 10, "#8791bd");
      dot(x - 2, y - 3, 6, white);
    },
    bot(l, b, t) {
      if (t % [10, 5, 2][l]) return;
      if (mode === "serve") input("down", 90, 0);
      else if (mode === "flight") input("down", x, 0);
      else if (mode === "hold") {
        if (!pass && b(100) < [3, 18, 100][l]) input("move", 360 - x, 0);
        else if (Math.abs(angle - target()) <= [29, 17, 13][l]) input("up", x, 0);
      }
    },
  };
}
