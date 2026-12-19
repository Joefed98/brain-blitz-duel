/**
 * arcade-standard-check's entry for `swerve` (Swerve). Born on the standard with the comeback, swerveRev 2 (18 Dec 2026;
 * docs/arcade-standard/swerve.md): perfect runs are the oracle's (it flies the field's line, shoots each big rock and
 * fires the Lance at each column) on dealt seeds at every level, through the server's replay of a phone-encoded log;
 * Shards on a straight line, full at 60, up to 100; Near misses 2 each up to 40; Lance breaks 3 each up to 30;
 * Untouched 10 a shield kept on leaving the field, up to 30. Unstamped rounds (the lanes game) were never on the
 * standard: they keep their coin score exactly (`older`).
 */
import { ARCADE_STANDARD } from "../../src/lib/arcade/standard";
import {
  SWERVE_REV_FIELD, SV_LEVEL_NAMES, SV_SHARDS_FULL, SV_SHARDS_MAX, SV_SHIELDS, svInit, svStdParts, swerveGame2, type SvState,
} from "../../src/lib/arcade/swerve2";
import { swerveGame } from "../../src/lib/arcade/swerve";
import { replaySwerve2Run } from "../../src/lib/duel/swerve2";
import { SWERVE_V2_DEAL } from "../../src/lib/duel/swerveDealV2.server";
import { SWERVE_V3_DEAL } from "../../src/lib/duel/swerveDealV3.server";
import { swerve2EncodeAsPhone } from "../swerve2-deal";
import { swerve2OracleRun } from "../swerve2-oracle";
import type { StdEntry } from "./entry";

const spec = ARCADE_STANDARD.swerve!.spec!;
const rec = (s: SvState) => Object.fromEntries(svStdParts(s).map((p) => [p.key, p.points]));
const maxes = (s: SvState) => Object.fromEntries(svStdParts(s).map((p) => [p.key, p.max]));
/** A final state built by hand: out of the field (ended 1) unless `ended` is given. */
const final = (over: Partial<SvState>): SvState => ({ ...svInit(7), acted: 1, ended: 1, shards: 0, near: 0, lanceBreaks: 0, shields: SV_SHIELDS, ...over });

export const entry: StdEntry = {
  type: "swerve",
  field: "swerveRev",
  rev: 3,
  parts: spec.parts,
  spec,
  liveSpec: true,
  perfect: () =>
    SV_LEVEL_NAMES.flatMap((level) =>
      SWERVE_V2_DEAL[level].slice(0, 3).map((seed) => {
        const r = replaySwerve2Run(seed, swerve2EncodeAsPhone(seed, level, swerve2OracleRun(seed, level).events), level);
        return { label: `${level} dealt seed ${seed}'s oracle run through the server replay`, score: r.score, parts: rec(r.state), partMaxes: maxes(r.state) };
      }),
    ).concat(
      // swerveRev 3 (19 Dec 2026, the busy field): the seeds rooms deal now, on rev 3's field.
      SV_LEVEL_NAMES.flatMap((level) =>
        SWERVE_V3_DEAL[level].slice(0, 3).map((seed) => {
          const r = replaySwerve2Run(seed, swerve2EncodeAsPhone(seed, level, swerve2OracleRun(seed, level, SWERVE_REV_FIELD).events, SWERVE_REV_FIELD), level, SWERVE_REV_FIELD);
          return { label: `rev 3 ${level} dealt seed ${seed}'s oracle run through the server replay`, score: r.score, parts: rec(r.state), partMaxes: maxes(r.state) };
        }),
      ),
    ),
  played: () => [{ label: "a run that flew out of the field with no shard, near miss or shield", score: swerveGame2("normal").score(final({ shields: 0 })), want: 1 }],
  idle: () => [{ label: "an untouched init(12)", score: swerveGame2("normal").score(svInit(12)) }],
  help: { terms: ["passed close", "a Lance breaks"] },
  core: {
    fullAt: SV_SHARDS_FULL,
    at: (v: number) => final({ shards: v, shields: 0 }),
    parts: (s: SvState) => svStdParts(s),
  },
  older: () => (swerveGame.init(1) as unknown as { sv?: number }).sv === undefined && swerveGame.score({ ...swerveGame.init(1), coins: 3 }) === 6,
  extra(ok) {
    const p = (over: Partial<SvState>) => rec(final({ shields: 0, ...over }));
    ok(p({ near: 1 }).near === 2 && p({ near: 20 }).near === 40 && p({ near: 31 }).near === 40, "swerve: near misses 2 each, held to 40");
    ok(p({ lanceBreaks: 1 }).lance === 3 && p({ lanceBreaks: 10 }).lance === 30 && p({ lanceBreaks: 14 }).lance === 30, "swerve: Lance breaks 3 each, held to 30");
    ok([0, 1, 2, 3].every((k) => rec(final({ shields: k })).untouched === 10 * k), "swerve: Untouched 10 for each shield kept out of the field");
    ok(rec(final({ shields: 3, ended: 0 })).untouched === 0 && rec(final({ shields: 1, ended: 2 })).untouched === 0, "swerve: Untouched only once out of the field (none mid-run, none with the hull breached)");
    ok(p({ shards: 90 }).core === SV_SHARDS_MAX, "swerve: shards past 60 keep the core at 100");
    ok(swerveGame2("easy").score(final({ shards: 60, near: 20, lanceBreaks: 10, shields: 3 })) === 200, "swerve: the four parts at full total 200");
  },
};
