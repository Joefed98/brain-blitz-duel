/**
 * Retro redesign gallery (mockups only, docs/mockups/retro-redesign/): copies the real design tokens
 * (src/design/tokens.css) next to the mockups, pointing the Archivo @font-face at the copied font files, so the
 * pages load nothing from the network. Run again after tokens.css changes:
 *   bun scripts/retro-redesign/sync-tokens.ts
 * Reads src/ only; writes docs/mockups/retro-redesign/assets/tokens.css.
 */
import { readFileSync, writeFileSync } from "node:fs";

const src = readFileSync("src/design/tokens.css", "utf8");
const out = src.replaceAll('url("/fonts/', 'url("./');
const head = "/* Copied from src/design/tokens.css by scripts/retro-redesign/sync-tokens.ts; do not edit here. */\n";
writeFileSync("docs/mockups/retro-redesign/assets/tokens.css", head + out);
console.log("tokens.css copied", out.length, "bytes");
