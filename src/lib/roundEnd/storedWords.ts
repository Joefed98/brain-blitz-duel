/**
 * What the server's stored result says about one part, in its own words: "Runs: 10 runs, 0 outs → 150 of 150" says
 * "10 runs, 0 outs" for "Runs". Null when the result carries no such line. Nothing is worked out here.
 */
export function storedWords(stored: Readonly<Record<string, unknown>>, part: string): string | null {
  const lines = (stored["reveal"] as { lines?: unknown } | null | undefined)?.lines;
  if (!Array.isArray(lines)) return null;
  const start = `${part}: `;
  const line = lines.find((l): l is string => typeof l === "string" && l.startsWith(start));
  return line?.slice(start.length).split(" → ")[0] || null;
}
