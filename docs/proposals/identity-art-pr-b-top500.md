# PR B (S5): the large Top 500 emblem, the identity-art-check lines it needs

A proposal for Joe, never merged; nothing under `scripts/` changes until Joe approves these exact lines. Proved on a
throwaway copy of the check against `claude/identity-art-emblems` at 1622bdc5 (the copy deleted afterwards).

Joe (28 Nov 2026): put the large Top 500 render in, so the tiers ladder, the rank reveal and the other rated screens
draw it for Top 500 players. PR B now ships `public/identity/emblems/top500-large.webp` (503 x 578, 41.8 KB, inside
the 64 KB emblem budget), and `Emblem` takes an optional `top500` that draws it in Lightning's place; the ladder,
`RankEmblem` and the home banner pass it for a Top 500 player.

## `scripts/identity-art-check.ts`, section 4: three changes

**Why it fails without them:** the section allows the six tiers and the small Top 500 only ("nothing else", and 61
files on disk), and has no line for the new file. On the branch it fails exactly those: "the six tiers and Top 500
rendered, nothing else", "the data file's total" and "the 61 files and nothing else".

1. After:

```ts
  check(top500EmblemUrl() === `${EMBLEM_ART_DIR}/top500.webp?v=${EMBLEM_ART.top500}`, "the Top 500 emblem is its render");
```

add:

```ts
  // Changed with Joe's approval, <date> (S5 PR B): the large Top 500, drawn by the Emblem for Top 500 players.
  const big = await fileOk(EMBLEM_ART_DIR, "top500-large", EMBLEM_ART["top500-large"], 503, 578, 64 * 1024);
  if (big) rewardBad.push(big);
  else rewardBytes += statSync(join("public", EMBLEM_ART_DIR, "top500-large.webp")).size;
  const topHtml = renderToStaticMarkup(createElement(Emblem, { tier: "lightning", top500: true, size: 56 }));
  check(
    topHtml.includes(`href="${EMBLEM_ART_DIR}/top500-large.webp?v=${EMBLEM_ART["top500-large"]}"`) && topHtml.includes("data-top500-emblem"),
    "a Top 500 player's Emblem draws the large Top 500",
  );
```

2. Replace:

```ts
  check(Object.keys(EMBLEM_ART).sort().join() === [...TIERS, "top500"].sort().join(), "the six tiers and Top 500 rendered, nothing else");
```

with:

```ts
  // Changed with Joe's approval, <date> (S5 PR B): the large Top 500 too.
  check(Object.keys(EMBLEM_ART).sort().join() === [...TIERS, "top500", "top500-large"].sort().join(), "the six tiers, Top 500 and the large Top 500 rendered, nothing else");
```

3. Replace:

```ts
  check(onDisk === 61, `public/identity/badges and emblems hold the 61 files and nothing else (${onDisk})`);
```

with:

```ts
  // Changed with Joe's approval, <date> (S5 PR B): 62 with the large Top 500.
  check(onDisk === 62, `public/identity/badges and emblems hold the 62 files and nothing else (${onDisk})`);
```

**Result on the copy:** 2,899 passed, 0 failed. Copying Volt's render over the large Top 500 makes it fail (its hash,
the total).

## Other checks

None needs changing. On the branch with the large Top 500 in: art-check, rated-screens-check, rated-multi-check,
tournament-plates-check, seasons-screens-check, leaderboards-ui-check, player-strips-check, identity-everywhere-check,
badges-screens-check, design-lint-check, offline-media-refresh-check and leaderboards-check pass unchanged
(`data-tier` stays "lightning" for a Top 500 player; the new `data-top500-emblem` marks the art).
