/** Bundles page.ts for the browser. The app's art kit reaches React through its battery setting; the clips need neither, so it is a stub. */
const r = await Bun.build({
  entrypoints: [`${import.meta.dir}/page.ts`], target: "browser",
  plugins: [{ name: "no-react", setup(b) { b.onResolve({ filter: /^react$/ }, () => ({ path: "react", namespace: "stub" })); b.onLoad({ filter: /.*/, namespace: "stub" }, () => ({ contents: "export const useSyncExternalStore = () => null;", loader: "js" })); } }],
});
if (!r.success) { console.error(r.logs.join("\n")); process.exit(1); }
await Bun.write(process.argv[2]!, await r.outputs[0]!.text());
export {};
