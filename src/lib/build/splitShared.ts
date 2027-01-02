/**
 * The build step that lets one game load without every other game (Dec 2026, docs/history/speed-and-offline.md). Node
 * only: imported by vite.config.ts, never by the app; the phone build alone runs it (never the server, dev or a check).
 *
 * A few shared files hold one function or table per game (every game's sound observer is in gameSounds.ts, every game's
 * success effects in arcadeFxGames.renderer.ts). A bundler places a whole file in one chunk, so opening Hover fetched
 * all of them, and through their imports nearly every arcade game's sim and art (about 1.2 MB of compressed code).
 * This step hands the bundler such a file as one small module per top-level declaration, each with only the imports it
 * reads, behind the same file name re-exporting the same names. The source files stay whole and are not edited.
 *
 * What makes it safe, and it refuses (leaves the file whole) when it can't hold:
 *  - a file whose top level only declares things (imports, exports, functions, classes, variables);
 *  - declarations that need each other stay together, in their written order, so nothing is read before it exists;
 *  - a `let` stays with everything that writes it (an imported binding can't be assigned);
 *  - names are matched by spelling, whatever their scope, so a part can only import too much, never too little.
 * A plain number or text constant is copied into the parts that read it, so a constant never costs a request of its own.
 */
import { readFileSync } from "node:fs";
import { posix } from "node:path";

import { fileLayout, reach } from "./fileLayout";

type Node = { type: string; start: number; end: number; [key: string]: unknown };

export interface SplitPart {
  code: string;
}

export interface SplitResult {
  /** The file's own code after the split: its exports, re-exported from the parts. */
  facade: string;
  parts: SplitPart[];
  /** The part holding each declaration. */
  partOf: ReadonlyMap<string, number>;
  /** Each keyed table's rows: the key, and the declaration its value became. */
  rows: ReadonlyMap<string, readonly { key: string; name: string }[]>;
}

/** The shared files split per declaration in the phone build. */
export const SPLIT_FILES: readonly string[] = [
  "src/lib/fx/gameSounds.ts",
  "src/lib/live/courseGhostReads.ts",
  "src/lib/arcade/arenaFills.renderer.ts",
  "src/lib/arcade/sportsFx.renderer.ts",
  "src/lib/arcade/retroMoments.ts",
  "src/lib/arcade/action.renderer.ts",
  "src/components/puzzles/tapMapping.ts",
];

/** Every arcade sim: the help copy, the score bands and other games read a constant or two from most of them. */
export const SPLIT_SIMS = /\/src\/lib\/arcade\/(?!.*\.(renderer|data|meta|server)\.ts$)[^?]*\.ts$/;

/**
 * Tables with one row per game, read by the game's id while it plays. The screens in PER_GAME_READERS get a table that
 * holds the loaded games' rows only: `loadGameRows(type)` (src/lib/duel/gameRows.ts), awaited with the game's own code,
 * puts its rows in before the game can draw. Everything else (replays, the reveal, the server) reads the whole table.
 */
export const KEYED_TABLES: Readonly<Record<string, readonly string[]>> = {
  "src/lib/arcade/diagnostics.ts": ["SNAPSHOTS"],
  "src/lib/arcade/bandTable.ts": ["BAND_SPECS"],
  "src/lib/arcade/arcadeFxGames.renderer.ts": ["ARCADE_FX_SPECS", "ENGINE_FX_SPECS"],
};

/** Files that read a keyed table on behalf of a playing game, and so get their own copy bound to the loaded rows. */
export const PER_GAME_COPIES: readonly string[] = ["src/lib/replay/moments.ts"];

/** Who reads the loaded games' rows: a game's own screen and the live run's cues and signature beat. */
export const PER_GAME_READERS: readonly RegExp[] = [/\/src\/puzzles\//, /\/src\/components\/puzzles\//, /\/src\/lib\/fx\/(arcade|momentCues)\.ts$/];

/** The source file whose phone build is written here: one import per game, each putting that game's rows in. */
export const ROWS_FILE = "src/lib/duel/gameRows.ts";

const isNode = (v: unknown): v is Node => !!v && typeof v === "object" && typeof (v as Node).type === "string";

function walk(node: Node, visit: (n: Node) => void): void {
  visit(node);
  for (const key in node) {
    const value = node[key];
    if (Array.isArray(value)) {
      for (const v of value) if (isNode(v)) walk(v, visit);
    } else if (isNode(value)) walk(value, visit);
  }
}

/** Every identifier spelt in a node (property names too: matching too much is safe). */
function names(node: Node): Set<string> {
  const out = new Set<string>();
  walk(node, (n) => {
    if (n.type === "Identifier" || n.type === "JSXIdentifier") out.add(n["name"] as string);
  });
  return out;
}

/** Every identifier on the written side of an assignment in a node. */
function written(node: Node): Set<string> {
  const out = new Set<string>();
  walk(node, (n) => {
    const target = n.type === "AssignmentExpression" ? n["left"] : n.type === "UpdateExpression" ? n["argument"] : n.type === "ForOfStatement" || n.type === "ForInStatement" ? n["left"] : null;
    if (isNode(target)) for (const name of names(target)) out.add(name);
  });
  return out;
}

/** The operators that make a plain value from plain values. */
const PLAIN_OPERATORS = new Set(["+", "-", "*", "/", "%", "**", "|", "&", "^", "<<", ">>", ">>>"]);

/** True when an expression is a number or text made only of literals and the constants already known to be so. */
function plain(node: Node | null | undefined, known: ReadonlySet<string>): boolean {
  if (!node) return false;
  if (node.type === "Literal") return typeof node["value"] === "number" || typeof node["value"] === "string";
  if (node.type === "Identifier") return known.has(node["name"] as string);
  if (node.type === "UnaryExpression") return node["operator"] === "-" && plain(node["argument"] as Node, known);
  if (node.type === "ParenthesizedExpression") return plain(node["expression"] as Node, known);
  return node.type === "BinaryExpression" && PLAIN_OPERATORS.has(node["operator"] as string) && plain(node["left"] as Node, known) && plain(node["right"] as Node, known);
}

interface Decl {
  node: Node;
  code: string;
  declares: string[];
  reads: Set<string>;
  writes: Set<string>;
}

const DECLARATIONS = new Set(["FunctionDeclaration", "ClassDeclaration", "VariableDeclaration"]);

/** Splits a module's (type-free) code, or null when its shape rules it out. */
export function splitModule(code: string, body: Node[], partId: (index: number) => string, tables: readonly string[] = []): SplitResult | null {
  const rows = new Map<string, { key: string; name: string }[]>();
  const imports = new Map<string, { source: string; clause: string }>();
  const decls: Decl[] = [];
  const exported = new Map<string, string>();
  const facade: string[] = [];
  /** The plain constants, with their written line. */
  const plains = new Map<string, Decl>();

  for (const st of body) {
    if (st.type === "ImportDeclaration") {
      const specifiers = st["specifiers"] as Node[];
      if (specifiers.length === 0) return null;
      const source = JSON.stringify((st["source"] as Node)["value"]);
      for (const s of specifiers) {
        const local = (s["local"] as Node)["name"] as string;
        const from = s["imported"] as Node | undefined;
        const name = from ? ((from["name"] ?? from["value"]) as string) : "";
        const clause = s.type === "ImportNamespaceSpecifier" ? `* as ${local}` : s.type === "ImportDefaultSpecifier" ? local : `{ ${name} as ${local} }`;
        imports.set(local, { source, clause });
      }
      continue;
    }
    if (st.type === "ExportNamedDeclaration" && !st["declaration"]) {
      if (st["source"]) facade.push(code.slice(st.start, st.end));
      else for (const s of st["specifiers"] as Node[]) exported.set((s["exported"] as Node)["name"] as string, (s["local"] as Node)["name"] as string);
      continue;
    }
    const inner = st.type === "ExportNamedDeclaration" ? (st["declaration"] as Node) : st;
    if (!DECLARATIONS.has(inner.type)) return null;
    const ids: string[] = [];
    if (inner.type === "VariableDeclaration") {
      for (const d of inner["declarations"] as Node[]) {
        const id = d["id"] as Node;
        if (id.type !== "Identifier") return null;
        ids.push(id["name"] as string);
      }
    } else ids.push((inner["id"] as Node)["name"] as string);
    if (st !== inner) for (const id of ids) exported.set(id, id);
    if (ids.length === 1 && tables.includes(ids[0]!)) {
      const table = tableRows(code, ids[0]!, (inner["declarations"] as Node[])[0]!["init"] as Node);
      if (!table) return null;
      for (const r of table) decls.push({ node: inner, code: `const ${r.name} = ${code.slice(r.value.start, r.value.end)};`, declares: [r.name], reads: names(r.value), writes: written(r.value) });
      const whole = `const ${ids[0]} = { ${table.map((r) => `${JSON.stringify(r.key)}: ${r.name}`).join(", ")} };`;
      decls.push({ node: inner, code: whole, declares: ids, reads: new Set([ids[0]!, ...table.map((r) => r.name)]), writes: new Set() });
      rows.set(ids[0]!, table.map(({ key, name }) => ({ key, name })));
      continue;
    }
    const decl: Decl = { node: inner, code: code.slice(inner.start, inner.end), declares: ids, reads: names(inner), writes: written(inner) };
    decls.push(decl);
    if (inner.type === "VariableDeclaration" && inner["kind"] === "const" && ids.length === 1 && plain((inner["declarations"] as Node[])[0]!["init"] as Node, new Set(plains.keys()))) plains.set(ids[0]!, decl);
  }
  if (decls.length < 2 || rows.size !== tables.length) return null;

  const owner = new Map<string, number>();
  decls.forEach((d, i) => d.declares.forEach((n) => owner.set(n, i)));
  // Edges: what each declaration needs. A written name's declaration needs its writer too, which makes them one part.
  const needs = decls.map((d, i) => new Set([...d.reads].flatMap((n) => (owner.has(n) && owner.get(n) !== i ? [owner.get(n)!] : []))));
  decls.forEach((d, i) => {
    for (const n of d.writes) {
      const o = owner.get(n);
      if (o !== undefined && o !== i) needs[o]!.add(i);
    }
  });

  // Declarations that need each other (Tarjan's strongly connected groups) are one part.
  const part: number[] = new Array<number>(decls.length).fill(-1);
  const groups: number[][] = [];
  const at: number[] = [];
  const low: number[] = [];
  const stack: number[] = [];
  let count = 0;
  const visit = (v: number): void => {
    at[v] = low[v] = count++;
    stack.push(v);
    for (const w of needs[v]!) {
      if (at[w] === undefined) {
        visit(w);
        low[v] = Math.min(low[v]!, low[w]!);
      } else if (part[w] === -1) low[v] = Math.min(low[v]!, at[w]!);
    }
    if (low[v] !== at[v]) return;
    const group: number[] = [];
    let w: number;
    do {
      w = stack.pop()!;
      part[w] = groups.length;
      group.push(w);
    } while (w !== v);
    groups.push(group.sort((a, b) => a - b));
  };
  for (let i = 0; i < decls.length; i++) if (at[i] === undefined) visit(i);
  if (groups.length < 2) return null;

  const parts = groups.map((group, g): SplitPart => {
    const reads = new Set(group.flatMap((i) => [...decls[i]!.reads]));
    // The plain constants it reads, and the ones those are made of, as copies.
    const copies = new Set<string>();
    const copy = (n: string): void => {
      const from = plains.get(n);
      if (!from || copies.has(n) || part[owner.get(n)!] === g) return;
      for (const r of from.reads) if (r !== n) copy(r);
      copies.add(n);
    };
    for (const n of reads) copy(n);
    const head: string[] = [];
    const fromParts = new Map<number, string[]>();
    for (const n of reads) {
      if (copies.has(n)) continue;
      const outside = imports.get(n);
      const o = owner.get(n);
      if (o !== undefined) {
        if (part[o] !== g) fromParts.set(part[o]!, [...(fromParts.get(part[o]!) ?? []), n]);
      } else if (outside) head.push(`import ${outside.clause} from ${outside.source};`);
    }
    for (const [p, list] of fromParts) head.push(`import { ${list.join(", ")} } from ${JSON.stringify(partId(p))};`);
    const own = group.flatMap((i) => decls[i]!.declares);
    head.push(...[...copies].map((n) => plains.get(n)!.code));
    return { code: `${head.join("\n")}\n${group.map((i) => decls[i]!.code).join("\n")}\nexport { ${own.join(", ")} };\n` };
  });

  for (const [name, local] of exported) {
    const o = owner.get(local);
    const outside = imports.get(local);
    if (o !== undefined) facade.push(`export { ${local} as ${name} } from ${JSON.stringify(partId(part[o]!))};`);
    else if (outside?.clause.startsWith("{")) facade.push(`export { ${outside.clause.slice(2).split(" as ")[0]} as ${name} } from ${outside.source};`);
    else return null;
  }
  const partOf = new Map([...owner].map(([name, i]) => [name, part[i]!]));
  return { facade: `${facade.join("\n")}\n`, parts, partOf, rows };
}

/** A table literal's rows, or null when a key isn't plainly written. */
function tableRows(code: string, table: string, init: Node): { key: string; name: string; value: Node }[] | null {
  if (init.type !== "ObjectExpression") return null;
  const out: { key: string; name: string; value: Node }[] = [];
  for (const p of init["properties"] as Node[]) {
    const key = p["key"] as Node | undefined;
    if (p.type !== "Property" || p["computed"] || p["method"] || p["kind"] !== "init" || !key) return null;
    const text = String(key["name"] ?? key["value"]);
    out.push({ key: text, name: `${table}$${out.length}`, value: p["value"] as Node });
  }
  return out.length > 0 ? out : null;
}

/** What the plugin made of one source file. */
interface Built extends SplitResult {
  file: string;
  /** Parts that read a keyed table, directly or through another part: their per-game copies' ids. */
  bound: ReadonlySet<number>;
}

/**
 * Vite's preload helper looks through every link on the page for each file a screen needs, and reads each link's address
 * as it goes: with a few hundred files on both sides that held a slow phone for over 5 s (measured, Dec 2026). The same
 * test against one list of the page's links made at the start of the call, and a long list of files asked for
 * QUICK_PRELOAD_BATCH at a time with the screen free in between. Null when Vite's own code no longer matches.
 */
export const QUICK_PRELOAD_BATCH = 40;
export function quickPreload(code: string): string | null {
  const start = "const links = document.getElementsByTagName(\"link\");";
  const loop = /for \(let i = links\.length - 1; i >= 0; i--\) \{\s*const link = links\[i\];\s*if \(link\.href === dep && \(!isCss \|\| link\.rel === "stylesheet"\)\) return;\s*\}/;
  const each = "deps.map((dep) => {";
  if (!code.includes(start) || !loop.test(code) || !code.includes(each)) return null;
  const batched = `deps.map(async (dep, n) => { if (n >= ${QUICK_PRELOAD_BATCH}) await new Promise((r) => setTimeout(r, Math.floor(n / ${QUICK_PRELOAD_BATCH}) * 8));`;
  const listed = "const linked = new Set(); const sheets = new Set(); for (const link of document.getElementsByTagName(\"link\")) { const href = link.href; linked.add(href); if (link.rel === \"stylesheet\") sheets.add(href); }";
  return code.replace(start, listed).replace(each, batched).replace(loop, "if ((isCss ? sheets : linked).has(dep)) return;");
}

const PART = "?joulz-part=";
const LEAN = "?joulz-loaded";
const partOfFile = (file: string, i: number) => `${file}${PART}${i}.js`;
const leanPart = (file: string, i: number) => `${file}${LEAN}=${i}.js`;

/** Every part that reaches one of `from` (parts import each other by partOfFile ids). */
function readersOf(file: string, parts: readonly SplitPart[], from: readonly number[]): Set<number> {
  const out = new Set(from);
  for (let grew = true; grew; ) {
    grew = false;
    parts.forEach((p, i) => {
      if (out.has(i) || ![...out].some((o) => p.code.includes(JSON.stringify(partOfFile(file, o))))) return;
      out.add(i);
      grew = true;
    });
  }
  return out;
}

interface GraphModule {
  code: string | null;
  importedIds: readonly string[];
  dynamicallyImportedIds: readonly string[];
  isEntry: boolean;
}

/** The names a module takes from each file it imports: null for "all of it". */
export function importsOf(body: readonly Node[]): Map<string, ReadonlySet<string> | null> {
  const out = new Map<string, ReadonlySet<string> | null>();
  for (const st of body) {
    const source = (st["source"] as Node | null | undefined)?.["value"];
    if (typeof source !== "string" || !/^(Import|Export(Named|All))Declaration$/.test(st.type)) continue;
    const specifiers = (st["specifiers"] as Node[] | undefined) ?? [];
    const from = specifiers.map((sp) => (sp.type === "ImportSpecifier" ? sp["imported"] : sp.type === "ExportSpecifier" ? sp["local"] : null) as Node | null);
    const had = out.get(source);
    if (had === null || st.type === "ExportAllDeclaration" || from.includes(null)) out.set(source, null);
    else out.set(source, new Set([...(had ?? []), ...from.map((n) => String(n!["name"] ?? n!["value"]))]));
  }
  return out;
}

interface PluginContext {
  getModuleIds(): Iterable<string>;
  getModuleInfo(id: string): GraphModule | null;
  parse(code: string): unknown;
  error(message: string): never;
  resolve(source: string, importer: string | undefined, options: { skipSelf: boolean }): Promise<{ id: string } | null>;
}

/** The Vite plugin: phone build only. `strip` turns a source file into plain JavaScript (vite's transformWithOxc). */
export function splitSharedPlugin(strip: (code: string, file: string) => Promise<{ code: string }>) {
  const built = new Map<string, Promise<Built | null>>();
  const pure = (code: string) => ({ code, moduleSideEffects: false, moduleType: "js" as const, map: { mappings: "" as const } });
  let root = "";
  /** The file each moved module goes in (fileLayout.ts): filled once every module is known, before any file is made. */
  let homes: ReadonlyMap<string, string> = new Map();
  const listed = (id: string, list: readonly string[]) => (id.startsWith(`${root}/`) ? list.find((f) => id === `${root}/${f}`) : undefined);
  const tabled = Object.keys(KEYED_TABLES);

  function build(ctx: PluginContext, file: string): Promise<Built>;
  function build(ctx: PluginContext, file: string, optional: true): Promise<Built | null>;
  function build(ctx: PluginContext, file: string, optional = false): Promise<Built | null> {
    let made = built.get(file);
    if (!made) {
      made = (async () => {
        const { code } = await strip(readFileSync(file, "utf8"), file);
        const tables = KEYED_TABLES[listed(file, tabled) ?? ""] ?? [];
        const split = splitModule(code, (ctx.parse(code) as { body: Node[] }).body, (i) => partOfFile(file, i), tables);
        if (!split && optional) return null;
        if (!split) return ctx.error(`${file} can't be split per declaration (src/lib/build/splitShared.ts): see its rules, or take it off its lists`);
        return { ...split, file, bound: readersOf(file, split.parts, tables.map((t) => split.partOf.get(t)!)) };
      })();
      built.set(file, made);
    }
    return made;
  }

  return {
    name: "joulz-split-shared",
    apply: "build" as const,
    enforce: "pre" as const,
    applyToEnvironment: (environment: { name: string }) => environment.name === "client",
    configEnvironment(name: string) {
      if (name !== "client") return undefined;
      return { build: { rolldownOptions: { output: { codeSplitting: { groups: [{ name: (id: string) => homes.get(id) ?? null, includeDependenciesRecursively: false }] } } } } };
    },
    configResolved(config: { root: string }) {
      root = config.root.replace(/\/$/, "");
    },
    async buildEnd(this: PluginContext, error?: unknown) {
      if (!error) homes = await layOut(this);
    },
    async resolveId(this: PluginContext, source: string, importer: string | undefined) {
      if (source.includes(PART) || source.includes(LEAN)) return { id: source, moduleSideEffects: source.includes(`${LEAN}-rows=`) };
      if (!importer) return null;
      const lean = importer.includes(LEAN) || PER_GAME_READERS.some((r) => r.test(importer.split("?")[0]!));
      // The "@/" alias may already be the full path by the time it gets here.
      if (!lean || !/^(\.|@\/|\/)/.test(source)) return null;
      const found = await this.resolve(source, importer.split("?")[0], { skipSelf: true });
      if (!found) return null;
      return listed(found.id, tabled) || listed(found.id, PER_GAME_COPIES) ? { id: `${found.id}${LEAN}.js`, moduleSideEffects: false } : null;
    },
    transform(this: PluginContext, code: string, id: string) {
      if (!id.endsWith("vite/preload-helper.js")) return null;
      const quick = quickPreload(code);
      return quick ? { code: quick, map: null } : this.error("Vite's preload helper has changed: see quickPreload in src/lib/build/splitShared.ts");
    },
    async load(this: PluginContext, id: string) {
      const [file, query] = [id.split("?")[0]!, id.includes("?") ? id.slice(id.indexOf("?")) : ""];
      if (!query) {
        if (listed(id, SPLIT_FILES) || listed(id, tabled)) return pure((await build(this, id)).facade);
        if (id.startsWith(`${root}/`) && SPLIT_SIMS.test(id)) {
          const sim = await build(this, id, true);
          if (sim) return pure(sim.facade);
        }
        if (listed(id, [ROWS_FILE])) return { ...pure(await rowsModule(this)), moduleSideEffects: false };
        return null;
      }
      if (query.startsWith(PART)) return pure((await build(this, file)).parts[Number.parseInt(query.slice(PART.length), 10)]!.code);
      if (!query.startsWith(LEAN)) return null;
      if (query.startsWith(`${LEAN}-rows=`)) return { ...pure(await rowsOf(this, query.slice(`${LEAN}-rows=`.length, -3))), moduleSideEffects: true };
      // A per-game copy: of a file that reads the tables, or of a table file's own parts.
      if (listed(file, PER_GAME_COPIES)) return pure((await strip(readFileSync(file, "utf8"), file)).code);
      const b = await build(this, file);
      const bind = (code: string) => [...b.bound].reduce((c, i) => c.replaceAll(JSON.stringify(partOfFile(file, i)), JSON.stringify(leanPart(file, i))), code);
      if (query === `${LEAN}.js`) return pure(bind(b.facade));
      const index = Number.parseInt(query.slice(LEAN.length + 1), 10);
      const table = [...b.rows.keys()].find((t) => b.partOf.get(t) === index);
      return pure(table ? `const ${table} = {};\nexport { ${table} };\n` : bind(b.parts[index]!.code));
    },
  };

  /**
   * The files that take in smaller ones, each named after its largest module. A split file is followed name by name, as
   * the bundler does, or every reader would seem to need all of it.
   */
  async function layOut(ctx: PluginContext): Promise<Map<string, string>> {
    const ids = [...ctx.getModuleIds()];
    const edges = new Map<string, string[]>();
    for (const id of ids) edges.set(id, await edgesOf(ctx, id));
    const entry = ids.find((id) => ctx.getModuleInfo(id)?.isEntry);
    if (!entry) return new Map();
    const size = (id: string) => ctx.getModuleInfo(id)?.code?.length ?? 0;
    const files = fileLayout({ edges, entry, size, dynamic: (id) => ctx.getModuleInfo(id)?.dynamicallyImportedIds ?? [], fixed: (id) => /\.css(\?|$)/.test(id) });
    const names = new Set<string>();
    const out = new Map<string, string>();
    for (const file of files) {
      const largest = file.reduce((a, b) => (size(b) > size(a) ? b : a));
      const plain = posix.basename(largest.split("?")[0]!).replace(/\.\w+$/, "").replace(/[^\w.]/g, "_");
      let name = plain;
      for (let n = 2; names.has(name); n++) name = `${plain}_${n}`;
      names.add(name);
      for (const id of file) out.set(id, name);
    }
    // The entry's static graph is mandatory on every page. Keep the runtime
    // separate from app code. Moving only part of an existing shared group
    // can strand imports on the other side of a cycle, so follow whole groups
    // and their dependencies. Leave Vite's extracted stylesheets alone.
    const initial = reach(entry, edges);
    const groups = new Map<string, string[]>();
    for (const file of files) for (const id of file) groups.set(id, file);
    // Set iteration also visits the dependencies added below.
    for (const id of initial) {
      const members = groups.get(id);
      if (members) {
        for (const member of members) {
          groups.delete(member);
          initial.add(member);
        }
      }
      for (const dependency of edges.get(id) ?? []) initial.add(dependency);
    }
    for (const id of initial) {
      if (id === entry || /\.css($|\?(?!url))/.test(id)) continue;
      out.set(id, /\/node_modules\/(react|react-dom|scheduler)\//.test(id) ? "startup-runtime" : "startup-app");
    }
    return out;
  }

  /** The modules one module imports, a split file's as the parts that hold the names it takes. */
  async function edgesOf(ctx: PluginContext, id: string): Promise<string[]> {
    const info = ctx.getModuleInfo(id);
    if (!info?.code) return [...(info?.importedIds ?? [])];
    const split = new Map<string, Built>();
    for (const to of info.importedIds) {
      const file = to.endsWith(`${LEAN}.js`) ? to.slice(0, -`${LEAN}.js`.length) : to;
      const b = file.includes("?") ? null : await built.get(file);
      if (b) split.set(to, b);
    }
    if (split.size === 0) return [...info.importedIds];
    const out = info.importedIds.filter((to) => !split.has(to));
    const wanted = importsOf((ctx.parse(info.code) as { body: Node[] }).body);
    const home = id.split("?")[0]!.split("/").slice(0, -1);
    for (const [to, b] of split) {
      const lean = to.endsWith(`${LEAN}.js`);
      const idOf = (i: number) => (lean && b.bound.has(i) ? leanPart(b.file, i) : partOfFile(b.file, i));
      let all = true;
      for (const [source, names] of wanted) {
        const path = source.startsWith("@/") ? `${root}/src/${source.slice(2)}` : source.startsWith(".") ? posix.join(home.join("/"), source) : source;
        if (path !== b.file && `${path}.ts` !== b.file && path !== to) continue;
        all = names === null || [...names].some((n) => !b.partOf.has(n));
        if (!all) out.push(...[...names!].map((n) => idOf(b.partOf.get(n)!)));
        break;
      }
      if (all) out.push(...b.parts.map((_, i) => idOf(i)));
    }
    return out;
  }

  /** gameRows.ts in the phone build: one import per game that has a row in any table. */
  async function rowsModule(ctx: PluginContext): Promise<string> {
    const keys = new Set<string>();
    for (const f of tabled) for (const rows of (await build(ctx, `${root}/${f}`)).rows.values()) for (const r of rows) keys.add(r.key);
    const line = (k: string) => `  ${JSON.stringify(k)}: () => import(${JSON.stringify(`${root}/${ROWS_FILE}${LEAN}-rows=${k}.js`)}),`;
    return `const ROWS = {\n${[...keys].map(line).join("\n")}\n};\nexport function loadGameRows(type) {\n  return Object.hasOwn(ROWS, type) ? ROWS[type]().then(() => undefined) : Promise.resolve();\n}\n`;
  }

  /** One game's rows, put in the loaded games' tables. */
  async function rowsOf(ctx: PluginContext, key: string): Promise<string> {
    const head: string[] = [];
    const body: string[] = [];
    for (const f of tabled) {
      const b = await build(ctx, `${root}/${f}`);
      for (const [table, rows] of b.rows) {
        const row = rows.find((r) => r.key === key);
        if (!row) continue;
        head.push(`import { ${table} } from ${JSON.stringify(leanPart(b.file, b.partOf.get(table)!))};`, `import { ${row.name} } from ${JSON.stringify(partOfFile(b.file, b.partOf.get(row.name)!))};`);
        body.push(`${table}[${JSON.stringify(key)}] = ${row.name};`);
      }
    }
    return `${head.join("\n")}\n${body.join("\n")}\nexport const rows = ${JSON.stringify(key)};\n`;
  }
}
