/**
 * Would a shopping list learned by heart do well at Outpost (outpostRev 3)? Hundreds of fixed lists (the same purchases in
 * the same order on the most-watched ground, one habit with the bridge, always Go) are tried on a few deals; the best
 * three then play deals they never saw, beside the master, by kind of valley. A tool, not a check.
 *
 *   bun scripts/outpost-valleys-learned.ts [level=normal] [lists=300] [fresh deals=60]
 */
import { VALLEY_NETS } from "../src/lib/arcade/outpostValleys.data";
import type { VyLevel } from "../src/lib/arcade/outpostValleys";
import { HANDS, randOf, runJobs, type Job, type ListItem, type Played, type Style } from "./outpost-valleys-player";

const [level = "normal", many = "300", fresh = "60"] = process.argv.slice(2) as [VyLevel, string, string];
const r = randOf(77);
const list = (): ListItem[] =>
  Array.from({ length: 16 }, (_, i): ListItem => {
    if (i < 2 || r() < 0.5) {
      const s = [0, 1, 2, 3, 4, 5, 6, 7].map((k) => [r(), k] as const).sort((a, b) => a[0] - b[0]).map((q) => q[1]);
      return { k: s[0]!, or: s.slice(1) };
    }
    return { up: r() < 0.5 ? 0 : 1, n: Math.floor(r() * 4) };
  });
const mean = (l: readonly number[]) => l.reduce((a, b) => a + b, 0) / Math.max(1, l.length);
const styles: Style[] = Array.from({ length: Number(many) }, () => ({ order: list(), habit: HANDS[Math.floor(r() * HANDS.length)]! }));
const on = async (pick: readonly number[], from: number, n: number): Promise<Played[][]> => {
  const rows = await runJobs(pick.flatMap((i) => Array.from({ length: n }, (_, d): Job => [from + d, level, "learned", styles[i]!])));
  return pick.map((_, i) => rows.slice(i * n, i * n + n));
};
const first = await on(styles.map((_, i) => i), 20001, 14);
const best = first.map((rows, i) => [mean(rows.map((q) => q.total)), i] as const).sort((a, b) => b[0] - a[0]).slice(0, 3).map((q) => q[1]);
const [lists, master] = await Promise.all([on(best, 30001, Number(fresh)), runJobs(Array.from({ length: Number(fresh) }, (_, d): Job => [30001 + d, level, "master"]))]);
const row = (rows: readonly Played[]) => ({
  mean: Math.round(mean(rows.map((q) => q.total))), "185 or more": `${rows.filter((q) => q.total >= 185).length} of ${rows.length}`,
  ...Object.fromEntries(VALLEY_NETS.map((v, i) => [v.name, `${Math.round(mean(rows.filter((q) => q.valley === i).map((q) => q.total)))} (${rows.filter((q) => q.valley === i && q.total >= 185).length}/${rows.filter((q) => q.valley === i).length})`])),
});
console.log(`${level}: the best three of ${many} fixed lists, on ${fresh} deals they never saw (in brackets: rounds at 185 or more)`);
console.table({ "list 1": row(lists[0]!), "list 2": row(lists[1]!), "list 3": row(lists[2]!), master: row(master) });
console.log(`habits with the bridge: ${best.map((i) => `${styles[i]!.habit!.how} ${styles[i]!.habit!.share}`).join(", ")}`);
