/* eslint-disable */
// @ts-nocheck: a drawing tool, not app code. See ../README.md.
import { createServer } from "vite"; import { chromium } from "playwright"; import { writeFileSync } from "node:fs";
const out = process.argv[2] ?? ".";
const sv = await createServer({ configFile: false, root: process.cwd(), publicDir: "public", cacheDir: "node_modules/.vite-tv-captain", resolve: { alias: { "@": process.cwd() + "/src" } }, server: { port: 0 }, logLevel: "error", optimizeDeps: { include: ["three", "three/examples/jsm/environments/RoomEnvironment.js", "three/examples/jsm/loaders/GLTFLoader.js", "three/examples/jsm/utils/BufferGeometryUtils.js"] }, build: { target: "esnext" } });
await sv.listen(); const port = sv.httpServer!.address().port;
const b = await chromium.launch({ executablePath: "/opt/pw-browsers/chromium", args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
const p = await b.newPage(); p.on("pageerror", (e) => console.log("ERR", e.message));
for (const [pose, yaw] of [["back", Math.PI - 0.15], ["welcome", 0.3], ["listen", 0.45]]) {
  await p.goto(`http://localhost:${port}/docs/design/rooms-tv/captain/index.html?pose=${pose}&yaw=${yaw}`); await p.waitForFunction("window.__png", null, { timeout: 100000 });
  writeFileSync(`${out}/${pose}.png`, Buffer.from((await p.evaluate("window.__png")).split(",")[1]!, "base64"));
}
await b.close(); await sv.close(); process.exit(0);
