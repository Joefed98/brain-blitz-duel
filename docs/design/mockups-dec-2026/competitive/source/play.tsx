/** A real game screen playing a stored run (the intro demos' own player), for footage.ts to photograph frame by frame. No thumb, no captions. */
import { StagedDemo, type StagedDemoRow } from "@/components/duel/StagedDemo";
import RUNS from "./runs.json";
const files = import.meta.glob("../../../../../scripts/fixtures/staged-demos/*.json");
export interface Shot { game: string; w: number; h: number; run?: number; from?: number; ms?: number; clip?: number; clips?: number; /** One of runs.json: the app's own test players on one deal, so two of them are two real games of the same round. */ by?: string; /** A puzzle in a shorter region: how far its board moves up. */ lift?: number }
export async function playRow(s: Shot): Promise<StagedDemoRow> {
  const d = ((await files[`../../../../../scripts/fixtures/staged-demos/${s.game}.json`]!()) as { default: { puzzle: unknown; log: StagedDemoRow["log"] } }).default;
  const { crop: _crop, ...log } = structuredClone(d.log), c = log.clips[s.clip ?? 0]!, arcade = Boolean(log.runs);
  const clips = arcade ? [{ caption: "", ms: s.ms ?? 12000, run: s.run ?? 0, from: s.from ?? c.from ?? 0, touches: [] }] : log.clips.slice(s.clip ?? 0, (s.clip ?? 0) + (s.clips ?? 1)).map((k) => ({ ...k, lights: [] }));
  if (s.by) { d.puzzle = (RUNS.puzzles as Record<string, unknown>)[s.game]; (log as { runs?: string[] }).runs = [(RUNS.runs as Record<string, { run: string }>)[s.by]!.run]; }
  if (!arcade && s.h !== log.h) { const y = (f: number) => (f * log.h - (s.lift ?? 0)) / s.h; for (const k of clips as { touches: number[][]; pre?: number[][] }[]) { k.touches = k.touches.map(([a, b, c, e]) => [a!, b!, c!, y(e!)]); if (k.pre) k.pre = k.pre.map(([a, b, c]) => [a!, b!, y(c!)]); } }
  const dx = log.shell.w - log.w, dy = log.shell.h - log.h;
  if (!arcade) (clips.at(-1) as { ms: number }).ms += s.ms ?? 0;
  return { puzzle: d.puzzle, log: { ...log, clips, w: s.w, h: s.h, shell: { ...log.shell, w: s.w + dx, h: s.h + dy } } } as never;
}
export const Play = ({ demo, w, h }: { demo: StagedDemoRow; w: number; h: number }) => <div id="play" style={{ position: "fixed", left: 0, top: 0, width: w, height: h, zIndex: 999999, background: "#000" }}><StagedDemo demo={demo} /></div>;
