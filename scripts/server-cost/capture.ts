/**
 * A bun preload for the server-cost tool: keeps the answers a proof script sends through the server's own graders.
 *
 *   SERVER_COST_CAPTURE=<file.json> bun --preload ./scripts/server-cost/capture.ts scripts/<any>-check.ts
 *
 * It rewrites, in memory only, `export function gradeAnswer(` and every `export function replay…Run(` under
 * src/lib/duel so each call is noted before it runs. No file changes and no result changes: the original runs as it was.
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
import { readFileSync, writeFileSync } from "node:fs";
import { plugin } from "bun";

const OUT = process.env["SERVER_COST_CAPTURE"];
/** The longest answers kept for one grader and one set of its other arguments. */
const KEEP = 4;
const kept = new Map<string, { fn: string; args: any[]; score: number; ticks: number; size: number }[]>();

(globalThis as any).__serverCost = (fn: string, args: any[], out: any) => {
  const answer = String(args[1] ?? "");
  const p = fn === "gradeAnswer" ? args[0] : null;
  const key = p ? `${fn}|${p.type}|${p.level ?? "normal"}|${Object.entries(p).filter(([k]) => /Rev$/.test(k)).join()}` : `${fn}|${JSON.stringify(args.slice(2))?.slice(0, 200)}`;
  const list = kept.get(key) ?? [];
  const score = out?.score ?? 0;
  const ticks = out?.replayTick ?? out?.ticks ?? 0;
  const size = ticks * 1000 + answer.length;
  if (list.length < KEEP || size > list[list.length - 1]!.size) {
    list.push({ fn, args: args.slice(), score, ticks, size });
    list.sort((a, b) => b.size - a.size);
    kept.set(key, list.slice(0, KEEP));
  }
  return out;
};

plugin({
  name: "server-cost-capture",
  setup(build) {
    build.onLoad({ filter: /src\/lib\/duel\/[A-Za-z0-9]+(\.server)?\.ts$/ }, (args) => {
      const src = readFileSync(args.path, "utf8");
      const contents = src.replace(/export function (gradeAnswer|replay[A-Z][A-Za-z0-9]*Run)\(/g, (_m, name: string) =>
        `export function ${name}(...a: any[]): any { return (globalThis as any).__serverCost("${name}", a, (__cost_${name} as any)(...a)); }\nfunction __cost_${name}(`);
      return { contents, loader: "ts" };
    });
  },
});

process.on("exit", () => {
  if (OUT) writeFileSync(OUT, JSON.stringify([...kept.values()].flat()));
});
