/**
 * The commentator's lines (Lane D, stage 11, 29 Nov 2026; docs/sound-cues/commentary.md): the TEXT of every new line and
 * the moment it belongs to. Each line's manifest slot plays its recording (Duelz v3, wired 5 Dec 2026; the slot was silent,
 * `url: null`, until then). Pure data: the selection and playback are
 * in commentary.ts; sound.ts and the manifest read the ids from here.
 *
 * Lines never name a player (a recording can't), never say a score and say only what the screen already shows.
 * `ms` is the length to aim for, the manifest's figure until a file's own length replaces it.
 */
export type CommentaryMoment =
  | "standingsPerfect"
  | "standingsTight"
  | "standingsPull"
  | "standingsFinal"
  | "standingsClimb"
  | "standingsSlip"
  | "podiumComeback"
  | "podiumLastRound"
  | "podiumDominant"
  | "duelLastRound"
  | "duelClose"
  | "duelDominant";

export interface CommentaryLine {
  id: `voice.cm.${CommentaryMoment}.${number}`;
  moment: CommentaryMoment;
  text: string;
  ms: number;
  /** Whether its recording is in public/sounds (false: a silent slot, `url: null`, until Joe records it). */
  recorded: boolean;
}

const line = <M extends CommentaryMoment, N extends number>(moment: M, n: N, text: string, ms: number, recorded = true) =>
  ({ id: `voice.cm.${moment}.${n}`, moment, text, ms, recorded }) as const;

export const COMMENTARY_LINES = [
  // Stage 9 PR 6 (6 Dec 2026): someone else's perfect round (your own 200 stays the announcer's). Not recorded yet
  // (Duelz v3, Joe's sound list): silent slots until their files are added and `false` dropped.
  line("standingsPerfect", 1, "A perfect round!", 1400, false),
  line("standingsPerfect", 2, "Flawless. Not a single slip!", 2200, false),
  line("standingsPerfect", 3, "That's as good as it gets!", 2000, false),
  line("standingsTight", 1, "Nothing between the top two!", 1973),
  line("standingsTight", 2, "It's neck and neck at the top.", 2594),
  line("standingsTight", 3, "Barely anything in it up front.", 2153),
  line("standingsPull", 1, "The leader is pulling away!", 2238),
  line("standingsPull", 2, "Can anyone catch them?", 1739),
  line("standingsPull", 3, "That's a commanding lead.", 1999),
  line("standingsFinal", 1, "One round left, and it's all to play for!", 3132),
  line("standingsFinal", 2, "Everything comes down to the last round.", 2750),
  line("standingsFinal", 3, "The final round decides it all!", 2653),
  line("standingsClimb", 1, "What a climb!", 1603),
  line("standingsClimb", 2, "Up the table you go!", 1751),
  line("standingsSlip", 1, "Tough round. Time to fight back!", 2906),
  line("standingsSlip", 2, "You've slipped. Claw it back!", 2682),
  line("podiumComeback", 1, "From the back to the front. What a comeback!", 3408),
  line("podiumComeback", 2, "Nobody saw that comeback coming!", 2535),
  line("podiumLastRound", 1, "Won it in the very last round!", 2383),
  line("podiumLastRound", 2, "A final-round finish!", 2145),
  line("podiumDominant", 1, "Total domination.", 1834),
  line("podiumDominant", 2, "A commanding win from start to finish.", 3198),
  line("duelLastRound", 1, "Decided in the final round!", 2158),
  line("duelLastRound", 2, "It all came down to the last one!", 2527),
  line("duelClose", 1, "That was close!", 1528),
  line("duelClose", 2, "It could have gone either way.", 1841),
  line("duelDominant", 1, "That was one-sided.", 1491),
  line("duelDominant", 2, "A commanding performance.", 1944),
] as const;

export type CommentaryVoiceId = (typeof COMMENTARY_LINES)[number]["id"];
export const COMMENTARY_VOICE_IDS: readonly CommentaryVoiceId[] = COMMENTARY_LINES.map((l) => l.id);

/** The manifest's slots for the lines: voice channel, each playing its recording (public/sounds/<id>.mp3, 5 Dec 2026). */
export const COMMENTARY_SLOTS = Object.fromEntries(
  COMMENTARY_LINES.map((l) => [l.id, { channel: "voice", frequency: 0, ms: l.ms, url: l.recorded ? `/sounds/${l.id}.mp3` : null }]),
) as Record<CommentaryVoiceId, { channel: "voice"; frequency: 0; ms: number; url: string | null }>;

/** Where each moment fires and when (docs/sound-cues/commentary.md has the same table). */
export const COMMENTARY_MOMENTS: Record<CommentaryMoment, { screen: "standings" | "podium" | "duel final"; when: string }> = {
  standingsPerfect: { screen: "standings", when: "Another player scored a perfect round (200) this round; your own 200 is the announcer's." },
  standingsTight: { screen: "standings", when: "From round 2 on, the top two totals are 0–8 points apart." },
  standingsPull: { screen: "standings", when: "From round 3, before the last: the leader is 120 or more points clear of second." },
  standingsFinal: { screen: "standings", when: "After the round before the last: the top two are within 40 points." },
  standingsClimb: { screen: "standings", when: "This player rose 2 or more places this round." },
  standingsSlip: { screen: "standings", when: "This player fell 2 or more places this round." },
  podiumComeback: { screen: "podium", when: "The winner was in the bottom half after round 2 (rooms of 4 or more, 4+ rounds)." },
  podiumLastRound: { screen: "podium", when: "The winner was not first before the last round." },
  podiumDominant: { screen: "podium", when: "The winner finished 150 or more points clear of second." },
  duelLastRound: { screen: "duel final", when: "Two players: the lead changed hands, or a level score was broken, in the last round." },
  duelClose: { screen: "duel final", when: "Two players: the totals are 6–15 points apart (1–5 is the photo finish)." },
  duelDominant: { screen: "duel final", when: "Two players: the totals are 100 or more points apart." },
};
