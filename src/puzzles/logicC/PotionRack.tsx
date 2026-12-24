import type { CSSProperties } from "react";

import { ColourMark } from "@/components/puzzles/ColourMark";
import { COLOUR_MARK_PATH } from "@/lib/colourMark";
import type { VialRules } from "@/lib/duel/agreed/vials";
import { tubeSortedCap, tubesCapacity, type TubeState } from "@/lib/duel/tubes";
import { useMoreContrast } from "@/lib/motion";
import "@/polish-logic/tubes-dec24.css";

/**
 * Polypotions' rack, the December 2026 look: capped glass flasks on two steel shelves, each colour one lit body of liquid.
 * Used by the play screen, the intro and the answer reveal; every part is css, so any number of flasks and layers is the
 * same picture. Look and finishes: src/polish-logic/tubes-dec24.css.
 */
const NAMES = ["red", "blue", "green", "purple", "pink", "orange", "brown", "yellow", "teal", "pearl"] as const;
const INKS = ["#dd4656", "#4199ec", "#6ad879", "#a973e8", "#ed81b7", "#ffa046", "#b57954", "#ffc649", "#50dccc", "#eeefe6"] as const;

/** A colour's liquid (also the pour's stream and the reveal's route). */
export function potionInk(colour: number): string {
  return INKS[colour % INKS.length]!;
}

/** Increase Contrast: each colour's own shape, in the order of NAMES. */
const MARKS = (["RED", "BLUE", "GREEN", "PURPLE", "PINK", "ORANGE", "BROWN", "YELLOW", "TEAL", "WHITE"] as const).map((c) => COLOUR_MARK_PATH[c]);

function PotionMark({ colour }: { colour: number }) {
  return (
    <svg aria-hidden="true" className="ptn-mark" viewBox="-12 -12 24 24">
      <ColourMark of={MARKS[colour % MARKS.length]!} size={20} />
    </svg>
  );
}

/** A flask's contents in words, bottom to top. */
function flaskLabel(index: number, tube: readonly number[], sorted: boolean, note: string, hidden?: ReadonlySet<string>): string {
  const layers = tube.map((colour, layer) => (hidden?.has(`${index}:${layer}`) ? "hidden" : NAMES[colour % NAMES.length]!));
  const contents = layers.length ? `${layers.join(", ")} on top` : "empty";
  return `Flask ${index + 1}: ${contents}${sorted ? ", corked" : ""}${note}`;
}

/** Bubbles in a finished flask: across (%), up (%), radius (px). */
const BUBBLES = [[22, 90, 3.6], [64, 86, 4.2], [40, 76, 3], [72, 68, 3.8], [28, 62, 2.4], [60, 55, 3.4], [36, 46, 2.6], [70, 40, 4.4], [24, 33, 3.8], [55, 27, 3], [68, 17, 2.4], [30, 13, 4], [50, 6, 2.6], [48, 82, 1.8], [76, 52, 1.6], [18, 49, 1.8], [62, 34, 1.6], [44, 14, 1.8]] as const;
const STAR = "M10 0 11.7 8.3 20 10 11.7 11.7 10 20 8.3 11.7 0 10 8.3 8.3Z";

export interface TubesProps {
  tubes: TubeState;
  lifted?: number | null;
  shake?: number | null;
  onTube?: ((tube: number) => void) | undefined;
  /** The intro and the reveal: a small rack that takes its own height. */
  compact?: boolean;
  example?: boolean;
  /** Compact: css length of one layer. */
  layerHeight?: string;
  /** The flask that was just poured into, and how many layers arrived. */
  poured?: { tube: number; count: number; key: number } | null;
  /** Flasks corked by the pour just made. */
  justCorked?: readonly number[] | undefined;
  /** Old Expert deals (`hidden`): layers not yet uncovered, as "flask:layer". */
  hiddenLayers?: ReadonlySet<string> | undefined;
  finish?: "win" | "loss" | null | undefined;
  /** How long the finish waits for the last pour to land (ms). */
  finishWait?: number;
  /** tubesRev 4: the marked spare with its uses left, and Expert's spare that takes one colour. */
  collar?: (VialRules & { left: number }) | undefined;
}

export function Tubes({ tubes, lifted, shake, onTube, compact, example, layerHeight, poured, justCorked, hiddenLayers, finish, finishWait = 0, collar }: TubesProps) {
  const marks = useMoreContrast();
  const capacity = tubesCapacity(tubes);
  const across = tubes.length <= 4 ? tubes.length : tubes.length <= 6 ? 3 : tubes.length <= 8 ? 4 : tubes.length <= 10 ? 5 : 6;
  const rows = Math.ceil(tubes.length / across);
  // The win starts at the flask filled last; the other corks go in turn after it.
  const corked = tubes.flatMap((tube, i) => (tubeSortedCap(tube, capacity) ? [i] : []));
  const first = poured && corked.includes(poured.tube) ? poured.tube : corked.at(-1);
  const chain = [...corked.filter((i) => i === first), ...corked.filter((i) => i !== first).reverse()];
  const step = Math.min(300, 1000 / Math.max(1, chain.length - 1));
  return (
    <div
      data-flasks={tubes.length}
      data-capacity={capacity}
      data-compact={compact ? "" : undefined}
      data-tubes-finish={finish ?? undefined}
      className="logic-potions ptn"
      style={{ "--cap": capacity, "--rows": rows, "--across": across, "--n": tubes.length, ...(compact ? { "--layer": layerHeight ?? "14px" } : null) } as CSSProperties}
    >
      {tubes.map((tube, index) => {
        const isLifted = lifted === index;
        const sorted = tubeSortedCap(tube, capacity);
        const mixed = new Set(tube).size > 1;
        const vial = collar && index === collar.vial.flask ? collar.vial : null;
        const only = collar?.only && index === collar.only.flask ? collar.only : null;
        const note = vial ? `, takes ${collar!.left} more ${collar!.left === 1 ? "pour" : "pours"}` : only ? `, takes ${NAMES[only.colour % NAMES.length]!} only` : "";
        const place = chain.indexOf(index);
        // A cork in the middle of the top row pops low, clear of the count above it.
        const low = index < across && Math.abs((index + 0.5) / across - 0.5) < 0.2;
        return (
          <button
            key={index}
            type="button"
            disabled={!onTube}
            onClick={() => onTube?.(index)}
            aria-label={flaskLabel(index, tube, sorted, note, hiddenLayers)}
            data-tubes-slot=""
            data-edge={index % across === 0 ? "start" : index % across === across - 1 || index === tubes.length - 1 ? "end" : undefined}
            className="ptn-slot"
          >
            <span aria-hidden="true" className="ptn-shelf" />
            {finish && sorted ? <span aria-hidden="true" className="ptn-pool" style={{ "--ink": potionInk(tube[0]!) } as CSSProperties} /> : null}
            <span
              data-flask={index}
              data-just-corked={justCorked?.includes(index) ? "" : undefined}
              data-lifted={isLifted ? "" : undefined}
              data-corked={sorted ? "" : undefined}
              data-mixed={mixed ? "" : undefined}
              className={`ptn-flask ${shake === index ? "animate-shake" : ""} ${isLifted ? "border-primary" : ""}`}
              style={{ ...(tube.length ? { "--ink": potionInk(tube[0]!) } : {}), ...(place >= 0 ? { "--d": `${Math.round(finishWait + (place ? 380 + place * step : 60))}ms` } : {}), ...(low ? { "--pop": 0.2 } : {}) } as CSSProperties}
            >
              {finish && sorted ? <span aria-hidden="true" className="ptn-halo" /> : null}
              <span className="ptn-glass">
                <span className="ptn-liquid">
                  {tube.map((colour, layer) => {
                    const arriving = poured?.tube === index && layer >= tube.length - poured.count;
                    const veiled = hiddenLayers?.has(`${index}:${layer}`) ?? false;
                    const top = layer === tube.length - 1;
                    return (
                      <span
                        key={arriving ? `${layer}-${poured?.key}` : layer}
                        className={`ptn-layer ${arriving ? "ptn-fill" : ""} ${veiled ? "logic-potion" : ""}`}
                        data-potion={NAMES[colour % NAMES.length]}
                        data-hidden-layer={veiled ? "" : undefined}
                        data-top={top ? "" : undefined}
                        data-meets={top || tube[layer + 1] !== colour ? "" : undefined}
                        style={{ ...(veiled ? {} : { "--ink": potionInk(colour) }), ...(arriving ? { "--fill": layer - (tube.length - poured!.count) } : {}) } as CSSProperties}
                      >
                        {veiled ? <b className="logic-potion-glyph">?</b> : marks ? <PotionMark colour={colour} /> : null}
                        {finish === "loss" && top && !sorted ? (
                          <svg aria-hidden="true" className="ptn-specks" viewBox="0 0 92 14">
                            <path d="M18 12h0M37 8.5h0M55 5.5h0M73 2.5h0" />
                          </svg>
                        ) : null}
                      </span>
                    );
                  })}
                </span>
                {finish === "loss" ? <span aria-hidden="true" className="ptn-dusk" /> : null}
                {finish === "win" && sorted ? <span aria-hidden="true" className="ptn-light" /> : null}
                {finish && sorted ? (
                  <span aria-hidden="true" className="ptn-bubbles">
                    {BUBBLES.map(([x, y, r], i) => (
                      <i key={i} style={{ left: `${x}%`, top: `${y}%`, "--r": r } as CSSProperties} />
                    ))}
                  </span>
                ) : null}
                {finish === "win" && sorted ? (
                  <span aria-hidden="true" className="ptn-streaks">
                    <i />
                    <i />
                    <i />
                  </span>
                ) : null}
              </span>
              {sorted ? <span aria-hidden="true" className="ptn-cork" /> : null}
              <span aria-hidden="true" className="ptn-cap" data-gold={vial || only ? "" : undefined}>
                {vial
                  ? Array.from({ length: vial.uses }, (_, i) => (
                      <i key={i} className="ptn-stud" data-spent={i >= collar!.left ? "" : undefined}>
                        {i >= collar!.left ? (
                          <svg viewBox="0 0 16 16">
                            <path d="M4.3 3.4 8 7.5 6 8.6 11.4 12.3" />
                          </svg>
                        ) : null}
                      </i>
                    ))
                  : null}
                {only ? (
                  <i className="ptn-seal" style={{ "--ink": potionInk(only.colour) } as CSSProperties}>
                    {marks ? <PotionMark colour={only.colour} /> : null}
                  </i>
                ) : null}
              </span>
              {finish === "win" && sorted ? (
                <>
                  <span aria-hidden="true" className="ptn-beam" />
                  <svg aria-hidden="true" className="ptn-flying" viewBox="0 0 60 20">
                    <path className="ptn-flying-side" d="M1 5.5v10Q30 21 59 15.5v-10Z" />
                    <path className="ptn-flying-band" d="M1 11.5Q30 17 59 11.5" />
                    <ellipse className="ptn-flying-top" cx="30" cy="5.5" rx="29" ry="4" />
                    <path className="ptn-flying-star" d={STAR} transform="translate(37 -8) scale(1 1.45)" />
                  </svg>
                  <svg aria-hidden="true" className="ptn-ticks" viewBox="0 0 74 12">
                    <path d="M1 1 5 5 3 6 8 10M73 1 69 5 71 6 66 10" />
                  </svg>
                  <svg aria-hidden="true" className="ptn-star" viewBox="0 0 20 20">
                    <path d={STAR} />
                  </svg>
                </>
              ) : null}
            </span>
          </button>
        );
      })}
    </div>
  );
}
