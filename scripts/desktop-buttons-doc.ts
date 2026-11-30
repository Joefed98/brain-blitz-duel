/** Writes docs/design/desktop-buttons.md from the table (stage 2a PR 5): `bun scripts/desktop-buttons-doc.ts [--check]`. */
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

import { DESKTOP_BUTTONS } from "../src/lib/gameFrame/desktopButtons";
import { gameDisplayName } from "../src/lib/duel/gameNames";
import { puzzleDef } from "../src/lib/duel/catalogue";

const name = (t: string) => `${gameDisplayName(t as never)} (\`${t}\`)`;
const cat = (t: string) => String(puzzleDef(t as never).category);
const types = Object.keys(DESKTOP_BUTTONS).sort((a, b) => cat(a).localeCompare(cat(b)) || a.localeCompare(b));
const hide = types.filter((t) => DESKTOP_BUTTONS[t]!.mode === "hide");
const keep = types.filter((t) => DESKTOP_BUTTONS[t]!.mode === "keep");
const lines: string[] = [];
lines.push("# On-screen buttons on a computer (stage 2a PR 5, 29 Nov 2026)", "");
lines.push("Joe's decision: direction-only pads (the arrow pads, Fission's ◀ ▶) are **hidden on a computer**, where the arrow keys do the job; choice pads", "(numbers, Pencil / Clear, Undo / Reset, Putt / Chip, Fire…) **stay under the board** with a small key hint on each button the keyboard can press.", "Phones and tablets are unchanged. The table below is the code (`src/lib/gameFrame/desktopButtons.ts`; `scripts/desktop-buttons-check.tsx` proves it", "against each stage's source and each game's key list) and is **for Joe to spot-check**. Regenerate with `bun scripts/desktop-buttons-doc.ts`.", "");
lines.push("A pad only hides while the game stays fully playable. Two games' pads are their mouse's only way to move (Topsy-Turvy, Fission), so they hide with the", "**Keyboard** scheme (the default on a computer) and come back in the **Mouse** scheme (Settings → Game controls, or the game menu), which turns the keys off.", "The card games draw Undo / Reset / Hint in their canvas (not DOM buttons), so they are out of this list.", "");
lines.push(`## Hide on desktop (${hide.length} games)`, "", "| Game | Category | Hides | How it is played without the pad |", "|---|---|---|---|");
for (const t of hide) {
  const l = DESKTOP_BUTTONS[t]!;
  if (l.mode !== "hide") continue;
  lines.push(`| ${name(t)} | ${cat(t)} | ${l.when === "keys" ? "with the keys on (Keyboard scheme)" : "always on a computer"} | ${l.how} |`);
}
lines.push("", `## Keep with key hints (${keep.length} games)`, "", "A hint is a small badge at the button's top-right corner, drawn in a layer over the board (never on the button), so the button keeps its own label, size and markup and the mouse plays exactly as before. A button with no key shows none, and neither does a button whose label already is its key (the digits, the operators, Enter, ⌫).", "", "| Game | Category | Hints (button → key) | Note |", "|---|---|---|---|");
const SAMPLES: Record<string, [string, string, string][]> = {};
for (const t of keep) {
  const l = DESKTOP_BUTTONS[t]!;
  if (l.mode !== "keep") continue;
  const hints = l.hints.map((h) => (h.nth ? "pots → 1–5" : `${String(h.match).replace(/^\/\^?|\$?\/i?$/g, "").replace(/\\b/g, "")} → ${h.key}`));
  lines.push(`| ${name(t)} | ${cat(t)} | ${hints.length ? hints.join("; ") : "none"} | ${l.note ?? ""} |`);
}
void SAMPLES;
lines.push("", "## Decided (Joe, 30 Nov 2026)", "", "1. Topsy-Turvy and Fission hide with the Keyboard scheme (the default on a computer) and come back only in the Mouse scheme.", "2. Letter keypads (Cryptogrid, Strikeout) get no hint: the key is the letter on the button. Digits get their own digit.", "3. Button sizes are unchanged on a computer for now; the hints are corner badges only.", "4. (Joe, 30 Nov 2026) A button keeps its own label: Pencil and Clear still read \"Pencil\" and \"Clear\" with the key as a badge, and no badge where the key is the label (digits, operators, Enter, ⌫, the letter keypads).", "");
const out = lines.join("\n");
const path = join(import.meta.dir, "..", "docs/design/desktop-buttons.md");
if (process.argv.includes("--check")) {
  if (readFileSync(path, "utf8") !== out) { console.error("docs/design/desktop-buttons.md is out of date"); process.exit(1); }
} else writeFileSync(path, out);
console.log("ok");
