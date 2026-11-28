# PR B (S5, the badges and emblems): the check lines it needs

A proposal for Joe, never merged. Nothing under `scripts/` changes until Joe approves these exact lines. Each was
proved on a throwaway copy of its check against branch `claude/identity-art-emblems` with the 54 badges and 7 emblems
published (the copies deleted afterwards); the checks themselves are untouched.

What PR B changes in the app: `badgeArtUrl` (and the player card's badges, the Founding Player line) points at each
badge's render, `public/identity/badges/<slug>.webp`; the `Emblem` component draws its tier's render in the shield's
own box (`public/identity/emblems/<tier>.webp`, the division pips and Lightning's rank unchanged); the Top 500 emblem
in rows is its render (`public/identity/emblems/top500.webp`). The approved SVGs stay on disk, byte for byte, as the
fallback (badges-check and account-screens-check pin them and pass unchanged).

Two checks name today's SVG paths, so they need a line each. identity-art-check gains a section for the new files.
No `.github/ci/shards.ts` change: identity-art-check is already in shard `e`.

## 1. `scripts/leaderboards-ui-check.tsx`, line 149 (and one import)

**Why it fails:** it looks for `img[src="/art/emblems/top-500.svg"]`; the row now draws the render.

After line 50 (`const { setAccount } = await import("../src/lib/account/accountApi");`) add:

```ts
// Changed with Joe's approval, <date> (S5 PR B): the Top 500 emblem is its Blender render.
const { top500EmblemUrl } = await import("../src/design/art/rewardArt");
```

Replace line 149:

```ts
  check(rows[0]?.querySelector("[data-top500]")?.textContent === "Top 500 #1" && !!rows[0]?.querySelector('img[src="/art/emblems/top-500.svg"]'), "Top 500 #1 with its emblem");
```

with:

```ts
  // Changed with Joe's approval, <date> (S5 PR B): the Top 500 emblem is its Blender render.
  check(
    rows[0]?.querySelector("[data-top500]")?.textContent === "Top 500 #1" &&
      !!rows[0]?.querySelector(`img[src="${top500EmblemUrl()}"]`) &&
      /^\/identity\/emblems\/top500\.webp\?v=[0-9a-f]{10}$/.test(top500EmblemUrl()),
    "Top 500 #1 with its emblem (its render)",
  );
```

**Result on the copy:** 60 passed, 0 failed.

## 2. `scripts/account-flow-check.ts`, line 286

**Why it fails:** it expects the Founding Player image to be `/art/badges/founding-player.svg`; the welcome screen now
shows the render.

Replace:

```ts
    check((await page.locator("[data-account-number] img").getAttribute("src")) === "/art/badges/founding-player.svg", "with the approved Founding Player badge");
```

with:

```ts
    // Changed with Joe's approval, <date> (S5 PR B): the Founding Player badge is its Blender render.
    check(/^\/identity\/badges\/founding-player\.webp\?v=[0-9a-f]{10}$/.test((await page.locator("[data-account-number] img").getAttribute("src")) ?? ""), "with the Founding Player badge's render");
```

**Result on the copy:** 79 passed, 0 failed (on the branch as it stands, the unchanged check fails only this line).

## 3. `scripts/identity-art-check.ts`: a section for the badges and emblems

**Why:** the new files need what the avatars have: every one present, at its size, within a budget, hashed as its URL,
and each component pointing at it.

After line 26 (`import { BLOCK, PX, … } from "./identity-art-lib";`) add:

```ts
// Changed with Joe's approval, <date> (S5 PR B): the badge and emblem renders.
import { renderToStaticMarkup } from "react-dom/server";
import { createElement } from "react";
import { Emblem } from "../src/design/art";
import { BADGE_ART, EMBLEM_ART, REWARD_ART_BYTES } from "../src/design/art/rewardArt.data";
import { BADGE_ART_DIR, EMBLEM_ART_DIR, top500EmblemUrl } from "../src/design/art/rewardArt";
import { BADGES, badgeArtUrl } from "../src/lib/badges/catalogue";
```

Before the closing `console.log(\`NOTE largest file …\`)` line add:

```ts
/* 4. the badge and emblem renders (S5 PR B; changed with Joe's approval, <date>) */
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
  let rewardBytes = 0;
  const rewardBad: string[] = [];
  for (const b of BADGES) {
    const why = await fileOk(BADGE_ART_DIR, b.slug, BADGE_ART[b.slug], 128, 128, 16 * 1024);
    if (why) rewardBad.push(why);
    else rewardBytes += statSync(join("public", BADGE_ART_DIR, `${b.slug}.webp`)).size;
    if (badgeArtUrl(b.slug) !== `${BADGE_ART_DIR}/${b.slug}.webp?v=${BADGE_ART[b.slug]}`) rewardBad.push(`${b.slug}: badgeArtUrl isn't its render`);
  }
  check(BADGES.length === 54 && Object.keys(BADGE_ART).length === 54, `all 54 badges rendered (${Object.keys(BADGE_ART).length})`);
  const TIERS = ["spark", "charge", "volt", "surge", "storm", "lightning"] as const;
  for (const t of TIERS) {
    const why = await fileOk(EMBLEM_ART_DIR, t, EMBLEM_ART[t], 503, 578, 64 * 1024);
    if (why) rewardBad.push(why);
    else rewardBytes += statSync(join("public", EMBLEM_ART_DIR, `${t}.webp`)).size;
    const html = renderToStaticMarkup(createElement(Emblem, { tier: t, division: 2, size: 56 }));
    if (!html.includes(`href="${EMBLEM_ART_DIR}/${t}.webp?v=${EMBLEM_ART[t]}"`) || !html.includes('viewBox="-10 -14 140 164"') || !html.includes('width="56"'))
      rewardBad.push(`${t}: the Emblem doesn't draw its render in the shield's box`);
  }
  const top = await fileOk(EMBLEM_ART_DIR, "top500", EMBLEM_ART.top500, 64, 80, 8 * 1024);
  if (top) rewardBad.push(top);
  else rewardBytes += statSync(join("public", EMBLEM_ART_DIR, "top500.webp")).size;
  check(top500EmblemUrl() === `${EMBLEM_ART_DIR}/top500.webp?v=${EMBLEM_ART.top500}`, "the Top 500 emblem is its render");
  check(Object.keys(EMBLEM_ART).sort().join() === [...TIERS, "top500"].sort().join(), "the six tiers and Top 500 rendered, nothing else");
  check(rewardBytes === REWARD_ART_BYTES, `the data file's total (${REWARD_ART_BYTES}) is the files' (${rewardBytes})`);
  const onDisk = readdirSync(join("public", BADGE_ART_DIR)).length + readdirSync(join("public", EMBLEM_ART_DIR)).length;
  check(onDisk === 61, `public/identity/badges and emblems hold the 61 files and nothing else (${onDisk})`);
  check(badgeArtUrl("not-a-badge") === "/art/badges/not-a-badge.svg", "a badge without a render keeps its approved SVG");
  for (const why of rewardBad) check(false, why);
  check(rewardBad.length === 0, `every badge and emblem render is in place (${rewardBad.length} problems)`);
}
```

It checks: all 54 badges and the six tiers plus Top 500 rendered and nothing else; each file present, its hash the
URL's, at its size (badges 128 px, 2x the largest use, 56 px; emblems 503 x 578, 2x the rated reveal's 176 px over the
render's box; Top 500 64 x 80) and within its budget (16 KB, 64 KB, 8 KB); the data file's total; `badgeArtUrl` and
`top500EmblemUrl` pointing at the renders; the `Emblem` drawing its render in the shield's box at the asked width; a
badge without a render keeping its SVG.

**Result on the copy:** 2,898 passed, 0 failed (2,891 before). Copying one badge's file over another's makes it fail
(the hash and the total).

## The other checks, unchanged, on the branch with the renders published

Pass: art-check, badges-check, badges-screens-check, rated-screens-check, rated-multi-check, tournament-plates-check,
seasons-screens-check, identity-everywhere-check, identity-screens-check, identity-motion-check, cosmetics-motion-check,
account-screens-check, identity-art-check, offline-media-refresh-check, design-lint-check, friends-ui-check,
player-strips-check, leaderboards-check, battery-check, typecheck (src).

Fail only on the lines above: leaderboards-ui-check (line 149), account-flow-check (line 286).
