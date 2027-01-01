/** The three clips and the still sheets, drawn a step at a time from ../index.html: node docs/live/attack/source/clips.cjs <scratch folder> [option] */
const { chromium } = require("playwright"), { execFileSync } = require("child_process"), fs = require("fs"), path = require("path");
const tmp = process.argv[2], only = process.argv[3], out = path.join(__dirname, ".."), page0 = `file://${out}/index.html`;
const STILLS = { throw: [[0, 0.8], [0, 2.4], [0, 3.55], [0, 7.4], [0, 8.85], [0, 10.6]], trade: [[0, 1.95], [0, 7.25], [0, 8], [0, 8.95], [0, 10.9], [1, 4.6]], bell: [[0, 1.2], [0, 3.75], [0, 7.6], [0, 9], [0, 10.9]] };
const LEN = { throw: [13.5], trade: [13, 8], bell: [12.5] };
(async () => {
  const b = await chromium.launch({ executablePath: "/opt/pw-browsers/chromium" });
  const open = async (o, scene, w, h, dpr) => { const p = await b.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: dpr }); await p.addInitScript(() => { window.still = true; }); await p.goto(`${page0}?watch=${o}&scene=${scene}`); await p.evaluate(() => { document.documentElement.classList.add("clip"); return document.fonts.ready; }); await p.waitForTimeout(200); await p.evaluate((s) => attack.watch(s), scene); return p; };
  for (const o of Object.keys(LEN)) {
    if (only && only !== o) continue;
    const dir = path.join(tmp, o); fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir, { recursive: true });
    let n = 0;
    for (let s = 0; s < LEN[o].length; s++) { const p = await open(o, s, 820, 900, 1); for (let f = 0; f < LEN[o][s] * 30; f++) { await p.evaluate(() => attack.step(2)); await p.screenshot({ path: `${dir}/${String(n++).padStart(4, "0")}.jpg`, type: "jpeg", quality: 92 }); } await p.close(); }
    execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-framerate", "30", "-i", `${dir}/%04d.jpg`, "-c:v", "libvpx-vp9", "-b:v", "0", "-crf", "36", "-row-mt", "1", "-cpu-used", "4", "-pix_fmt", "yuv420p", `${out}/clip-${o}.webm`]);
    const list = []; let p, was = -1;
    for (const [s, t] of STILLS[o]) { if (s !== was) { await p?.close(); p = await open(o, s, 390, 936, 2); was = s; } await p.evaluate((u) => { while (attack.play.t < u) attack.step(1); }, t); const f = `${dir}/s${list.length}.png`; await p.screenshot({ path: f }); list.push(f); }
    await p.close();
    fs.writeFileSync(`${dir}/list.json`, JSON.stringify(list));
    console.log(o, n, "frames", (fs.statSync(`${out}/clip-${o}.webm`).size / 1024).toFixed(0), "KB");
  }
  await b.close();
})();
