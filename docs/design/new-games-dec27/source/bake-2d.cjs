/* CHROMIUM=/path/to/chromium node bake-2d.cjs <out folder>: the fireballs as PNGs (Chromium's own canvas). */
const { chromium } = require("playwright"), fs = require("fs"), path = require("path"), out = process.argv[2];
(async () => {
  const b = await chromium.launch(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {}), p = await b.newPage(); await p.addScriptTag({ path: path.join(__dirname, "art2d.js") });
  const save = async (n, f, ...a) => fs.writeFileSync(`${out}/${n}.png`, Buffer.from((await p.evaluate(f, a)).split(",")[1], "base64"));
  for (const s of [2, 5, 7, 9]) await save(`fire${s}`, ([s]) => A.fire(s, 1).toDataURL(), s);
  await b.close(); console.log("BAKED the fire");
})();
