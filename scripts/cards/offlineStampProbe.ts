import { packNeeds, readPacks, storeDeals, writePack } from "../../src/lib/offline/packs";
import { queueRun, readRuns } from "../../src/lib/offline/queue";
import { currentPracticeStamp, stampSignature } from "../../src/lib/duel/practiceStamps";
import { readPracticeBest, recordPracticeBest } from "../../src/lib/duel/practiceBest";
import type { PuzzleData, PuzzleType } from "../../src/lib/duel/types";

interface Probe {
  type: PuzzleType;
  old: PuzzleData;
  current: PuzzleData;
  reload: boolean;
}
declare global {
  interface Window {
    cardPackProbe: (args: Probe) => Promise<boolean>;
  }
}

window.cardPackProbe = async ({ type, old, current, reload }) => {
  const prior = stampSignature(old);
  const latest = currentPracticeStamp(type);
  if (prior === latest || stampSignature(current) !== latest) throw Error("wrong signature");
  if (!reload) {
    const deal = { id: 1, puzzle: old, sealed: "old" };
    await writePack({ type, builtFor: prior, stamp: prior, deals: [deal], updatedAt: 1 });
    if (packNeeds(await readPacks(), [type], 1)[0]?.count !== 1) throw Error("full stale pack skipped");
    await queueRun({
      type,
      packSeed: 1,
      puzzle: old,
      sealed: "old",
      answer: "",
      playedAt: Date.now(),
      msRemaining: 0,
      arcade: true,
    });
    recordPracticeBest(type, prior, 190);
    if (readPracticeBest(type, latest) !== null) throw Error("old best leaked");
    if (recordPracticeBest(type, latest, 90).improved) throw Error("first run improved");
    await storeDeals(type, [{ ...deal, puzzle: current, sealed: "new" }]);
  }
  const packs = await readPacks();
  const pack = packs.find((p) => p.type === type);
  const run = (await readRuns()).find((r) => r.type === type);
  return (
    pack?.builtFor === latest &&
    pack.stamp === latest &&
    pack.deals.length === 1 &&
    pack.deals[0]?.sealed === "new" &&
    stampSignature(pack.deals[0].puzzle) === latest &&
    packNeeds(packs, [type], 1).length === 0 &&
    run?.stamp === prior &&
    run.sealed === "old" &&
    stampSignature(run.puzzle) === prior &&
    readPracticeBest(type, prior) === 190 &&
    readPracticeBest(type, latest) === 90
  );
};
