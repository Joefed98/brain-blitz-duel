/** Round 2's clips, a frame at a time: bun film2.ts <origin> <out dir> <clip ids…>. Every page is a function of t; the games inside are footage already filmed. */
import { spawn } from "node:child_process";
import { mkdirSync } from "node:fs";
import { chromium } from "playwright";
import { fixThemeClock, openThemeScreen } from "../../../../../scripts/theme-screens";
import { BASES } from "./jobs";
const [origin, out, ...ids] = process.argv.slice(2) as [string, string, ...string[]], FPS = 30;
mkdirSync(out, { recursive: true }); fixThemeClock();
interface Clip { page: string; o: Record<string, unknown>; from: number; to: number }
const C: Record<string, Clip> = {};
for (const dir of ["A", "B", "C"]) {
  C[`s${dir}-found`] = { page: "radar", o: { dir, foundAt: 5600 }, from: 0, to: 8600 }; C[`s${dir}-long-wait`] = { page: "radar", o: { dir, foundAt: 31000 }, from: 27000, to: 34000 };
  for (const scene of ["arcade", "puzzle"]) C[`e${dir}-${scene}`] = { page: "round", o: { dir, scene }, from: 0, to: 8000 };
}
for (const v of [1, 2, 3]) { C[`w${"ABC"[v - 1]}-ranked`] = { page: "watch", o: { v, kind: "ranked", ...(v === 2 ? {} : { sw: 5000, to: "priya" }) }, from: 0, to: 8000 }; C[`w${"ABC"[v - 1]}-room`] = { page: "watch", o: { v, kind: "room", ...(v === 2 ? {} : { sw: 4000, to: "kez" }) }, from: 0, to: 8000 }; }
// Round 3: the two combined spectator views, and the feed beside the slot through the same eight seconds.
const w3 = (o: object, sw: number, to: string) => ({ page: "watch3", o: { ...o, sw, to }, from: 0, to: 8000 });
C["wD-ranked"] = w3({ v: "D", kind: "ranked" }, 5000, "priya"); C["wD-room"] = w3({ v: "D", kind: "room" }, 4000, "kez");
C["wE-ranked"] = w3({ v: "E", kind: "ranked", op: 2500 }, 5000, "priya"); C["wE-room"] = w3({ v: "E", kind: "room", op: 1800, sh: 6000 }, 4000, "kez");
for (const game of ["arcade", "puzzle"]) for (const how of ["feed", "slot"]) C[`k${how === "feed" ? "F" : "A"}-${game}`] = { page: "round3", o: { how, game }, from: 0, to: 8000 };
// Round 4: the ticker both ways and A as it was, quiet and busy.
for (const [k, how] of [["S", "step"], ["D", "drift"], ["B", "slot"]] as const) for (const game of ["arcade", "puzzle"]) for (const n of [4, 16]) C[`k${k}-${game}-${n === 4 ? "quiet" : "busy"}`] = { page: "round4", o: { how, game, n }, from: 0, to: 8000 };
const b = await chromium.launch({ executablePath: "/opt/pw-browsers/chromium" }), todo = Object.keys(C).filter((k) => ids.some((i) => k.startsWith(i)));
const run = async () => { for (let id = todo.shift(); id; id = todo.shift()) { const k = C[id]!;
  const { page, context } = await openThemeScreen(b, origin, BASES.bare!(), { name: "f", w: 390, h: 844, scale: 2, reducedMotion: true } as never);
  await page.evaluate(async () => { await import(/* @vite-ignore */ "/docs/design/mockups-dec-2026/competitive/source/mount.tsx" as string); });
  const seek = (t: number) => page.evaluate(async ([p, o]) => { (window as never as { mock: (a: unknown, b: unknown) => void }).mock(p, o); await Promise.all([...document.querySelectorAll<HTMLImageElement>("img.rec")].map((i) => i.decode().catch(() => 0))); }, [k.page, { ...k.o, t, again: 1 }] as const);
  await seek(k.from); await page.waitForTimeout(900);
  const cdp = await context.newCDPSession(page), ff = spawn("ffmpeg", ["-y", "-loglevel", "error", "-f", "image2pipe", "-framerate", String(FPS), "-c:v", "mjpeg", "-i", "-", "-c:v", "libx264", "-preset", "medium", "-crf", "24", "-pix_fmt", "yuv420p", "-movflags", "+faststart", `${out}/${id}.mp4`], { stdio: ["pipe", "inherit", "inherit"] });
  for (let t = k.from; t <= k.to; t += 1000 / FPS) { await seek(t); const { data } = await cdp.send("Page.captureScreenshot", { format: "jpeg", quality: 93, ...(process.env["TOP"] ? { clip: { x: 0, y: 0, width: 390, height: Number(process.env["TOP"]), scale: 2 } } : {}) }); if (!ff.stdin.write(Buffer.from(data, "base64"))) await new Promise((r) => ff.stdin.once("drain", r)); }
  ff.stdin.end(); await new Promise((r) => ff.on("close", r)); await context.close(); console.log("filmed", id);
} };
await Promise.all([run(), run(), run()]); await b.close(); process.exit(0);
