/* CHROMIUM=/path/to/chromium node bake-2d.cjs <out folder>: the fireballs and the two skies as PNGs (Chromium's own canvas). */
const { chromium } = require("playwright"), fs = require("fs"), path = require("path"), out = process.argv[2];
(async () => {
  const b = await chromium.launch(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {}), p = await b.newPage(); await p.addScriptTag({ path: path.join(__dirname, "art2d.js") });
  const save = async (n, f, ...a) => fs.writeFileSync(`${out}/${n}.png`, Buffer.from((await p.evaluate(f, a)).split(",")[1], "base64"));
  for (const s of [2, 5, 7, 9]) await save(`fire${s}`, ([s]) => A.fire(s, 1).toDataURL(), s);
  await save("sky", () => A.sky([[0, "#04070f"], [.45, "#0d2440"], [.75, "#1f5a66"], [1, "#6fae8c"]], 2, -100, -20, 590, 500).toDataURL());
  await save("sky-red", () => A.sky([[0, "#0a0510"], [.4, "#2b0d22"], [.75, "#7a1f2c"], [1, "#d85a34"]], 1.2, -100, -20, 590, 500).toDataURL());
  await b.close(); console.log("BAKED the fire and the skies");
})();
