/** Mockup tool only: the deal each game is drawn on (its Normal intro deal) and the recorded 200 run played on it. */
import { mkdirSync, writeFileSync } from "node:fs";
import { exampleFor } from "../../../../../../scripts/shots/examples";
import { puzzleDef } from "../../../../../../src/lib/duel/registry";
const out = process.argv[2]!;
mkdirSync(out, { recursive: true });
for (const id of process.argv.slice(3)) {
  const t0 = Date.now();
  try {
    const full = exampleFor(id as never) as any;
    const def = puzzleDef(id as never) as any;
    const puzzle = def.toPublic ? def.toPublic(full) : full;
    let audit: any = null, note = "";
    try {
      const r = (await import(`../../../../../../scripts/shots/round-ends/${id}.ts`)).default;
      note = `win:${Object.keys(r.win ?? {})}`;
      audit = r.win?.audit?.(full) ?? null;
    } catch (e) { note = String(e).slice(0, 120); }
    writeFileSync(`${out}/${id}.json`, JSON.stringify({ puzzle, full, audit }));
    console.log(id, Object.keys(full).join(","), "events", audit?.events?.length ?? "-", note, `${Date.now() - t0}ms`);
  } catch (e) { console.log(id, "FAILED", String(e).slice(0, 200)); }
}
process.exit(0);
