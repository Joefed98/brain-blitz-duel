/**
 * A clip of each party game for a pull request: the TV and one phone side by side, the scripted player's thumbs showing.
 * `bun scripts/party/clips.ts <out> <game[:players:seed:from tick:seat]>…` writes <game>.webp (moving) into <out>.
 * Drawn a picture at a time from a match already played, so it is as smooth as the game and says nothing about a real TV's speed.
 */
import { mkdirSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { chromium } from "playwright";
import { startTheatre } from "./theatre/server";

const FPS = 12;
const SECONDS = 9;
const TV = { width: 768, height: 432 };
const PHONE = { width: 390, height: 844 };
const [out = "", ...jobs] = process.argv.slice(2);
mkdirSync(out, { recursive: true });
const { origin, close } = await startTheatre();
const browser = await chromium.launch({ executablePath: "/opt/pw-browsers/chromium", args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
type Theatre = { theatre: { ready: boolean; draw(t: number): void } };
for (const job of jobs) {
  const [game = "", n = "8", seed = "3", from = "900", seat = "0"] = job.split(":");
  const folder = mkdtempSync(join(tmpdir(), "party-clip-"));
  const [tv, phone] = await Promise.all(
    (["tv", "pad"] as const).map(async (view) => {
      const page = await browser.newPage({ viewport: view === "tv" ? TV : PHONE });
      page.on("pageerror", (e) => console.log(game, view, e.message));
      await page.goto(`${origin}/theatre.html?view=${view}&game=${game}&n=${n}&seed=${seed}&seat=${seat}&thumbs`, { timeout: 90_000 });
      await page.waitForFunction(() => "theatre" in window, null, { timeout: 90_000 });
      await page.evaluate(async (at) => {
        const { theatre } = window as never as Theatre;
        for (let i = 0; i < 400 && !theatre.ready; i++) {
          theatre.draw(at);
          await new Promise((r) => setTimeout(r, 100));
        }
      }, Number(from));
      await page.waitForTimeout(500);
      return page;
    }),
  );
  for (let i = 0; i < FPS * SECONDS; i++) {
    const tick = Number(from) + (i * 60) / FPS;
    const name = `${String(i).padStart(4, "0")}.jpg`;
    await Promise.all([
      tv!.evaluate((t) => [-3, -2, -1, 0].forEach((k) => (window as never as Theatre).theatre.draw(t + k)), tick).then(() => tv!.screenshot({ path: join(folder, `tv-${name}`), type: "jpeg", quality: 92 })),
      phone!.evaluate((t) => (window as never as Theatre).theatre.draw(t), tick).then(() => phone!.waitForTimeout(135)).then(() => phone!.screenshot({ path: join(folder, `pad-${name}`), type: "jpeg", quality: 92 })),
    ]);
  }
  await Promise.all([tv!.close(), phone!.close()]);
  const made = Bun.spawnSync(["ffmpeg", "-loglevel", "error", "-y", "-framerate", String(FPS), "-i", join(folder, "tv-%04d.jpg"), "-framerate", String(FPS), "-i", join(folder, "pad-%04d.jpg"), "-filter_complex", `[1]scale=-2:${TV.height}:flags=lanczos[p];[0][p]hstack`, "-c:v", "libwebp_anim", "-quality", "62", "-compression_level", "5", "-loop", "0", join(out, `${game}.webp`)]);
  if (made.exitCode) throw new Error(made.stderr.toString());
  rmSync(folder, { recursive: true, force: true });
  console.log(game, "done");
}
await browser.close();
await close();
