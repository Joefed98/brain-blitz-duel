/** A live round's stored result read back once: `read` gets the round's seed, the match's own result and the record. Null when there is none. */
import { useMemo } from "react";
import type { LiveFieldExtra } from "../../field/round";
import type { LiveResultProps } from "../../match/screens";

export function useStored<T>(puzzle: LiveResultProps["puzzle"], mine: LiveResultProps["mine"], read: (seed: number, live: LiveFieldExtra, record: string) => T): T | null {
  const answer = mine?.answer;
  const seed = (puzzle as { seed?: number }).seed;
  return useMemo(() => {
    const live = (mine?.extra as { live?: LiveFieldExtra } | null)?.live;
    return live && answer && seed !== undefined ? read(seed, live, answer) : null;
  }, [answer, seed]); // eslint-disable-line react-hooks/exhaustive-deps
}
