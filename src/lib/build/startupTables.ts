import * as art from "../../design/identity/liveArt";
import { SOUND_MANIFEST } from "../fx/manifest";

/** Resolve switches at build time. The client needs the selected drawing and cue,
 * never the rejected alternatives, recording measurements or checks' overrides.
 * Keep the original modules for SSR, dev and source checks. */
export function startupTables() {
  return {
    name: "joulz-startup-tables",
    apply: "build" as const,
    enforce: "pre" as const,
    applyToEnvironment: (environment: { name: string }) => environment.name === "client",
    load(id: string) {
      if (id.endsWith("/src/design/identity/liveArt.ts")) {
        return Object.entries(art)
          .filter(([, value]) => typeof value !== "function")
          .map(([key, value]) => `export const ${key} = ${JSON.stringify(value)};`)
          .join("\n");
      }
      if (id.endsWith("/src/lib/fx/manifest.ts")) {
        // Most slots have identical metadata and differ only in their duration
        // and file. Share the metadata on the wire, keep a distinct object per slot.
        const shapes: string[] = [];
        const entries = Object.entries(SOUND_MANIFEST).map(([slot, { ms, url, ...rest }]) => {
          const shape = JSON.stringify(rest);
          let index = shapes.indexOf(shape);
          if (index < 0) index = shapes.push(shape) - 1;
          return [slot, index, ms, url];
        });
        return `const shapes = [${shapes.join(",")}];
          export const SOUND_MANIFEST = Object.fromEntries(
            ${JSON.stringify(entries)}.map(([slot, index, ms, url]) => [slot, {...shapes[index], ms, url}])
          );`;
      }
      return undefined;
    },
  };
}
