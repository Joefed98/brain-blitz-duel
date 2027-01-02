/** A live round after its match: the game's own result, and its replay (live/match/screens.ts). Loaded only for a live round. */
import { lazy, Suspense, useEffect, useState, type ComponentType } from "react";
import { crowdRecordFn } from "@/lib/live/crowd/crowd.functions";
import { crowdFieldOf } from "@/lib/live/crowd/round";
import { LIVE_RESULTS, type LiveReplayProps, type LiveResultProps } from "@/lib/live/match/screens";
import { liveKeyOf } from "@/lib/live/match/words";

const results = new Map<string, ComponentType<LiveResultProps>>();
const replays = new Map<string, ComponentType<LiveReplayProps>>();
function screensOf(key: string): { Result: ComponentType<LiveResultProps>; Replay: ComponentType<LiveReplayProps> } | null {
  const load = LIVE_RESULTS[key];
  if (!load) return null;
  if (!results.has(key)) {
    results.set(key, lazy(async () => ({ default: (await load()).Result })));
    replays.set(key, lazy(async () => ({ default: (await load()).Replay })));
  }
  return { Result: results.get(key)!, Replay: replays.get(key)! };
}

/** A room's match that this phone didn't see out is asked of the app, this often, ms. */
const ASK_MS = [0, 700, 1500, 3000];

/** `record`: what the live server told this phone at the end, if it was there for it. */
export default function LiveAfter({ roomId, round, record: told, onReplay, ...props }: Omit<LiveResultProps, "onReplay"> & { roomId: string; round: number; onReplay(record: string | undefined): void }) {
  const own = screensOf(liveKeyOf(props.puzzle) ?? "");
  const [found, setFound] = useState<string | null | undefined>(undefined);
  const asks = !told && props.mine !== null && crowdFieldOf(props.puzzle) !== null;
  useEffect(() => {
    if (!asks) return;
    let gone = false;
    let timer = 0;
    const ask = (i: number): void => {
      const wait = ASK_MS[i];
      if (gone) return;
      if (wait === undefined) return setFound(null);
      timer = window.setTimeout(() => void crowdRecordFn({ data: { roomId, round } }).then(({ record }) => (record ? !gone && setFound(record) : ask(i + 1)), () => ask(i + 1)), wait);
    };
    ask(0);
    return () => {
      gone = true;
      window.clearTimeout(timer);
    };
  }, [asks, roomId, round]);
  const record = told ?? found;
  return own ? <own.Result {...props} record={record} onReplay={() => onReplay(record ?? undefined)} /> : null;
}
export function LiveReplay(props: LiveReplayProps) {
  const own = screensOf(liveKeyOf(props.puzzle) ?? "");
  return own ? (
    <Suspense fallback={null}>
      <own.Replay {...props} />
    </Suspense>
  ) : null;
}
