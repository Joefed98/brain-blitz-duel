/** One script for the page: `bun bundle.ts IN OUT`. The game's paint kit asks React for one hook it never uses here, so that is stubbed and nothing is installed. */
const r = await Bun.build({ entrypoints: [process.argv[2]!], target: "browser", define: { "import.meta.env": "{}" }, plugins: [{ name: "no-react", setup(b) { b.onResolve({ filter: /^react$/ }, () => ({ path: "react", namespace: "stub" })); b.onLoad({ filter: /.*/, namespace: "stub" }, () => ({ contents: "export const useSyncExternalStore=()=>0,useEffect=()=>{},useState=(v)=>[v,()=>{}];export default {}", loader: "js" })); } }] });
if (!r.success) { console.error(r.logs.join("\n")); process.exit(1); }
await Bun.write(process.argv[3]!, r.outputs[0]!);
