/**
 * Which of the phone build's modules share a file (Dec 2026, docs/history/speed-and-offline.md). Node only: read by
 * splitShared.ts at build time, pure so a check can run it.
 *
 * The bundler gives every set of screens its own file, so code split per game ends in hundreds of files under 1 KB, and a
 * slow phone spends about 2 ms on each before the screen that needs it can show. Here a small file moves into the nearest
 * file that is always loaded with it: everything that needs the small one already loads the other, so no screen fetches
 * more files and the few screens that gain the small one gain only its bytes. Two files never end up needing each other.
 */

/** Files up to this size (source characters) move. */
export const SMALL_FILE = 8000;
/** The most a move may cost, in characters times the screens that gain them. */
export const MOVE_COST = 200_000;

export interface LayoutInput {
  /** Every module's static imports. A module missing here is outside the app. */
  edges: ReadonlyMap<string, readonly string[]>;
  dynamic(id: string): readonly string[];
  size(id: string): number;
  /** The phone's first module. */
  entry: string;
  /** Modules that stay in the file the bundler gives them (style sheets: their order is the bundler's). */
  fixed(id: string): boolean;
}

interface File {
  ids: string[];
  size: number;
  /** One bit per screen (or other module loaded on demand) that needs it. */
  needs: bigint;
  out: Set<File>;
  in: Set<File>;
}

const count = (bits: bigint) => bits.toString(2).replaceAll("0", "").length;

/** Every module reached from `root` through static imports. */
export function reach(root: string, edges: LayoutInput["edges"]): Set<string> {
  const seen = new Set<string>();
  const todo = [root];
  for (let id = todo.pop(); id !== undefined; id = todo.pop()) {
    if (seen.has(id)) continue;
    seen.add(id);
    todo.push(...(edges.get(id) ?? []));
  }
  return seen;
}

/** True when `to` is reached from `from` through at least one file between them: joining the two would make a circle. */
function around(from: File, to: File): boolean {
  const seen = new Set<File>();
  const todo = [...from.out].filter((f) => f !== to);
  for (let f = todo.pop(); f; f = todo.pop()) {
    if (f === to) return true;
    if (seen.has(f)) continue;
    seen.add(f);
    todo.push(...f.out);
  }
  return false;
}

/** The files that take in smaller ones, as lists of module ids; every other module stays where the bundler puts it. */
export function fileLayout(input: LayoutInput): string[][] {
  const { edges } = input;
  const roots = [input.entry];
  const known = new Set(roots);
  const needs = new Map<string, bigint>();
  for (let i = 0; i < roots.length; i++) {
    for (const id of reach(roots[i]!, edges)) {
      needs.set(id, (needs.get(id) ?? 0n) | (1n << BigInt(i)));
      for (const next of input.dynamic(id)) {
        if (known.has(next) || !edges.has(next)) continue;
        known.add(next);
        roots.push(next);
      }
    }
  }
  const files = new Map<bigint, File>();
  for (const [id, bits] of needs) {
    const file = files.get(bits) ?? { ids: [], size: 0, needs: bits, out: new Set(), in: new Set() };
    file.ids.push(id);
    file.size += input.size(id);
    files.set(bits, file);
  }
  const live = new Set(files.values());
  for (const file of live)
    for (const id of file.ids)
      for (const to of edges.get(id) ?? []) {
        const other = files.get(needs.get(to)!)!;
        if (other === file) continue;
        file.out.add(other);
        other.in.add(file);
      }
  const taken = new Set<File>();
  for (const x of [...live].sort((a, b) => a.size - b.size)) {
    if (x.size > SMALL_FILE || x.ids.some((id) => input.fixed(id) || known.has(id))) continue;
    const homes = [...live]
      // Always loaded with it, and bringing nothing along that isn't: what the small one imports is there already.
      .filter((y) => y !== x && (x.needs & y.needs) === x.needs && [...x.out].every((o) => o === y || (o.needs & y.needs) === y.needs))
      .map((y) => ({ y, cost: count(y.needs ^ x.needs) * x.size }))
      .filter((h) => h.cost <= MOVE_COST)
      .sort((a, b) => a.cost - b.cost);
    const home = homes.find(({ y }) => !around(x, y) && !around(y, x))?.y;
    if (!home) continue;
    live.delete(x);
    taken.delete(x);
    taken.add(home);
    home.size += x.size;
    home.ids.push(...x.ids);
    for (const o of x.out) {
      o.in.delete(x);
      if (o !== home) {
        o.in.add(home);
        home.out.add(o);
      }
    }
    for (const o of x.in) {
      o.out.delete(x);
      if (o !== home) {
        o.out.add(home);
        home.in.add(o);
      }
    }
  }
  return [...taken].map((f) => f.ids);
}
