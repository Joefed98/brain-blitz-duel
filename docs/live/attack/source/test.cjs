/** The page's own test, at both sizes: node docs/live/attack/source/test.cjs <scratch folder> */
const { chromium } = require("playwright"), path = require("path");
const url = `file://${path.join(__dirname, "..")}/index.html`, tmp = process.argv[2]; let bad = 0;
const ok = (c, t) => { if (!c) bad++; console.log(c ? "pass" : "FAIL", t); };
/** Text that is cut off, under 10 px, or outside the screen. */
const cut = () => { const r = []; for (const e of document.querySelectorAll(".bar button,.nm i,.nm b,.mid b,.mid small,.words b,.words small,.throw b,.throw small,.card h1,.card p,.card li,.card button,.say b,.say span,td,th")) { if (!e.textContent || !e.offsetParent) continue; const b = e.getBoundingClientRect(), q = document.createRange(); q.selectNodeContents(e); const t = q.getBoundingClientRect(); const box = e.closest(".words,.throw"), o = box?.getBoundingClientRect(); if (parseFloat(getComputedStyle(e).fontSize) < 10 || t.width > b.width + 1.5 && !box || t.right > innerWidth + 1 || t.left < -1 || (o && (t.width > o.width + 2 || t.height > o.height + 2)) || (e.closest(".card") && innerHeight < e.closest(".card").getBoundingClientRect().bottom)) r.push(`${e.textContent.slice(0, 30)} ${t.width.toFixed(0)}/${(o ?? b).width.toFixed(0)}`); } return [...new Set(r)]; };
(async () => {
  const b = await chromium.launch({ executablePath: "/opt/pw-browsers/chromium" });
  for (const [w, h] of [[390, 844], [375, 667], [390, 664]]) {
    const p = await b.newPage({ viewport: { width: w, height: h }, hasTouch: true }), err = [], asked = [];
    p.on("pageerror", (e) => err.push(e.message)); p.on("console", (m) => m.type() === "error" && err.push(m.text())); p.on("request", (r) => r.url().startsWith("http") && asked.push(r.url()));
    await p.addInitScript(() => { window.still = true; });
    for (const o of ["throw", "trade", "bell"]) {
      const at = `${w}x${h} ${o}`;
      await p.goto(`${url}?watch=${o}`);
      await p.waitForFunction(() => window.attack?.match);
      const seen = await p.evaluate((fn) => { const cut = eval(fn), k = {}, c = new Set(); for (let i = 0; i < 60 * 15 && attack.play; i++) { attack.step(1, i % 20 === 0); for (const e of attack.match.ev) if (e.k !== "cancel" || e.seat === 0) k[e.k] = 1; if (i % 20 === 0) cut().forEach((x) => c.add(x)); } return { k: Object.keys(k), c: [...c] }; }, `(${cut})`);
      const need = o === "bell" ? ["bell", "send", "land"] : ["send", "cancel", "land"];
      ok(need.every((x) => seen.k.includes(x)), `${at}: the loop shows ${seen.k.join(", ")}`); ok(!seen.c.length, `${at}: nothing cut off in the loop ${seen.c.join(" | ")}`);
      for (const five of [false, true]) {
        await p.goto(`${url}?o=${o}&seed=${five ? 77 : 78}`); await p.waitForFunction(() => window.attack && document.querySelector("[data-play]"));
        if (five) await p.click('[data-seats="5"]');
        ok(!(await p.evaluate(cut)).length, `${at} ${five ? 5 : 2}: nothing cut off on the card ${(await p.evaluate(cut)).join(" | ")}`);
        await p.click("[data-play]");
        const r = await p.evaluate((fn) => { const cut = eval(fn), k = {}, c = new Set(); attack.bot(1); for (let i = 0; i < 60 * 100 && !document.querySelector("[data-result]"); i++) { attack.step(1, i % 45 === 0); for (const e of attack.match.ev) k[e.k] = 1; if (i % 45 === 0) cut().forEach((x) => c.add(x)); } return { k: Object.keys(k), c: [...c], end: document.querySelector("[data-result] h1")?.textContent, sheet: cut() }; }, `(${cut})`);
        ok(["send", "cancel", "land"].every((x) => r.k.includes(x)), `${at} ${five ? 5 : 2}: a whole match has ${r.k.join(", ")}`); ok(!r.c.length && !r.sheet.length, `${at} ${five ? 5 : 2}: nothing cut off in play or at the end ${[...r.c, ...r.sheet].join(" | ")}`); ok(!!r.end, `${at} ${five ? 5 : 2}: it ends: ${r.end}`);
      }
    }
    // By hand, in real time: a tap, a drag, a flick, a swipe up, the pads, the keys.
    await p.addInitScript(() => { window.still = false; });
    await p.goto(`${url}?o=throw&seed=5`); await p.click("[data-play]"); await p.waitForTimeout(3400);
    const box = await p.evaluate(() => { const r = attack.phones[0].root.getBoundingClientRect(), L = attack.phones[0].L; return { x: r.left, y: r.top, s: L.s, hx: r.left + L.hold.x + L.hold.w / 2, hy: r.top + 52 + L.hold.y + L.hold.h / 2 }; }), my = () => p.evaluate(() => { const s = attack.match.seats[0]; return { x: s.well.piece.x, turn: s.well.piece.turn, pieces: s.well.pieces, hold: s.well.hold, sent: s.sent, charge: s.charge, shape: s.well.piece.shape }; }), cx = box.x + 150, cy = box.y + 330;
    const drag = async (dx, dy, steps, wait = 0) => { await p.mouse.move(cx, cy); await p.mouse.down(); for (let i = 1; i <= steps; i++) { await p.mouse.move(cx + (dx * i) / steps, cy + (dy * i) / steps); if (wait) await p.waitForTimeout(wait); } await p.mouse.up(); await p.waitForTimeout(80); };
    let was = await my(); await drag(box.s * 2 + 4, 0, 6, 10); let now = await my(); ok(now.x === was.x + 2, `${w}x${h}: a drag of two squares moves two columns (${was.x} to ${now.x})`);
    was = now; await p.mouse.click(box.hx, box.hy); await p.waitForTimeout(80); now = await my(); ok(now.hold === was.shape, `${w}x${h}: the reserve holds`);
    for (let i = 0; i < 3 && now.shape === 1; i++) { await p.keyboard.press("Space"); await p.waitForTimeout(80); now = await my(); }
    was = now; await p.mouse.click(cx, cy); await p.waitForTimeout(80); now = await my(); ok(now.turn !== was.turn, `${w}x${h}: a tap turns`);
    was = now; await drag(0, 140, 2); now = await my(); ok(now.pieces === was.pieces + 1, `${w}x${h}: a flick down drops`);
    was = now; await p.keyboard.press("ArrowLeft"); await p.keyboard.press("Space"); await p.waitForTimeout(80); now = await my(); ok(now.pieces === was.pieces + 1, `${w}x${h}: the keys play`);
    for (const how of ["a swipe up", "the button", "the F key"]) { await p.evaluate(() => { attack.match.seats[0].charge = 3; }); await p.waitForTimeout(60); was = await my(); if (how === "a swipe up") await drag(3, -110, 5, 8); else if (how === "the button") { const k = await p.locator(".throw").boundingBox(); await p.mouse.click(k.x + k.width / 2, k.y + k.height / 2); } else await p.keyboard.press("f"); await p.waitForTimeout(90); now = await my(); ok(now.sent === was.sent + 3 && now.charge === 0 && now.pieces === was.pieces, `${w}x${h}: ${how} throws`); }
    const ms = await p.evaluate(() => new Promise((r) => { let n = 0, t0 = performance.now(); const f = () => (++n < 60 ? requestAnimationFrame(f) : r((performance.now() - t0) / 60)); requestAnimationFrame(f); })); console.log(`     ${w}x${h}: ${ms.toFixed(1)} ms a frame here`);
    ok(!err.length, `${w}x${h}: no errors ${err.join(" | ")}`); ok(!asked.length, `${w}x${h}: asks the network for nothing ${asked.join(" ")}`);
    await p.close();
  }
  await b.close(); console.log(bad ? `FAIL: ${bad}` : "All passed"); process.exit(bad ? 1 : 0);
})();
