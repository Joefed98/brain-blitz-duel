/**
 * Writes docs/sound-cues/commentary.md from the commentator's data (src/lib/sound/commentaryLines.ts), so the doc and the
 * lines never disagree; `--check` fails if the file on disk differs (commentary-check runs it). Lane D, 29 Nov 2026.
 *
 *   bun scripts/sound-lane-d/commentary-doc.ts [--check]
 */
import { readFileSync, writeFileSync } from "node:fs";
import { COMMENTARY_LINES, COMMENTARY_MOMENTS, type CommentaryMoment } from "../../src/lib/sound/commentaryLines";

const FILE = "docs/sound-cues/commentary.md";
const SCREEN: Record<string, string> = {
  standings: "Standings (`Standings.tsx`)",
  podium: "Podium (`Podium.tsx`)",
  "duel final": "Two-player final (`FinalResult.tsx`)",
};

export function commentaryDoc(): string {
  const moments = Object.keys(COMMENTARY_MOMENTS) as CommentaryMoment[];
  const rows = COMMENTARY_LINES.map((l) => {
    const m = COMMENTARY_MOMENTS[l.moment];
    return `| \`${l.id}\` | ${SCREEN[m.screen]} | “${l.text}” (${l.moment}): ${m.when} | ${(l.ms / 1000).toFixed(1)} s |`;
  });
  return `# Sound cues: the commentator's lines

Lane D, stage 11 (29 Nov 2026). New commentator lines for between-rounds and final-screen moments: the **text** and the
**cue points** (where each fires) are written and wired; **no line has a recording yet**, so every slot is silent
(\`url: null\`) and nothing plays today. When Joe's voice recordings arrive he sets each file on its slot (the brief is
[joe-sound-list.md](joe-sound-list.md), rows 11–${10 + COMMENTARY_LINES.length}) and the lines play with no code change.
Generated from \`src/lib/sound/commentaryLines.ts\` by \`bun scripts/sound-lane-d/commentary-doc.ts\`.

How a line is chosen (\`src/lib/sound/commentary.ts\`):

- It reads only what the screen already shows (totals, places, the rounds' scores) and never an answer or a live score.
  Lines never name a player and never say a number.
- One line a screen, and it **yields to the lines already there**: Standings' "new leader", Podium's draw, photo finish and
  clean sweep, the two-player final's photo finish and clean sweep. The screens call it as the last \`else\`.
- The Announcer voice switch (Settings → Sound) silences it; so does muting the sound effects (the voice follows them).
- Once per screen however often it re-renders or reloads, never the line this device played last, and at most one line
  every 20 s. A line plays through \`queueVoice\`, so it never talks over another voice line.
- Each chosen line announces its moment as the cue \`commentary.<moment>\` (\`?dev=1\` logs it), even while silent.

${moments.length} moments, ${COMMENTARY_LINES.length} lines:

| Cue | Where | Line and trigger | Length |
|---|---|---|---|
${rows.join("\n")}

Where they fire: \`src/components/duel/Standings.tsx\`, \`src/components/duel/Podium.tsx\` and \`src/components/duel/FinalResult.tsx\` (each
one added \`else\` in the effect that already plays that screen's voice lines).
`;
}

if (import.meta.main) {
  const next = commentaryDoc();
  if (process.argv.includes("--check")) {
    const same = (() => {
      try {
        return readFileSync(FILE, "utf8") === next;
      } catch {
        return false;
      }
    })();
    if (!same) {
      console.error(`${FILE} is out of date: run bun scripts/sound-lane-d/commentary-doc.ts`);
      process.exit(1);
    }
    console.log(`${FILE} is up to date`);
  } else {
    writeFileSync(FILE, next);
    console.log(`Wrote ${FILE}`);
  }
}
