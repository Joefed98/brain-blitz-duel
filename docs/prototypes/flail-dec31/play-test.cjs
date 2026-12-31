/**
 * Plays the built page in a browser at phone size: node play-test.cjs 390x844 [out folder]. Real touches for the first throws, then a
 * made-up player through the page's own pointer handling to the result. Not a check, and not a phone.
 */
const { chromium } = require("playwright");
const fs = require("node:fs"), path = require("node:path");
(async () => {
  const [w, h] = (process.argv[2] || "390x844").split("x").map(Number), out = process.argv[3] || path.join(__dirname, "shots"), who = process.argv[4] || "good";
  fs.mkdirSync(out, { recursive: true });
  const browser = await chromium.launch(fs.existsSync("/opt/pw-browsers/chromium") ? { executablePath: "/opt/pw-browsers/chromium" } : {}), page = await (await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, hasTouch: true, isMobile: true })).newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message)); page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  const shot = (n) => page.screenshot({ path: path.join(out, `${n}-${w}x${h}.jpg`), type: "jpeg", quality: 82 });
  await page.goto("file://" + path.join(__dirname, "flail.html"));
  await page.waitForFunction(() => flailTest.view().t > 0.3);
  const until = (f, ms = 9000) => page.waitForFunction(f, null, { timeout: ms, polling: "raf" });
  await until(() => flailTest.state().mode === "home"); await page.waitForTimeout(250); await shot("1-start");
  await until(() => flailTest.state().mode === "chain" && flailTest.state().throws); const demo = await page.evaluate(() => flailTest.state().best);
  const fits = await page.evaluate(() => { const q = document.getElementById("start"); return { sheet: q.scrollHeight <= q.clientHeight + 1, wide: document.documentElement.scrollWidth <= innerWidth }; });
  await page.tap("#play");

  // Real touches: circle, let go, touch again.
  const cdp = await page.context().newCDPSession(page), touch = (type, x, y) => cdp.send("Input.dispatchTouchEvent", { type, touchPoints: type === "touchEnd" ? [] : [{ x, y }] });
  const cx = w / 2, cy = h - 160, seen = {}, began = Date.now();
  await touch("touchStart", cx + 32, cy);
  // About one and a third turns a second, 64 px across.
  for (let i = 0; i < 260; i++) {
    const ang = ((Date.now() - began) / 1000) * 8.4; await touch("touchMove", cx + Math.cos(ang) * 32, cy + Math.sin(ang) * 32); await page.waitForTimeout(4);
    const q = await page.evaluate(() => { const s = flailTest.state(), a = flailTest.view().aim; return { v: FlailSim.speedOf(s), hot: a && a.hot, worth: a ? a.worth : 0, t: s.tick }; });
    seen.fast = Math.max(seen.fast || 0, q.v);
    if (q.hot && q.worth >= 3 && q.t > 60) break;
  }
  await shot("2-line");
  await touch("touchEnd"); await page.waitForTimeout(280);
  seen.away = await page.evaluate(() => flailTest.state().mode); await shot("3-out");
  await page.waitForTimeout(250);
  await touch("touchStart", cx, cy); await page.waitForTimeout(120);
  seen.coming = await page.evaluate(() => flailTest.state().mode);
  for (let i = 1; i <= 8; i++) { await touch("touchMove", cx + i * 9, cy - i * 5); await page.waitForTimeout(10); }
  await shot("4-home"); await until(() => flailTest.state().mode === "chain"); seen.caught = true; await touch("touchEnd");

  // The rest by a made-up player, through the same pointer events, on a fresh round.
  await page.evaluate(() => { document.getElementById("pause").click(); }); await shot("5-paused"); await page.click("#quit"); await page.click("#play");
  await page.addScriptTag({ content: `window.require=()=>FlailSim;window.module={exports:{}};window.process={argv:[]};window.require.main=0;(()=>{const module=window.module;const require=Object.assign(()=>FlailSim,{main:null});${fs.readFileSync(path.join(__dirname, "players.cjs"), "utf8")}})();` });
  await page.evaluate((name) => {
    const play = module.exports.player(name, 5), c = document.getElementById("game"); let on = false, fx = 0, fy = 0, last = -1; window.frames_ = []; let prev = 0;
    const send = (type, wx, wy) => { const f = flailTest.fit(), b = c.getBoundingClientRect(); c.dispatchEvent(new PointerEvent(type, { pointerId: 9, bubbles: true, cancelable: true, clientX: b.left + wx * f.k, clientY: b.top + wy * f.k })); };
    const go = (now) => {
      const s = flailTest.state();
      if (prev) frames_.push(now - prev); prev = now;
      if (!s.ended && flailTest.mode() === "play") {
        if (s.tick !== last) {
          last = s.tick; const q = play(s);
          if (q.down && !on) { fx = 200; fy = 400; window.base = [s.tx, s.ty]; send("pointerdown", fx, fy); }
          if (q.down) send("pointermove", fx + (q.x - base[0]) / 1.35, fy + (q.y - base[1]) / 1.35);
          if (!q.down && on) send("pointerup", fx, fy);
          on = q.down;
        }
        requestAnimationFrame(go);
      }
    };
    requestAnimationFrame(go);
  }, who);
  await until(() => flailTest.state().wave >= 3 && flailTest.state().cut >= 3, 60000).then(() => shot("6-crowd"), () => {});
  await until(() => flailTest.state().ended || (flailTest.state().wave === 5 && flailTest.state().foes.some((e) => e.kind === 5 && e.form.t > 70)), 60000).catch(() => {}); await shot("7-boss");
  await until(() => flailTest.mode() === "result", 90000); await page.waitForTimeout(300); await shot("8-result");
  const end = await page.evaluate(() => { const s = flailTest.state(), q = document.getElementById("result"), f = frames_.sort((a, b) => a - b); return { score: FlailSim.score(s), ended: s.ended, secs: s.tick / 60, throws: s.throws, fits: q.scrollHeight <= q.clientHeight + 1, frame: f[f.length >> 1], slow: f[Math.floor(f.length * 0.95)], sounds: flailTest.sounds() }; });
  console.log(JSON.stringify({ size: `${w}x${h}`, demo, fits, seen, end, errors }, null, 1));
  await browser.close();
  if (errors.length) process.exit(1);
})().catch((e) => { console.error(e); process.exit(1); });
