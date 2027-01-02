/**
 * Signed picture beside what was built, one sheet a game: `bun scripts/party/compare.ts <out> <signed folder> <game:signed id:tick:phone tick:seat>…`.
 * Top: the signed TV and ours, both with four players. Under it: the TV with sixteen. At the right, the signed phone, then ours at 390×844
 * and 375×667. The signed folder is the mockups branch's own (party-games/tv-round/frames); nothing of it is kept here.
 */
import { mkdirSync, mkdtempSync, existsSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { chromium } from "playwright";
import { startTheatre } from "./theatre/server";

const [out = "", signed = "", ...jobs] = process.argv.slice(2);
mkdirSync(out, { recursive: true });
const { origin, close } = await startTheatre();
const browser = await chromium.launch({ executablePath: "/opt/pw-browsers/chromium", args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
type Theatre = { theatre: { ready: boolean; draw(t: number): void } };
async function shot(view: string, game: string, n: number, tick: number, seat: number, [width, height]: [number, number], path: string): Promise<void> {
  const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: view === "tv" ? 1 : 2 });
  await page.goto(`${origin}/theatre.html?view=${view}&game=${game}&n=${n}&seed=3&seat=${seat}`, { timeout: 90_000 });
  await page.waitForFunction(() => "theatre" in window, null, { timeout: 90_000 });
  await page.evaluate(async (at) => {
    const { theatre } = window as never as Theatre;
    for (let i = 0; i < 400 && !theatre.ready; i++) {
      theatre.draw(Math.max(0, at - 40));
      await new Promise((r) => setTimeout(r, 100));
    }
    for (let k = 40; k >= 0; k -= 4) theatre.draw(Math.max(0, at - k));
  }, tick);
  await page.waitForTimeout(400);
  await page.screenshot({ path });
  await page.close();
}
for (const job of jobs) {
  const [game = "", id = "", tick = "900", at = tick, seat = "0"] = job.split(":");
  const dir = mkdtempSync(join(tmpdir(), "party-compare-"));
  const p = (name: string): string => join(dir, `${name}.png`);
  await Promise.all([
    shot("tv", game, 4, Number(tick), 0, [960, 540], p("tv4")), shot("tv", game, 16, Number(tick), 0, [960, 540], p("tv16")),
    shot("pad", game, 8, Number(at), Number(seat), [390, 844], p("a")), shot("pad", game, 8, Number(at), Number(seat), [375, 667], p("b")),
  ]);
  const was = (name: string): string => join(signed, `${name}.webp`);
  const phone = [was(`phone-${id}-390`), was(`phone-${id}-375`)];
  const pictures = [was(`${id}-4`), p("tv4"), was(`${id}-16`), p("tv16"), phone[0]!, p("a"), existsSync(phone[1]!) ? phone[1]! : phone[0]!, p("b")];
  const size = ["960:540", "960:540", "960:540", "960:540", "-2:540", "-2:540", "-2:540", "-2:540"];
  const filter = `${pictures.map((_, i) => `[${i}]scale=${size[i]}:flags=lanczos,setsar=1,format=rgb24[s${i}]`).join(";")};[s0][s1][s4][s5]hstack=4,pad=iw+40:ih:0:0[r1];[s2][s3][s6][s7]hstack=4,pad=iw+40:ih:0:0[r2];[r1]crop=min(iw\\,2420):ih,pad=2420:ih[q1];[r2]crop=min(iw\\,2420):ih,pad=2420:ih[q2];[q1][q2]vstack`;
  const made = Bun.spawnSync(["ffmpeg", "-loglevel", "error", "-y", ...pictures.flatMap((file) => ["-i", file]), "-filter_complex", filter, "-frames:v", "1", "-quality", "82", join(out, `${game}-signed-and-built.webp`)]);
  if (made.exitCode) throw new Error(made.stderr.toString());
  rmSync(dir, { recursive: true, force: true });
  console.log(game, "done");
}
await browser.close();
await close();
