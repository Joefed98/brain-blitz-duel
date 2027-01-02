import { blowBeatAt } from "../../../src/lib/duel/blowFirst";
import type { GuidePlay } from "../record";

/** The first bomb (48 by sixes, blown on beat 8) is cut on beat 7, its last one. */
export default (async (d) => {
  const from = (await d.page.evaluate(`window.__sd.props().phaseStartedAt`)) as number;
  const till = async (t: number) => {
    const left = t - (Date.now() - from);
    if (left > 0) await d.wait(left);
  };
  const cut = blowBeatAt(7) + 480;
  await till(cut - 2_280);
  await d.clip("last beat", async () => {
    await till(cut);
    await d.tap('[data-blow-socket="0"]', { hold: 100, after: 0, fy: 0.84 });
    await till(cut + 1_150);
  });
}) satisfies GuidePlay;
