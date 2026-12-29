/**
 * What stands between a phone and the app live, for flow-timing.ts: HTTP/2 with compressed answers, as Cloudflare serves
 * them (the plain node build sends its code uncompressed, six files at a time, which no player's phone ever sees).
 *
 *   node scripts/speed/edge.mjs <port> <the app's port> <key.pem> <cert.pem>
 */
import { readFileSync } from "node:fs";
import http from "node:http";
import http2 from "node:http2";
import { brotliCompress, constants, gzip } from "node:zlib";

const [port, inner, key, cert] = process.argv.slice(2);
const agent = new http.Agent({ keepAlive: true, maxSockets: 64 });
/** Compressed files, kept: the edge compresses a hashed file once. */
const kept = new Map();
const squeezable = /javascript|json|css|html|svg|text|xml|wasm/;
const drop = new Set(["connection", "keep-alive", "transfer-encoding", "content-length", "upgrade", "proxy-connection"]);

http2
  .createSecureServer({ key: readFileSync(key), cert: readFileSync(cert), allowHTTP1: true }, (req, res) => {
    const url = req.url;
    const held = req.method === "GET" ? kept.get(url) : undefined;
    if (held) {
      res.writeHead(200, held.headers);
      return res.end(held.body);
    }
    const headers = Object.fromEntries(Object.entries(req.headers).filter(([k]) => !k.startsWith(":") && !drop.has(k)));
    headers.host = req.headers[":authority"] ?? req.headers.host;
    delete headers["accept-encoding"];
    if (req.headers["content-length"]) headers["content-length"] = req.headers["content-length"];
    const up = http.request({ host: "127.0.0.1", port: Number(inner), path: url, method: req.method, headers, agent }, (answer) => {
      const out = Object.fromEntries(Object.entries(answer.headers).filter(([k]) => !drop.has(k)));
      const type = String(answer.headers["content-type"] ?? "");
      if (req.method === "HEAD" || !squeezable.test(type) || answer.headers["content-encoding"]) {
        if (answer.headers["content-length"]) out["content-length"] = answer.headers["content-length"];
        res.writeHead(answer.statusCode, out);
        return answer.pipe(res);
      }
      const parts = [];
      answer.on("data", (d) => parts.push(d));
      answer.on("end", () => {
        const body = Buffer.concat(parts);
        const file = url.startsWith("/assets/") && answer.statusCode === 200;
        const done = (encoding) => (error, small) => {
          const sent = { ...out, ...(error ? {} : { "content-encoding": encoding }) };
          if (file && !error) kept.set(url, { headers: sent, body: small });
          res.writeHead(answer.statusCode, sent);
          res.end(error ? body : small);
        };
        if (file) brotliCompress(body, { params: { [constants.BROTLI_PARAM_QUALITY]: 4 } }, done("br"));
        else gzip(body, { level: 4 }, done("gzip"));
      });
    });
    up.on("error", () => {
      if (!res.headersSent) res.writeHead(502);
      res.end();
    });
    req.pipe(up);
  })
  .listen(Number(port), "127.0.0.1", () => console.log("edge up"));
