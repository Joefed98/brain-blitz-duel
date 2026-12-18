// Draws the gallery: every frame at 375 × 667 and 390 × 844, the contact sheets, the 8 s clips, and runs the
// picture checks. Docs tool only. Run from the repo root:
//   node docs/mockups/retired-return-dec-2026/source/capture.mjs [game…] [--no-clip] [--frames=a,b]
import { chromium } from "playwright";
import { spawn, execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, "../../../..");
const OUT = path.resolve(HERE, "..");
const PORT = +(process.env.CAPTURE_PORT || 8765);
const SIZES = [
  [375, 667],
  [390, 844],
];
const FRAMES = [
  "start",
  "play1",
  "play2",
  "win",
  "loss",
  "reveal",
  "easy",
  "normal",
  "hard",
  "expert",
];
const ALL = [
  "alleyroll",
  "bullseye",
  "bintoss",
  "homerun",
  "freekick",
  "rings",
  "balltrack",
  "swerve",
];

const args = process.argv.slice(2);
const games = args.filter((a) => !a.startsWith("--"));
const list = games.length ? games : ALL;
const noClip = args.includes("--no-clip");
const onlyClip = args.includes("--only-clip");
const fArg = args.find((a) => a.startsWith("--frames="));
const frames = fArg ? fArg.slice(9).split(",") : FRAMES;

const server = spawn("python3", ["-m", "http.server", String(PORT), "--bind", "127.0.0.1"], {
  cwd: ROOT,
  stdio: "ignore",
});
await new Promise((r) => setTimeout(r, 800));

const browser = await chromium.launch({
  executablePath: "/opt/pw-browsers/chromium",
  headless: true,
  args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"],
});
const results = [];
const fail = (game, check, detail) => results.push({ game, check, ok: false, detail });
const pass = (game, check) => results.push({ game, check, ok: true });

async function open(page, game, frame, w, h, t = 0) {
  const url = `http://127.0.0.1:${PORT}/docs/mockups/retired-return-dec-2026/source/page.html?game=${game}&frame=${frame}&w=${w}&h=${h}&t=${t}`;
  await page.goto(url);
  await page.waitForFunction(() => window.__ready || window.__err, null, { timeout: 120000 });
  const err = await page.evaluate(() => window.__err);
  if (err) throw new Error(`${game} ${frame} ${w}: ${err}`);
}

function pngSize(file) {
  const b = fs.readFileSync(file);
  return [b.readUInt32BE(16), b.readUInt32BE(20)];
}

try {
  for (const game of list) {
    const checks = {
      "frame-size": [],
      "text-10px-floor": [],
      "no-ellipsis": [],
      "no-cut-text": [],
      "targets-44px": [],
      "world-fills-between-header-and-controls": [],
      "world-drawn": [],
      "page-errors": [],
    };
    if (!onlyClip)
      for (const [w, h] of SIZES) {
        const dir = path.join(OUT, game, `${w}x${h}`);
        fs.mkdirSync(dir, { recursive: true });
        const page = await browser.newPage({
          viewport: { width: w, height: h },
          deviceScaleFactor: 1,
        });
        const errors = [];
        page.on("pageerror", (e) => errors.push(String(e)));
        page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
        // extra frames a game asks for (e.g. a gold win beside the family-colour win), named after the frame they sit by
        await open(page, game, "start", w, h);
        const extras = await page.evaluate(() => window.__game.extraFrames || {});
        const shots = frames.map((f) => [
          `${String(FRAMES.indexOf(f) + 1).padStart(2, "0")}-${f}`,
          f,
        ]);
        if (!fArg) for (const [f, slot] of Object.entries(extras)) shots.push([`${slot}-${f}`, f]);
        for (const [stem, frame] of shots) {
          await open(page, game, frame, w, h);
          const file = path.join(dir, `${stem}.png`);
          await page.screenshot({ path: file, clip: { x: 0, y: 0, width: w, height: h } });
          const m = await page.evaluate(() => window.__measure());
          const L = await page.evaluate(() => window.__layout);
          const tag = `${w}x${h} ${frame}`;
          const [pw, ph] = pngSize(file);
          if (pw !== w || ph !== h) checks["frame-size"].push(`${tag}: ${pw}x${ph}`);
          for (const t of m.texts)
            if (t.fs < 10) checks["text-10px-floor"].push(`${tag}: ${t.fs}px "${t.text}"`);
          for (const e of m.ellipsis) checks["no-ellipsis"].push(`${tag}: ${e}`);
          for (const o of m.overflow) checks["no-cut-text"].push(`${tag}: ${o}`);
          for (const c of m.controls)
            if (c.w < 44 - 0.5 || c.h < 44 - 0.5)
              checks["targets-44px"].push(`${tag}: ${c.w}x${c.h} ${c.text}`);
          const expectH = L.worldH;
          if (
            Math.abs(m.canvas.top - L.worldTop) > 0.5 ||
            Math.abs(m.canvas.height - expectH) > 0.5 ||
            m.canvas.width !== w
          )
            checks["world-fills-between-header-and-controls"].push(
              `${tag}: ${JSON.stringify(m.canvas)}`,
            );
          if (frame !== "reveal" && L.worldTop + L.worldH !== h - L.ctlH)
            checks["world-fills-between-header-and-controls"].push(`${tag}: gap under world`);
          // the world must be drawn: sample the canvas for colour variety
          const variety = await page.evaluate(() => {
            const c = document.querySelector("canvas.world");
            const g = document.createElement("canvas");
            g.width = 48;
            g.height = 64;
            const x = g.getContext("2d");
            x.drawImage(c, 0, 0, 48, 64);
            const d = x.getImageData(0, 0, 48, 64).data;
            const set = new Set();
            for (let k = 0; k < d.length; k += 4)
              set.add((d[k] >> 4) * 256 + (d[k + 1] >> 4) * 16 + (d[k + 2] >> 4));
            return set.size;
          });
          if (variety < 40) checks["world-drawn"].push(`${tag}: only ${variety} colours`);
          process.stdout.write(`${game} ${tag} ok\n`);
        }
        for (const e of errors) checks["page-errors"].push(`${w}x${h}: ${e}`);
        await page.close();
      }
    if (!onlyClip)
      for (const [k, v] of Object.entries(checks))
        v.length ? fail(game, k, v.slice(0, 6)) : pass(game, k);

    if (!noClip) {
      const tmp = fs.mkdtempSync(path.join(process.env.TMPDIR || "/tmp", `clip-${game}-`));
      const page = await browser.newPage({
        viewport: { width: 390, height: 844 },
        deviceScaleFactor: 1,
      });
      await open(page, game, "clip", 390, 844, 0);
      const FPS = 30;
      for (let f = 0; f < 8 * FPS; f++) {
        await page.evaluate((t) => window.__draw(t), f / FPS);
        await page.screenshot({
          path: path.join(tmp, `f${String(f).padStart(4, "0")}.png`),
          clip: { x: 0, y: 0, width: 390, height: 844 },
        });
      }
      await page.close();
      const mp4 = path.join(OUT, game, "clip.mp4");
      execFileSync("ffmpeg", [
        "-y",
        "-loglevel",
        "error",
        "-framerate",
        String(FPS),
        "-i",
        path.join(tmp, "f%04d.png"),
        "-c:v",
        "libx264",
        "-pix_fmt",
        "yuv420p",
        "-crf",
        "24",
        "-preset",
        "slow",
        "-movflags",
        "+faststart",
        mp4,
      ]);
      fs.rmSync(tmp, { recursive: true, force: true });
      const probe = execFileSync("ffprobe", [
        "-v",
        "error",
        "-show_entries",
        "format=duration:stream=width,height",
        "-of",
        "json",
        mp4,
      ]).toString();
      const j = JSON.parse(probe);
      const dur = +j.format.duration;
      const st = j.streams[0];
      if (Math.abs(dur - 8) < 0.05 && st.width === 390 && st.height === 844)
        pass(game, "clip-8s-390x844");
      else fail(game, "clip-8s-390x844", [`${dur}s ${st.width}x${st.height}`]);
      process.stdout.write(`${game} clip ok\n`);
    }

    // contact sheets
    for (const [w, h] of SIZES) {
      const page = await browser.newPage({
        viewport: { width: 1600, height: 1200 },
        deviceScaleFactor: 1,
      });
      await page.goto(
        `http://127.0.0.1:${PORT}/docs/mockups/retired-return-dec-2026/source/sheet.html?game=${game}&w=${w}&h=${h}`,
      );
      await page.waitForFunction(() => window.__ready, null, { timeout: 60000 });
      const box = await page.evaluate(() => {
        const r = document.getElementById("sheet").getBoundingClientRect();
        return { x: 0, y: 0, width: Math.ceil(r.width), height: Math.ceil(r.height) };
      });
      await page.setViewportSize({ width: box.width, height: box.height });
      await page.screenshot({ path: path.join(OUT, game, `sheet-${w}x${h}.png`), clip: box });
      await page.close();
    }
  }
} finally {
  await browser.close();
  server.kill();
}

// one results file per game, so several captures can run at once (each with its own CAPTURE_PORT)
for (const game of list) {
  const file = path.join(OUT, game, "checks.json");
  const prev = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file)) : [];
  const mine = results.filter((r) => r.game === game);
  const names = new Set(mine.map((r) => r.check));
  const keep = prev.filter((r) => !names.has(r.check));
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, JSON.stringify([...keep, ...mine], null, 1) + "\n");
}
for (const r of results)
  console.log(
    `${r.ok ? "PASS" : "FAIL"} ${r.game} ${r.check}${r.ok ? "" : " " + JSON.stringify(r.detail)}`,
  );
