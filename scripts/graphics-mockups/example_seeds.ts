/** The intro-example deal of each game (what the screenshot tool opens): its seed, stamp and level, for the mock-up states. */
import { exampleFor } from "../shots/examples";
for (const g of process.argv.slice(2)) {
  const p = exampleFor(g as never) as Record<string, unknown>;
  const keys = Object.keys(p).filter((k) => /seed|Rev|level|rev|set/i.test(k));
  console.log(g, JSON.stringify(Object.fromEntries(keys.map((k) => [k, p[k]]))));
}
