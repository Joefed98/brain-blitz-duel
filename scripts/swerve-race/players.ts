/**
 * The three strengths Swerve's race is tuned with (swerveRev 6), and the table they make:
 *   bun scripts/swerve-race/players.ts [deals=20] [levels=easy,normal,hard,expert]
 *   bun scripts/swerve-race/players.ts 10 normal master,master-burn,master-tricks,master-boost    what each skill is worth
 * The players fly through the real controls (pilot.ts). They differ in how far ahead they look, how long they commit before they
 * look again, how much their thumbs slip, how often they lapse, and which of the skills they use.
 */
import { spawn } from "node:child_process";
import { SVR_LEVEL_NAMES, svrCourse, type SvrLevel } from "../../src/lib/arcade/swerveRaceCourse";
import { ALL, fly, type Player } from "./pilot";

export const PLAYERS: Record<"master" | "good" | "beginner", Player> = {
  master: {
    width: 22,
    ahead: 108,
    commit: 12,
    slip: 0.03,
    lapse: 0.006,
    late: 1,
    k: ALL,
    fine: true,
    care: 420,
  },
  good: { width: 11, ahead: 96, commit: 12, slip: 0.05, lapse: 0.02, late: 2, k: ALL, care: 480 },
  beginner: {
    width: 3,
    ahead: 48,
    commit: 36,
    slip: 0.24,
    lapse: 0.14,
    late: 8,
    k: { ...ALL, flip: false },
    care: 900,
  },
};
export interface Row {
  level: SvrLevel;
  who: string;
  deal: number;
  done: number;
  share: number;
  crashes: number;
  burns: number;
  rolls: number;
  flips: number;
  boosts: number;
  passes: number;
}
/** A player by name, and with skills taken away: "master-burn", "master-tricks" (no rolls or flips), "master-boost". */
export function playerOf(name: string): Player {
  const [who, ...less] = name.split("-") as [keyof typeof PLAYERS, ...string[]],
    k = { ...PLAYERS[who].k };
  for (const q of less) {
    if (q === "tricks") k.roll = k.flip = false;
    else if (q in k) k[q as keyof typeof k] = false;
    else throw new Error(`no skill called ${q}`);
  }
  return { ...PLAYERS[who], k };
}
/** The seed of a tuning deal: a list of its own, never the dealt one. */
export const tuningSeed = (i: number): number => 100003 + i * 7919;

if (import.meta.main) {
  const worker = process.argv.indexOf("--worker");
  if (worker > 0) {
    for (const job of process.argv[worker + 1]!.split(",")) {
      const [level, who, deal] = job.split(":") as [SvrLevel, string, string],
        seed = tuningSeed(Number(deal)),
        s = fly(seed, level, playerOf(who), Number(deal) + 1).state;
      console.log(
        JSON.stringify({
          level,
          who,
          deal: Number(deal),
          done: s.done / 60,
          share: s.far / svrCourse(seed, level).len,
          crashes: s.crashes,
          burns: s.burns,
          rolls: s.rolls,
          flips: s.flips,
          boosts: s.boosts,
          passes: s.passes,
        } satisfies Row),
      );
    }
  } else {
    const deals = Number(process.argv[2] ?? 20),
      levels = (process.argv[3]?.split(",") as SvrLevel[]) ?? SVR_LEVEL_NAMES,
      whos = process.argv[4]?.split(",") ?? ["master", "good", "beginner"];
    const jobs = levels.flatMap((l) =>
        whos.flatMap((w) => Array.from({ length: deals }, (_, i) => `${l}:${w}:${i}`)),
      ),
      n = 4,
      rows: Row[] = [];
    await Promise.all(
      Array.from(
        { length: n },
        (_, i) =>
          new Promise<void>((ok, no) => {
            const mine = jobs.filter((_, j) => j % n === i);
            if (!mine.length) return ok();
            const p = spawn(process.execPath, [import.meta.path, "--worker", mine.join(",")], {
              stdio: ["ignore", "pipe", "inherit"],
            });
            let text = "";
            p.stdout.on("data", (d) => (text += d));
            p.on("exit", (c) => {
              if (c) return no(new Error(`a player stopped (${c})`));
              for (const line of text.trim().split("\n")) rows.push(JSON.parse(line));
              ok();
            });
          }),
      ),
    );
    const mean = (l: number[]): number => l.reduce((a, b) => a + b, 0) / Math.max(1, l.length);
    console.log(
      "level   player        finished  time, mean (quickest to slowest)  to spare  way flown  whole course at that pace  crashes burns rolls flips boosts passes",
    );
    for (const l of levels)
      for (const w of whos) {
        const r = rows.filter((q) => q.level === l && q.who === w),
          f = r
            .filter((q) => q.done)
            .map((q) => q.done)
            .sort((a, b) => a - b),
          c = (k: "crashes" | "burns" | "rolls" | "flips" | "boosts" | "passes") =>
            mean(r.map((q) => q[k]))
              .toFixed(1)
              .padStart(5);
        console.log(
          `${l.padEnd(7)} ${w.padEnd(13)} ${`${f.length}/${r.length}`.padEnd(8)}  ${f.length ? `${mean(f).toFixed(1)} s (${f[0]!.toFixed(1)} to ${f.at(-1)!.toFixed(1)})`.padEnd(33) : "".padEnd(33)} ${f.length ? `${(90 - mean(f)).toFixed(1)} s`.padEnd(8) : "        "}  ${(mean(r.map((q) => q.share)) * 100).toFixed(0).padStart(4)}%     ${mean(
            r.map((q) => q.done || 90 / q.share),
          )
            .toFixed(1)
            .padStart(
              8,
            )} s                ${c("crashes")} ${c("burns")} ${c("rolls")} ${c("flips")}  ${c("boosts")}  ${c("passes")}`,
        );
      }
  }
}
