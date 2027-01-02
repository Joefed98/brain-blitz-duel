/** Makes gen/rallyTable.ts: the app's own Rally drawing with its pieces exported, and a paddle that can be the rival's. bun gen.ts */
const from = await Bun.file("src/lib/arcade/rallyTable.renderer.ts").text();
let t = from.replaceAll(' from "./', ' from "@/lib/arcade/').replace("notePoolFrame", "notePoolFrame");
const swap = (a: string, b: string) => { if (!t.includes(a)) throw new Error(`gone: ${a}`); t = t.replace(a, b); };
for (const f of ["table", "ball", "trail", "paddle", "burst", "ringAt"]) t = t.replace(new RegExp(`^(function ${f}\\(|const ${f} = )`, "m"), "export $1");
swap("interface View {", "export interface View {"); swap("interface Paint {", "export interface Paint {"); swap("interface Hit {", "export interface Hit {");
swap("struck: number, gold: number): void {", "struck: number, gold: number, hue = \"#2CECF4\", low = \"#0E6A66\", mark = \"#1CD0E0\", ph = 18): void {");
swap("  const ph = 18;\n", ""); swap('inkMix("#2CECF4", "#FFC81E", gold)', 'inkMix(hue, "#FFC81E", gold)'); swap('inkMix("#0E6A66", "#6A4A08", gold)', 'inkMix(low, "#6A4A08", gold)'); swap('inkMix("#1CD0E0", "#F0A010", gold)', 'inkMix(mark, "#F0A010", gold)');
swap('for (const [k, ink] of [[0.362, "#E0A8FF"], [0.7, "#A8BCFF"]] as const)', 'for (const [k, ink] of [] as [number, string][])');
await Bun.write(`${import.meta.dir}/gen/rallyTable.ts`, `// @ts-nocheck\n// Made by gen.ts from src/lib/arcade/rallyTable.renderer.ts. Not app code.\n${t}`);
