// WORK=<folder> bun clear.ts : the smallest gap in css px between Flightpath's bow, arrow or quiver and the target with
// its stand, for every play frame at both sizes. Start scenes/ first. Exits 1 if anything touches.
import { chromium } from "playwright";
type Obj = { visible: boolean; userData: Record<string, unknown>; children: Obj[] };
type Page = {
  __ctx: {
    scene: Obj & {
      fog: { color: { constructor: new (c: string) => unknown } };
      background: unknown;
    };
    faders: unknown[];
    render(): void;
  };
};
const FR = ["start", "near", "middle", "far"];
const br = await chromium.launch({
  executablePath: "/opt/pw-browsers/chromium",
  args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"],
});
let bad = 0;
async function one(w: number, h: number, f: string) {
  const p = await br.newPage({ viewport: { width: w, height: h } });
  await p.goto(`http://127.0.0.1:5300/?game=flight&frame=${f}&w=${w}&h=${h}&dpr=1`);
  await p.waitForFunction(() => document.title === "done", null, { timeout: 120000 });
  await p.evaluate(() => {
    (window as unknown as Page).__ctx.faders.length = 0; // no soft background: it would redraw what is hidden here
  });
  const shot = async (part: string) => {
    await p.evaluate((part) => {
      const c = (window as unknown as Page).__ctx;
      const C = c.scene.fog.color.constructor;
      c.scene.background = new C("#ff00ff");
      for (const o of c.scene.children) o.visible = part !== "" && o.userData["part"] === part;
      const walk = (o: Obj): boolean => {
        const kids = o.children.map(walk).some(Boolean);
        const own = o.userData["part"] === part;
        if (kids) o.visible = true;
        return own || kids;
      };
      walk(c.scene);
      c.render();
    }, part);
    return (await p.screenshot()).toString("base64");
  };
  const none = await shot(""),
    masks: Record<string, string> = {};
  for (const k of ["target", "bow", "quiver"]) masks[k] = await shot(k);
  const gaps = await p.evaluate(
    async ([none, masks]) => {
      const px = async (b: string) => {
        const i = await createImageBitmap(await (await fetch("data:image/png;base64," + b)).blob());
        const c = new OffscreenCanvas(i.width, i.height).getContext("2d")!;
        c.drawImage(i, 0, 0);
        return c.getImageData(0, 0, i.width, i.height);
      };
      const z = await px(none);
      const pts = async (b: string) => {
        const a = await px(b);
        const o: [number, number][] = [];
        for (let i = 0; i < a.data.length; i += 4)
          if (
            Math.abs(a.data[i]! - z.data[i]!) +
              Math.abs(a.data[i + 1]! - z.data[i + 1]!) +
              Math.abs(a.data[i + 2]! - z.data[i + 2]!) >
            24
          )
            o.push([(i / 4) % a.width, Math.floor(i / 4 / a.width)]);
        return o;
      };
      const t = await pts(masks["target"]!);
      const out: Record<string, number> = { targetPx: t.length };
      for (const k of ["bow", "quiver"]) {
        const q = await pts(masks[k]!);
        out[k + "Px"] = q.length;
        const set = new Set(q.map(([x, y]) => y * 1000 + x));
        const edge = (s: Set<number>, l: [number, number][]) =>
          l.filter(([x, y]) => [1, -1, 1000, -1000].some((d) => !s.has(y * 1000 + x + d)));
        const e1 = edge(set, q),
          e2 = edge(new Set(t.map(([x, y]) => y * 1000 + x)), t);
        let m = t.some(([x, y]) => set.has(y * 1000 + x)) ? 0 : 1e9;
        if (m)
          for (const [x, y] of e1)
            for (const [u, v] of e2) m = Math.min(m, Math.hypot(x - u, y - v));
        out[k] = Math.round(m * 10) / 10;
      }
      const xs = t.map((q) => q[0]);
      out["left"] = Math.min(...xs);
      out["right"] = Math.max(...xs);
      return out;
    },
    [none, masks] as const,
  );
  if (!(gaps["bow"]! >= 1 && gaps["quiver"]! >= 1)) bad = 1;
  console.log(`${w} ${f}`, JSON.stringify(gaps));
  await p.close();
}
for (const [w, h] of [
  [390, 792],
  [375, 615],
] as const)
  await Promise.all(FR.map((f) => one(w, h, f)));
await br.close();
process.exit(bad);
