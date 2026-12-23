// WORK=<folder> bun shoot.ts <ringer|puck|swish|flight|curl> <frames|all> [390,375] [dpr=1] [jobs=2]
// Photographs the play area of each frame into $WORK/out. Start scenes/ first (see README.md).
// Extra frames beyond the usual eight: flight "recap", curl "sweep".
import { chromium } from "playwright";
const [game, fr = "all", sz = "390", dp = "1", jb = "2"] = process.argv.slice(2);
const S = process.env.WORK;
if (!S) throw new Error("set WORK");
const ALL = ["start", "mid", "win1", "win2", "win3", "loss1", "loss2", "loss3"];
const frames = fr === "all" ? ALL : fr.split(",");
const jobs = sz
  .split(",")
  .flatMap((s) => frames.map((f) => [f, +s, s === "390" ? 844 : 667] as const));
const br = await chromium.launch({
  executablePath: "/opt/pw-browsers/chromium",
  args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"],
});
let bad = 0;
async function one([f, w, h]: readonly [string, number, number]) {
  const t = Date.now();
  const c = await br.newContext({ viewport: { width: w, height: h - 52 }, deviceScaleFactor: +dp });
  const p = await c.newPage();
  p.on("console", (m) => {
    if (m.type() === "error" || m.type() === "log") console.log(f, w, m.text().slice(0, 900));
  });
  p.on("pageerror", (e) => console.log(f, "ERR", e.message));
  await p.goto(
    `http://127.0.0.1:5300/?game=${game}&frame=${f}&w=${w}&h=${h - 52}&dpr=${dp}${process.env.CAM ? "&cam=" + process.env.CAM : ""}`,
  );
  await p.waitForFunction(() => document.title === "done" || document.title === "fail", null, {
    timeout: 240000,
  });
  if ((await p.title()) === "fail") bad++;
  await p.evaluate(() => {
    const c = (window as unknown as { __ctx?: { render(): void } }).__ctx;
    c?.render();
  });
  await p.screenshot({ path: `${S}/out/${game}-${w}-${f}.png`, timeout: 240000 });
  await c.close();
  console.log(f, w, ((Date.now() - t) / 1000).toFixed(1) + "s");
}
const q = [...jobs];
await Promise.all(
  Array.from({ length: +jb }, async () => {
    for (let j; (j = q.shift());) await one(j);
  }),
);
await br.close();
process.exit(bad ? 1 : 0);
