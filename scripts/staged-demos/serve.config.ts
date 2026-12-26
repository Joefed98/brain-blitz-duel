/**
 * The app's own Vite config for the recorder's build (staged-demos-serve.ts): the same app, plus four of its own modules
 * left on `window.__stagedModules`, which the recorder reads a round through (a dev server would give it them by path).
 */
import type { ConfigEnv, PluginOption, UserConfig } from "vite";

import base from "../../vite.config";

/** What the recorder and the watcher read in the page. */
const OPEN = ["/src/lib/arcade/engine.ts", "/src/lib/duel/stageState.ts", "/src/components/moments/demoBounds.ts", "/src/lib/demo/staged.ts"];

const openModules: PluginOption = {
  name: "staged-demos-modules",
  enforce: "pre",
  transform(code, id) {
    const path = OPEN.find((p) => id.split("?")[0]!.endsWith(p));
    if (!path) return null;
    const names = [...code.matchAll(/^export (?:async )?(?:function|const|let) (\w+)/gm)].map((m) => m[1]);
    return { code: `${code}\nif (typeof window !== "undefined") ((window as any).__stagedModules ??= {})[${JSON.stringify(path)}] = { ${names.join(", ")} };\n`, map: null };
  },
};

/** The phone build's step that cuts a file into one piece a declaration: packaging only, and it would cut up the modules opened here. */
const SPLIT = "joulz-split-shared";
const withoutSplit = (plugins: readonly PluginOption[]): PluginOption[] =>
  plugins.map((p) => (Array.isArray(p) ? withoutSplit(p) : p && "name" in p && p.name === SPLIT ? null : p));

export default async (env: ConfigEnv): Promise<UserConfig> => {
  const config = (await (typeof base === "function" ? (base as (e: ConfigEnv) => UserConfig | Promise<UserConfig>)(env) : base)) as UserConfig;
  return { ...config, plugins: [openModules, ...withoutSplit(config.plugins ?? [])] };
};
