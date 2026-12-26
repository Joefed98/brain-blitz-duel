/*
 * What a check of a shared shard starts in place of `npx vite dev …` (24 Dec 2026; share.ts has the why). It asks the
 * shard's share.ts for the shared app server and passes every connection on the check's port to it, byte for byte (the
 * page's own host and port are untouched, so the app sees the address the check used). Refused, or no answer: it becomes
 * the server the check would have had without sharing (the guard on a small machine, plain vite elsewhere).
 *
 *   node share-forward.cjs <path of node_modules/.bin/vite> dev --port 5195 --host 127.0.0.1 --strictPort
 */
"use strict";

const net = require("node:net");
const path = require("node:path");
const { spawn } = require("node:child_process");

const [vite, ...args] = process.argv.slice(2);
// This process starts without the check's NODE_OPTIONS (the dev-server capture is for vite); they come back here.
const nodeOptions = process.env.JOULZ_GUARD_NODE_OPTIONS || "";

function own() {
  const guard = process.env.JOULZ_GUARD !== "off";
  const child = guard
    ? spawn(process.execPath, [path.join(__dirname, "vite-guard.cjs"), vite, ...args], { stdio: "inherit" })
    : spawn(process.execPath, [vite, ...args], { stdio: "inherit", env: { ...process.env, NODE_OPTIONS: nodeOptions } });
  child.on("exit", (code) => process.exit(code ?? 1));
  for (const signal of ["SIGTERM", "SIGINT", "SIGHUP"]) process.on(signal, () => child.kill(signal));
}

async function main() {
  let port = null;
  try {
    const answer = await fetch(`${process.env.JOULZ_SHARE}/app`, {
      method: "POST",
      body: JSON.stringify({ pid: process.pid, cwd: process.cwd(), vite, args, env: { ...process.env, NODE_OPTIONS: nodeOptions } }),
    });
    port = (await answer.json()).port;
  } catch {
    /* no share.ts: the check's own server */
  }
  if (!port) return own();
  const at = args.indexOf("--port");
  const server = net.createServer({ allowHalfOpen: true }, (client) => {
    const upstream = net.connect({ port, host: "127.0.0.1", allowHalfOpen: true });
    client.pipe(upstream);
    upstream.pipe(client);
    const drop = () => {
      client.destroy();
      upstream.destroy();
    };
    client.on("error", drop);
    upstream.on("error", drop);
    client.on("close", () => upstream.destroy());
    upstream.on("close", () => client.destroy());
  });
  server.on("error", (e) => {
    console.error(`share-forward: ${e.message}`); // --strictPort: the port is taken, as vite would say
    process.exit(1);
  });
  server.listen(Number(args[at + 1]), "127.0.0.1");
  for (const signal of ["SIGTERM", "SIGINT", "SIGHUP"]) process.on(signal, () => process.exit(0));
}
main();
