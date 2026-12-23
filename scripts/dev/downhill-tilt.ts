/**
 * Downhill's tilt test page (dev only, a tool: never a check, a route or part of the app build). Serves
 * scripts/dev/downhill-tilt-page.tsx on this computer's network over HTTPS, so a phone on the same Wi-Fi can open it
 * and try steering the skier by tilt (docs/arcade-standard/downhill.md, "Trying tilt").
 *
 * iPhone gives motion readings only to a secure page, so the server uses a self-signed certificate made here with
 * openssl (kept in node_modules/.downhill-tilt-cert, never committed): the phone shows a warning once; tap "Show
 * details" → "visit this website" to go on. Then tap "Ask for tilt" (or the stage's TILT button) and allow motion.
 *
 *   bun scripts/dev/downhill-tilt.ts [--port=5175] [--http]
 */
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync } from "node:fs";
import { networkInterfaces } from "node:os";
import { startHarnessServer } from "../shots/downhill-harness-server";

const arg = (name: string) => process.argv.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3);
const port = Number(arg("port") ?? 5175);
const plain = process.argv.includes("--http");

let https: { key: string; cert: string } | undefined;
if (!plain) {
  const dir = "node_modules/.downhill-tilt-cert";
  const key = `${dir}/key.pem`;
  const cert = `${dir}/cert.pem`;
  if (!existsSync(key) || !existsSync(cert)) {
    mkdirSync(dir, { recursive: true });
    execFileSync("openssl", ["req", "-x509", "-newkey", "rsa:2048", "-nodes", "-keyout", key, "-out", cert, "-days", "30", "-subj", "/CN=downhill-tilt.local"], { stdio: "ignore" });
  }
  https = { key: readFileSync(key, "utf8"), cert: readFileSync(cert, "utf8") };
}

const { origin } = await startHarnessServer({ name: "downhill-tilt", entry: "scripts/dev/downhill-tilt-page.tsx", host: "0.0.0.0", port, ...(https ? { https } : {}) });
const scheme = https ? "https" : "http";
console.log(`Downhill tilt test page (dev only): ${origin}/downhill-tilt.html`);
for (const list of Object.values(networkInterfaces()))
  for (const a of list ?? []) if (a.family === "IPv4" && !a.internal) console.log(`  on your phone (same Wi-Fi): ${scheme}://${a.address}:${port}/downhill-tilt.html`);
if (!https) console.log("  plain http: iPhone gives no motion readings on it; drop --http for the self-signed https page.");
console.log("Ctrl-C to stop.");
