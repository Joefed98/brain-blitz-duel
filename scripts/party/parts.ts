/** `--part=k/n` of a list, as run-checks splits a check (`file@k/n`). */
export function partOf<T>(items: T[], argv: readonly string[]): T[] {
  const m = /^(\d+)\/(\d+)$/.exec(argv.find((a) => a.startsWith("--part="))?.slice(7) ?? "1/1");
  if (!m || Number(m[1]) < 1 || Number(m[1]) > Number(m[2])) throw new Error("bad --part");
  return items.filter((_, i) => i % Number(m[2]) === Number(m[1]) - 1);
}
