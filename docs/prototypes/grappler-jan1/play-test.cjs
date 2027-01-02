/**
 * Opens grappler.html in a phone-sized browser and plays it through real touch events: node play-test.cjs [folder for the pictures].
 * It proves that the page runs, that a thumb can play it both ways, and that nothing throws. It is not a phone.
 */
const { chromium } = require("playwright"), path = require("node:path"), fs = require("node:fs");
const out = process.argv[2] || path.join(__dirname, "screens"), only = process.argv[3]; fs.mkdirSync(out, { recursive: true });
const SIZES = { "390x844": [390, 844], "375x667": [375, 667], "360x560": [360, 560] };
const fails = [], ok = (v, text) => { console.log(`${v ? "pass" : "FAIL"}  ${text}`); if (!v) fails.push(text); };
async function open(browser, [width, height], shot = 1) {
  const c = await browser.newContext({ viewport: { width, height }, hasTouch: true, isMobile: true, deviceScaleFactor: shot }), page = await c.newPage(), errors = [];
  page.on("pageerror", (e) => errors.push(String(e))); page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  await page.goto("file://" + path.join(__dirname, "grappler.html")); await page.waitForFunction(() => window.grapplerTest && window.grapplerTest.state()); return { page, errors, cdp: await c.newCDPSession(page), c };
}
/** A simple routine played through the thumb: real touch events on the glass, sent from inside the page as it watches the game. */
const PLAY = `(() => { const T = grapplerTest, S = GrapplerSim, el = document.getElementById("game"), b = el.getBoundingClientRect(), s0 = T.state(); let down = false, y = 300, age = 0;
  const send = (type) => el.dispatchEvent(new PointerEvent(type, { pointerId: 7, pointerType: "touch", isPrimary: true, bubbles: true, cancelable: true, clientX: b.left + 200, clientY: b.top + y })), press = () => { y = 300; age = 0; down = true; send("pointerdown"); }, lift = () => { down = false; send("pointerup"); }; press(); lift();
  const go = () => { const s = T.state(); if (s !== s0 || s.mode === S.DONE || T.mode() !== "play") { if (down) lift(); return; } age++;
    if (down) { if (s.mode === S.ROPE) { if (s.om > 0 && s.th > -0.4) { y = Math.min(370, y + 10); send("pointermove"); } if (s.om > 0 && s.th > 0.5) lift(); } else if (s.mode !== S.AIR || (age > 70 && !S.target(s))) lift(); }
    else if (s.mode === S.PLANTED || (s.mode === S.RUNNING && s.c.plats[s.on].x1 - s.x < s.vx * 5) || (s.mode === S.AIR && s.since > 6 && S.target(s))) press();
    requestAnimationFrame(go); }; go(); })()`;
async function sheets(browser, name, size) {
  const { page, errors, c } = await open(browser, size, 2); await page.waitForTimeout(1200); await page.screenshot({ path: `${out}/${name}-start.png` });
  const fit = await page.evaluate(() => { const q = document.getElementById("start"), r = q.getBoundingClientRect(); return { over: q.scrollHeight - q.clientHeight, top: r.top, cut: [...document.querySelectorAll("#start *")].filter((e) => e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).display !== "inline").length }; });
  ok(fit.over <= 0 && fit.cut === 0, `${name} start sheet fits, ${Math.round(fit.top)} px of game above it`);
  await page.tap("#play"); await page.waitForTimeout(300); ok((await page.textContent("#hint")) === "Touch to start", `${name} waits for the first touch`);
  const from = await page.evaluate(() => grapplerTest.state().tick); ok(from === 0, `${name} the clock has not started`);
  await page.evaluate(PLAY); for (let i = 0; i < 6; i++) { await page.waitForTimeout(i ? 1300 : 2200); await page.screenshot({ path: `${out}/${name}-run${i}.png` }); }
  const st = await page.evaluate(() => { const s = grapplerTest.state(); return { x: s.x, n: s.n, tick: s.tick }; }); ok(st.n.catches > 3 && st.n.pulls > 3, `${name} touches play it: ${st.n.catches} catches, ${st.n.pulls} pulls, ${Math.round(st.x)} along in ${(st.tick / 60).toFixed(1)} s`);
  await page.tap("#pause"); await page.waitForTimeout(200); await page.screenshot({ path: `${out}/${name}-paused.png` }); const t0 = await page.evaluate(() => grapplerTest.state().tick); await page.tap("#resume"); await page.waitForTimeout(500);
  ok(t0 === (await page.evaluate(() => grapplerTest.state().tick)), `${name} after a pause it waits for the thumb`); ok(!errors.length, `${name} no errors ${errors.join(" | ")}`); await c.close();
}
async function result(browser, name, size) {
  const { page, errors, c } = await open(browser, size, 2); await page.tap("#play");
  // Straight to the end: the rules are run on by hand, then the page takes the last second itself.
  await page.evaluate(() => { const T = grapplerTest, s = T.state(), log = T.entry().log; let i = 0, n = { down: false, pull: 0 }; while (s.x < s.c.finish - 260 && s.tick < 5300) { while (i < log.length && log[i][0] <= s.tick) { n = { down: !!log[i][1], pull: log[i][2] }; i++; } GrapplerSim.step(s, n); } s.events.length = 0; });
  await page.waitForTimeout(700); await page.screenshot({ path: `${out}/${name}-home.png` }); await page.waitForSelector("#result:not([hidden])", { timeout: 15000 }); await page.waitForTimeout(200); await page.screenshot({ path: `${out}/${name}-result.png` });
  const fit = await page.evaluate(() => { const q = document.getElementById("result"); return { over: q.scrollHeight - q.clientHeight, total: +document.getElementById("total").textContent }; });
  ok(fit.over <= 0, `${name} result sheet fits`); ok(fit.total >= 195, `${name} the best run scores ${fit.total}`);
  await page.tap("#watch"); await page.waitForTimeout(2500); ok((await page.evaluate(() => grapplerTest.mode())) === "watch" && (await page.evaluate(() => grapplerTest.state().x)) > 300, `${name} the best run plays back`); await page.screenshot({ path: `${out}/${name}-watch.png` });
  await page.touchscreen.tap(200, 300); await page.waitForTimeout(200); ok((await page.evaluate(() => grapplerTest.mode())) === "result", `${name} a touch stops it`); ok(!errors.length, `${name} no errors ${errors.join(" | ")}`); await c.close();
}
/** The second way: a tap catches and he hangs on; a press pulls in; the lift lets go. */
async function presses(browser) {
  const { page, errors, c } = await open(browser, SIZES["390x844"]); await page.tap('[data-way="press"]'); await page.tap("#practise");
  const r = await page.evaluate(() => new Promise((done) => { const T = grapplerTest, el = document.getElementById("game"), b = el.getBoundingClientRect(), send = (type) => el.dispatchEvent(new PointerEvent(type, { pointerId: 9, pointerType: "touch", isPrimary: true, bubbles: true, cancelable: true, clientX: b.left + 200, clientY: b.top + 300 })); let d = false, hung = 0, off = 0; send("pointerdown"); send("pointerup");
    const go = () => { const s = T.state(), S = GrapplerSim; if (d && off++ > 2 && s.mode !== S.ROPE) { send("pointerup"); d = false; }
      if (!d) { off = 0; if (s.mode === S.AIR && !s.reach && S.target(s)) { send("pointerdown"); d = true; } else if (s.mode === S.PLANTED || (s.mode === S.RUNNING && s.c.plats[s.on].x1 - s.x < 30)) { send("pointerdown"); d = true; } else if (s.mode === S.ROPE) { hung++; if (s.om > 0 && s.th > -0.25) { send("pointerdown"); d = true; } } }
      else if (s.mode === S.ROPE && s.since > 3 && ((s.th > 0.55 && s.om > 0) || (hung === 0 && off > 3))) { send("pointerup"); d = false; }
      if (s.tick > 1100 || s.mode === 5) done({ hung, n: s.n, x: s.x }); else requestAnimationFrame(go); }; go(); }));
  ok(r.hung > 20 && r.n.pulls > 3, `press to pull: he hangs on with the thumb up for ${r.hung} ticks, ${r.n.catches} catches, ${r.n.pulls} pulls, ${Math.round(r.x)} along`); ok(!errors.length, `press to pull no errors ${errors.join(" | ")}`); await c.close();
}
(async () => {
  const browser = await chromium.launch(), list = Object.entries(SIZES).filter(([k]) => !only || k === only);
  await Promise.all([...list.map(([k, v]) => sheets(browser, k, v)), ...list.slice(0, 2).map(([k, v]) => result(browser, k, v)), ...(only ? [] : [presses(browser)])]);
  await browser.close(); console.log(fails.length ? `${fails.length} FAILED` : "all passed"); process.exit(fails.length ? 1 : 0);
})();
