# PR C (S5 lane E): the check lines for the trophy, medal, podium, award and Captain Joulz renders

A proposal for Joe, never merged; nothing under `scripts/` changes until Joe approves these exact lines. Proved on throwaway
copies of the two checks against the PR C branch (`claude/practical-archimedes-fe11si`, wired as described below), the
copies deleted afterwards.

What PR C ships (all behind a render-else-approved-art lookup, so the approved SVGs and the flat step stay in place):
15 WebP files in `public/identity/` (155 KB) and `src/design/art/trophyArt.data.ts` (their hashes and sizes), drawn by
`Trophy` and `MedalArt` (in the approved boxes), `Captain` (the approved proportions), the new `PodiumBlock` (the room's
podium and the leaderboard's top three) and the awards on the final screen. The So Close medallion is added when Joe picks
it (one more row, marked below).

## 1. `scripts/identity-art-check.ts`: a new section 5 (additive)

**Why:** nothing proves the new files today. This is the same kind of section PR A and B added: each folder's file count,
pixel sizes, byte budgets and hashes; that each component draws its render in the approved drawing's box; the approved
SVGs staying in place; and that a piece with no render answers null (so its caller draws the approved flat art).

**Budgets (2x the largest draw; every file well under):** trophies bronze 160 x 192 (7.7 KB, budget 16), silver 188 x 238
(9.5, 16), gold 224 x 317 (14.1, 24), championship 352 x 430 (34.5, 40); medals 128 x 149 (6.2, 12); podium blocks 640 px
wide (11, 8, 8 KB; budget 24); awards 96 x 96 (about 5, budget 8); Captain 300 x 400 (14 and 18 KB; budget 32).

After the existing import of `BADGES, badgeArtUrl` add:

```ts
// Changed with Joe's approval, <date> (S5 PR C): the trophy, medal, podium, award and Captain Joulz renders.
import { Captain, MedalArt, PodiumBlock, Trophy } from "../src/design/art";
import { MEDAL_BOX, TROPHY_BOX } from "../src/design/art/markup";
import { PODIUM_ART_DIR, podiumRender } from "../src/design/art/podiumArt";
import { AWARD_ART_DIR, CAPTAIN_RENDER_DIR, MEDAL_ART_DIR, TROPHY_ART_DIR, awardRender, captainRender, medalRender, trophyRender } from "../src/design/art/trophyArt";
import { AWARD_ART, CAPTAIN_RENDER_ART, MEDAL_ART, PODIUM_ART, PODIUM_ART_SIZE, TROPHY_ART, TROPHY_ART_BYTES } from "../src/design/art/trophyArt.data";
```

and, just before the final `console.log` that prints `NOTE largest file ...`, add:

```ts
/* 5. the trophy, medal, podium, award and Captain Joulz renders (S5 lane E, PR C; changed with Joe's approval, <date>) */
{
  const fileOk = async (dir: string, name: string, hash: string | undefined, w: number, h: number, budget: number) => {
    const file = join("public", dir, `${name}.webp`);
    if (!existsSync(file) || !hash) return `${dir}/${name}: missing`;
    const bytes = readFileSync(file);
    const im = await loadImage(bytes);
    if (createHash("sha256").update(bytes).digest("hex").slice(0, 10) !== hash) return `${dir}/${name}: its hash isn't the URL's`;
    if (im.width !== w || im.height !== h) return `${dir}/${name}: ${im.width}×${im.height}, not ${w}×${h}`;
    if (bytes.length > budget) return `${dir}/${name}: ${bytes.length} bytes, over ${budget}`;
    return null;
  };
  const KB = 1024;
  const podiumH = (p: string) => PODIUM_ART_SIZE[p]?.[1] ?? 0;
  // Each folder: the table the app reads, and every file with its pixel size and byte budget (2x the largest draw).
  const PIECES: { dir: string; table: Record<string, string>; files: Record<string, [number, number, number]> }[] = [
    { dir: TROPHY_ART_DIR, table: TROPHY_ART, files: { bronze: [160, 192, 16 * KB], silver: [188, 238, 16 * KB], gold: [224, 317, 24 * KB], championship: [352, 430, 40 * KB] } },
    { dir: MEDAL_ART_DIR, table: MEDAL_ART, files: { gold: [128, 149, 12 * KB], silver: [128, 149, 12 * KB], bronze: [128, 149, 12 * KB] } },
    { dir: PODIUM_ART_DIR, table: PODIUM_ART, files: { "1": [640, podiumH("1"), 24 * KB], "2": [640, podiumH("2"), 24 * KB], "3": [640, podiumH("3"), 24 * KB] } },
    { dir: AWARD_ART_DIR, table: AWARD_ART, files: { fastest: [96, 96, 8 * KB], perfect: [96, 96, 8 * KB], comeback: [96, 96, 8 * KB] } },
    { dir: CAPTAIN_RENDER_DIR, table: CAPTAIN_RENDER_ART, files: { ready: [300, 400, 32 * KB], win: [300, 400, 32 * KB] } },
  ];
  let trophyBytes = 0;
  let trophyFiles = 0;
  const trophyBad: string[] = [];
  for (const { dir, table, files } of PIECES) {
    for (const [name, [w, h, budget]] of Object.entries(files)) {
      const why = await fileOk(dir, name, table[name], w, h, budget);
      if (why) trophyBad.push(why);
      else trophyBytes += statSync(join("public", dir, `${name}.webp`)).size;
    }
    check(Object.keys(table).sort().join() === Object.keys(files).sort().join(), `${dir} renders exactly ${Object.keys(files).sort().join(", ")}, nothing else`);
    check(readdirSync(join("public", dir)).length === Object.keys(files).length, `${dir} holds exactly its ${Object.keys(files).length} files`);
    trophyFiles += Object.keys(files).length;
  }
  check(trophyBytes === TROPHY_ART_BYTES, `the data file's total (${TROPHY_ART_BYTES}) is the files' (${trophyBytes})`);
  check(podiumH("1") > podiumH("2") && podiumH("2") > podiumH("3"), "the podium blocks step down: 1st taller than 2nd taller than 3rd");
  // Each component draws its render in the approved drawing's own box and width, so nothing in a layout moves.
  const boxOf = (b: { x: number; y: number; w: number; h: number }) => `viewBox="${b.x} ${b.y} ${b.w} ${b.h}"`;
  for (const k of ["bronze", "silver", "gold", "championship"] as const) {
    const html = renderToStaticMarkup(createElement(Trophy, { kind: k, size: 80 }));
    if (!html.includes(`href="${TROPHY_ART_DIR}/${k}.webp?v=${TROPHY_ART[k]}"`) || !html.includes(boxOf(TROPHY_BOX[k])) || !html.includes('width="80"') || !html.includes("data-trophy-render"))
      trophyBad.push(`${k}: the Trophy doesn't draw its render in the approved box`);
  }
  for (const [m, label] of [["gold", "1st"], ["silver", "2nd"], ["bronze", "3rd"]] as const) {
    const html = renderToStaticMarkup(createElement(MedalArt, { metal: m, size: 64 }));
    if (!html.includes(`href="${MEDAL_ART_DIR}/${m}.webp?v=${MEDAL_ART[m]}"`) || !html.includes(boxOf(MEDAL_BOX)) || !html.includes('width="64"') || !html.includes("data-medal-render"))
      trophyBad.push(`${label}: the medal art doesn't draw its render in the approved box`);
  }
  for (const pose of ["ready", "win"] as const) {
    const html = renderToStaticMarkup(createElement(Captain, { pose, size: 150 }));
    if (!html.includes(`src="${CAPTAIN_RENDER_DIR}/${pose}.webp?v=${CAPTAIN_RENDER_ART[pose]}"`) || !html.includes('width="150"') || !html.includes('height="200"'))
      trophyBad.push(`${pose}: Captain doesn't draw its render at the approved proportions`);
    check(existsSync(join("public", "art", `captain-joulz-${pose}.svg`)), `the approved Captain ${pose} SVG stays in place`);
  }
  for (const p of [1, 2, 3] as const) {
    const html = renderToStaticMarkup(createElement(PodiumBlock, { place: p }));
    if (!html.includes(`background-image:url(${podiumRender(p)?.href})`) || !html.includes("data-pod-render") || !html.includes(`aspect-ratio:640 / ${podiumH(String(p))}`))
      trophyBad.push(`${p}: the podium block doesn't draw its render at its proportions`);
  }
  // A piece without a render answers null, so its caller draws the approved flat art.
  check([trophyRender("none"), medalRender("none"), captainRender("none"), awardRender("none"), podiumRender(4)].every((v) => v === null), "a piece without a render answers null");
  for (const why of trophyBad) check(false, why);
  check(trophyBad.length === 0, `every trophy, medal, podium, award and Captain render is in place (${trophyFiles} files, ${trophyBad.length} problems)`);
}

```

**Result on the copy:** 2,915 passed, 0 failed (2,899 before). Copying silver's medal over gold's makes it fail on the hash, the
data file's total and the folder's "in place" line.

**When Joe picks So Close:** one more entry in `AWARD_ART`'s row, `close: [96, 96, 8 * KB]`.

## 2. `scripts/art-check.tsx`, section 6: two lines

**Why they fail without a change:** both read the flat SVG markup of a component, and the component now draws its render
when there is one. `art-check` still proves the 17 approved reward SVGs byte for byte (section 1) and the Medal's
accessible names, numbers, sizes and tie tag; only these two lines read what is drawn.

1. After the `/* 6. Medal and the art components */` loop's `const html = ...` line, replace:

```ts
  ok(html.includes("<svg") && html.includes(`--jz-metal-${metal}-1`), `Medal ${place} does not draw the ${metal} medal art`);
```

with:

```ts
  // Changed with Joe's approval, <date> (S5 PR C): the medal art is the approved drawing or its Blender render.
  ok(html.includes("<svg") && (html.includes(`--jz-metal-${metal}-1`) || html.includes(medalRender(metal) ?? "\0")), `Medal ${place} does not draw the ${metal} medal art`);
```

2. Replace:

```ts
ok(renderToStaticMarkup(<Trophy kind="championship" />).includes("CHAMPION"), "the championship trophy's plate");
```

with:

```ts
// Changed with Joe's approval, <date> (S5 PR C): the plate is in the approved drawing's markup or in its Blender render.
ok(renderToStaticMarkup(<Trophy kind="championship" />).includes("CHAMPION") || renderToStaticMarkup(<Trophy kind="championship" />).includes(trophyRender("championship") ?? "\0"), "the championship trophy's plate");
```

and add one import after the last one:

```ts
import { medalRender, trophyRender } from "../src/design/art/trophyArt";
```

**Result on the copy:** art-check 1,082 passed, 0 failed.

## 3. `scripts/fixtures/celebrations-off.json`: three entries re-recorded (found when the merged tree was checked, 30 Nov 2026)

**Why it fails without a change:** celebrations-check's browser pass (`scripts/celebrations-browser.ts`) compares each celebrations-off
screen's markup with this fixture, recorded on main. PR C changes three of those screens on purpose, so they differ:

- `podium`: the room's podium column now draws the place's block (`PodiumBlock`, `data-pod-block`, `data-pod-render`) with the name
  and total in its panel, in place of the flat step.
- `standings`: the 1st, 2nd and 3rd medals draw their render (`data-medal-render`) in the approved medal box.
- `final2`: each award's card draws its medallion beside the title (`data-award-art`) and the line under both.

Nothing else differs: `lobby3`, `reveal150` and `home` are byte-identical to what is recorded.

**The change:** the same routine re-recording as earlier PRs made, `bun scripts/celebrations-browser.ts --record-off`, which rewrites
only those three entries (3 insertions, 3 deletions in the file). Each edit would be marked in `scripts/celebrations-browser.ts`'s
header as `Changed with Joe's approval, <date> (S5 PR C): "podium", "standings" and "final2" re-recorded with --record-off ...`.

**Result on a throwaway copy of the PR C branch at d0ec8d6f:** after the re-recording, celebrations-check passes (10,958 checks,
91 browser checks); the copy was restored afterwards. Nothing under `scripts/fixtures/` has been changed on the PR branch.

## Other checks

None needs changing so far. With PR C's wiring in, these pass unchanged: first-impressions-check (the Captain's `CAPTAIN_ART`
paths and the approved copies are untouched), identity-screens-check, player-looks-check (the awards), standings-reveal-check
(the podium's selectors are kept: `data-podium-place`, `data-podium-step`, the medal as the step's child),
leaderboards-ui-check, player-strips-check, tournament-plates-check, badges-screens-check, identity-everywhere-check,
app-moments-check and design-lint-check. theme-check and no-wrap-check (the page screens) are run in full on the final
branch; any line they need will be added here before it is touched.
