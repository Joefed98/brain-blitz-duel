/** Mockup tool only: `bun shoot.ts <out> <id> [idea…] [--stills]` draws each idea's strip frames (2x) and its clip. */
import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { launch, open } from "./stage";
const args = process.argv.slice(2), stills = args.includes("--stills");
const [out, id, ...only] = args.filter((a) => !a.startsWith("--")) as [string, string, ...string[]];
const FPS = 20;
mkdirSync(`${out}/${id}`, { recursive: true });
const b = await launch();
const probe = await open(b, id, { scene: id, audit: false });
const ideas = (await probe.page.evaluate(() => Object.fromEntries(Object.entries((window as any).__scene).map(([k, v]: any) => [k, { from: v.from, secs: v.secs, at: v.at, threeD: v.threeD, msLeft: v.msLeft }])))) as Record<string, { from: number; secs: number; at: number[]; threeD?: boolean; msLeft?: number }>;
await probe.close();
for (const [key, idea] of Object.entries(ideas)) {
  if (only.length && !only.includes(key)) continue;
  const t0 = Date.now(), errs = new Set<string>();
  for (const mode of stills ? ["still"] : ["still", "clip"]) {
    const g = await open(b, id, { scene: id, audit: true, dpr: mode === "still" ? 2 : 1, threeD: idea.threeD, msLeft: idea.msLeft });
    for (let at = 0; at < idea.from * 1000; at += 250) await g.run(Math.min(250, idea.from * 1000 - at));
    await g.page.evaluate((k) => { (window as any).__idea = k; (window as any).__t = 0; }, key);
    const shot = async (t: number, path: string, type: "png" | "jpeg") => { await g.page.evaluate((v) => { (window as any).__t = v; }, t); await g.run(34); await g.page.screenshot(type === "png" ? { path } : { path, type, quality: 92 }); };
    if (mode === "still") {
      const n = Math.max(1, Math.round(idea.at.at(-1)! * 30)); let next = 0;
      // Stepped scenes need every frame, so the clock walks the whole scene.
      for (let f = 0; f <= n && next < idea.at.length; f++) { const t = f / 30; if (t + 1 / 60 >= idea.at[next]!) { await shot(idea.at[next]!, `${out}/${id}/${key}-${next + 1}.png`, "png"); next++; } else if (await g.page.evaluate(([k, near]) => { const s = (window as any).__scene[k as string]; return s.live || (s.walk && near); }, [key, idea.at[next]! - t < 0.5] as const)) { await g.page.evaluate((v) => { (window as any).__t = v; }, t); await g.run(34); } }
    } else {
      const dir = `${out}/${id}/${key}-f`; rmSync(dir, { recursive: true, force: true }); mkdirSync(dir, { recursive: true });
      const n = Math.round(idea.secs * FPS);
      for (let f = 0; f < n; f++) await shot(f / FPS, `${dir}/${String(f).padStart(4, "0")}.jpg`, "jpeg");
      execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-framerate", String(FPS), "-i", `${dir}/%04d.jpg`, "-c:v", "libx264", "-crf", "24", "-preset", "slow", "-pix_fmt", "yuv420p", "-movflags", "+faststart", `${out}/${id}/${key}.mp4`]);
      rmSync(dir, { recursive: true, force: true });
    }
    g.errors.filter((e) => !e.includes("404")).forEach((e) => errs.add(e));
    await g.close();
  }
  console.log(id, key, `${((Date.now() - t0) / 1000).toFixed(0)}s`, [...errs].slice(0, 4).join(" | "));
}
writeFileSync(`${out}/${id}/at.json`, JSON.stringify(Object.fromEntries(Object.entries(ideas).map(([k, v]) => [k, v.at]))));
await b.close();
