function game(r) {
  const colors = ["#fd6286", "#57f4b5", "#c17dff", "#ffcb39"],
    icons = ["♥", "◆", "●", "★"];
  const reefs = range(5).map(() => ({
    roots: shuffle(range(4), r),
    queue: shuffle(range(4), r),
    phase: r(300),
  }));
  let age = 0,
    n = 0,
    won = 0,
    pearls = 0,
    shot = null,
    chest = null,
    x = 180,
    aim = false,
    delay = 0,
    flash = 0;
  const X = (i) => 45 + i * 90;
  const fold = (u) => {
    u = (((u - 14) % 664) + 664) % 664;
    return 14 + Math.min(u, 664 - u);
  };
  const shell = (t) => 180 + 133 * Math.sin((t + reefs[n].phase) / 38);
  const path = (a, t) => fold(180 + ((a - 180) * 3 * t) / 36);
  function hit(a) {
    let end = path(a, 36),
      j = Math.floor(end / 90);
    return Math.abs(end - X(j)) <= 33 && reefs[n].roots[j] === reefs[n].queue[0] ? j : -1;
  }
  function drift(a) {
    return (path(a, 36) - path(a, 35)) * 0.29;
  }
  function input(k, a, y) {
    if (shot || chest || delay > 0) return;
    if (k === "down" && y > 392 && a < 88) {
      let q = reefs[n].queue;
      q.push(q.shift());
      return;
    }
    if (k === "down") aim = true;
    if (!aim) return;
    x = a;
    if (k === "cancel") aim = false;
    if (k === "up") {
      shot = { a, t: 0 };
      aim = false;
    }
  }
  return {
    seconds: 48,
    input,
    get done() {
      return n === 5;
    },
    score: () => won * 5 + pearls * 5,
    get hint() {
      return "Slide to aim at matching twins. Lift to pop. Bank to tilt the fall and land the chest in the moving shell. Tap left to cycle.";
    },
    step() {
      age++;
      delay--;
      flash--;
      if (shot && ++shot.t === 36) {
        let j = hit(shot.a);
        if (j >= 0) {
          chest = { x: X(j), v: drift(shot.a), t: 0 };
          reefs[n].roots[j] = -1;
          reefs[n].queue.shift();
        } else delay = 12;
        shot = null;
      } else if (chest && ++chest.t === 44) {
        won++;
        if (Math.abs(shell(age) - fold(chest.x + 44 * chest.v)) <= 36) {
          pearls++;
          flash = 26;
        }
        chest = null;
        if (!reefs[n].queue.length) n++;
      }
    },
    draw() {
      box(0, 0, 360, 480, "#063765");
      if (n === 5) {
        label("All chests rescued", 180, 240);
        return;
      }
      let { roots, queue } = reefs[n];
      function bubble(a, b, i) {
        dot(a, b, 16, colors[i]);
        dot(a, b, 13, "#123568");
        label(icons[i], a, b, 18, colors[i]);
        dot(a - 8, b - 9, 3, white);
      }
      function treasure(a, b) {
        box(a - 16, b - 12, 32, 24, "#bc632e");
        box(a - 16, b - 5, 32, 5, gold);
        dot(a, b, 4, white);
      }
      roots.forEach((v, i) => {
        if (v < 0) return;
        let a = X(i);
        line(a, 0, a, 138, "#ef806f", 7);
        bubble(a - 15, 86, v);
        bubble(a + 15, 86, v);
        treasure(a, 131);
      });
      if (aim) {
        for (let i = 0; i <= 36; i += 2) dot(path(x, i), 410 - 9 * i, 3, white);
        let j = hit(x);
        if (j >= 0)
          for (let i = 0; i <= 44; i += 4) dot(fold(X(j) + i * drift(x)), 131 + i * 4.5, 3, gold);
      }
      if (chest) treasure(fold(chest.x + chest.v * chest.t), 131 + chest.t * 4.5);
      let a = shell(age);
      box(a - 36, 329, 72, 13, flash > 0 ? gold : "#fa81ba");
      dot(a, 320, 10, white);
      label(shell(age + 1) > a ? "→" : "←", a, 360, 24);
      if (shot) bubble(path(shot.a, shot.t), 410 - shot.t * 9, queue[0]);
      else {
        dot(180, 410, 29, gold);
        bubble(180, 410, queue[0]);
      }
      if (queue.length > 1) {
        bubble(45, 421, queue[1]);
        label("Cycle", 45, 457, 14);
      }
      label("Rescued " + won + "    Pearls " + pearls, 207, 458);
    },
    bot(l, b, t) {
      if (shot || chest || delay > 0 || t % [57, 32, 13][l]) return;
      let options = range(121)
        .map((i) => i * 3)
        .filter((a) => hit(a) >= 0);
      let time = age + [0, 60, 80][l] + b([60, 36, 9][l]) - [30, 18, 4][l];
      const error = (a) => Math.abs(shell(time) - fold(X(hit(a)) + 44 * drift(a)));
      let a = options.sort((a, b) => error(a) - error(b))[0];
      if (l && error(a) > [0, 49, 29][l] && b(10) < [0, 5, 9][l]) {
        input("down", 45, 422);
        return;
      }
      input("down", a, 320);
      input("up", clamp(a + b([31, 13, 5][l]) - [15, 6, 2][l], 0, 359), 320);
    },
  };
}
