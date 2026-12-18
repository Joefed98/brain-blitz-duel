// Local prototype only. Never expose a recording to the browser or write a result.
import { verified } from "./verify.ts";
import { replayHoverRun } from "../../../src/lib/duel/hover.ts";
import { hoverProgressiveParts, hoverStandardScore } from "../../../src/lib/arcade/hover.ts";

const { menu, count } = verified();
const file = (name) => Bun.file(new URL(name, import.meta.url));
const build = await Bun.build({
  entrypoints: [import.meta.dir + "/screen.ts"],
  target: "browser",
  define: { "import.meta.env.DEV": "false" },
});
if (!build.success) throw new AggregateError(build.logs);
const server = Bun.serve({
  hostname: "127.0.0.1",
  port: 5195,
  maxRequestBodySize: 65536,
  async fetch(req) {
    const url = new URL(req.url);
    if (url.pathname === "/") return new Response(file("index.html"));
    if (url.pathname === "/screen.js")
      return new Response(build.outputs[0], { headers: { "Content-Type": "text/javascript" } });
    if (url.pathname === "/pixel.woff2")
      return new Response(file("../../../public/fonts/press-start-2p-400-latin.woff2"));
    if (url.pathname === "/menu") return Response.json(menu);
    if (url.pathname === "/grade" && req.method === "POST") {
      const { level, mode, index, raw } = await req.json();
      const list = menu.find((m) => m.level === level && m.mode === mode);
      const seed = list && Number.isInteger(index) && list.seeds[index];
      if (!Number.isInteger(seed) || typeof raw !== "string")
        return new Response("Unknown course", { status: 400 });
      const r = replayHoverRun(seed, raw, 15, level);
      if (r.flagged || (r.clientLag && !r.state.crashed))
        return new Response("Unverified run", { status: 422 });
      return Response.json({
        ...hoverProgressiveParts(r.state),
        seconds: r.endedSeconds,
        alive: r.survived,
        previous: hoverStandardScore(r.state),
      });
    }
    return new Response("Missing", { status: 404 });
  },
});
console.log(count, "verified courses. Local Hover 15 playtest at", server.url.href);
