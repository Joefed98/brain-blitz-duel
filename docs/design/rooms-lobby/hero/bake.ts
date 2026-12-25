/* eslint-disable */
// @ts-nocheck: a drawing tool, not app code. See ../README.md.
import { createServer } from "vite"; import { chromium } from "playwright"; import { writeFileSync, readFileSync } from "node:fs";
const [out, pose="ease", turn="0", size="1.08"] = process.argv.slice(2);
const css = readFileSync("src/design/tokens.css","utf8");
const wheel=[2,16,19,22,23,1,26,4,0,3,29,6,18,5,27,7].map(i=>css.match(new RegExp(`--jz-player-${i}: *(#[0-9A-Fa-f]{6})`))![1]);
const sv = await createServer({ configFile:false, root: process.cwd(), publicDir:"public", cacheDir:"node_modules/.vite-rooms-hero", server:{port:0}, logLevel:"error", optimizeDeps:{include:["three","three/examples/jsm/environments/RoomEnvironment.js","three/examples/jsm/loaders/GLTFLoader.js","three/examples/jsm/utils/BufferGeometryUtils.js"]}, build:{target:"esnext"} });
await sv.listen(); const port=(sv.httpServer!.address() as any).port;
const b = await chromium.launch({ executablePath:"/opt/pw-browsers/chromium", args:["--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader","--ignore-gpu-blocklist"] });
const p = await b.newPage(); p.on("console",m=>console.log(m.text().slice(0,300))); p.on("pageerror",e=>console.log("ERR",e.message));
await p.addInitScript(w=>{(window as any).__wheel=w},wheel);
for (const spec of pose.split(",")) { const [ps,tn=turn]=spec.split(":");
 await p.goto(`http://localhost:${port}/docs/design/rooms-lobby/hero/index.html?pose=${ps}&turn=${tn}&size=${size}`); await p.waitForFunction("window.__png",{timeout:100000});
 const d = await p.evaluate("window.__png") as string; writeFileSync(`${out}-${ps}.png`, Buffer.from(d.split(",")[1]!,"base64")); await p.evaluate("delete window.__png"); }
await b.close(); await sv.close(); process.exit(0);
