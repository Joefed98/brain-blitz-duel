// The Orbit clip: every second tick of the run, so 30 pictures a second. node clip.mjs <from> <to> <worker> <workers> <out> [top]
import { chromium } from "playwright";
const [a, b, k, n] = process.argv.slice(2, 6).map(Number), out = process.argv[6], cam = process.argv[7] ?? "";
const br = await chromium.launch({ executablePath: "/opt/pw-browsers/chromium", args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
const p = await br.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 }); await p.goto(`http://127.0.0.1:5300/docs/design/mockups-dec-2026/claude/action/source/orbitrun.html?f=${cam}${a}&ss=2`); await p.waitForSelector("body[data-ready]", { timeout: 90000 });
const t0 = Date.now(); let c = 0; for (let i = 0; a + i * 2 <= b; i++) if (i % n === k) { await p.evaluate((t) => { window.step(t); }, a + i * 2); await p.screenshot({ path: `${out}/${String(i).padStart(4, "0")}.png` }); if (++c % 5 === 0) console.log(k, c, ((Date.now() - t0) / c / 1000).toFixed(1) + " s each"); }
console.log("DONE", k); await br.close();
