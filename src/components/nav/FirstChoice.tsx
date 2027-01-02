import type { CSSProperties } from "react";

import { AppWordmark } from "@/components/brand/AppWordmark";
import { TermsLine } from "@/components/beta/TermsGate";
import { LoadingLine } from "@/design/components";
import { gameDisplayName } from "@/lib/duel/gameNames";
import { WELCOME_GAMES, type WelcomeKind } from "@/lib/firstOpen";
import { WELCOME_BLOCKS } from "../welcome/welcomeArt.data";

const CARDS: readonly { kind: WelcomeKind; title: string; say: string }[] = [
  { kind: "puzzle", title: "Puzzle", say: "Tap the numbers in order" },
  { kind: "arcade", title: "Arcade", say: "Drop blocks to fill rows" },
];

type Vars = CSSProperties & Record<`--${string}`, string | number>;

/** Three coins found and the next one in view: [number, from the left, up from the foot], on a tall and a short phone. */
const COINS = [
  { n: 1, at: "62px", tall: 50, short: 52 },
  { n: 2, at: "146px", tall: 98, short: 75 },
  { n: 3, at: "230px", tall: 48, short: 50 },
  { n: 4, at: "calc(100% - 46px)", tall: 146, short: 118 },
];
/** The well's two bottom rows (0: the gap), and the bar coming down over it. */
const ROWS = ["1672267045", "1772266055"];
const GAP = 7;

function CoinsArt() {
  return (
    <span aria-hidden="true" data-skin-off="" className="wl-art">
      <span className="wl-art ascend-field is-picture wl-coins">
        {COINS.map((c) => (
          <span
            key={c.n}
            className="wl-coin"
            style={{ "--at": c.at, "--tall": `${c.tall}px`, "--short": `${c.short}px` } as Vars}
          >
            <span className="ascend-coin" data-disc={c.n < 4 ? "done" : "todo"}>
              {c.n}
            </span>
          </span>
        ))}
      </span>
    </span>
  );
}

function BlocksArt({ early }: { early: boolean }) {
  const block = (value: string | number, row: number, col: number, bar = false) => (
    <img
      key={`${row}:${col}`}
      loading={early ? "lazy" : undefined}
      src={WELCOME_BLOCKS[Number(value)]}
      alt=""
      draggable={false}
      data-bar={bar ? "" : undefined}
      className="wl-block"
      style={{ "--row": row, "--col": col } as Vars}
    />
  );
  return (
    <span aria-hidden="true" data-skin-off="" className="wl-art">
      <span className="wl-trail" />
      {ROWS.flatMap((row, r) =>
        [...row].map((value, c) => (value === "0" ? null : block(value, r, c))),
      )}
      {[2, 3, 4, 5].map((row) => block(1, row, GAP, true))}
    </span>
  );
}

/** The same controls in the first HTML and in Practice. The server copy
 * has no game handlers. The boot listener holds one selection until Practice owns it. */
export function ChoiceCards({
  loading,
  onPick,
}: {
  loading: WelcomeKind | null;
  onPick?: (kind: WelcomeKind) => void;
}) {
  return (
    <>
      {CARDS.map(({ kind, title, say }) => (
        <button
          key={kind}
          type="button"
          className="wl-card"
          data-card={kind}
          data-aside={loading && loading !== kind ? "" : undefined}
          aria-busy={loading === kind || undefined}
          onClick={() => {
            // A second tap while its game is on the way changes nothing.
            if (loading !== kind) onPick?.(kind);
          }}
        >
          {kind === "puzzle" ? <CoinsArt /> : <BlocksArt early={!onPick} />}
          <span className="wl-words">
            <b className="wl-kind">{title}</b>
            <span className="wl-say">
              <b>{gameDisplayName(WELCOME_GAMES[kind])}</b>
              {say}
            </span>
            {loading === kind ? (
              <span className="wl-getting" data-welcome-getting="">
                <LoadingLine label="Getting your game" size={24} />
              </span>
            ) : null}
          </span>
        </button>
      ))}
    </>
  );
}

export function FirstChoice() {
  return (
    <div style={{ display: "none" }} data-first-choice="" data-shell-column="page" data-skin="play">
      <div className="wl-page">
        <div className="wl-top">
          <AppWordmark still />
          <button type="button" className="wl-signin" data-way="signin">
            Sign in
          </button>
        </div>
        <h1 className="wl-title">Puzzle or arcade?</h1>
        <ChoiceCards loading={null} />
        <div className="wl-foot">
          <div className="wl-ways">
            <button type="button" className="wl-way" data-way="room">
              Got a room code? <b>Join a room</b>
            </button>
            <button type="button" className="wl-way" data-way="skip">
              <b>Skip</b>
            </button>
          </div>
          <p className="wl-starting" role="status">
            Opening your choice… <a href="">Try again</a>
          </p>
          <TermsLine />
        </div>
      </div>
    </div>
  );
}
