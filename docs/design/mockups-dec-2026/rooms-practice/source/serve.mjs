// node serve.mjs <public folder> <asset folder> [port]: serves the app's own public files, then the mockups' assets under /m/, then this folder under /src/
import http from "http"; import fs from "fs"; import path from "path";
const [pub, assets, port = 8770] = process.argv.slice(2); const here = path.dirname(new URL(import.meta.url).pathname);
const T = { ".js": "text/javascript", ".mjs": "text/javascript", ".css": "text/css", ".html": "text/html", ".webp": "image/webp", ".png": "image/png", ".jpg": "image/jpeg", ".svg": "image/svg+xml", ".woff2": "font/woff2" };
http.createServer((q, r) => { const u = decodeURIComponent(q.url.split("?")[0]);
  const f = u.startsWith("/m/") ? path.join(assets, u.slice(3)) : u.startsWith("/shots/") ? path.join(process.env.SHOTS || assets, u.slice(7)) : u.startsWith("/src/") ? path.join(here, u.slice(5)) : path.join(pub, u);
  if (fs.existsSync(f) && fs.statSync(f).isFile()) { r.setHeader("content-type", T[path.extname(f)] || "application/octet-stream"); return r.end(fs.readFileSync(f)); }
  if (u !== "/favicon.ico") console.log("404", u); r.statusCode = 404; r.end(); }).listen(+port);
