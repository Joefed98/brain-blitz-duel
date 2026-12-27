# Drawing sites and supporting styles

Batch source lines, including galleries, fallbacks and indirect references. Sizes in braces are caller expressions.

## src/components/career/MatchReport.tsx

```
202  <RankEmblem rank={after} size={36} />
188  <PlacementPips results={placementResults} of={of} />
```

## src/components/compete/TournamentsStrip.tsx

```
79  <Trophy kind="gold" size={44} label="" />
```

## src/components/duel/FinalResult.tsx

```
204  <PodiumAwards awards={awards} looks={looks} names={names} mySlot={mySlot} />
157  <DuelPlace label={outcome === "draw" ? "=1" : outcome === "win" ? "1st" : "2nd"} headline={line.headline} sub={line.sub} />
```

## src/components/duel/Onboarding.tsx

```
36  art: <KitArt name="trophy" />,
```

## src/components/duel/Podium.tsx

```
124  <Medal place={place} shared={shared} />
284  <PodiumCards steps mySlot={mySlot} top={top.map((r) =>
317  <Medal place={row.position} shared={mark?.shared} />
393  <PodiumAwards awards={awards} looks={looks} names={new Map(rows.map((r) =>
105  <PodiumBlock
```

## src/components/duel/PodiumAwards.tsx

```
4  import { awardRender } from "@/design/art/trophyArt";
52  const art = awardRender(award.id);
```

## src/components/duel/RoomPlayer.tsx

```
22  import { podiumRender } from "@/design/art/podiumArt";
293  const render = podiumRender(place);
```

## src/components/duel/RoundResultsTable.tsx

```
149  <Medal place={Number(mark.label.replace("=", ""))} shared={mark.shared} />
```

## src/components/duel/StandingsRow.tsx

```
82  <Medal place={row.position} shared={mark?.shared} />
```

## src/components/feed/FeedBits.tsx

```
6  import { emblemRender, top500EmblemUrl } from "@/design/art/rewardArt";
44  const src = tier === "top500" ? top500EmblemUrl() : emblemRender(tier);
```

## src/components/feed/FeedRows.tsx

```
27  <TierEmblem tier={row.tier} size={32} />
```

## src/components/feed/FeedSheet.tsx

```
81  <TierEmblem tier={tier} size={84} />
```

## src/components/home/PlayerBanner.tsx

```
350  <Emblem tier={tier} division={tier === "lightning" ? undefined : emblemDivision({ division: hero.division })} rank={hero.rank ?? undefined} size={76} marker={false} label={hero.label} className="hp-banner-emblem" top500={hero.tier === "top500"} />
468  {KIND_ART[hero.kind as TournamentKind] ? <TournamentArt name={KIND_ART[hero.kind as TournamentKind]} size={64} className="hp-banner-art" /> : null}
```

## src/components/leaderboards/BoardList.tsx

```
5  import { emblemRender, top500EmblemUrl } from "@/design/art/rewardArt";
48  export const TOP500_EMBLEM_URL = top500EmblemUrl();
54  <img src={TOP500_EMBLEM_URL} alt="" aria-hidden="true" width={16} height={20} />
70  <Medal place={rank} shared={shared} />
129  <Place rank={row.rank} shared={shared} />
337  <Medal place={row.rank} shared={shared} size="m" />
420  <Place rank={rank} shared={shared} />
431  const src = tier ? emblemRender(tier) : null;
432  return src ? <img ref={ref} className="lb-slim-tier" src={src} alt="" aria-hidden="true" width={20} height={20} data-row-tier={tier ?? ""} /> : null;
534  <RowTier tier={tier} ref={emblem} />
664  <Medal place={row.rank} shared={shared} />
326  <PodiumBlock
```

## src/components/moments/show/WinnerScene.tsx

```
7  import { trophyRender } from "@/design/art/trophyArt";
239  <Medal place={row.position} />
277  const mask = trophyRender("championship");
282  <span className="jz-scene-cup">
283  <Trophy kind="championship" />
285  <span className="jz-scene-cup-light" style={{ WebkitMaskImage: `url(${mask})`, maskImage: `url(${mask})` }}>
218  <PodiumBlock
```

## src/components/moments/stage/engine.ts

```
70  export const TIER_LIGHT: Record<string, string> = {
```

## src/components/moments/stage/scenes/rank.tsx

```
123  <LitPicture src={d.emblem} size={150} />
126  <P key={i} k={`p${i}`} w={46} h={9} className="mstage-bar">
21  const emblem = (e: Env) => (e.H < 700 ? 180 : 220);
35  <LitPicture src={d.oldEmblem} size={s} />
38  <LitPicture src={d.newEmblem} size={s} />
```

## src/components/moments/stage/stage.css

```
76  .mstage-bar { background: var(--jz-surface-3); }
77  .mstage-bar > i { position: absolute; inset: 0; background: var(--jz-text); transform-origin: 0 50%; }
/* Dodging by a grey g is times 1 / (1 - g): a card's third is times 1.5, a plate's or an emblem's 60 % is times 2.5 (pieces.tsx MOST). As see-through as the brightness asks; the nearer its most is to it, the truer a pale card's colours. */ .mstage-lt, .mstage-row-lt { background: color-mix(in srgb, white 33.333%, black); mix-blend-mode: color-dodge; }
.mstage-emblem-under { filter: blur(1.5px); -webkit-mask-image: linear-gradient(180deg, transparent 60%, #000); mask-image: linear-gradient(180deg, transparent 60%, #000); }
```

## src/components/rated/RatedHome.tsx

```
142  <UnplacedEmblem />
187  <RankEmblem rank={s.rank} size={76} />
150  <PlacementBoxes results={s.results} />
```

## src/components/rated/RatedMatchScreens.tsx

```
190  <RankEmblem rank={result.rating.after} size={44} />
409  <RankEmblem rank={reveal.rank} size={176} />
184  <PlacementBoxes results={result.placementResults!} />
```

## src/components/rated/RatedParts.tsx

```
22  <Emblem tier={emblemTier(rank.tier)} division={emblemTier(rank.tier) === "lightning" ? undefined : emblemDivision(rank)} rank={rank.rank ?? undefined} size={size} marker={marker} label={rank.label} top500={rank.tier === "top500"} />
```

## src/components/rated/TierLadder.tsx

```
26  <RankEmblem rank={rank} size={40} />
50  <Emblem tier={emblemTier(r.tier)} rank={r.tier === "top500" && here ? (rank?.rank ?? undefined) : undefined} size={56} marker={false} label={r.name} top500={r.tier === "top500"} />
```

## src/components/rated/TierMoment.tsx

```
11  import { TIER_LIGHT } from "@/components/moments/stage/engine";
16  import { ratedSeat, tierEmblem } from "@/lib/rated/momentSeat";
103  oldEmblem: tierEmblem(before),
104  newEmblem: tierEmblem(after),
105  oldC: TIER_LIGHT[before]!,
106  newC: TIER_LIGHT[after]!,
158  emblem: tierEmblem(move.after.tier),
159  c: TIER_LIGHT[move.after.tier]!,
```

## src/components/rated/VsFace.tsx

```
122  <RankEmblem rank={player.rank} size={28} />
122  <UnplacedEmblem />
```

## src/components/rated/multi/MultiScreens.tsx

```
62  <RankEmblem rank={seat.rank} size={28} />
171  <SeatEmblem seat={seat} />
394  <SeatEmblem seat={seat} />
404  <Medal place={row.place} shared={shared(row.place)} size="m" />
461  <SeatEmblem seat={seat} />
```

## src/components/seasons/SeasonNotice.tsx

```
62  <SeasonEmblem tier={shown.tier} mark={shown.mark} size={36} />
```

## src/components/seasons/SeasonSection.tsx

```
27  <Emblem tier={shield} size={size} marker={false} label={label} />
41  <SeasonEmblem key={`${h.season}:${h.grantedAt}:${i}`} tier={h.tier} mark={h.mark} size={size} />
60  <SeasonEmblem tier={peak.peak!} mark={peak.mark} size={36} />
76  <SeasonEmblem tier={h.tier} mark={h.mark} size={36} />
```

## src/components/tournaments/BigEventLive.tsx

```
97  {view.kind === "championship" && view.bracket.length ? <Bracket view={view} /> : null}
183  leading={<span className="tn-place" data-place="">{s.place}</span>}
```

## src/components/tournaments/TournamentArt.tsx

```
31  category_cup: "cup",
32  championship: "championship",
```

## src/components/tournaments/TournamentEvent.tsx

```
435  ) : isBigKind(ev.kind) && (ev.status === "live" || ev.status === "finished") && (entered || ev.kind === "championship") ? (
438  ) : ev.kind === "championship" && !entered ? (
484  <Medal place={p.from} />
629  <PodiumFace player={r.plate} />
635  <Medal place={r.place} />
410  <TournamentArt name={KIND_ART[ev.kind]} size={64} />
565  <span className="tn-place">{place}</span>
```

## src/components/tournaments/TournamentHub.tsx

```
399  <SeasonEmblem tier={h.tier} mark={h.mark} size={48} />
406  <Trophy kind={TROPHY_KIND[t.medal]} size={56} label={`${t.medal} trophy`} />
438  ...emblems.map((h, i) => ({ key: `season:${h.season}:${i}`, node: <SeasonEmblem tier={h.tier} mark={h.mark} size={44} />, kind: "season" })),
439  ...trophies.map((t) => ({ key: `trophy:${t.eventId}`, node: <Trophy kind={TROPHY_KIND[t.medal]} size={48} label={`${t.medal} trophy`} />, kind: "trophy" })),
440  ...podiums.map((p) => ({ key: `medal:${p.key}`, node: <Medal place={p.place} size="m" />, kind: "medal" })),
96  <TournamentArt name={KIND_ART[ev.kind]} size={52} />
114  <TournamentArt name={KIND_ART[ev.kind]} size={44} />
148  <TournamentArt name={KIND_ART[next.kind]} size={44} />
186  leading={<TournamentArt name={KIND_ART[ev.kind]} size={40} />}
235  <Row data-tournament-entry={entry.eventId} icon="sq" leading={<TournamentArt name={KIND_ART[entry.kind]} size={40} />} title={entry.title} sub={sub}>
```

## src/components/tournaments/TournamentRules.tsx

```
44  if (kind === "championship") return [{ title: "How it works", lines: [...CHAMPIONSHIP_RULES] }, ...common];
91  <TournamentArt name={KIND_ART[kind]} size={56} />
```

## src/components/tv/TvScreen.tsx

```
280  if (moment === "podium") return "Final standings";
306  moment === "podium" || moment === "winner"
385  if (moment === "podium" && view.standings.length > 3)
387  if (moment === "podium" || moment === "winner") return <Podium view={view} player={player} landAt={landAt} now={now} />;
580  <Medal place={s.position} size="s" />
657  <section data-tv-moment="podium" className="tv-moment">
684  <Medal place={s!.position} size="l" />
689  <Medal place={s!.position} size="l" />
```

## src/components/tv/tv.css

```
/* The podium: stage 8's show kit, laid out at its own size and scaled. */ .tv-podium-box { position: relative; flex: none; }
.tv-podium { position: absolute; top: 0; left: 0; display: flex; align-items: flex-end; justify-content: center; padding-bottom: 8px; transform-origin: top left; }
.tv-podium-place { display: flex; flex-direction: column; align-items: center; gap: 12px; }
.tv-podium-block { display: flex; width: 82%; flex-direction: column; align-items: center; justify-content: center; gap: 4px; border: 1px solid var(--jz-line); border-radius: 10px 10px 0 0; background: var(--jz-bg-raised); }
/* A gone player's step keeps its place; "Left" sits in the block's top corner, clear of the medal and total (F10). */ .tv-podium-block { position: relative; }
.tv-podium-block > .tv-left { position: absolute; top: 10px; right: 10px; font-size: 28px; }
.tv-podium-block[data-place="1"] { border-color: var(--jz-gold); }
.tv-podium-total { font-size: 56px; font-weight: 850; font-variant-numeric: tabular-nums; opacity: 0; transition: opacity var(--jz-slow) ease; }
.tv-podium-place[data-landed] .tv-podium-total { opacity: 1; }
.tv-podium-name { max-width: 100%; overflow-wrap: anywhere; text-align: center; font-size: 48px; font-weight: 850; line-height: 1.05; color: var(--jz-gold); }
.tv-podium-line { display: flex; align-items: center; gap: 16px; }
.tv-podium-block[data-place="1"] { gap: 0; padding: 6px 12px 8px; }
.tv-podium-rule { position: absolute; bottom: 0; }
.tv-podium .jzcard-full :is(.jzcard-full-title, .jzcard-full-sig, .jzcard-full-plate .jzcard-pill, .jzcard-full-con) { font-size: max(28px, calc(13 * var(--jzcard-u))); line-height: 1.12; }
.tv-podium .jzcard-full .jzcard-number { font-size: max(28px, calc(10 * var(--jzcard-u))); line-height: 1.3; }
.tv-podium .jzcard-full :is([data-card-pill="number"], .jzcard-full-sig[data-none], .jzcard-con-game[data-none]) { visibility: hidden; }
```

## src/components/welcome/WelcomeNext.tsx

```
59  <img key={id} src={`/identity/emblems/${id}.webp`} alt="" draggable={false} className="wl-pic" style={{ "--r": 222 - left, "--w": size, "--y": top - 86, "--down": "0px" } as Vars} />
```

## src/design/MotifsShowcase.tsx

```
65  <Emblem tier="lightning" size={96} />
68  <Trophy kind="gold" size={96} />
71  <MedalArt metal="gold" size={64} />
```

## src/design/art/Art.tsx

```
32  import { EMBLEM_ART_BOX, emblemRender } from "./rewardArt";
33  import { medalRender, trophyRender } from "./trophyArt";
131  const render = (top500 && emblemRender("top500-large")) || emblemRender(tier);
143  data-top500-emblem={top500 && render === emblemRender("top500-large") ? "" : undefined}
148  <EmblemRender href={render} width={size} />
164  const render = medalRender(metal);
172  <TrophyKind, string>
193  const render = trophyRender(kind);
196  <span data-jz="trophy" data-kind={kind} role="img" aria-label={label ?? TROPHY_NAMES[kind]} className={`jz-art${className ? ` ${className}` : ""}`}>
207  <TrophyKind, number>
```

## src/design/art/PodiumBlock.tsx

```
3  import { podiumRender } from "./podiumArt";
24  const render = podiumRender(place);
28  data-pod-block={place}
30  className={`pod-block${className ? ` ${className}` : ""}`}
35  {render && <span aria-hidden="true" className="pod-block-img" style={{ backgroundImage: `url(${render.href})` }} />}
```

## src/design/art/markup.ts

```
15  export type TrophyKind = "bronze" | "silver" | "gold" | "championship";
366  <TrophyKind, { x: number; y: number; w: number; h: number }>
372  <TrophyKind, { metal: MedalMetal; level: 0 | 1 | 2 | 3 }>
```

## src/design/art/podiumArt.ts

```
8  export const PODIUM_ART_DIR = "/identity/podium";
11  export function podiumRender(place: number): { href: string; width: number; height: number } | null {
```

## src/design/art/rewardArt.ts

```
8  export const EMBLEM_ART_DIR = "/identity/emblems";
23  export function emblemRender(tier: string): string | null {
29  export function top500EmblemUrl(): string {
30  return emblemRender("top500") ?? "/art/emblems/top-500.svg";
```

## src/design/art/trophyArt.ts

```
9  export const TROPHY_ART_DIR = "/identity/trophies";
10  export const MEDAL_ART_DIR = "/identity/medals";
11  export const AWARD_ART_DIR = "/identity/awards";
19  /** A trophy's render ("bronze" | "silver" | "gold" | "championship"), drawn in the approved TROPHY_BOX, or null. */
20  export const trophyRender = (kind: string) => url(TROPHY_ART_DIR, TROPHY_ART, kind);
23  export const medalRender = (metal: string) => url(MEDAL_ART_DIR, MEDAL_ART, metal);
26  export const awardRender = (id: string) => url(AWARD_ART_DIR, AWARD_ART, id);
```

## src/design/components/Medal.tsx

```
30  data-jz="medal"
38  <MedalArt metal={METAL[place]} size={MEDAL_PX[size]} />
49  data-jz="medal"
```

## src/design/components.css

```
/* ------------------------------------------------------------------ Medal */ .jz-medal { display: inline-flex; width: 22px; height: 22px; flex: none; align-items: center; justify-content: center; border-radius: var(--jz-round); color: var(--jz-text-2); font-family: var(--jz-font); font-size: var(--jz-size-caption); font-weight: var(--jz-weight-bold); font-variant-numeric: tabular-nums; line-height: 1; }
.jz-medal[data-size="m"] { width: 36px; height: 36px; font-size: var(--jz-size-label); }
.jz-medal[data-size="l"] { width: 64px; height: 64px; font-size: var(--jz-size-title); }
.jz-medal[data-size="m"]:not([data-medal]), .jz-medal[data-size="l"]:not([data-medal]) { border: 1px solid var(--jz-surface-2); }
.jz-medal[data-shared] { font-size: 10px; letter-spacing: -0.04em; }
/* 1st to 3rd: the approved medal art (design foundation F5), its width the size, 7/6 as tall. */ .jz-medal[data-medal] { position: relative; width: auto; height: auto; border: 0; border-radius: 0; color: var(--jz-on-metal); }
.jz-medal[data-medal] > svg { display: block; overflow: visible; }
.jz-medal-tie { position: absolute; right: -3px; bottom: -2px; display: inline-flex; min-width: 12px; height: 12px; align-items: center; justify-content: center; border: 1px solid var(--jz-art-edge); border-radius: var(--jz-round); background: var(--jz-text); color: var(--jz-on-metal); font-size: 10px; /* off the scale: the "=" glyph inside a 12 px tag */ font-weight: var(--jz-weight-bold); line-height: 1; }
.jz-medal[data-size="m"] .jz-medal-tie { min-width: 16px; height: 16px; font-size: var(--jz-size-caption); }
.jz-medal[data-size="l"] .jz-medal-tie { min-width: 22px; height: 22px; font-size: var(--jz-size-body); }
/* ------------------------------------------------------------------ Reward art (src/design/art: Emblem, Trophy, Badge) */ .jz-art { display: inline-flex; flex: none; flex-direction: column; align-items: center; gap: var(--jz-space-4); line-height: 1; }
.jz-emblem-rank { color: var(--jz-cyan); font-family: var(--jz-font); font-weight: var(--jz-weight-bold); font-variant-numeric: tabular-nums; }
```

## src/design/identity/PlayerCard.tsx

```
26  import { badgeRender, top500EmblemUrl } from "@/design/art/rewardArt";
539  return <img className="pcard-strip-tier" data-card-tier="top500" src={top500EmblemUrl()} alt="" width={16} height={20} draggable={false} />;
543  <Emblem tier={tier as Tier} size={18} marker={false} />
```

## src/design/identity/card/PlayerCards.tsx

```
25  import { badgeRender, emblemRender, top500EmblemUrl } from "@/design/art/rewardArt";
156  const src = tier === "top500" ? top500EmblemUrl() : emblemRender(tier);
292  <Emblem tier={player.rank.tier} />
438  {card && ((player.rank && layers.emblem) || pins.length) ? (
440  {player.rank && layers.emblem ? <Emblem tier={player.rank.tier} /> : null}
495  <Emblem tier={player.rank.tier} />
704  <Emblem tier={player.rank.tier} />
```

## src/design/identity/card/card.css

```
* so no frame glow or crackle reaches the row or podium beside it. */ .jzcard { position: relative; flex: none; overflow: hidden; color: var(--jz-card-ink); font-family: var(--jz-font); isolation: isolate; }
.jzcard-emblem { display: block; flex: none; object-fit: contain; }
.jzcard-full-plate .jzcard-emblem { width: calc(36 * var(--jzcard-u)); height: calc(44 * var(--jzcard-u)); }
.jzcard-mini-side .jzcard-emblem { width: calc(36 * var(--jzcard-u)); height: calc(44 * var(--jzcard-u)); }
/* A row shorter than the emblem over the pins (a tall-plate frame): the side column drawn smaller to fit it. */ .jzcard-row[data-fit] .jzcard-mini-side { gap: calc(4 * var(--jzcard-u) * var(--jzcard-fit)); }
.jzcard-row[data-fit] .jzcard-mini-side .jzcard-emblem { width: calc(36 * var(--jzcard-u) * var(--jzcard-fit)); height: calc(44 * var(--jzcard-u) * var(--jzcard-fit)); }
.jzcard-chip .jzcard-emblem { width: 16px; height: 20px; }
/* The strip along the band's bottom (Joe, 4 Dec 2026): avatar, name, "You" and emblem; the art shows clear above it. */ .jzcard-band-row { position: relative; z-index: 1; display: flex; flex: 1; min-width: 0; align-items: flex-end; gap: 10px; padding: 0 10px 5px 6px; }
.jzcard-band-row > .jzcard-emblem { margin-bottom: 1px; }
.jzcard-band .jzcard-emblem { position: relative; width: 22px; height: 28px; }
/* The step card (24 Dec 2026): a player on a podium step. Art, avatar and room colour over a dark name strip. */ .jzcard-step { --step-av: calc(min(var(--step-h) - 34px, 56px)); display: flex; width: 100%; height: var(--step-h); flex-direction: column; border-top: 3px solid var(--step-edge, var(--jz-line)); border-radius: 8px 8px 4px 4px; background: var(--jz-card-base); }
```

## src/design/identity/card/paintCard.ts

```
16  import { badgeRender, emblemRender, top500EmblemUrl } from "@/design/art/rewardArt";
629  const emblemSrc = (tier: string) => (tier === "top500" ? top500EmblemUrl() : emblemRender(tier));
792  await paintImage(ctx, emblemSrc(player.rank.tier), em);
793  out.emblem = toCanvas(card, k, em);
970  const emblem = !!player.rank && l.emblem;
1064  if (side.emblem && player.rank) {
1066  await paintImage(ctx, emblemSrc(player.rank.tier), em);
1067  out.emblem = toCanvas(card, k, em);
```

## src/design/motifs.css

```
* - The current texture: a very faint, slow drift of thin electric lines over a metal surface only (tier emblems, the * podium, trophies), blended so it shows on the bright metal and not on the dark panel round it; off under Battery * saver and reduced motion, paused off screen. */ .jz-motif { --motif-gold: var(--jz-gold); pointer-events: none; }
.jz-motif-podium { display: block; width: 96px; height: 72px; background: var(--jz-metal-gold); }
```

## src/design/motion/motion.css

```
[data-motion-settle][data-moment-enter] > :is([data-room-footer], [data-motion-still], [data-podium-actions], [data-practice-reveal-actions]):nth-child(n) { animation: none; }
```

## src/design/show.css

```
470  .jz-scene-cup {
477  .jz-scene-cup svg {
482  .jz-scene-trophy[data-lamp="dark"] .jz-scene-cup {
485  .jz-scene-trophy[data-lamp="lit"] .jz-scene-cup {
528  .jz-scene-cup-light {
539  .jz-scene-cup-light > span,
549  .jz-scene-trophy[data-lamp="lit"] .jz-scene-cup-light > span {
692  .jz-scene-cup,
695  .jz-scene-cup-light > span,
705  [data-battery-saver] :is(.jz-scene-cup, .jz-scene-rays, .jz-scene-glow, .jz-scene-cup-light > span, .jz-scene-win-light, .jz-scene-total),
/* ------------------------------------------------------------------ the winner reveal and podium, one scene (PR 3) */ .jz-scene { cursor: pointer; /* a tap skips to the settled frame */ }
.jz-scene-trophy { --cup-h: 146px; position: relative; display: flex; min-height: 0; flex: 0 1 auto; align-items: center; justify-content: center; padding: 6px 0 4px; }
.jz-scene-col[data-tall] .jz-scene-trophy { --cup-h: 196px; padding: 14px 0 10px; }
.jz-scene-trophy[data-lamp="dark"] .jz-scene-cup { filter: brightness(0.24) saturate(0.4); }
.jz-scene-trophy[data-lamp="lit"] .jz-scene-cup { filter: none; }
.jz-scene-trophy[data-lamp="lit"] .jz-scene-rays { opacity: 0.55; animation: jz-scene-rays 1600ms var(--jz-ease) var(--show-delay, 0ms) both; }
.jz-scene-trophy[data-lamp="lit"] .jz-scene-glow { opacity: 0.7; animation: jz-scene-glow 1600ms var(--jz-ease) var(--show-delay, 0ms) both; }
.jz-scene-trophy[data-lamp="lit"] .jz-scene-cup-light > span { animation: jz-scene-sweep 700ms ease-in-out var(--show-delay, 0ms) both; }
.jz-scene-podium { position: relative; display: flex; flex: none; align-items: flex-end; justify-content: center; gap: var(--jz-space-8); margin-top: auto; }
.jz-scene-col[data-two] .jz-scene-podium { gap: var(--jz-space-16); }
/* While the share sheet is up nothing celebrates over it (the podium's Captain and sparks wait under the sheet's scrim). */ html:has([data-share-sheet]) [data-celebration-layer] { visibility: hidden; }
```

## src/design/tokens.css

```
143  --jz-place-1: #E2C07A;
144  --jz-place-2: #D3DCEF;
145  --jz-place-3: #E2AB76;
648  --jz-place-1: #7A5C1C;
649  --jz-place-2: #4A5470;
650  --jz-place-3: #8A4F1C;
790  --jz-place-1: #E2C07A;
791  --jz-place-2: #D3DCEF;
792  --jz-place-3: #E2AB76;
```

## src/lib/feel/crackle.ts

```
4  * (public/identity/trophies/championship.webp): fine, jagged and branching, with a bright core. A strike is a thin line
```

## src/lib/feel/feel.css

```
* The crackle (lib/feel/crackle.ts), the one for the whole app: matched to the Championship trophy's (30 Nov 2026, Joe): * fine, jagged, branching strikes with a bright near-white core in a tight glow of their colour; each flickered once by * the component; ×12 (gold) a touch brighter. */ .feel-crackle { position: absolute; inset: 0; overflow: visible; color: var(--jz-cyan); }
* 4. bright yellow-white, fine branching crackle off the letters (lib/feel/crackle.ts, the trophy's look) and one * quick flash. * Reduced motion: each level's colours only, nothing moves. */ .feel-callout-word { position: relative; }
```

## src/lib/rated/momentSeat.ts

```
4  import { top500EmblemUrl, emblemRender } from "@/design/art/rewardArt";
29  export const tierEmblem = (tier: TierId): string => (tier === "top500" ? top500EmblemUrl() : emblemRender(tier)!);
```

## src/lib/share/cards/art.ts

```
7  import { podiumRender } from "@/design/art/podiumArt";
8  import { emblemRender } from "@/design/art/rewardArt";
60  const render = podiumRender(place);
66  const src = emblemRender(card.tier);
67  if (src) jobs.push(image(src).then((img) => void (out.emblem = img)));
```

## src/lib/share/cards/room.ts

```
53  const h = drawArt(c, assets.podium?.get(pi + 1), x, y, cw) || 0;
74  const medal = assets.medals?.get(pi + 1);
```

## src/lib/share/cards/series.ts

```
23  drawArt(c, assets.trophy, CARD_W / 2 - 115, 600, 230);
```

## src/lib/share/cards/weekly.ts

```
29  const img = assets.emblem;
```

## src/polish-layout/app-pages.css

```
/* A finishing place: medal discs for 1st to 3rd, an outlined number otherwise. */ .jz-place { display: inline-flex; width: 36px; height: 36px; flex: none; align-items: center; justify-content: center; border-radius: 50%; border: 1px solid var(--jz-surface-2); color: var(--jz-text-2); font-size: var(--jz-size-label); font-weight: 800; font-variant-numeric: tabular-nums; line-height: 1; }
```

## src/polish-layout/app-shell.css

```
* - Rooms, rounds, results, the podium and every game never have it (no data-tab-screen there). * app-shell-check, safe-area-screens-check, screen-bottom-check and desktop-geometry-check prove it. */ .app-tabbar { position: fixed; left: 0; right: 0; bottom: 0; z-index: 30; background: var(--screen-edge); border-top: 1px solid color-mix(in oklab, var(--border) 80%, transparent); padding-bottom: env(safe-area-inset-bottom, 0px); padding-left: env(safe-area-inset-left, 0px); padding-right: env(safe-area-inset-right, 0px); }
```

## src/polish-layout/feed.css

```
.fd-right > :is(.fd-badge, .fd-emblem):not(:last-child) { margin-block: -3px; }
.fd-emblem { object-fit: contain; }
/* The trophy (a tournament) or the add-a-friend mark, where a player's disc would be. */ .fd-round { display: grid; width: 40px; height: 40px; border-radius: 50%; background: color-mix(in srgb, var(--jz-cyan) 10%, var(--jz-lit-1)); box-shadow: inset 0 0 0 1px var(--jz-lit-line); place-items: center; }
```

## src/polish-layout/game-frame.css

```
* Intros, reveals, results, the lobby, the podium and the tab pages are untouched (none is `play`). */ /* ---------------------------------------------------------------- the header */ .game-frame-header { display: grid; grid-template-columns: minmax(0, 1fr) 48px minmax(0, 1fr); align-items: center; column-gap: 8px; height: 60px; flex-shrink: 0; font-family: var(--jz-font); }
```

## src/polish-layout/home-play.css

```
/* The Final's slanted lines behind the emblem. */ .hp-banner[data-hp-banner="placed"]::before, .hp-banner[data-hp-banner="placement"]::before { content: ""; position: absolute; top: 0; right: 0; z-index: -1; width: 128px; height: 96px; background: linear-gradient( 60deg, transparent 27%, var(--jz-navy-edge) 27% 28.2%, transparent 28.2% 31%, var(--jz-navy-edge) 31% 32.2%, transparent 32.2% 78%, var(--jz-navy-edge) 78% 79.2%, transparent 79.2% 82%, var(--jz-navy-edge) 82% 83.2%, transparent 83.2% ); opacity: 0.8; mask-image: linear-gradient(180deg, var(--jz-art-sheen), transparent); pointer-events: none; }
.hp-banner-emblem, .hp-banner-art { flex: none; }
```

## src/polish-layout/identity.css

```
.pcard-strip .pcard-strip-tier { display: inline-flex; flex: none; align-items: center; }
/* On a tight row the name comes first: badges (last first), then the tier emblem, dropped by CardStrip's fit take no room. */ .pcard-strip .pcard-strip-badges[hidden], .pcard-strip .pcard-strip-badges img[hidden], .pcard-strip .pcard-strip-tier[hidden] { display: none; }
/* The room podium's cards (RoomPlayer PodiumCards; stage 6 PR 7): 1st a 96 px mini card across the middle, 2nd and 3rd (and the two-player final's pair) 56 px mini cards side by side; each card keeps its own width. */ .room-podium-cards { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: var(--jz-space-8); margin: 0; padding: 0 var(--jz-space-4); list-style: none; }
.room-podium-card { min-width: 0; }
.room-podium-card { display: flex; justify-content: center; }
.room-podium-card[data-podium-card="1"] { grid-column: 1 / -1; }
.room-podium-open { display: block; padding: 0; border: 0; background: none; color: inherit; font: inherit; }
.room-podium-plain { display: flex; }
.room-podium-cards[data-pair] .room-podium-card[data-podium-card="1"] { grid-column: auto; }
.room-podium-cards[data-pair] .room-podium-plain { justify-content: center; }
.room-podium-cards[data-pair] .room-podium-plain .nameplate { flex-direction: column; align-items: center; gap: var(--jz-space-4); width: 100%; text-align: center; }
.room-podium-cards[data-pair] .room-podium-plain .nameplate-name.jz-fit { flex: 0 0 auto; width: 100%; }
/* A player who has gone (the rooms audit's F10): the "Left" tag sits on their podium card's top corner, out of the flow, so the page's layout is exactly as without it (every button where it was). */ .room-podium-box { position: relative; display: flex; min-width: 0; }
.room-podium-box > [data-left-tag] { position: absolute; top: calc(-1 * var(--jz-space-8)); right: calc(-1 * var(--jz-space-4)); z-index: 1; }
```

## src/polish-layout/leaderboards-final.css

```
.lbx .lb-rows .lb-place > .jz-medal { margin-right: 8px; }
/* The number is in the place column; the emblem stays on the band. */ .lbx .lb-rows .lb-top500 { display: none; }
```

## src/polish-layout/leaderboards.css

```
296  /* S5 PR C (Joe, 29 Nov 2026): the foot is the place's podium block (src/polish-layout/room-screens.css, .pod-block): the
299  .lb-podium-foot .pod-block {
304  .lb-podium-foot .pod-block > [data-jz="medal"] {
341  [data-layout="desktop"] .lb-podium-foot .pod-block {
446  .lb-slim-tier {
.lb-podium { display: flex; flex-direction: column; gap: var(--jz-space-12); margin: 0; padding: 0; list-style: none; }
.lb-podium-step { display: flex; min-width: 0; flex-direction: column; gap: var(--jz-space-8); }
.lb-podium-card { display: block; width: 100%; padding: 0; border: 0; background: none; color: inherit; font: inherit; text-align: left; }
button.lb-podium-card { cursor: pointer; }
.lb-podium-plain { display: flex; min-height: 72px; align-items: center; gap: var(--jz-space-12); padding: var(--jz-space-12) var(--jz-space-16); border-radius: var(--jz-radius-sm); background: var(--jz-surface); }
.lb-podium-foot { display: flex; align-items: center; justify-content: flex-start; gap: var(--jz-space-8); padding: 0 var(--jz-space-4); }
/* S5 PR C (Joe, 29 Nov 2026): the foot is the place's podium block (src/polish-layout/room-screens.css, .pod-block): the value, and the time where a board shows one, sit in its panel in the metal's own ink. The medal rests over its edge, so the block keeps 26 px clear above it. On a phone the three are stacked, so the block is capped, not full width. */ .lb-podium-foot .pod-block { width: min(100%, 168px); margin-top: 26px; }
/* The medal is the larger one here (36 px), resting over the block's edge. */ .lb-podium-foot .pod-block > [data-jz="medal"] { top: -24px; }
.lb-podium-foot .pod-panel { justify-content: center; gap: var(--jz-space-8); }
.lb-podium-foot .pod-panel .lb-time, .lb-podium-foot .pod-panel .lb-value { color: inherit; line-height: 1; }
.lb-podium-foot .pod-panel .lb-value { font-size: clamp(18px, 11cqw, 26px); }
.lb-podium-foot .pod-panel .lb-time { font-size: clamp(11px, 6.5cqw, 15px); font-weight: 700; }
.lb-podium { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); align-items: end; }
.lb-podium-step[data-podium-place="1"] { order: 2; }
.lb-podium-step[data-podium-place="2"] { order: 1; }
.lb-podium-step[data-podium-place="3"] { order: 3; }
[data-layout="desktop"] .lb-podium-foot .pod-block { width: 100%; }
PlayerBand: art showing above a strip with the avatar, name and tier emblem) across the whole middle, the score (and the Daily's time) on the right; no box round a band's row: a list holding bands loses its panel, its dividers and your row's fill (your place stays gold, the band carries "You"). Rows with no card and hidden players keep the disc. */ .lb-band { display: flex; width: 100%; min-width: 0; }
```

## src/polish-layout/moments.css

```
* Round results, standings, the podium, the final screen and the answer reveal: their sections arrive one after * another (60 ms apart, at most eight), each ending in place and visible. `fade` for the screens that slide their rows. */ [data-moment-enter] > * { animation: moment-rise 420ms cubic-bezier(0.2, 0.8, 0.2, 1) both; }
```

## src/polish-layout/profile.css

```
/* Joe's mix of Y2 and Y3 (plan section 2.1, mockup you-mixed-phone): the card large, the trophy shelf, three ring gauges, the strongest categories as bars, four quick tiles; a guest's one calm row. Today's esports look; tokens only. */ .pf-page[data-profile-page] .pf-card-block .pcard, .pf-page[data-profile-page] .pf-card-block [data-player-card] { width: 100%; }
/* The trophy shelf (TrophyShelf in TournamentHub.tsx). */ .tn-shelf { display: flex; min-height: 84px; align-items: center; gap: var(--jz-space-12); padding: var(--jz-space-12) var(--jz-space-16); }
.tn-shelf-row { display: flex; min-width: 0; flex: 1; align-items: center; gap: var(--jz-space-12); overflow: hidden; /* Whole pieces only (Joe, 1 Dec 2026: the 4th piece was half hidden behind the "Trophies 3" label): one line, as tall as the tallest piece (a 48 px trophy); a piece that does not fit wraps to a second line below it, which the clip hides, instead of being cut in half at the row's edge. */ flex-wrap: wrap; align-content: flex-start; height: 48px; }
.tn-shelf-piece { display: inline-flex; /* Every piece is one 48 px line tall (the row above wraps whole pieces and clips the second line). */ height: 48px; flex: none; align-items: center; justify-content: center; }
.tn-shelf-count { display: inline-flex; min-height: 44px; flex: none; align-items: center; gap: var(--jz-space-4); padding: 0; border: 0; background: none; color: var(--jz-text-2); font: var(--jz-type-label); white-space: nowrap; }
.tn-shelf-count:focus-visible, .pf-save-row:focus-visible { outline: 3px solid var(--jz-focus-ring); outline-offset: 3px; }
```

## src/polish-layout/rated-multi.css

```
60  .rm-points [data-first] { color: var(--jz-place-1); }
81  .rm-place[data-medal-place="1"] { color: var(--jz-place-1); }
82  .rm-place[data-medal-place="2"] { color: var(--jz-place-2); }
83  .rm-place[data-medal-place="3"] { color: var(--jz-place-3); }
Motion: none of its own (the podium entrance is wave 2's, in its own layer, skipped under reduced motion). */ .rm-screen { display: flex; flex-direction: column; gap: var(--jz-space-16); padding: var(--jz-space-16) var(--jz-page-pad) var(--jz-space-24); color: var(--jz-text); font-family: var(--jz-font); }
/* W3c's shared parts (rated.css): MatchChips, RatedCard, RankEmblem, the Joules line. */ .rm-screen[data-rated-multi="final"] [data-match-chips] { justify-content: center; }
.rm-emblem { display: inline-flex; flex: 0 0 auto; }
.rm-place[data-medal-place="1"] { color: var(--jz-place-1); }
.rm-place[data-medal-place="2"] { color: var(--jz-place-2); }
.rm-place[data-medal-place="3"] { color: var(--jz-place-3); }
.rm-podium { position: relative; }
.rm-steps-podium { display: grid; grid-template-columns: 1fr 1fr 1fr; align-items: end; gap: var(--jz-space-12); margin: 0; padding: 0; list-style: none; }
/* The equipped entrance: inside the podium's box only, never over the placings, never taking a tap. */ .rm-entrance { position: absolute; inset: 0; overflow: hidden; pointer-events: none; }
```

## src/polish-layout/rated-pages.css

```
beside its emblem and for the two sides' ratings, which ran over each other at 1280 px. */ [data-layout="desktop"] .rt-home.rt-ladder { grid-template-columns: minmax(304px, 5fr) minmax(0, 7fr); }
```

## src/polish-layout/rated-radar.css

```
/* The same rows with and without an opponent, whatever their tag or emblem, so nothing moves when they land. */ .rt-radar .rt-vs-top { grid-template-rows: 30px auto; }
```

## src/polish-layout/rated.css

```
/* The sealed emblem while placing (Stage 7 PR 3; it replaces mockup 11's dashed "?"). */ .rt-sealed { display: inline-flex; flex: none; }
.rt-vs-emblem { display: flex; flex: none; flex-direction: column; align-items: center; gap: var(--jz-space-4); }
.rt-reveal-emblem { animation: rt-slam 0.6s 0.2s var(--jz-ease) both; }
.rt-reveal-emblem, .rt-reveal-title, .rt-reveal-better { animation: none; transform: none; opacity: 1; }
.rt-ladder-emblem { flex: none; }
.rt-vs-emblem { flex-direction: row; justify-content: center; gap: var(--jz-space-8); }
* StageBackdrop's spotlight, the emblem settling up into place, one slow light crossing it (a brightened copy of the * emblem shown through a moving band, so the light stays on the metal), the words fading in. No bounce, no sparks. * Reduced motion and Battery saver: the finished frame (data-still, and the global rule). */ .rt-moment { position: fixed; inset: 0; z-index: 60; display: flex; flex-direction: column; padding: env(safe-area-inset-top, 0px) var(--jz-space-16) calc(env(safe-area-inset-bottom, 0px) + var(--jz-space-12)); background: var(--jz-bg); color: var(--jz-text); }
```

## src/polish-layout/results-final.css

```
623  .rsx-podium[data-steps] .pod-block {
.rsx .rsx-row > .jz-medal { justify-self: center; }
.rsx .rsx-row > .jz-medal:not([data-medal]) { background: none; color: var(--jz-text); font-size: var(--jz-size-label); }
.rsx .rsx-row :is(.jzcard-band-you, .jzcard-emblem, .jzcard-guest-tag) { display: none; }
.rsx-podium { display: grid; flex: none; margin-top: 4px; }
.rsx-podium > * { grid-area: 1 / 1; }
.rsx-podium[data-steps] .pod-column { padding-top: 0; }
.rsx-podium[data-steps] .pod-block { margin-top: 0; }
.rsx-podium .room-podium-cards[data-steps] { display: flex; align-items: flex-end; gap: 4px; padding: 0; }
.rsx-podium .room-podium-card { position: relative; flex: 1 1 0; flex-direction: column; }
.rsx-podium .room-podium-card::after { content: ""; aspect-ratio: var(--step-ratio, auto); }
.rsx-podium .room-podium-card:nth-child(2):not([data-place="1"]) .jzcard-step { height: 88px; }
.rsx-podium .room-podium-card:nth-child(3):not([data-place="1"]) .jzcard-step { height: 78px; }
.rsx-podium .room-podium-card:nth-child(n + 2):not([data-place="1"]) .jzcard-step { --step-av: 48px; }
.rsx-podium .room-podium-card:nth-child(1) { order: 2; }
.rsx-podium .room-podium-card:nth-child(2) { order: 1; }
.rsx-podium .room-podium-card:nth-child(3) { order: 3; }
.rsx-podium :is(.room-podium-open, .room-podium-plain, .room-podium-box) { position: relative; width: 100%; }
.rsx-podium .room-podium-card[data-place="1"]::before { content: ""; position: absolute; top: 40%; left: 50%; width: 210%; aspect-ratio: 1.5; background: radial-gradient(closest-side, color-mix(in srgb, var(--jz-gold) 34%, transparent), transparent); opacity: 0.6; pointer-events: none; transform: translate(-50%, -50%); animation: rsx-glow-settle 1500ms var(--jz-ease) both; }
.rsx-podium .room-podium-card[data-place="1"] .jzcard-step-window::after { content: ""; position: absolute; inset: -10% auto -10% 0; width: 45%; background: linear-gradient(90deg, transparent, color-mix(in srgb, var(--jz-glow) 80%, transparent) 50%, transparent); opacity: 0; pointer-events: none; animation: rsx-card-sweep 800ms ease-in-out 500ms both; }
.rsx-podium .room-podium-card::before, .rsx-podium .jzcard-step-window::after { animation: none !important; }
[data-battery-saver] .rsx-podium .room-podium-card::before, [data-battery-saver] .rsx-podium .jzcard-step-window::after { animation: none !important; }
.rsx .rsx-table > [data-podium-place-line] { padding: 4px 12px; }
.rsx-final-row:has(> .jz-medal[data-medal="1"]) .rs-total { color: var(--jz-gold-ink); }
/* The medals land with their sound: bronze, silver, gold. */ .rsx-finish[data-in-room] .rsx-final-row > .jz-medal[data-medal] { animation: podium-medal-drop 380ms var(--jz-ease) both; }
.rsx-finish[data-in-room] .rsx-final-row > .jz-medal[data-medal="3"] { animation-delay: 250ms; }
.rsx-finish[data-in-room] .rsx-final-row > .jz-medal[data-medal="2"] { animation-delay: 550ms; }
.rsx-finish[data-in-room] .rsx-final-row > .jz-medal[data-medal="1"] { animation-delay: 850ms; }
.rsx-finish[data-in-room] .rsx-final-row > .jz-medal[data-medal] { animation: none; }
.rsx-finish > :is([data-podium-awards], [data-room-challenge]) { margin-top: 14px; }
.rsx-podium { margin-top: 16px; }
.rsx-podium .room-podium-card .jzcard-step { --step-av: 52px; }
.rsx-podium .room-podium-card[data-place="1"] .jzcard-step { height: 118px; }
.rsx-podium .room-podium-card:nth-child(2):not([data-place="1"]) .jzcard-step { height: 110px; }
.rsx-podium .room-podium-card:nth-child(3):not([data-place="1"]) .jzcard-step { height: 98px; }
```

## src/polish-layout/room-screens.css

```
986  .pod-block {
992  .pod-block-img {
999  .pod-block[data-pod-block="1"] { --pod-ink: var(--jz-ink-gold); --pod-l: 8%; --pod-r: 21.8%; --pod-t: 13.6%; --pod-b: 24%; }
1000  .pod-block[data-pod-block="2"] { --pod-ink: var(--jz-ink-silver); --pod-l: 8%; --pod-r: 21.8%; --pod-t: 15.3%; --pod-b: 27.5%; }
1001  .pod-block[data-pod-block="3"] { --pod-ink: var(--jz-art-edge); --pod-l: 8%; --pod-r: 21.8%; --pod-t: 18.7%; --pod-b: 32.8%; }
1018  .pod-block .pod-panel .pod-total,
1019  [data-skin] .pod-block .pod-panel .pod-total {
1029  .pod-block[data-pod-block="3"] .pod-panel .pod-total,
1030  [data-skin] .pod-block[data-pod-block="3"] .pod-panel .pod-total {
1033  .pod-block > [data-jz="medal"] {
1043  .pod-block:not([data-pod-render]) {
1050  .pod-block[data-pod-block="2"]:not([data-pod-render]) { min-height: 34px; }
1051  .pod-block[data-pod-block="3"]:not([data-pod-render]) { min-height: 26px; }
1052  .pod-block:not([data-pod-render]) .pod-panel {
1059  [data-podium-step] > [data-jz="medal"] {
1062  [data-podium-step="3"] > [data-jz="medal"] { animation-delay: 250ms; }
1063  [data-podium-step="2"] > [data-jz="medal"] { animation-delay: 550ms; }
1064  [data-podium-step="1"] > [data-jz="medal"] { animation-delay: 850ms; }
1073  [data-podium-step] > [data-jz="medal"] {
[data-skin]:not([data-tab-screen]) .jz-medal { font-family: var(--jz-font); font-weight: 800; }
[data-podium-actions] > [data-share-button] { width: 116px; height: 52px; flex: 0 0 auto; }
waiting to land keeps its name and the total before the round, its medal, movement arrow and round points held back (the grid's 1st, 2nd and 4th cells); they fade in as the row lands. 1st place lands with one gold light sweep across its row (rs-sweep), as does the podium's gold block and medal. */ .rs-row[data-reveal] > div > :is(:nth-child(1), :nth-child(2), :nth-child(4)) { transition: opacity var(--jz-slow) var(--jz-ease); }
[data-podium-step="1"]::after { content: ""; position: absolute; inset: 0; z-index: 1; border-radius: inherit; background: linear-gradient( 105deg, transparent 38%, color-mix(in srgb, var(--jz-glow) 45%, transparent) 50%, transparent 62% ); background-size: 300% 100%; background-position: 100% 0; pointer-events: none; animation: rs-sweep 600ms var(--jz-ease) both; }
[data-podium-step="1"] { position: relative; }
[data-podium-step="1"]::after { animation-delay: 1250ms; }
* The podium block (S5 lane E, PR C; Joe's option (b), 29 Nov 2026): the place's Blender render (gold, silver, bronze) * with its recessed panel holding the player's name and total (`PodiumBlock`, src/design/art). The panel's place in the * image is measured from each render (--pod-*, the inset from the block's edges); the ink is the metal's own, so the * text reads on the panel at 4.5:1. The medal rests over the block's top edge (the column keeps 18 px clear above it). * Without a render the block is today's flat step. */ .pod-column { padding-top: 18px; }
.podium-award-line { font-size: 11px; line-height: 1.15; }
podium). The size is each panel's own height and width: a 5-character total (1,240) fits the panel's 70 % width. */ .pod-block .pod-panel .pod-total, [data-skin] .pod-block .pod-panel .pod-total { min-width: 0; overflow: hidden; color: inherit; font-size: clamp(16px, 17cqw, 34px); font-weight: 800; line-height: 1; text-align: center; white-space: nowrap; }
.pod-block > [data-jz="medal"] { position: absolute; top: -17px; right: 0; left: 0; width: fit-content; margin-inline: auto; z-index: 1; }
/* The podium's medals drop onto their blocks in turn: bronze, silver, then gold. */ [data-podium-step] > [data-jz="medal"] { animation: podium-medal-drop 380ms var(--jz-ease) both; }
[data-podium-step="3"] > [data-jz="medal"] { animation-delay: 250ms; }
[data-podium-step="2"] > [data-jz="medal"] { animation-delay: 550ms; }
[data-podium-step="1"] > [data-jz="medal"] { animation-delay: 850ms; }
[data-podium-step="1"]::after, [data-podium-step] > [data-jz="medal"] { animation: none; }
```

## src/polish-layout/seasons.css

```
/* Seasons (wave 4 W4d, docs/seasons/README.md): the season emblem's mark, the trophies row. Tokens only. */ .sn-emblem { position: relative; display: inline-flex; flex: none; flex-direction: column; align-items: center; }
```

## src/polish-layout/theme.css

```
/* Leaderboards: medal discs for the top three, big mono scores. */ .jz-score { font-family: var(--jz-font); font-weight: 700; font-variant-numeric: tabular-nums; letter-spacing: -0.02em; }
```

## src/polish-layout/tournaments-pages.css

```
* the angled cut, and the boards' podium of full cards. Tokens only; dark and light come from the tokens. */ .tn-art { flex: none; object-fit: contain; }
.tn-podium { display: grid; grid-auto-flow: column; grid-auto-columns: minmax(0, 1fr); align-items: end; gap: var(--jz-space-8); margin: 0 0 var(--jz-space-12); padding: 0; list-style: none; }
.tn-pod-step[data-podium-place="1"] { order: 2; }
.tn-pod-step[data-podium-place="2"] { order: 1; }
.tn-pod-step[data-podium-place="3"] { order: 3; }
.tn-podium[data-board-podium="1"] > .tn-pod-step, .tn-pod-step:not([data-podium-place="1"]) { padding-top: var(--jz-space-16); }
.tn-podium[data-board-podium="1"] > .tn-pod-step { padding-top: 0; }
.cp-board-skel-medal { flex: none; border-radius: 50%; }
```

## src/polish-layout/tournaments.css

```
* the live Arena, the Score Attack panel, the rules page and the trophy cabinet. Tokens only (DESIGN.md). */ .tn-page { display: flex; flex-direction: column; gap: var(--jz-space-20); min-height: 100dvh; padding: calc(env(safe-area-inset-top, 0px) + var(--jz-space-8)) var(--jz-page-pad) calc(env(safe-area-inset-bottom, 0px) + var(--jz-space-24)); background: var(--jz-bg); color: var(--jz-text); }
.tn-trophy { display: flex; flex-direction: column; align-items: center; gap: var(--jz-space-4); text-align: center; }
.tn-trophy-title { font-size: var(--jz-size-caption); line-height: var(--jz-line-caption); font-weight: var(--jz-weight-medium); color: var(--jz-text-2); }
```

## src/polish-layout/you.css

```
* Customise under the card, the trophy shelf lit as a cabinet shelf, the badges four across and stars by game. Tokens * only; dark and light come from the tokens. */ /* ------------------------------------------------------------------ Customise, the full width under the card */ .pf-card-block .pf-customise { width: 100%; }
.yu-medals { margin-top: calc(var(--jz-space-12) - var(--jz-section-gap)); }
/* ------------------------------------------------------------------ the trophy shelf, lit */ /* A soft light from above and a gold ledge the pieces stand on; drawn behind them, so the shelf's sizes (and trophy-shelf-fit-check's whole pieces) are unchanged. */ .pf-page .tn-shelf { position: relative; isolation: isolate; overflow: hidden; background: radial-gradient(70% 120% at 40% 0%, color-mix(in srgb, var(--jz-gold) 16%, transparent), transparent 70%), linear-gradient(180deg, var(--jz-surface) 0%, var(--jz-bg-raised) 100%); }
.pf-page .tn-shelf::after { content: ""; position: absolute; z-index: -1; right: var(--jz-space-16); bottom: 14px; left: var(--jz-space-16); height: 3px; border-radius: var(--jz-round); background: linear-gradient(90deg, transparent, var(--jz-gold-ledge) 12%, var(--jz-gold-ledge) 88%, transparent); box-shadow: 0 6px 12px color-mix(in srgb, var(--jz-gold) 22%, transparent); opacity: 0.8; }
```

## src/routes/challenge.tsx

```
693  <div data-challenge-screen="podium" className="contents">
694  <Podium rows={rows} looks={looks} awards={awards} mySlot={board.mySlot} results={board.results} roundOrder={board.roundOrder} isHost={false} busy={false} onPlayAgain={() =>
```

## src/routes/dev-design.tsx

```
57  const TROPHIES: TrophyKind[] = ["bronze", "silver", "gold", "championship"];
343  <Medal key={place} place={place} size={size} />
345  <Medal place={1} shared size={size} />
346  <Medal place={4} shared size={size} />
374  <Emblem key={tier} tier={tier} size={150} division={tier === "lightning" ? undefined : 2} rank={tier === "lightning" ? 37 : undefined} />
381  <Emblem key={division} tier="volt" size={64} division={division} />
388  <Emblem key={tier} tier={tier} size={28} marker={false} division={2} rank={37} />
402  <Emblem tier={tier} size={28} marker={false} label={rank} />
412  <Trophy kind={kind} />
419  <Trophy key={kind} kind={kind} size={56} />
```

## src/routes/duel.$code.tsx

```
1828  <Podium rows={standings(roomPlayers, results, duel.round_count ?? TOTAL_ROUNDS, undefined, tieRounds, scoringMode, knockoutMap).map((r) =>
1845  <PodiumCelebrations entries={celebrationEntries(standings(roomPlayers, results, duel.round_count ?? TOTAL_ROUNDS, undefined, tieRounds, scoringMode, knockoutMap))} />
1921  <PodiumCelebrations entries={celebrationEntries(standings(roomPlayers, results, duel.round_count ?? TOTAL_ROUNDS, undefined, tieRounds, scoringMode, knockoutMap)).filter((e) =>
```

## src/routes/profile.tsx

```
216  <TrophyShelf trophies={trophies} podiums={podiums} />
256  <RecordRow icon="medal" label="Medals" sub={`${medalCount} earned`} onClick={() => show("medals")} name="medals" />
346  <TrophyCabinet trophies={trophies} />
319  <span role="img" aria-label="Left before the end" data-place-disc="n" className="jz-place">
323  <PlaceDisc place={r.place} label={`${ordinal(r.place)} place`} />
```

## src/routes/tournament-rules.tsx

```
11  validateSearch: (search: Record<string, unknown>): { kind: "arena" | "score_attack" | "category_cup" | "championship" } => {
14  if ((k === "category_cup" || k === "championship") && TOURNAMENT_KINDS_ON[k]) return { kind: k };
```

## src/routes/tournament.tsx

```
48  onRules={(kind) => void router.navigate({ to: "/tournament-rules", search: { kind: kind === "score_attack" || kind === "category_cup" || kind === "championship" ? kind : "arena" } })}
```

## src/styles.css

```
podium footers above it are solid, so nothing scrolls into view through them. Under the chat bar the home-bar inset is the screen edge's black (as every screen's bottom strip, polish-layout/bottom.css), so content scrolling past never shows in the home-bar zone; a footer fades in over the 16px above it. */ .room-chat-bar::after { content: ""; position: absolute; left: 0; right: 0; top: 100%; height: env(safe-area-inset-bottom, 0px); background: var(--screen-edge); pointer-events: none; }
.podium-award-in { animation: podium-award-in 340ms cubic-bezier(0.2, 1.2, 0.4, 1) both; }
html[data-reduced-effects] .podium-award-in { animation: none; }
.podium-award-in { animation: none; }
```

## src/routes/tournaments.tsx

```
10  import { PlaceDisc } from "@/components/app/TabIcons";
192  <span role="img" aria-label="Left before the end" data-place-disc="n" className="jz-place">
196  <PlaceDisc place={r.place} label={`${ordinal(r.place)} place`} />
```

## src/components/app/TabIcons.tsx

```
93  export function PlaceDisc({ place, label }: { place: number; label: string }) {
95  <span role="img" aria-label={label} data-place-disc={place <= 3 ? place : "n"} className="jz-place">
```

## src/components/rated/ProfileRating.tsx

```
18  import { PlacementBoxes } from "./RatedParts";
42  <PlacementBoxes results={s.results} />
```

## src/components/career/CareerScreen.tsx

```
38  import { CareerFigure, CareerHead, GameArt, Move, PlacementPips, PlateDisc, PlateName, Rows, useShortScreen, WinMark } from "./CareerParts";
39  import { CareerRatingBox } from "./CareerRatingBox";
104  <CareerRatingBox rating={career.rating} tier={career.tier} season={career.season} />
195  <PlacementPips results={pips} of={placement.of} />
457  <CareerRatingBox rating={career.rating} tier={tier} season={null} />
```

## src/components/career/CareerParts.tsx

```
82  export function PlacementPips({ results, of }: { results: readonly ("won" | "lost" | "drawn" | "played")[]; of: number }) {
```

## src/components/results/ResultsHead.tsx

```
80  <div className="rsx-place" data-results-you="">
81  <span className="rsx-place-tile">
84  <span className="rsx-place-text">
88  {sub ? <span className="rsx-place-sub">{sub}</span> : null}
```

## src/components/daily/DailyYou.tsx

```
6  import { TournamentArt } from "@/components/tournaments/TournamentArt";
77  leading={<TournamentArt name="board" />}
```
