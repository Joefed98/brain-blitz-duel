/**
 * Whole journeys, as a player meets them (docs/fault-hunt-jan2/README.md):
 *   FH_STAGE=<stage file> bun scripts/fault-hunt/journeys.ts <journey…> --out=<folder> [--pace=slow|plain|full]
 * Needs the stage (scripts/room-playthrough/stage.ts --build) and its front door (front.ts). One folder a journey:
 * log.jsonl (everything), faults.json (what looked wrong), and the pictures.
 */
import { join } from "node:path";
import { Hunt, type Pace } from "./kit";

const args = process.argv.slice(2);
const opt = (n: string, d: string) => args.find((a) => a.startsWith(`--${n}=`))?.slice(n.length + 3) ?? d;
const OUT = opt("out", ".shots/fault-hunt");
const pace = opt("pace", "plain") as Pace;
const names = args.filter((a) => !a.startsWith("--"));
for (const name of names) {
  const [file, part] = name.split(":") as [string, string?];
  const mod = (await import(`./${file}`)) as Record<string, (h: Hunt, pace: Pace) => Promise<void>>;
  for (const key of part ? [part] : Object.keys(mod)) {
    const h = new Hunt(`${file}:${key}`, join(OUT, `${file}-${key}`));
    await h.open();
    const stop = setTimeout(() => { h.fault("runner", "journey did not end", key); void h.close().then(() => process.exit(2)); }, Number(opt("limit", "300")) * 1000);
    await mod[key]!(h, pace).catch((e) => h.fault("runner", "journey broke", String((e as Error).stack ?? e).split("\n").slice(0, 4).join(" | ").slice(0, 500)));
    clearTimeout(stop);
    const faults = await h.close();
    console.log(`== ${h.name}: ${faults.length} to look at, ${h.at()} s`);
  }
}
process.exit(0);
