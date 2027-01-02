import { blowBeatAt } from "../../../src/lib/duel/blowFirst";
import type { GuidePlay } from "../record";

/**
 * The board keeps its own time while the score step is up (the next clip stands ready for about 3.7 s of its 4.4), so this
 * clip is played those 3.7 s early: the first bomb (48 by sixes, blown on beat 8) is cut here on beat 3, and in the guide the
 * same cut lands on beat 7, its last one. Earlier than that, if the player skips the score, it is still the next to blow.
 */
const WAIT = 3_700;

export default (async (d) => {
  const from = (await d.page.evaluate(`window.__sd.props().phaseStartedAt`)) as number;
  const till = async (t: number) => {
    const left = t - (Date.now() - from);
    if (left > 0) await d.wait(left);
  };
  const cut = blowBeatAt(7) + 480 - WAIT;
  await till(cut - 2_280);
  await d.clip("last beat", async () => {
    await till(cut);
    await d.tap('[data-blow-socket="0"]', { hold: 100, after: 0, fy: 0.84 });
    await till(cut + 1_150);
  });
}) satisfies GuidePlay;
