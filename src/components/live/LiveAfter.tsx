/** A live round after its match: the game's own result, and its replay (live/match/screens.ts). Loaded only for a live round. */
import { lazy, Suspense, type ComponentType } from "react";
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

export default function LiveAfter(props: LiveResultProps) {
  const own = screensOf(liveKeyOf(props.puzzle) ?? "");
  return own ? <own.Result {...props} /> : null;
}
export function LiveReplay(props: LiveReplayProps) {
  const own = screensOf(liveKeyOf(props.puzzle) ?? "");
  return own ? (
    <Suspense fallback={null}>
      <own.Replay {...props} />
    </Suspense>
  ) : null;
}
