# Identity art in Blender: handover for PRs C–E (S5, 29 Nov 2026)

This is for the fresh session that takes over session S5 after PR B. Read `CLAUDE.md`, `DESIGN.md` and
`docs/art/blender/README.md` first. Everything below was agreed with Joe in S5.

## Where things stand

| PR | What | Branch / head | State |
| --- | --- | --- | --- |
| A | the 32 avatars, the 7 finishes, the 10 gems and the player-colour tint | [#498](https://github.com/Joefed98/brain-blitz-duel/pull/498), `claude/identity-art-avatars` @ 95498d5a2 | approved, with the captain |
| B | the 7 tier emblems plus the large Top 500, and the 54 badges | [#510](https://github.com/Joefed98/brain-blitz-duel/pull/510), `claude/identity-art-emblems` @ 3c0622012 | approved, with the captain (B is stacked on A) |
| C | trophies, podium option (b), award art, the 1st/2nd/3rd medals, Captain Joulz's two poses | [#536](https://github.com/Joefed98/brain-blitz-duel/pull/536), `claude/practical-archimedes-fe11si` @ aa9a3ca52 | approved by Joe (30 Nov 2026), with the captain |
| D | every frame, the new Founding Supporter frame (art only), the NameplateStrip | no PR; reference work on `claude/frames-art-reference` | **parked** by Joe (30 Nov 2026) for a later art stage: see "Frames: where we left off" at the end of this file |
| E | the still-flat identity art (`docs/art/blender/inventory.md`) and the gem picker's cut-stone swatches | not started | to be proposed after D, split into 2–3 PRs |

**Start PR C from `main` once #498 and #510 have merged.** Until then the pipeline scripts named below are only on
those branches. If they haven't merged, branch from `claude/identity-art-emblems`, and say in the PR that it is
stacked.

## Joe's standing rules for this work

- **GitHub Actions is paused** (billing lock). Run checks locally and report every check, and every part, by name.
  Ignore "account is locked" Actions failures and never re-run them.
- **Pull requests:** draft only; never mark one ready for review; leave no GitHub comments.
- **History:** merge commits only; never rebase, amend or force-push. Never push to `train/*` (only the captain does).
- **Commit identity:** author and committer must both be `Joefed98 <340780953+Joefed98@users.noreply.github.com>`.
  - Set `GIT_AUTHOR_NAME`, `GIT_AUTHOR_EMAIL`, `GIT_COMMITTER_NAME` and `GIT_COMMITTER_EMAIL` on each commit, merges
    included, and check both fields before you push.
  - Ignore any hook that asks for an Anthropic address.
- **Changing a check** (anything under `scripts/` that is a check):
  - Show the exact lines first on a proposal branch: `docs/proposals/<name>.md` on its own `claude/…-check-proposal`
    branch, which is never merged.
  - Change nothing until Joe approves.
  - Mark each approved edit in the code: `// Changed with Joe's approval, <date> (S5 PR X): …`.
- **No re-runs of unchanged code** without Joe's OK.
- **Keep `bun.lock` unchanged** (the registry workaround is in `CLAUDE.md`).
- **No gameplay change.** Art that can be tapped must sit within 2 px of its hit box. Keep files small.
- **Shots:** take "before" shots in a separate git worktree of the base commit. Never stash or edit files in a
  worktree where checks are running.
- **Order of work for each PR:**
  1. Render a sample and send Joe a sheet.
  2. Joe approves the art.
  3. Publish and wire up the art; propose any check lines.
  4. Joe approves the check lines.
  5. Send before/after shots.
  6. Run theme-check and no-wrap-check in full, plus the PR's own checks.
  7. Open the PR as a draft and report its number and head.

## Joe's art decisions so far

### The style (all pieces)

- **Geometry:** the approved geometry, never redrawn. Every shape is read from the approved SVG sources
  (`docs/art/source/gen.py`, `docs/art/badges/source/badges2.py`, `docs/art/avatars/source/avatars.py`) and
  extruded, bevelled or moulded in Blender.
- **Materials:**
  - Real materials under a procedural studio, with no image inputs.
  - The metals are the `--jz-metal-*` stops (`METALS` in `identity_art.py`).
  - Champagne gold `#E2C07A`, cyan `#22E4FF`, ink `#06080F`.
- **The metal ladder:** matte → brushed → polished → live current. It tells the tiers apart and is reused for rarity.
- **No sparkles, and no rainbow, anywhere** (Joe, 28–29 Nov 2026). The look comes from cut, light, glow and current,
  never from stars or prism flashes.
- **Joulz's own language for the top pieces:** near-black navy, thick polished gold and thin electric cyan.
- **Small sizes:** every piece must read at its smallest app size (22–36 px). The sword icon is thickened
  (`HEAVY_ICONS`) to hold at 36 px.

### Avatars (PR A)

- **The figure:** "inflated", a height field raised from each approved outline, so the figure is a moulded
  vinyl-toy body with the visor and ridges on its surface.
  - The figure fills about 70 % of the disc (`AVATAR_FILL` 68 viewBox units, `MAX_SCALE` 1.5).
  - The avatar's own scene sits toned down on the well.
- **The player colour** is not rendered in 32 colours. Three passes are rendered per avatar: `tint-base` (white paint,
  no gloss), `tint-gloss` (clear coat only) and `tint-mask` (the helmet). The app draws the base, then multiplies the
  player colour inside the mask, then screens the gloss on top.
  - Neon Glow uses the same three passes.
  - The other finishes and the gems are rendered whole.
- **The finishes:** chrome, carbon, comic ink, holographic, wireframe, lightning core and Neon Glow.
  - Lightning Core keeps its live ring.
  - An unknown finish draws as none.

### Gems (PR A)

- **Plated:** the gem *becomes* the body. Joe chose option (b), a solid cut gem, over pavé (see
  `docs/art/blender/jewel/`). Each gem's look is set in `GEM_LOOK`:
  - Faceted translucent stones: rose quartz, ruby, amethyst, aquamarine and sapphire.
  - Diamond: colourless, IOR 2.42, with dispersion.
  - Amber: deep honey glowing from the middle under a glassy coat, not see-through.
  - Jade: a translucent marbled cut stone over a foil.
  - Pearl: nacre.
  - Obsidian: faceted, with a cool violet-blue glow (`#8EA2FF`) so it still radiates.
- **The glow** is baked inside the avatar's 100-unit box, so the layout and tap area never change.
  - It is a backlight round the silhouette in the gem's colour, plus bloom on highlights and a soft bloom on the
    disc's rim.
  - Its strength rises evenly in `GEMS` order, from 0.35 (Amber) to 1.0 (Diamond).
  - No sparkles (`n = 0` in `gem_post`).
- **The live shimmer:** a soft band of light sweeps the disc every few seconds (`src/design/identity/gemShimmer.ts`).
  It is clipped to the disc and off under reduced motion.

### Rarity colours (badges, PR B; reuse them for anything ranked by rarity)

The palette is `LOOK` in `scripts/identity-art/badge_build.py`. The metal is the rim and plate; the enamel is the
face. Earned badges are warm and bright, and they "pop" by rarity.

| Rarity | Metal | Enamel | Glow behind |
| --- | --- | --- | --- |
| Common | bronze (raised parts in a bright polished bronze) | `#7A2E10` | none |
| Rare | silver | `#0B7A52` | none |
| Epic | rich gold `gold-rich` (`#FFE7A8 #E0AE48 #C99232 #EECB72`) | `#8E1129` | `#FFC75A` |
| Elite | black nickel (obsidian), raised parts bright chrome `#C9CFEA` | `#4E1CB8` | `#A979FF` |
| Legendary | see below | near-black navy | cyan |

**Shapes** (`docs/art/blender/badge-shapes.md`, approved 28 Nov 2026):

- Round for skill, hexagon for streaks, shield for competition, the five-point star for collection.
- Slugs, names and rules are unchanged.

### The Legendary look (Joe, 29 Nov 2026), the template for every top-end piece

- **Face:** near-black navy enamel `#050B26`, roughness 0.35, a thin coat of 0.12 (so the softbox doesn't lift it to
  grey).
- **Rim:** a thick, bright, polished gold rim (`gold-rich`, tube 0.085 against the other rarities' 0.055).
- **Energy:** thin cyan arcs crackling round the rim (`current_arcs`, seeded from the slug, six arcs) and a soft cyan
  glow disc behind (radius 73, falloff 0.75).
- **Icon:** the hero. It is 1.12× larger, white-gold (`#FFFBEA #FFE3A0 #E2C07A #FFF0C4`), lit from within (emission
  `#FFD36B` at 0.8), with a dark outline, so it reads at 22 px.
- **Founding Player** keeps its lit cyan star face (emission `#38B8FF` at 2.2), its signature.
- **Box:** Legendary renders in the wider `LEGENDARY_BOX` (-14 -14 148 148) so the glow shows; the others use
  `BADGE_BOX` (-3 -3 126 126).

### Tier emblems (PR B)

- **The ladder:** the approved shields climb Spark → Charge → Volt → Surge → Storm → Lightning, along the metal ladder.
- **Volt:** rich gold with a dark bolt (ink `#050302`), not lemon yellow.
- **Lightning:** a thicker, brighter current and a cyan glow.
- **Top 500:** its own piece, never confusable with Lightning. A holographic body, a laurel wreath, a grand crown,
  violet current `#C08BFF` and its numbered plate.
  - A **large Top 500** (`top500-large`) replaces Lightning's emblem for Top 500 players, drawn by
    `<Emblem top500 />`. `data-tier` stays `lightning`.
- **Pips:** the emblem renders leave out the division pips; the app draws them under the shield.

### Already decided for PR C

- **Podium:** option (b), the wide block, from `build_podium_block` in `identity_art.py` (style sheet 2): brushed
  gold, a recessed panel for the name and total, the bolt engraved at the right end, the signature cuts. Option (a),
  three steps making a bolt, was not chosen.
- **The gold trophy:** the style-sheet render (`build_trophy_gold`) is the starting point. Bronze, silver and
  Championship follow the same build in their metals; Championship takes the Legendary language.
- **Captain Joulz:** only the approved poses exist, **ready** and **win** (`src/design/art/Captain.tsx`,
  `public/art/captain-joulz-*.svg`). Render those two; draw no new poses.

## Budgets and identity-art-check

`scripts/identity-art-check.ts` (no browser, about 10 s, shard `e` in `.github/ci/shards.ts`) proves every rendered
file. On 3c0622012 it gives 2,899 passed, 0 failed. Its rules:

1. **Avatars:**
   - 32 avatars × 22 files: three tint layers, three Neon Glow layers, six finishes and ten gems.
   - Each 280 × 280 and at most **24 KB** (the largest is about 21.5 KB), the set at most **9 MB**.
   - Each file's SHA-256 (first 10 hex characters) equals the `?v=` hash the app puts on its URL
     (`avatarArt.data.ts`).
   - `public/identity/avatars` holds exactly 704 files.
2. **Every avatar wrapper points at its images and nothing else:** the plain avatar at its three tint layers, each
   finish at its file(s), each gem at `gem-<id>`, and a finish takes a gem's place.
3. **The tinted composite** (worked out from the three files) matches a stored Chromium reference.
   - The reference is `scripts/fixtures/identity-art-reference.json.gz`, made by `bun scripts/identity-art-record.ts`,
     for colours -1, 0, 13 and 31.
   - It is compared in 10 × 10 px blocks: mean at most 1.5 and no block more than 12 off. Two colours must differ
     inside the mask.
   - Re-recording the reference is a check change: it needs Joe's approval.
4. **Badges and emblems** (added in PR B):
   - All 54 badges: 128 × 128, at most **16 KB** (the largest is 9.0 KB), and `badgeArtUrl` is the render.
   - The six tiers: 503 × 578, at most **64 KB** (the largest is 49 KB), and `<Emblem>` draws the render in the
     shield's box (`viewBox -10 -14 140 164`) at the requested width.
   - Top 500: 64 × 80, at most **8 KB** (3.2 KB). `top500-large`: 503 × 578, at most 64 KB (41.8 KB).
     `<Emblem top500>` draws it and marks `data-top500-emblem`.
   - Exactly those emblems exist. `REWARD_ART_BYTES` equals the files' total. `public/identity/badges` and `emblems`
     hold exactly 62 files.
   - A badge with no render keeps its approved SVG.

**PR C and D will need new sections here**, proposed first, the same way as PR B's:

- each new folder's file count, pixel size, byte budget and hash;
- that each component draws its render;
- the SVG fallback.

**Checks that pin the approved SVGs** and will need approved edits or a fallback-only route:

- `art-check` proves the 17 reward SVGs byte for byte, and the Medal.
- `first-impressions-check` proves `public/art/captain-joulz-*.svg` equal the approved files.

**Keep the approved SVGs in place** and add the render beside them, as PR B did with `rewardArt.ts` (a render, else the
SVG). Then these checks' assertions about the SVGs still hold, and only the lines that read what the component draws
need Joe's OK.

Other checks PR B had to change, with approval:

- `leaderboards-ui-check` (the Top 500 URL);
- `account-flow-check` (the Founding Player badge URL).

Expect the same kind of URL lines wherever PR C's and D's art is asserted, and grep the checks for the old file paths
before you start.

## The Blender pipeline, step by step

### Environment (once per session, outside the project)

```bash
S=<your scratchpad>
python3 -m venv $S/bpyvenv
$S/bpyvenv/bin/pip install bpy pillow numpy fonttools brotli
```

- **Versions in S5:** Python 3.13, `bpy` 5.3.0 (Blender as a Python module from PyPI), Pillow 13. No Blender app and
  no GPU: Cycles on the CPU (4 cores here).
- **Font:** the Archivo 900 static font for raised text. Make it from the self-hosted variable font:

```bash
$S/bpyvenv/bin/python -c "from fontTools.ttLib import TTFont; from fontTools.varLib import instancer; f=TTFont('public/fonts/archivo-var-latin.woff2'); i=instancer.instantiateVariableFont(f,{'wght':900,'wdth':100}); i.flavor=None; i.save('$S/archivo-900.ttf')"
```

- **Playwright and Chromium** are pre-installed. Scripts take `executablePath` from `CHROMIUM_PATHS` in
  `scripts/theme-screens.ts`.
- **Repository dependencies:** install them with the `bun.lock` registry workaround in `CLAUDE.md`, and confirm
  `git diff -- bun.lock` is empty.

### The scripts (`scripts/identity-art/`)

- `identity_art.py`: the shared library, plus the style-sheet pieces (`PIECES`).
  - Contents: colours (`hexc`, `METALS`, `RARITY`, `TIERS`), materials (`metal`, `enamel`, `obsidian`, `glow`),
    geometry (`slab`, `tube`, `lathe`, `Frame`, the SVG path readers), effects (`glow_disc`, `current_arcs`), the
    studio, `build_emblem`, `build_pin`, `build_trophy_gold`, `build_podium_block` / `_bolt`, and `reset` / `render`.
  - Renders are deterministic: a fixed seed and sample count, OpenImageDenoise, a procedural studio.
  - `python identity_art.py [piece…] --out=<dir> --size=512 --samples=96` renders style-sheet pieces as RGBA PNGs.
- `avatar-sources.ts` (`bun scripts/identity-art/avatar-sources.ts $S/avsrc`): writes the 32 avatars' drawings
  (`avatars.json`), the gems (`gems.json`) and each avatar's toned scene (`scene-<id>.png`, rasterised in Chromium),
  straight from `playerCardArt.data.ts`.
- `avatar_build.py <sources> <out> [ids…] [--variants=…] --px=280 --samples=64 [--font=…]`: the avatars.
  - Run one avatar per process (`for id in …; do …; done`), so Cycles' memory is freed between them.
  - Shapes are remeshed no finer than voxel/8; High Rise ran Cycles out of memory before that fix.
- `badge_build.py <out> [badge-<slug>|emblem-<tier>|emblem-top500|emblem-top500-large …] --font=$S/archivo-900.ttf
  --samples=64 [--ss=2]`: badges and emblems at the shipped sizes.
  - Use `--samples=24` for quick looks and 64 for the shipped set.
- `publish_avatars.py <renders> --px=280 [--check]` and `publish_rewards.py <renders> [--check]`: these encode WebP,
  write the files and write the hash data files.
  - Avatars go to `public/identity/avatars/<id>/<variant>.webp` (quality 88; the masks lossless greyscale) and
    `src/design/identity/avatarArt.data.ts`.
  - Badges and emblems go to `public/identity/badges/<slug>.webp` and `public/identity/emblems/<tier>.webp` (quality
    88) and `src/design/art/rewardArt.data.ts`.
  - `--check` rebuilds both in memory and fails if anything on disk differs. Run it before every commit.
- **Sheets for Joe:** `contact_sheet.py` (before/after at 36, 56, 96 and 168 px, dark and light pages; `--only`,
  `--before`), `gem_sheet.py` and `jewel_closeup.py`. Any Python with Pillow (the venv) runs them; screenshot the
  pages at DPR 2.

### Framing: the art never moves

Every piece is rendered with an **orthographic camera over the exact box the app draws it in** (`ortho(box, frame)` in
`badge_build.py`). The render then drops into the old drawing's place, and layout and tap boxes stay unchanged. The
boxes so far:

| Piece | Box | Pixels |
| --- | --- | --- |
| Avatar | the 100-unit viewBox | 280 × 280 |
| Badge | `BADGE_BOX` -3 -3 126 126 (Legendary: -14 -14 148 148) | 128 × 128 |
| Tier emblem | -40 -40 200 230 (the shield's -10 -14 140 164 with room for glow and rays) | 503 × 578 |
| Top 500 (small) | -40 -40 200 250 (`top-500.svg`'s viewBox) | 64 × 80 |

- **When an effect overflows the box** (the emblem's glow), draw the render inside an `svg` with the component's own
  viewBox, `overflow: visible`, and an `<image>` placed at the larger box (`EmblemRender` in `src/design/art/Art.tsx`,
  `EMBLEM_ART_BOX` in `rewardArt.ts`).
- **Size the pixels to twice the largest size the art is drawn at.** Measure it with
  `bun scripts/shots/identity-shots.ts --measure`.

### Wiring the app

- **Look-ups:** a small module answers each piece's render URL with `?v=<hash>`, or null, and the caller then draws the
  approved SVG. Examples: `badgeRender` / `emblemRender` / `top500EmblemUrl` in `src/design/art/rewardArt.ts`, and
  `avatarMarkup` in `src/design/identity/avatars.ts`.
- **Call sites:** `badgeArtUrl` in `src/lib/badges/catalogue.ts`, `PlayerCard.tsx`, `AccountParts.tsx`
  (`FOUNDING_BADGE_URL`), `BoardList.tsx` (`TOP500_EMBLEM_URL`), `RatedParts.tsx`, `TierLadder.tsx` and
  `PlayerBanner.tsx`.
- **Offline:** the worker keeps `public/identity/` lazily (`LAZY_MEDIA_DIRS` in `src/lib/offline/assets.ts`), so new
  folders under it need nothing extra.
- **Inline markup:** never pass a fresh `dangerouslySetInnerHTML` object on render (`CLAUDE.md` working rule 6).

## The shot gallery method

1. **Before:** take shots in a separate worktree of the base commit:
   `git worktree add $S/before <base> && cd $S/before && <install>`. Then run the shot tool there with `--tag=before`
   on its own port.
2. **After:** take shots on the branch with `--tag=after`.
3. **Tools** (not checks), all at 375 × 667 with DPR 2, dark and light, using the harness screens of
   `scripts/theme-screens.ts` and the area files:
   - `bun scripts/shots/identity-shots.ts --tag=… [--kind=avatar|reward] [--only=…] [--measure]`: every screen that
     draws the art, found by its own markup. Add a `--kind` for PR C's and D's art (trophies, medals, podium, frames,
     nameplates).
   - `bun scripts/shots/badges-earned-shots.ts --tag=…`: the badge collection with every badge earned, a shots-only
     fixture, so locked badges don't hide the finishes.
   - `bun scripts/shots/gem-sheet-shots.ts --tag=… [--root=<checkout>]`: the ten gems at 96 and 40 px.
4. **Close-ups:** for a close-up sheet of the art alone, use `contact_sheet.py`.
5. **Pair the frames:** pair before and after side by side (Pillow) into WebPs and write an `index.html`. Send it to Joe
   as one published page (Artifact) with a short note of what changed and what to look at. Only that page: never a
   stream of single images.
6. **Long runs:** a background shell runs for at most 2 hours. Split long runs, and re-run only the screens that are
   missing.
7. **What gets committed:** commit only what Joe asks to keep (`screenshots/identity-blender-nov-2026/` holds the style
   sheets). Raw frames stay in the scratchpad or `.shots/`.

### Running the page checks in parts

theme-check (48 parts) and no-wrap-check (63 parts) each start their own Vite server per part.

- **Batching:** run them three at a time, in batches that each finish within 2 hours. In S5 that was theme-check's 48
  in one batch (about 70 minutes) and no-wrap-check in two batches, 1–32 and 33–63.
- **The runner script** (save it as `$S/run-part.sh`, `chmod +x`, and `mkdir -p $S/pages`; S5's copy was `run-partC.sh`):

```bash
#!/bin/bash
cd /home/user/brain-blitz-duel; S=<your scratchpad>
spec=$1; f=${spec%@*}; part=${spec#*@}; tag=$(echo $spec | tr '/@.' '___')
timeout 1200 bun scripts/$f --part=$part > $S/pages/$tag.log 2>&1; code=$?
echo "$spec exit=$code fails=$(grep -c FAIL $S/pages/$tag.log)" >> $S/pages/summary.txt
```

- **Launching a batch:**

```bash
for k in $(seq 1 48); do echo "theme-check.tsx@$k/48"; done | xargs -P 3 -n 1 $S/run-part.sh
```

- **Reporting:** a part passes on `exit=0 fails=0`. Report every part by name.

## What PRs C, D and E contain

### PR C: trophies, podium, award art, medals and Captain Joulz

- **Trophies:** bronze, silver, gold and Championship (`Trophy`, `TROPHY_SIZES` in `src/design/art/Art.tsx`; markup in
  `markup.ts`), in the profile's trophy cabinet and on tournament results.
- **The podium:** option (b), the wide block, in place of the flat steps (`src/components/duel/Podium.tsx`; its
  styles are in `room-screens.css` and `leaderboards.css`; `BoardList.tsx` draws the leaderboard's top three). Each
  step keeps its name and total in the panel.
- **The award art:** the podium awards' art (Fastest Finger, Perfectionist, Comeback Kid, So Close; `src/components/duel/PodiumAwards.tsx`).
- **The 1st, 2nd and 3rd medals:** `Medal` / `MedalArt` in gold, silver and bronze. Keep the "=" tag for a shared
  place and the "1st" / "Joint 1st" labels.
- **Captain Joulz's two app poses, ready and win:** as renders beside `public/art/captain-joulz-*.svg`, used by
  `Captain.tsx`.
  - They are drawn on the empty, error, offline, first-open and onboarding screens (`EmptyState`, `ErrorState`,
    `OfflineState`, `AppErrorScreen`, `FirstOpen`), which follow automatically.
  - The earlier 3D celebration Captain (`cel3.*`) is not this. It should follow PR C's Captain before it is switched
    on (PR E).
- **Not in PR C:** the in-game Captain (`hero.renderer.ts`, canvas game art) is not part of this PR.

### PR D: frames and the nameplate strip

- **Every frame:** the 16 in `FRAMES` (`src/design/identity/playerCardArt.data.ts`, live map in `liveArt.ts`),
  `frame.championship` and the 7 season frames (`frame.s1-<tier>`, placeholder art today), in one consistent studio
  look. The earlier redraws were thinner and lit by a different studio.
- **Founding Supporter:** a new frame, art only. No catalogue or grant wiring unless Joe says so.
- **The NameplateStrip** (`src/design/identity/NameplateStrip.tsx`): its card band and frame with the new art, keeping
  every row's height, the name area and the "Hidden player" plain disc.

### PR E: the flat-art inventory and the gem picker (to be proposed after D, in 2–3 PRs)

- **Everything still flat in `docs/art/blender/inventory.md`:**
  - Never rendered: the Neon Bolt accessory, the Neon Captain Joulz special edition, 12 emotes, 4 celebrations, 5
    tile styles and 9 card arts.
  - Rendered but switched off: 6 emotes, 3 celebrations and 9 card arts, each needing Joe's verdict or a re-render in
    the S5 studio.
  - Game looks still drawn in code: 7.
  - The 78 Shop pictures and 27 look previews, re-shot from the renders (a script, no new art).
- **The Customise gem picker** (Joe, 28 Nov 2026): small rendered cut-stone swatches, each gem's own stone, in place of
  the plain colour dots, with locked ones dimmed and shown with the padlock.
- **Proposing the split:** propose the 2–3 PRs to Joe after D. Nothing in E starts before he chooses.

## Frames: where we left off (PR D, parked by Joe on 30 Nov 2026)

PR D was parked for a later art stage, to be picked up by a fresh session. **No PR was opened and nothing is wired into
the app.** Everything needed to resume is on `claude/frames-art-reference` (never to be merged as it is: it carries
PR C's commits, #536, because the frame builder imports `trophy_build.py`). Start from
`docs/art/blender/frames/README.md`: it says how to re-render, where the studio and lighting are set, and what is in each
folder. Round 2 renders are in `docs/art/blender/frames/renders/`, the Blender scenes in `scenes/`, and today's approved
drawings in `today/`.

### What was built

- **`scripts/identity-art/frame_build.py`**: all 18 frames (the 16 in `FRAMES`, which already include the seven Season 1
  frames, plus `frame.championship`) and the new Founding Supporter (`supporter`, Joe's pick: the gold crest, option A).
  Each frame is today's approved drawing, element for element (the sources' rects, paths, plates, facets and wings),
  drawn in real metal on a slimmer bar, rendered over the exact box the app draws it in (`-10 -10 320 132`, 960 × 396),
  with glow as a post-pass. Deterministic: a re-render is byte for byte the committed one.
- **Sample sheets** sent to Joe: round 1 (thick tubes, rejected) and round 2 (this state), built by
  `scripts/identity-art/frames_sheet.py`.

### Joe's review of round 2 (30 Nov 2026)

- **Approved as shown:** Gold, Obsidian, Founding Supporter crest A, Season 1 Lightning's frame and plate (its crackle
  aside).
- **To redo:**
  - **The crackle.** It reads as white twigs or roots, scattered and sprouting off the frame. It should be a thin, crisp
    arc along the rail, inside the bar's width, with one or two short forks, placed symmetrically, **the same pattern on
    every frame** that has current (Diamond, Founding, Season 1 Lightning, Top 500, Season 1 Top 500, the Championship).
    `edge_crackle` in `frame_build.py` is the code to replace; it was adapted from the Championship trophy's crackle,
    which is fine on a round cup but wrong along a straight rail.
  - **Diamond** must be icy platinum, not gold.
  - **No flat bolts beside real metal:** Founding's side bolts (the cyan flares) and the Championship's yellow bolts either
    side of the plate go, or become real metal.
  - **Top 500** in one metal (it is a platinum bar under gold lines, wings, crown and plate today in the render) with a
    clearer crown.
- **Still unreviewed:** Bronze, Silver, Plain, Neon Circuit and the other Season 1 frames (Spark, Charge, Volt, Surge,
  Storm, Top 500).
- **Joe's direction, unchanged:** classy, clean, elegant, orderly, beautiful, magnificent. No sparkles, no rainbow.

### Earlier decisions that still stand (round 1 review, 30 Nov 2026)

- Keep each frame's refined detailing from today's approved drawings (Gold's inner line, stepped deco corner brackets,
  fine dotted edge, chevron notches, and the equivalents on the others), rendered in real metal; the bar slimmer and more
  elegant, never a thick tube.
- Gold is `gold-rich` (the Volt emblem's and the trophies'), not yellow: the frame studio uses a lower overhead softbox
  (`OVERHEAD = 1.5`, against the badges' 3.2) so it reads amber.
- Plates (SEASON 1, TOP 500, CHAMPION, the Founding tab) are navy enamel, not grey, and sit where today's drawings put them
  (SEASON 1 and TOP 500 at the bottom centre, FOUNDER at the top centre).
- The Founding frame's tab is rendered blank: the app writes `FOUNDER #…` live over it (today's markup has a `<text>`
  with `{{founder}}`), so keep an SVG text overlay in the markup when the render is wired.
- Founding Supporter is the crest on the Legendary bar (option A). No catalogue or grant wiring unless Joe says so.
- Joe's PR D scope is unchanged: every frame, Founding Supporter (art only), and the `NameplateStrip` / mini card (their
  frame ends are the card's left and right 56 units of the same image, so check the renders at the strip's 44 px).

### What is left to do when this is picked up

1. Redo the items above, re-render, and send Joe a new sheet (`frames_sheet.py`), today and now side by side.
2. Review Bronze, Silver, Plain, Neon Circuit and the other Season 1 frames with Joe.
3. Size the files to the app's largest draw (measure with `identity-shots.ts --measure` and a new `--kind=frame`; the
   round 2 files are 960 × 396, about 540 KB for the 19 as WebP) and write the publish script and data file the other
   pieces have (`publish_frames.py`, a `frameArt.data.ts` of hashes, `--check`).
4. Wire each frame as the redrawn frames are (`<image href=… x="-10" y="-10" width="320" height="132">` in the frame's
   markup, `src/design/identity/redrawnArt.data.ts` and the switches in `src/config/cosmeticRedraws.ts`), keeping today's
   drawing as the fallback and the approved sources untouched. Check the Founding number overlay, the strip and mini
   card, and that no pinned check line changes without a proposal for Joe.
5. Before and after shots, theme-check and no-wrap-check in parts, the PR's own checks by name, a draft PR, as for A–C.

