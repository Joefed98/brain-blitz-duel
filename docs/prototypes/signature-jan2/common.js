const white = "#eef2ff",
  gold = "#e2c07a",
  cyan = "#22e4ff",
  ink = "#06080f",
  red = "#ff667e",
  panel = "#1e2640";
const clamp = (x, l, h) => Math.max(l, Math.min(h, x)),
  range = (n) => Array.from({ length: n }, (_, i) => i);
function random(seed) {
  return (n) => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return Math.floor((seed * n) / 4294967296);
  };
}
function shuffle(a, r) {
  for (let i = a.length - 1; i > 0; i--) {
    let j = r(i + 1);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
let c;
function box(x, y, w, h, color, r = 6) {
  c.beginPath();
  c.roundRect(x, y, w, h, r);
  c.fillStyle = color;
  c.fill();
}
function dot(x, y, r, color) {
  box(x - r, y - r, r * 2, r * 2, color, r);
}
function line(x, y, a, b, color, w = 3) {
  c.beginPath();
  c.moveTo(x, y);
  c.lineTo(a, b);
  c.lineWidth = w;
  c.strokeStyle = color;
  c.stroke();
}
function label(s, x, y, size = 16, color = white) {
  c.fillStyle = color;
  c.font = "750 " + size + "px Archivo, sans-serif";
  c.textBaseline = "middle";
  c.textAlign = "center";
  c.fillText(s, x, y);
}
function trial(make, level, seed) {
  const g = make(random(seed)),
    brain = random(seed + 1051);
  for (let t = 0; t < g.seconds * 60 && !g.done; t++) {
    g.bot(level, brain, t);
    g.step(t);
  }
  return g.score();
}
if (typeof document != "undefined")
  window.onload = () => {
    const $ = (id) => document.getElementById(id),
      board = $("board");
    c = board.getContext("2d");
    c.scale(3, 3);
    let seed = Number(location.hash.slice(1)) || crypto.getRandomValues(new Uint32Array(1))[0],
      g,
      start,
      t,
      active;
    function paint() {
      box(0, 0, 360, 480, ink, 0);
      g.draw(t);
      $("score").textContent = g.score() + " / 200";
      $("time").textContent = Math.ceil(g.seconds - t / 60) + "s";
      $("hint").textContent = g.hint;
    }
    function reset() {
      start = active = null;
      t = 0;
      g = game(random(seed));
      paint();
      history.replaceState(null, "", "#" + seed);
      $("deal").textContent = "Deal " + seed;
      $("result").hidden = true;
    }
    function frame(now) {
      if (start !== null) {
        while (t < Math.floor((now - start) * 0.06) && !g.done && t < g.seconds * 60) g.step(t++);
        paint();
        if (g.done || t >= g.seconds * 60) {
          start = null;
          $("result").hidden = false;
          $("result").textContent =
            (g.done ? "Round over" : "Time up") + " · " + g.score() + " / 200";
        }
      }
      requestAnimationFrame(frame);
    }
    for (let kind of ["down", "move", "up", "cancel"])
      board.addEventListener("pointer" + kind, (e) => {
        if (!$("result").hidden) return;
        if (kind === "down" && active === null) {
          board.setPointerCapture(e.pointerId);
          active = e.pointerId;
          start ??= performance.now();
        }
        if (active !== e.pointerId) return;
        let b = board.getBoundingClientRect();
        g.input(
          kind,
          clamp(((e.clientX - b.left) * 360) / b.width, 0, 359),
          clamp(((e.clientY - b.top) * 480) / b.height, 0, 479),
          t,
        );
        if (kind === "up" || kind === "cancel") active = null;
        paint();
      });
    $("again").onclick = reset;
    $("next").onclick = () => {
      seed = (seed + 1) >>> 0;
      reset();
    };
    reset();
    document.fonts.ready.then(paint);
    requestAnimationFrame(frame);
  };
