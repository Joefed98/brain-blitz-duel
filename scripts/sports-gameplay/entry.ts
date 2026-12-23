/**
 * arcade-standard-check's entry for an Arcade · Sports game on its agreed-gameplay stamp (22 Dec 2026): the new stamp's
 * parts, perfect runs (the game's proof on three dealt seeds a level) and idle run, and every assertion the entry
 * before it made about its own stamp (its perfect, played and idle runs, its core's line and its `extra`), still asserted.
 */
import type { StdEntry } from "../arcade-standard/entry";
import { LEVELS, proofRun, type GameplayProof } from "./proof";

/** `seeds`: how many of each level's dealt seeds its perfect runs take (a long run's oracle takes seconds each). */
export function gameplayEntry(p: GameplayProof, before: StdEntry, help: string[] = [], seeds = 3): StdEntry {
  return {
    type: p.type,
    field: p.field,
    rev: p.rev,
    before: before.rev,
    parts: p.spec.parts,
    spec: p.spec,
    liveSpec: true,
    perfect: () =>
      LEVELS.flatMap((level) =>
        p.seeds(level).slice(0, seeds).map((seed) => {
          const r = proofRun(p, level, seed);
          const parts = p.parts(r.state) ?? [];
          return {
            label: `${level} dealt seed ${seed}'s flawless run through the server's grade`,
            score: r.flagged || !r.legal ? -1 : r.score,
            parts: Object.fromEntries(parts.map((x) => [x.key, x.points])),
            partMaxes: Object.fromEntries(parts.map((x) => [x.key, x.max])),
          };
        }),
      ),
    idle: () => LEVELS.map((level) => { const g = p.game(level, p.puzzle(level, p.seeds(level)[0]!)); return { label: `an untouched ${level} run`, score: g.score(g.init(p.seeds(level)[0]!)) }; }),
    help: { terms: help },
    async extra(ok) {
      const old = `${before.type} rev ${before.rev}`;
      const sum = before.parts.reduce((t, x) => t + x.max, 0);
      ok(sum === 200 && (!before.spec || before.spec.rev === before.rev), `${old}: its parts still sum to 200 on its own spec`);
      for (const r of await before.perfect()) {
        ok(r.score === 200, `${old}: perfect run (${r.label}) still scores 200 (got ${r.score})`);
        if (r.parts) for (const x of before.parts) ok(r.parts[x.key] === x.max, `${old}: perfect run (${r.label})'s ${x.key} is its maximum ${x.max} (got ${r.parts[x.key]})`);
      }
      for (const r of (await before.played?.()) ?? []) ok(r.want !== undefined ? r.score === r.want : r.score >= 1, `${old}: ${r.label} scores ${r.want ?? "at least 1"} (got ${r.score})`);
      for (const r of (await before.idle?.()) ?? []) ok(r.score === 0, `${old}: ${r.label} scores 0 (got ${r.score})`);
      if (before.core) {
        const { fullAt, at, parts } = before.core;
        let line = true;
        for (let v = 0; v <= fullAt + 3; v++) if (parts(at(v))?.find((x) => x.key === "core")?.points !== Math.floor((before.parts[0]!.max * Math.min(v, fullAt)) / fullAt)) line = false;
        ok(line, `${old}: the core is still a straight line to ${before.parts[0]!.max} at ${fullAt}`);
      }
      if (before.older) ok(before.older(), `${old}: a state on the revision before the standard has no standard parts`);
      await before.extra?.(ok);
    },
  };
}
