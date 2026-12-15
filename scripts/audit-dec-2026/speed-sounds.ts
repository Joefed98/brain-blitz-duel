/**
 * Speed audit (Dec 2026), report only: the sound files each group and each game asks for, their bytes, and the
 * memory Web Audio holds once they are decoded (duration × channels × 48 kHz × 4 bytes, durations from ffprobe),
 * as scripts/perf-budget.ts measured in November.
 *   bun scripts/audit-dec-2026/speed-sounds.ts
 */
import { execFileSync } from "node:child_process";
import { statSync } from "node:fs";
import { ACTIVE_PUZZLE_TYPES, puzzleInfo } from "../../src/lib/duel/catalogue";
import { SOUND_MANIFEST } from "../../src/lib/fx/manifest";
import { gameSoundSlots, groupSoundSlots, type SoundGroup } from "../../src/lib/sound";

const probe = new Map<string, { bytes: number; decoded: number }>();
function file(url: string) {
  if (probe.has(url)) return probe.get(url)!;
  const path = `public${url.split("?")[0]}`;
  let decoded = 0;
  try {
    const out = execFileSync("ffprobe", ["-v", "error", "-show_entries", "format=duration:stream=channels", "-of", "default=nw=1", path], { encoding: "utf8" });
    const d = Number(/duration=([\d.]+)/.exec(out)?.[1] ?? 0);
    const ch = Number(/channels=(\d+)/.exec(out)?.[1] ?? 1);
    decoded = d * ch * 48000 * 4;
  } catch { /* no ffprobe */ }
  const r = { bytes: statSync(path).size, decoded };
  probe.set(url, r);
  return r;
}
const sum = (urls: string[]) => urls.reduce((a, u) => { const f = file(u); return { files: a.files + 1, bytes: a.bytes + f.bytes, decoded: a.decoded + f.decoded }; }, { files: 0, bytes: 0, decoded: 0 });
const urlsOf = (ids: string[]) => [...new Set(ids.map((id) => (SOUND_MANIFEST as Record<string, { url: string | null }>)[id]!.url!).filter(Boolean))];
const MB = (b: number) => (b / 1048576).toFixed(1);
const groups: Record<string, string[]> = {};
for (const g of ["core", "room", "voice", "arcade", "puzzle"] as SoundGroup[]) {
  groups[g] = urlsOf(groupSoundSlots(g));
  const s = sum(groups[g]!);
  console.log(`group ${g.padEnd(7)} ${s.files} files ${MB(s.bytes)} MB on the wire, ${MB(s.decoded)} MB decoded`);
}
const per: { game: string; files: number; bytes: number; decoded: number; start: { files: number; bytes: number; decoded: number } }[] = [];
for (const t of ACTIVE_PUZZLE_TYPES) {
  const own = urlsOf(gameSoundSlots(t));
  const info = puzzleInfo(t);
  const start = new Set([...groups.core!, ...groups.voice!, ...(info.category === "arcade" || info.arcadeRun ? groups.arcade! : []), ...(info.category !== "arcade" ? groups.puzzle! : []), ...own]);
  per.push({ game: t, ...sum(own), start: sum([...start]) });
}
per.sort((a, b) => b.start.decoded - a.start.decoded);
console.log("game: own files / MB decoded; everything resident when it starts (core+voice+kind+own): files / MB wire / MB decoded");
for (const p of per.slice(0, 15)) console.log(`${p.game.padEnd(13)} ${p.files} / ${MB(p.decoded)}   ${p.start.files} / ${MB(p.start.bytes)} / ${MB(p.start.decoded)}`);
const med = (xs: number[]) => xs.sort((a, b) => a - b)[xs.length >> 1]!;
console.log(`median at start: ${med(per.map((p) => p.start.files))} files, ${MB(med(per.map((p) => p.start.bytes)))} MB wire, ${MB(med(per.map((p) => p.start.decoded)))} MB decoded`);
