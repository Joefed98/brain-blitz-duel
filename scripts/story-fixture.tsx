/**
 * Ranked story's fixtures for the screen harness (30 Dec 2026; docs/rated/story.md): the signed mockups' own cast and
 * numbers (draft PR 1010, final set), drawn by the app's components in the routes' shell, for theme-check and
 * no-wrap-check (scripts/screens/competitive.ts) and scripts/shots/competitive-shots.ts. The clip is a stored run from
 * scripts/fixtures/replay-runs.json, drawn by the game itself.
 */
import type { JSX } from "react";

import { CareerScreen } from "@/components/career/CareerScreen";
import { MatchReport } from "@/components/career/MatchReport";
import { PhoneShell } from "@/components/duel/PhoneShell";
import { GamePage } from "@/components/story/Mastery";
import { MomentPage, MomentsPage } from "@/components/story/Moments";
import { RivalMatch } from "@/components/story/RivalMatch";
import { RivalRecordPage } from "@/components/story/Rivals";
import { PastSeasonsPage, SeasonFinishPage, SeasonPage, SeasonStory } from "@/components/story/Seasons";
import { SharedMomentPage } from "@/components/story/SharedMomentPage";
import type { PuzzleData } from "@/lib/duel/types";
import type { RatedPlayer, RatedResult } from "@/lib/rated/backend";
import type { GameMastery, MatchStory, Moment, MomentDetail, MyStory, RivalRecord, SeasonFinish, SeasonNow, SharedMoment, Step } from "@/lib/rated/story";
import { tierFor, type TierId } from "@/lib/rated/tiers";

import { careerFixture, plate, RATE, reportFixture } from "./career-fixture";

const DAY = 86_400_000;
const TOP = { place: 402, players: 8940 };
/** What the harness page is handed: a run of Top Bins and a solved Crowns, from the stored ones. */
export interface StoryRuns {
  kick: { puzzle: PuzzleData; answer: string };
}

export function rivalFixture(long = false, wins = 13, losses = 9, seasons: [string, number, number][] = [["Season 3", 8, 5], ["Season 2", 3, 3], ["Season 1", 2, 1]]): RivalRecord {
  const t = (type: string, w: number, l: number) => ({ type, wins: w, losses: l });
  return {
    playerId: "p-finn", them: plate("finn", long), me: plate("me", long), wins, losses, played: wins + losses,
    latest: ["win", "win", "win", "loss", "win"],
    seasons: seasons.map(([name, w, l]) => ({ name, wins: w, losses: l })),
    mine: [t("freekick", 5, 0), t("wordsmith", 6, 2), t("queens", 3, 1)],
    theirs: [t("hover", 1, 5), t("snake", 0, 3), t("kakuro", 1, 3)],
  };
}

const L: Step[] = ["easy", "normal", "hard", "proven", "master"];
const game = (type: string, earned: number, average: number | null, o: Partial<GameMastery> = {}): GameMastery => ({
  type, earned: L.slice(0, earned), open: L, ranked: true, masterWins: earned === 5 ? 3 : 0, count: average === null ? 0 : 10, average, move: null, scores: [], top: null, friends: [], ...o,
});
const among = (place: number, rest: ["kez" | "finn" | "jo" | "bea", number, number][], mine: number, stars: number): GameMastery["friends"] => {
  const all = [{ them: plate("me"), me: true, average: mine, earned: L.slice(0, stars) }, ...rest.map(([id, average, n]) => ({ them: plate(id), me: false, average, earned: L.slice(0, n) }))];
  all.sort((a, b) => b.average - a.average);
  if (all.findIndex((f) => f.me) !== place - 1) throw new Error("fixture: the friends' order");
  return all;
};
const bins = (): GameMastery => game("freekick", 4, 174.1, { masterWins: 1, move: 3, scores: [168, 171, 173, 170, 174, 172, 166, 174, 173, 200], top: TOP, friends: among(1, [["kez", 172.6, 5], ["finn", 164.2, 3]], 174.1, 4) });
const apex = (): GameMastery => game("racing", 2, 168, { move: 2, scores: [161, 170, 165, 166, 172, 169, 171, 164, 168, 174], top: { place: 20, players: 84 }, friends: among(2, [["jo", 171.3, 3], ["bea", 159.8, 2]], 168, 2) });
const wave = (): GameMastery => game("wavefront", 3, 162.4, { move: 4, scores: [151, 158, 160, 163, 155, 166, 171, 162, 169, 169], top: { place: 9, players: 41 } });
const enough = (place: number, players = 1000) => ({ place, players });
const gamesOf = (few: boolean): GameMastery[] => {
  const top = (place: number) => (few ? enough(Math.ceil(place / 20), 80) : enough(place * 10));
  const list = [
    game("queens", 5, 191.2, { top: top(1), friends: among(1, [["kez", 170, 3]], 191.2, 5) }),
    game("wordsmith", 5, 184, { top: top(6), friends: among(1, [["kez", 170, 3]], 184, 5) }),
    game("flow", 4, 178.9, { masterWins: 2, top: top(11), friends: among(3, [["kez", 190, 3], ["jo", 182, 3]], 178.9, 4) }),
    { ...bins(), top: few ? enough(4, 80) : TOP },
    game("matchup", 4, 171.4, { masterWins: 0, top: top(22), friends: among(2, [["kez", 180, 3]], 171.4, 4) }),
    game("hover", 4, 149.6, { friends: among(4, [["kez", 170, 3], ["jo", 169, 3], ["finn", 168, 3]], 149.6, 4) }),
    { ...wave(), top: null },
    { ...apex(), top: null },
    game("rally", 1, null, { count: 2, scores: [150, 151] }),
  ];
  const more = ["tetra", "minesweeper", "kakuro", "snake", "sudoku", "slipstream", "ricochet", "matchup", "hillclimb", "bowling", "golf", "darts", "pong", "stampede"].filter((t) => !list.some((g) => g.type === t));
  return [...list, ...more.map((t) => game(t, 0, null, { count: 1, scores: [120] }))];
};

export const seasonFixture = (now: number): SeasonNow => {
  const startMs = now - 51 * DAY;
  const end = [...RATE.slice(0, 35), 1490];
  return {
    id: "s3", name: "Season 3", startMs, endMs: now + 4.6 * DAY, tier: tierFor(1490, null), rating: 1490, placement: { played: 5, of: 5 }, played: 41, won: 24, lost: 17,
    points: end.map((rating, i) => ({ rating, atMs: startMs + ((i + 0.5) / 35) * 47 * DAY })),
    friend: { them: plate("kez"), rating: 1534, place: 1 },
  };
};

const said = (o: Partial<Moment> & Pick<Moment, "id" | "type" | "kind" | "score">, at: number): Moment => ({ matchId: `m-${o.id}`, timeMs: null, won: true, gamesWon: 2, gamesLost: 1, game: 3, games: 3, atMs: at, pinned: false, clip: true, ...o });
export const momentsOf = (now: number): Moment[] => {
  const at = (d: number) => now - d * DAY;
  return [
    said({ id: "kick", type: "freekick", kind: "first200", score: 200 }, now),
    said({ id: "wave", type: "wavefront", kind: "ended_run", run: 4, score: 171 }, at(1)),
    said({ id: "crowns", type: "queens", kind: "fastest", score: 200, timeMs: 41_000, before: 47_000, gamesLost: 0, game: 2, games: 2, clip: false }, at(4)),
    said({ id: "slip", type: "slipstream", kind: "comeback", behind: [0, 1], score: 176 }, at(6)),
    said({ id: "moon", type: "ricochet", kind: "best", score: 178, before: 170 }, at(9)),
    said({ id: "gem", type: "matchup", kind: "higher_tier", tier: "storm", score: 200 }, at(15)),
    ...Array.from({ length: 35 }, (_, i) => said({ id: `x${i}`, type: (["tetra", "hover", "flow", "racing"] as const)[i % 4]!, kind: "swing", score: 160 + (i % 30), clip: i % 4 !== 2 }, at(20 + i))),
  ];
};

const END: Record<TierId, [label: string, rating: number, above: number, since: number]> = {
  spark: ["Spark I", 640, 12, 96], charge: ["Charge I", 1071, 31, 118], volt: ["Volt I", 1490, 78, 172], surge: ["Surge II", 1702, 91, 140], storm: ["Storm III", 1968, 97, 155], lightning: ["Lightning III", 2431, 99, 126], top500: ["Top 500", 2744, 99, 94],
};
export function finishFixture(now: number, tier: TierId = "volt", long = true): SeasonFinish {
  const [label, rating, above, since] = END[tier];
  return {
    id: "s3", name: "Season 3", startMs: now - 56 * DAY, tier, label, rating, above, played: 41, won: 24, lost: 17, placedAt: rating - since, placedLabel: tier === "volt" ? "Volt II" : null,
    run: { n: 6, week: 6 }, rival: { them: plate("finn", long), wins: 8, losses: 5, played: 13 }, moment: momentsOf(now)[0]!, seen: false,
  };
}
const past = (now: number): SeasonFinish[] => [
  { ...finishFixture(now), id: "s2", name: "Season 2", startMs: now - 112 * DAY, label: "Volt III", rating: 1330, won: 31, lost: 22, played: 53, seen: true },
  { ...finishFixture(now, "charge"), id: "s1", name: "Season 1", startMs: now - 168 * DAY, won: 12, lost: 9, played: 21, seen: true },
];

export function storyFixture(now: number, o: { few?: boolean; long?: boolean } = {}): MyStory {
  const games = gamesOf(!!o.few);
  return { me: plate("me", o.long), rival: rivalFixture(o.long), rivalOnline: true, rivalFriend: { id: "p-finn", name: plate("finn", o.long).name }, games, gameCount: 103, season: seasonFixture(now), finishes: past(now), moments: momentsOf(now) };
}

const rated = (id: "me" | "finn", rating: number, long: boolean): RatedPlayer => {
  const r = reportFixture(long ? "long" : "won", 0);
  const p = plate(id, long);
  const base = id === "me" ? r.match.me : r.match.them;
  const { card } = p;
  return { ...base, userId: `p-${id}`, username: p.name, playerNumber: p.playerNumber ?? null, look: { ...base.look, ...(card as object) } as RatedPlayer["look"], rank: { ...tierFor(rating, null), rating } };
};
export function resultFixture(now: number, long = false): RatedResult {
  const r = reportFixture("won", now);
  const g = (type: string, myScore: number, theirScore: number) => ({ ...r.games[0]!, type, myScore, theirScore });
  return {
    ...r,
    match: { ...r.match, me: rated("me", 1482, long), them: rated("finn", 1506, long), stakes: { win: 8, loss: 8 } } as RatedResult["match"],
    games: [g("wordsmith", 164, 151), g("hover", 131, 158), g("freekick", 200, 188)],
  };
}
const matchFixture = (now: number, long = false): MatchStory => ({ rival: rivalFixture(long), moment: momentsOf(now)[0]!, stars: { freekick: "proven" } });

export function detailFixture(now: number, runs: StoryRuns, kind: "clip" | "card", long = false): MomentDetail {
  const moment = momentsOf(now).find((m) => m.id === (kind === "clip" ? "kick" : "crowns"))!;
  return { moment, me: plate("me", long), them: plate("finn", long), tier: "volt", standing: kind === "clip" ? [1, 1] : [1, 0], run: kind === "clip" ? { ...runs.kick, look: null } : null };
}
export function sharedFixture(now: number, runs: StoryRuns, named: boolean): SharedMoment {
  const { moment } = detailFixture(now, runs, "clip");
  const me = plate("me", true);
  return { moment, name: me.name, colour: me.card.colour, avatar: me.card.avatarId, opponent: named ? plate("finn", true).name : null, standing: [1, 1], pick: 0, run: { ...runs.kick, look: null }, challenge: "ABCD2345" };
}

/** window.__harnessCareer.story: which page; `runs` the stored runs; `now` the page's clock. */
export function StoryHarness({ page, runs, long = false }: { page: string; runs: StoryRuns; long?: boolean }): JSX.Element {
  const now = Date.now();
  const nothing = () => undefined;
  const story = storyFixture(now, { few: page.endsWith("-few"), long });
  const result = resultFixture(now, long);
  const finish = (tier: TierId = "volt") => ({ finish: finishFixture(now, tier, true), me: plate("me", true), onBack: nothing, onPast: nothing, onShare: nothing });
  const career = (tab?: "games" | "rivals") => (
    <CareerScreen
      answer={{ ok: true, career: { ...careerFixture(now, long), season: "Season 3" } }}
      nowMs={now} onBack={nothing} onRetry={nothing} onPlay={nothing} onReport={nothing} onCareer={nothing} onBadges={nothing}
      story={story} onStory={nothing} {...(tab ? { startOn: tab } : {})}
    />
  );
  const gamePage = (g: GameMastery) => <GamePage game={g} tier="volt" onBack={nothing} onAll={nothing} onPlay={nothing} />;
  const report = (match: MatchStory) => <MatchReport result={result} nowMs={now} onBack={nothing} onNext={nothing} onRematch={nothing} onCareer={nothing} story={match} mine={story} onRival={nothing} onMoment={nothing} />;
  const moment = (kind: "clip" | "card") => <MomentPage detail={detailFixture(now, runs, kind, true)} nowMs={now} saved={false} onSave={nothing} onShare={nothing} busy={false} word={null} onBack={nothing} />;
  const pages: Record<string, () => JSX.Element> = {
    season: () => <SeasonPage season={story.season!} nowMs={now} onBack={nothing} onPlay={nothing} />,
    placing: () => <SeasonPage season={{ ...story.season!, rating: null, tier: null, points: [], placement: { played: 2, of: 5 }, played: 2, won: 1, lost: 1, friend: null }} nowMs={now} onBack={nothing} onPlay={nothing} />,
    finish: () => <SeasonFinishPage {...finish()} />,
    past: () => <PastSeasonsPage season={story.season} finishes={story.finishes} onNow={nothing} onFinish={nothing} tier="volt" onBack={nothing} />,
    rival: () => <RivalRecordPage record={story.rival!} result={result} tier="volt" nowMs={now} onBack={nothing} onReport={nothing} onNext={nothing} onRematch={nothing} />,
    before: () => <RivalMatch match={result.match} record={{ ...rivalFixture(long, 12, 9), latest: ["win", "win", "loss", "win", "win"] }} />,
    overview: () => career(),
    games: () => career("games"),
    "games-few": () => career("games"),
    rivals: () => career("rivals"),
    game: () => gamePage(bins()),
    "game-few": () => gamePage(apex()),
    "game-alone": () => gamePage(wave()),
    // A game that left Ranked (1 Jan 2027, docs/rated/roster-jan1.md): its stars, average and scores stay, and nothing asks for more.
    "game-left": () => gamePage({ ...bins(), ranked: false, open: L.slice(0, 4) }),
    "game-new": () => gamePage(game("snake", 0, null)),
    "game-master": () => gamePage(game("queens", 5, 191.2, { move: 1, scores: [190, 191, 188, 192, 193, 191, 190, 192, 193, 192], top: enough(10), friends: among(1, [["kez", 170, 3]], 191.2, 5) })),
    report: () => report(matchFixture(now, long)),
    clip: () => moment("clip"),
    card: () => moment("card"),
    album: () => <MomentsPage moments={story.moments} tier="volt" season={story.season} nowMs={now} onOpen={nothing} onBack={nothing} />,
    "album-none": () => <MomentsPage moments={[]} tier="volt" season={story.season} nowMs={now} onOpen={nothing} onBack={nothing} />,
    shared: () => <SharedMomentPage shared={sharedFixture(now, runs, false)} onPlay={nothing} />,
    "shared-named": () => <SharedMomentPage shared={sharedFixture(now, runs, true)} onPlay={nothing} />,
  };
  const [, tier] = /^finish-(\w+)$/.exec(page) ?? [];
  const [, told] = /^story-(\d)$/.exec(page) ?? [];
  return (
    <PhoneShell skin="profile" bare results slate>
      {told ? <SeasonStory {...finish()} nowMs={now} still from={Number(told) - 1} /> : tier ? <SeasonFinishPage {...finish(tier as TierId)} /> : (pages[page] ?? pages["season"]!)()}
    </PhoneShell>
  );
}
/** Home's strip: what each state needs in the story (window.__DUELZ_STORY__). */
export function homeStory(kind: string, now: number): MyStory {
  const s = storyFixture(now);
  const quiet = { ...s, rivalOnline: false };
  const early = { ...s.season!, endMs: now + 30 * DAY };
  if (kind === "rival") return s;
  if (kind === "rival-met") return { ...s, rivalFriend: null };
  if (kind === "season") return quiet;
  if (kind === "star") return { ...quiet, season: early, games: s.games.filter((g) => g.type === "freekick" || g.type === "queens") };
  return { ...quiet, season: early, games: [] };
}
