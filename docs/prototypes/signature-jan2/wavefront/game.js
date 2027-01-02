function game(r) {
  let x = 180,
    held = false,
    loaded = 0,
    kills = 0,
    leaders = 0,
    stun = 0,
    ships = [],
    fire = [],
    wave = 0,
    age = 0;
  const plans = range(5).map(() => ({
    boss: r(6),
    phase: r(180),
    shots: range(80).map(() => r(6)),
  }));
  const X = (i, t = age) => 50 + i * 52 + 22 * Math.sin((plans[wave].phase + t) / 36);
  function deal() {
    age = 0;
    fire = [];
    loaded = 0;
    ships = range(18).map((i) => ({
      lane: i % 6,
      y: 70 + Math.floor(i / 6) * 46,
      boss: i === plans[wave].boss,
    }));
  }
  deal();
  function input(k, a) {
    if (stun > 0) return;
    x = a;
    held = k === "down" || k === "move";
    if (k === "up" && loaded) {
      fire.push({ x, y: 393, v: -8, beam: true });
      loaded = 0;
    }
  }
  return {
    seconds: 38,
    input,
    get done() {
      return wave === 5;
    },
    get hint() {
      return loaded
        ? "Slide under the crowned ship. Lift to fire through its column before the ring empties."
        : "Drag to shoot. Hold under a pink bolt to steal it. Only a stolen bolt cracks the crown.";
    },
    score: () => kills + leaders * 22,
    step() {
      age++;
      stun--;
      loaded = Math.max(0, loaded - 1);
      if (age % 21 === 0 && !loaded && stun <= 0) fire.push({ x, y: 390, v: -6 });
      if (age % 63 === 1 && ships.some((s) => s.boss)) {
        let j = plans[wave].shots[Math.floor(age / 63)];
        fire.push({ x: X(j), y: 175, v: 3 });
      }
      fire = fire.filter((f) => {
        f.y += f.v;
        if (f.v > 0 && Math.abs(f.x - x) < 24 && f.y >= 379 && f.y <= 413 && stun <= 0) {
          if (held && !loaded) loaded = 90;
          else {
            stun = 36;
            loaded = 0;
          }
          return false;
        }
        if (f.v < 0) {
          let s = ships.find((s) => Math.abs(f.y - s.y) < 15 && Math.abs(X(s.lane) - f.x) < 17);
          if (s) {
            if (!s.boss || f.beam) {
              kills++;
              if (s.boss) leaders++;
              ships.splice(ships.indexOf(s), 1);
            }
            if (!f.beam) return false;
          }
        }
        return f.y > 0 && f.y < 480;
      });
      if (!ships.length && ++wave < 5) deal();
    },
    draw() {
      box(0, 0, 360, 480, "#0b0820");
      range(65).forEach((i) => dot((i * 73) % 360, (i * i) % 480, 1, "#545080"));
      label("Fleet " + Math.min(5, wave + 1) + " / 5     Crowns " + leaders, 180, 24);
      for (let s of ships) {
        let u = X(s.lane),
          v = s.y;
        for (let d of [-1, 1]) {
          line(u, v + 9, u + d * 16, v - 8, "#ec5da8", 7);
          line(u + d * 16, v - 8, u + d * 16, v + 5, "#ffaacb", 3);
        }
        dot(u, v, 7, s.boss ? gold : white);
        if (s.boss) label("♛", u, v - 20, 24, gold);
      }
      fire.forEach((f) =>
        line(f.x, f.y, f.x, f.y - f.v * 3, f.beam ? gold : f.v > 0 ? red : cyan, f.beam ? 10 : 5),
      );
      dot(x, 398, 25, stun > 0 ? red : loaded ? gold : held ? cyan : panel);
      dot(x, 398, 22, ink);
      line(x - 14, 408, x, 383, cyan, 7);
      line(x + 14, 408, x, 383, white, 7);
      if (loaded) {
        line(x, 374, x, 50, gold, 1);
        box(45, 445, (270 * loaded) / 90, 7, gold);
      }
    },
    bot(l, b, t) {
      if (stun > 0 || t % [15, 8, 4][l]) return;
      let s = ships.find((a) => a.boss),
        f = fire.find((a) => a.v > 0 && a.y > 240);
      if (loaded) {
        let u = s || ships.at(-1);
        input(
          "up",
          clamp(X(u.lane, age + [0, 18, 40][l]) + b([80, 38, 10][l]) - [40, 19, 5][l], 0, 359),
        );
      } else {
        let a = ships.at(-1);
        input("move", f && s && b(10) < [5, 8, 10][l] ? f.x : X(a.lane, age + [0, 17, 38][l]));
      }
    },
  };
}
