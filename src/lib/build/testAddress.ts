/**
 * A build for the test address (docs/test-address.md): APP_URL becomes the test address, so every link, picture, canonical
 * address and live line follows it, and the switches in TEST_SWITCHES are on. The files in the repo are never changed.
 *
 * Only scripts/deploy-test.sh asks for it (JOULZ_TEST_BUILD=1). Any other build, joulz.uk's included, gets no plugin at all.
 * Node only: imported by vite.config.ts and the checks, never by the app.
 */
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { TEST_SWITCHES, TEST_URL } from "../../config/testAddressConfig";

const ROOT = fileURLToPath(new URL("../../../", import.meta.url));

/** The files a test build changes on their way in. */
export const TEST_FILES: readonly string[] = ["src/config/appUrl.ts", "src/routes/__root.tsx", ...Object.keys(TEST_SWITCHES)];

/** `file`'s text as the test address has it. Throws when a line it needs isn't there, so no half-made copy is ever built. */
export function testSource(file: string, text: string): string {
  const swap = (from: RegExp, to: string, what: string): void => {
    if (!from.test(text)) throw new Error(`The test address can't be built from this branch: ${what} isn't in ${file} as expected (src/lib/build/testAddress.ts).`);
    text = text.replace(from, to);
  };
  if (file === "src/config/appUrl.ts") swap(/^export const APP_URL = "[^"]+";$/m, `export const APP_URL = "${TEST_URL}";`, "APP_URL");
  // Its name under a home-screen icon, so the two apps can be told apart.
  if (file === "src/routes/__root.tsx") swap(/(name: "apple-mobile-web-app-title", content: )APP_NAME\b/, `$1"Joulz test"`, "the home-screen name");
  for (const name of TEST_SWITCHES[file] ?? []) swap(new RegExp(`^export const ${name}(?:: boolean)? = (?:false|true);$`, "m"), `export const ${name}: boolean = true;`, `the switch ${name}`);
  return text;
}

interface TestAddressPlugin {
  name: string;
  enforce: "pre";
  configResolved(): void;
  transform(code: string, id: string): { code: string; map: null } | null;
}

export function testAddressPlugin(on: boolean): TestAddressPlugin | false {
  if (!on) return false;
  const files = new Map(TEST_FILES.map((file) => [resolve(ROOT, file), file]));
  return {
    name: "joulz-test-address",
    enforce: "pre",
    configResolved() {
      for (const [path, file] of files) testSource(file, readFileSync(path, "utf8"));
      console.log(`[test-address] building the copy for ${TEST_URL}`);
    },
    transform(code, id) {
      const [path = "", query] = id.split("?");
      const file = files.get(path);
      // A route file also comes in parts (`?tsr-split=…`), which no longer have its head.
      if (!file || query) return null;
      return { code: testSource(file, code), map: null };
    },
  };
}
