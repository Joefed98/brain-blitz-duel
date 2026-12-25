// The turrets side on, from the game's own models (the dev server running): bun turret.ts <repo> <dev server's address> <out folder>
const [root, origin, out] = process.argv.slice(2) as string[];
const { chromium } = await import(`${root}/node_modules/playwright`);
const b = await chromium.launch({ executablePath: "/opt/pw-browsers/chromium", args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
const p = await b.newPage({ viewport: { width: 800, height: 600 } });
p.on("pageerror", (e: Error) => console.log("ERR", e.message));
await p.goto(`${origin}/privacy`, { waitUntil: "domcontentloaded" });
const got = await p.evaluate(async () => {
  const src = await (await fetch("/src/lib/three/games/bastionValley3d.ts")).text();
  const url = src.match(/from "([^"]*deps\/three\.js[^"]*)"/)![1]!;
  const T = await import(/* @vite-ignore */ url), V = await import(/* @vite-ignore */ "/src/lib/three/games/bastionValley3d.ts" as string), L = await import(/* @vite-ignore */ "/src/lib/three/loader.ts" as string), D = await import(/* @vite-ignore */ "/src/lib/three/games/bastionValley3d.data.ts" as string);
  const props = await L.loadProps(D.BASTIONVALLEY_3D_URL);
  const r = new T.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true });
  r.setSize(720, 360); r.setClearColor(0, 0);
  const res: string[] = [];
  for (const kind of [0, 1, 2]) {
    const s = new T.Scene(), part = new V.Part(props, kind, "turret", "live", false);
    const body = part.group.children[0];
    const turn = new T.Matrix4().makeRotationX(0.3).multiply(new T.Matrix4().makeRotationY(1.22));
    for (const m of body.children) m.matrix.copy(turn);
    s.add(part.group); body.children.forEach((m: any, i: number) => (m.visible = i % 2 === 1));
    const l = new T.DirectionalLight("#ffeed8", 1.15); l.position.set(-10, 16, 14); s.add(l, l.target, new T.HemisphereLight("#d5dade", "#6e5c48", 0.62));
    body.updateMatrixWorld(true);
    const box = new T.Box3().setFromObject(body.children[1], true), c = box.getCenter(new T.Vector3()), z = box.getSize(new T.Vector3()), h = Math.max(z.y, z.x / 2) * 0.54;
    const cam = new T.OrthographicCamera(c.x - 2 * h, c.x + 2 * h, c.y + h, c.y - h, -100, 100);
    r.render(s, cam);
    res.push(r.domElement.toDataURL("image/png"));
  }
  return res;
});
for (const [i, u] of got.entries()) await Bun.write(`${out}/turret${i}.png`, Buffer.from(u.split(",")[1]!, "base64"));
await b.close(); console.log("ok");
