/**
 * The rules page per format (wave 4, W4b): plain words, marked as a draft until the legal adviser's note on coin
 * tournaments is in (the build plan's wave 4 decisions). The numbers come from src/config/tournamentConfig.ts, so
 * the page always says what the server does.
 */
import { AccountHead } from "@/components/account/AccountParts";
import { PhoneShell } from "@/components/duel/PhoneShell";
import { Panel, SectionHeader } from "@/design/components";
import {
  ARENA_MIN_ENTRANTS,
  ARENA_PAIR_DUELS,
  ARENA_TIMES_UK,
  ARENA_WINDOW_MIN,
  SCORE_ATTACK_COINS,
  SCORE_ATTACK_ROUNDS,
} from "@/config/tournamentConfig";
import { pickLabel, ROOM_PICKS } from "@/lib/duel/roomSettings";
import { KIND_LABEL, placeLabel, prizeLines, scoreAttackMaximum, scoreAttackRounds, smallestPaidField, type TournamentKind } from "@/lib/tournaments/rules";
import { CHAMPIONSHIP_RULES, CUP_RULES } from "@/lib/tournaments/eventRules";
import { KIND_ART, TournamentArt } from "./TournamentArt";

const time12 = (t: string) => {
  const [h, m] = t.split(":").map(Number) as [number, number];
  return `${((h + 11) % 12) + 1}:${String(m).padStart(2, "0")} ${h < 12 ? "am" : "pm"}`;
};

export function rulesFor(kind: TournamentKind): { title: string; lines: string[] }[] {
  const prizes = prizeLines(kind)
    .map((p) => `${placeLabel(p.from, p.to)}: ${p.coins.toLocaleString("en-GB")} coins${p.trophy ? ` and a ${p.trophy} trophy` : ""}, paid with ${p.minEntrants} or more entrants.`);
  const common = [
    { title: "Prizes", lines: [...prizes, "Prizes and trophies are fixed by Joulz. Entry fees are never pooled into prizes.", "Prizes are paid once, to your account, when the event finishes."] },
    {
      title: "Fair play",
      lines: [
        "Accounts only, one entry per person.",
        "Every score is the server’s own: the same games and the same deals for everyone.",
        "Tournaments never change your rating.",
        "Chat follows the rules for players who don’t know each other: under-18s and guests pick quick phrases.",
      ],
    },
  ];
  // The Category Cup and the Joulz Championship (W4c).
  if (kind === "category_cup") return [{ title: "How it works", lines: [...CUP_RULES] }, ...common];
  if (kind === "championship") return [{ title: "How it works", lines: [...CHAMPIONSHIP_RULES] }, ...common];
  if (kind === "arena")
    return [
      {
        title: "How it works",
        lines: [
          `Every day at ${ARENA_TIMES_UK.map(time12).join(" and ")} UK time. Free to enter.`,
          `For ${ARENA_WINDOW_MIN} minutes you can start back-to-back best-of-3 duels against other entrants near your level. A duel started in time is played to its end.`,
          "Win 2 points a duel. After two wins in a row, each win counts double until the streak breaks. A loss or a draw scores nothing and ends the streak.",
          `Only your first ${ARENA_PAIR_DUELS} duels against the same player count: a later one scores no points, streak or Joules.`,
          "Most points wins. Level on points: more duel wins, then the higher total score, then whoever got there first.",
          `It starts only with ${ARENA_MIN_ENTRANTS} or more entrants; otherwise it’s called off and we tell you when the next one is.`,
          `Prizes are paid only when ${ARENA_MIN_ENTRANTS} or more players have each played a duel.`,
        ],
      },
      ...common,
    ];
  const lengths = [...new Set(ROOM_PICKS.map(scoreAttackRounds))].sort((a, b) => a - b);
  return [
    {
      title: "How it works",
      lines: [
        "One a day, open for 24 hours from midnight UK time.",
        `Enter for ${SCORE_ATTACK_COINS} coins or a Score Attack ticket (a Category Cup ticket works too while the Category Cup is off).`,
        "Everyone plays the same games from the day’s featured category, once each.",
        ...lengths.map(n => {
          const categories = ROOM_PICKS.filter(p => scoreAttackRounds(p) === n).map(p => pickLabel(p));
          const days = n === SCORE_ATTACK_ROUNDS ? (lengths.length === 1 ? "All days" : "All other days")
            : new Intl.ListFormat("en-GB").format(categories);
          return `${days} have ${n} games worth up to ${scoreAttackMaximum(n)} points in total.`;
        }),
        "Highest total wins; a faster total time breaks a tie. Any number of players.",
        `With fewer than ${smallestPaidField("score_attack")} entrants there are no prizes, and every entry, coins or ticket, is given back when it closes. Places still stand.`,
        "If it doesn’t run, every entry is refunded in full.",
      ],
    },
    ...common,
  ];
}

/** The full rules (restyled in phase 2 step 3: the event's art, one title, a panel a section). */
export function TournamentRulesScreen({ kind, onBack }: { kind: TournamentKind; onBack: () => void }) {
  return (
    <PhoneShell bare skin="tournaments">
      <div className="tn-page" data-tournament-rules-page={kind}>
        <AccountHead title="Rules" onBack={onBack} />
        <header className="tn-rules-head">
          <TournamentArt name={KIND_ART[kind]} size={56} />
          <h1 className="tn-event-title">{`${KIND_LABEL[kind]} rules`}</h1>
        </header>
        <p className="tn-draft" data-rules-draft>
          Draft: these rules may change before tournaments open to everyone.
        </p>
        {rulesFor(kind).map((s) => (
          <section key={s.title} aria-label={s.title} className="jz-page-section">
            <SectionHeader title={s.title} />
            <Panel>
              <ul className="tn-how tn-how-pad">
                {s.lines.map((l) => (
                  <li key={l}>{l}</li>
                ))}
              </ul>
            </Panel>
          </section>
        ))}
      </div>
    </PhoneShell>
  );
}
