/* Opens the built page and plays it with real touches. node play-test.cjs */
const { chromium } = require("playwright"), path = require("path");
(async () => {
  const b = await chromium.launch(), errs = [], say = (ok, what) => { console.log(ok ? "pass" : "FAIL", what); if (!ok) process.exitCode = 1; };
  const run = async (way, w, h) => {
    const x = await b.newContext({ viewport: { width: w, height: h }, hasTouch: true, isMobile: true }), p = await x.newPage(); p.on("pageerror", e => errs.push(e.message)); p.on("console", m => m.type() === "error" && errs.push(m.text()));
    await p.goto("file://" + path.join(__dirname, "../index.html")); await p.tap("#way-" + way); await p.tap("#go"); const cdp = await x.newCDPSession(p), tag = `${way} ${w}x${h}: `;
    const touch = (type, pts) => cdp.send("Input.dispatchTouchEvent", { type, touchPoints: pts.map(([x, y, id]) => ({ x, y, id })) });
    const info = () => p.evaluate(() => { const s = __r.s, M = __r.M, b = document.getElementById("cv").getBoundingClientRect(), k = b.width / 390, tk = s.o.tickets.map((q, j) => q && { i: O.gaugeOf(s, j), m: O.mark(s, j, s.g), half: q.half }).filter(Boolean)[0]; return { t: s.t, f: s.f, g: s.g, x: s.x, y: s.y, held: s.held, filed: s.o.filed, slams: s.slams, over: s.over, tk, cooling: s.cooling, cx: b.left + M.cx * k, cy: b.top + M.cy * k, r: M.r * k, lx: b.left + (M.lever.x + M.lever.w / 2) * k, l0: b.top + (M.lever.y + M.lever.h - 34) * k, l1: b.top + (M.lever.y + 50) * k, cool: [b.left + (390 - 36) * k, b.top + (M.H - 38) * k], W: b.width, pos: document.documentElement.scrollWidth }; });
    let q = await info(); say(q.pos <= w, tag + "nothing wider than the screen"); while (!(q = await info()).tk) await p.waitForTimeout(40);
    const c = [q.cx, q.cy, 1], port = [[-.8, .46], [0, -.9], [.8, .46]][q.tk.i], fire = [q.cx + port[0] * q.r * .6, q.cy + port[1] * q.r * .6, 1];
    if (way === "one") {
      await touch("touchStart", [c]); await p.waitForTimeout(450); const a = await info(); say(a.held && a.f > 12, tag + "holding the core grows the fire");
      await touch("touchMove", [fire]); await p.waitForTimeout(350); const d = await info(); say(Math.hypot(d.x, d.y) > .35, tag + "the fire goes where the thumb goes");
      await touch("touchStart", [fire, [...q.cool, 2]]); await p.waitForTimeout(300); const e = await info(); say(e.cooling && e.f < d.f + 1, tag + "a second finger on Cool cools it"); await touch("touchEnd", [[...q.cool, 2]]);
      await p.waitForFunction(() => { const s = __r.s, j = s.o.tickets.findIndex(Boolean); return j >= 0 && O.hit(s, j, s.g) > 0; }, null, { polling: "raf", timeout: 9000 }); await touch("touchEnd", []);
    } else {
      const lev = u => [q.lx, q.l0 + (q.l1 - q.l0) * u, 2]; await touch("touchStart", [lev(.05)]); await touch("touchMove", [lev(.3)]); await p.waitForTimeout(500); const a = await info(); say(a.held && a.f > 20, tag + "the lever sizes the fire");
      await touch("touchStart", [lev(.3), fire]); await p.waitForTimeout(350); const d = await info(); say(Math.hypot(d.x, d.y) > .35 && d.held, tag + "the other thumb pushes it");
      let u = .3; for (let i = 0; i < 120; i++) { const z = await info(); if (z.tk && Math.abs(z.g[z.tk.i] - z.tk.m) < z.tk.half * .6) break; u = Math.max(0, Math.min(1, u + Math.sign(z.tk ? z.tk.m - z.g[z.tk.i] : 0) * .012)); await touch("touchMove", [lev(u), fire]); await p.waitForTimeout(25); } await touch("touchEnd", [lev(u)]);
    }
    await p.waitForTimeout(150); const z = await info(); say(z.slams >= 1 && z.filed >= 1, tag + "letting go in the bracket carries the order out");
    if (way === "two") await touch("touchEnd", []); await p.evaluate(() => { while (__r.run) __r.one(); for (let i = 0; i < 90; i++) __r.one(); }); await p.waitForTimeout(100); say(await p.evaluate(() => document.getElementById("over").style.display === "flex" && /Lamps left/.test(document.getElementById("card").textContent)), tag + "the round ends on the score card"); await x.close();
  };
  await Promise.all([run("one", 390, 844), run("one", 375, 667), run("two", 390, 844), run("two", 375, 667)]); say(!errs.length, "no page errors " + errs.join(" | ")); await b.close();
})();
