/* node pack.cjs <plates dir> [name…]: the sheets (sheets.py) and the painted pieces (paint.js) as the app's webp files,
   public/action/pastlives and public/action/sender. */
const { chromium } = require("playwright"), fs = require("fs"), path = require("path");
const plates = process.argv[2], want = process.argv.slice(3), root = path.join(__dirname, "../../../../../public/action");
// [file, sheet or paint, width, height, quality]
const OUT = [
  ["pastlives/floor", "past_floor", 585, 1170, 0.72], ["pastlives/kit", "past_kit", 480, 340, 0.9], ["pastlives/box", "past_box", 580, 1060, 0.86],
  ["sender/sky", "sky", 585, 1170, 0.78], ["sender/dusk", "dusk", 293, 585, 0.7], ["sender/kit", "sender_kit", 1440, 936, 0.86], ["sender/box", "sender_box", 800, 860, 0.86], ["sender/fire", "fire", 768, 256, 0.8],
];
(async () => {
  const b = await chromium.launch({ executablePath: process.env.CHROMIUM ?? "/opt/pw-browsers/chromium" }), p = await b.newPage();
  await p.addScriptTag({ content: fs.readFileSync(path.join(__dirname, "paint.js"), "utf8") + "\nglobalThis.A=A;" });
  for (const [file, from, w, h, q] of OUT) {
    if (want.length && !want.includes(file)) continue;
    const src = (n) => { const f = path.join(plates, n + ".png"); return fs.existsSync(f) ? "data:image/png;base64," + fs.readFileSync(f).toString("base64") : null; };
    const img = src(from), ground = src("sender_ground");
    const data = await p.evaluate(async ({ from, w, h, q, img, ground }) => {
      const load = (u) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = u; });
      const cv = A.cv(w, h), x = cv.getContext("2d"); x.imageSmoothingQuality = "high";
      if (from === "sky" || from === "dusk") {
        const red = from === "dusk"; x.scale(w / 390, h / 780);
        A.emerald(x, 390, 780, 21, red ? { deep: "#0a0a04", mid: "#26240a", lit: "#4a3a0e", gold: "#94500f", hot: "#f09a30", dust: "#080602" } : { deep: "#010d0a", mid: "#054a34", lit: "#0f8a58", gold: "#cfa51a", hot: "#ffe676", dust: "#010a08" }, red ? 60 : 210);
        // The horizon's light behind the city.
        const g = x.createLinearGradient(0, 470, 0, 760); g.addColorStop(0, red ? "rgba(255,90,20,0)" : "rgba(60,220,120,0)"); g.addColorStop(0.7, red ? "rgba(255,110,30,.30)" : "rgba(170,220,70,.28)"); g.addColorStop(1, red ? "rgba(255,170,60,.65)" : "rgba(255,226,84,.66)");
        A.add(x, () => { x.fillStyle = g; x.fillRect(0, 470, 390, 310); }); x.drawImage(await load(ground), 0, 0, 390, 780);
      } else if (from === "fire") for (const [k, seed] of [5, 8, 12].entries()) x.drawImage(A.fire(seed, 1), k * 256, 0, 256, 256);
      else { if (!img) return null; x.drawImage(await load(img), 0, 0, w, h); }
      // The mockup's own finish: what is bright spills a little light, so a sky or a deck carries it in its picture.
      const spill = { sky: 0.2, dusk: 0.24, past_floor: 0.5 }[from];
      if (spill) {
        const c = A.cv(cv.width / 3, cv.height / 3), y = c.getContext("2d"); y.filter = "brightness(.85) contrast(2.1)"; y.drawImage(cv, 0, 0, c.width, c.height);
        x.save(); x.setTransform(1, 0, 0, 1, 0, 0); x.globalCompositeOperation = "lighter"; x.globalAlpha = spill; x.filter = `blur(${(10 * w) / 780}px)`; x.drawImage(c, 0, 0, cv.width, cv.height); x.restore();
      }
      return cv.toDataURL("image/webp", q);
    }, { from, w, h, q, img, ground });
    if (!data) { console.log("no sheet yet:", from); continue; }
    const to = path.join(root, file + ".webp"); fs.mkdirSync(path.dirname(to), { recursive: true }); fs.writeFileSync(to, Buffer.from(data.split(",")[1], "base64")); console.log(file, (fs.statSync(to).size / 1024).toFixed(0) + " KB");
  }
  await b.close();
})();
