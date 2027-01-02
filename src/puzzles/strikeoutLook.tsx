import type { CSSProperties, Ref } from "react";

import { PlayCount } from "@/components/frame/Placement";
import { usePerformanceBox } from "@/components/roundEnd/performanceBox";
import { Burst } from "@/components/puzzles/wordScene/Burst";
import { between } from "@/components/puzzles/wordScene/WordScene";
import { timed, type SceneEnd } from "@/components/puzzles/wordScene/sceneEnd";
import { cellCss, cellFont, stageCell } from "@/components/puzzles/WordReveal";
import "@/polish-word/strikeout-look.css";

/**
 * Strikeout's December 2026 look (signed: word round 8, final-3, performance-box-2): cream keycaps on a quiet dark blue, no
 * cabinet; solved words mint; the strikes left as pips either side of their number; Solve its own yellow key. Display only,
 * drawn by the strikeoutRev 10 stage (strikeoutPlay.tsx).
 */

export interface StrikeoutPlace {
  /** The first row's panel top, a row's step, its panel and tile heights. */
  top: number;
  pitch: number;
  panel: number;
  tileH: number;
  tileW: number;
  gap: number;
  letter: number;
  buttons: number;
  keyH: number;
  keyGap: number;
  keys: number;
  w: number;
  h: number;
}

/** Where everything stands on the play screen, from the scene's size (signed: 390 × 792 and 375 × 615). */
export function strikeoutPlace(w: number, h: number, rows: number, cols: number): StrikeoutPlace {
  const keyH = Math.min(66, between(h, 55, 63));
  const keyPitch = Math.min(74, between(h, 62.5, 70));
  const keys = h - 14 - keyH - 2 * keyPitch;
  const buttons = keys - Math.max(48, Math.min(66, between(h, 53, 61)));
  const top = Math.max(40, Math.min(84, between(h, 47.6, 66)));
  const pitch = (buttons - top - Math.max(8, Math.min(26, between(h, 10.7, 19))) + 3.6) / rows;
  const panel = pitch - 3.6;
  const gap = 3.2;
  const tileW = Math.min(60, (w - 53 - gap * (cols - 1)) / cols);
  return { top, pitch, panel, tileH: panel - 10.6, tileW, gap, letter: Math.round(Math.min(tileW * 0.68, panel * 0.5)), buttons, keyH, keyGap: keyPitch - keyH, keys, w, h };
}

/** The strikes left, in the shared count: half the pips, the number, the other half; the spent ones dark. */
export function StrikePips({ left, max, pips }: { left: number; max: number; pips?: Ref<HTMLDivElement> }) {
  const half = Math.ceil(max / 2);
  const pip = (i: number) => <i key={i} data-off={i >= left ? "" : undefined} />;
  return (
    <PlayCount size="large"><div ref={pips} data-scene-count="" className="so-pips" role="img" aria-label={`${left} of ${max} strikes left`} data-warn={left <= 2 ? "" : undefined}>
      <span>{Array.from({ length: half }, (_, i) => pip(i))}</span>
      <b>{left}</b>
      <span>{Array.from({ length: max - half }, (_, i) => pip(half + i))}</span>
    </div></PlayCount>
  );
}

export interface WordRow {
  letters: readonly string[];
  state: "solved" | "open";
  /** The word in hand; lit: a cyan panel (the word in hand, or a shared letter's reach). */
  here: boolean;
  lit: boolean;
  /** Letters the player has typed for a Solve: cyan. */
  typed: ReadonlySet<number>;
  vowels: number;
}

export function StrikeoutRow({ row, w, place, maxVowels, onTap, ended }: { row: WordRow; w: number; place: StrikeoutPlace; maxVowels: number; onTap?: (() => void) | undefined; ended: SceneEnd | null }) {
  const won = ended?.result === "win";
  const lost = ended?.result === "loss";
  return (
    <div
      data-so-row={w}
      data-so-row-state={row.state === "solved" ? "solved" : row.here ? "current" : "ahead"}
      data-lit={row.lit && !ended ? "" : undefined}
      role={onTap ? "button" : undefined}
      aria-label={onTap ? `Word ${w + 1}, ${row.vowels} vowel ${row.vowels === 1 ? "guess" : "guesses"} left` : undefined}
      aria-current={row.here ? "true" : undefined}
      onClick={onTap}
      className="so-row"
      style={{ top: place.top + w * place.pitch, height: place.panel, gap: place.gap }}
    >
      {row.here && !ended ? <span aria-hidden="true" className="so-here" /> : null}
      {row.letters.map((ch, i) => (
        <span key={i} className="so-slot" style={{ width: place.tileW, height: place.tileH }}>
          {ch ? (
            <span
              data-so-tile={`${w}-${i}`}
              data-so-look={row.state === "solved" ? "solved" : row.typed.has(i) ? "typed" : "shown"}
              data-cap={row.state === "solved" ? "mint" : row.typed.has(i) ? "cyan" : "cream"}
              className="word-cap"
              {...(won ? { "data-t": "", style: timed(flipAt(w, i), 420) } : {})}
            ><span>{ch}</span></span>
          ) : (
            <span data-so-tile={`${w}-${i}`} data-so-look="hidden" className="so-well">
              {lost ? Array.from({ length: 5 }, (_, k) => <i key={k} data-t="" className="so-shutter" style={timed((row.letters.filter(Boolean).length === row.letters.length - 1 ? 610 : 250) + w * 110 + i * 40 + k * 90, 2300 - k * 90, { top: `${18.4 + k * 13.6}%` })} />) : null}
            </span>
          )}
          {won ? <i aria-hidden="true" data-t="" className="so-glint" style={timed(flipAt(w, i) + 150, 340)} /> : null}
        </span>
      ))}
      {row.state === "open" ? (
        <span aria-hidden="true" className="so-vowels" style={{ "--so-dot": `${Math.min(12.5, (place.panel / (maxVowels + 0.3)) * 0.8)}px` } as CSSProperties}>
          {Array.from({ length: maxVowels }, (_, k) => <i key={k} data-off={k >= row.vowels ? "" : undefined} />)}
        </span>
      ) : null}
    </div>
  );
}

/** The reveal's five words: solved mint, the letters shown cream, the ones never found on a dark well. */
export function StrikeoutRevealRows({ words, solved, shown }: { words: readonly string[]; solved: (w: number) => boolean; shown: (w: number, i: number) => boolean }) {
  const cols = Math.max(1, ...words.map((w) => w.length));
  const tile = stageCell(cols, (cols - 1) * 4, 44);
  return (
    <div className="so-reveal">
      {words.map((word, w) => (
        <div key={w} data-tile-row={`word-${w}`} aria-label={`${word}, ${solved(w) ? "solved" : "not solved"}`}>
          {[...word].map((ch, i) => {
            const cap = solved(w) ? "mint" : shown(w, i) ? "cream" : null;
            return <span key={i} className={cap ? "word-cap" : "so-well so-missed"} data-cap={cap ?? undefined} style={{ width: cellCss(tile), height: cellCss(tile), fontSize: cellFont(tile, 0.55) }}><span>{ch}</span></span>;
          })}
        </div>
      ))}
    </div>
  );
}

/* ------------------------------------------------------------------ The finish */

export const STRIKEOUT_FINISH_MS = { win: 3600, loss: 3100 } as const;
const flipAt = (row: number, tile: number) => 120 + row * 170 + tile * 145;
/** A row's last tile lands: its lamp fires and the rail takes another fifth. */
const landAt = (row: number, cols: number) => flipAt(row, cols - 1) + 330;

/** Won: the rows flip in a wave; each landing fires its lamp and the rail fills with gold. */
function WinFinish({ rows, place }: { rows: readonly number[]; place: StrikeoutPlace }) {
  const railY = place.buttons + (place.keys - place.buttons) * 0.34;
  const lampX = place.w - 21;
  const railW = place.w - 14;
  // Each landing takes the rail's light one part further, to just past that row's socket; the last one fills it.
  const tip = (w: number) => (w < 0 ? 7 : w === rows.length - 1 ? 7 + railW : 7 + railW * (0.226 + w * (0.774 / (rows.length - 1))));
  return (
    <div aria-hidden="true" className="so-finish">
      <span data-t="" className="so-lift" style={timed(0, 900)} />
      {rows.map((_, w) => <span key={w} className="so-socket" style={{ left: `${19 + w * 15.4}%`, top: railY }} />)}
      {rows.map((cols, w) => {
        const land = landAt(w, cols);
        const y = place.top + w * place.pitch + place.panel / 2;
        return (
          <span key={w}>
            <span data-t="" className="so-line" style={timed(land - 420, 300, { left: 14, width: place.w - 36, top: y + place.tileH / 2 + 1.5 })} />
            <span data-t="" className="so-post" style={timed(land - (w ? 160 : 400), 260, { left: place.w - 7 - 2 * w, top: y - 2, height: railY - y + 2, width: 2 + 2 * w })} />
            <span data-t="" className="so-lamp" style={timed(land - 200, 300, { left: lampX, top: y - 2 })} />
            <Burst style={timed(land - 150, 620, { left: lampX - 1, top: y - 2, width: 108, height: 108 })} />
            <span data-t="" data-end-stop={[w === 0 ? "first" : "", w === rows.length - 1 ? "last" : ""].join(" ").trim() || undefined} className="so-rail" style={timed(land - 160, 160, { left: tip(w - 1), width: tip(w) - tip(w - 1) + 1, top: railY })} />
            <Burst style={timed(land - 150, w === rows.length - 1 ? 920 : 640, { left: tip(w), top: railY, width: 122, height: 122 })} />
          </span>
        );
      })}
    </div>
  );
}

export function StrikeoutFinish({ end, rows, place }: { end: SceneEnd; rows: readonly number[]; place: StrikeoutPlace }) {
  return end.result === "win" ? <WinFinish rows={rows} place={place} /> : (
    <>
      <span aria-hidden="true" data-t="" className="so-dusk" style={timed(0, 1000, { "--dusk": `${Math.min(47, place.top - 8)}px` } as CSSProperties)} />
      <span aria-hidden="true" data-t="" className="so-dark" style={timed(300, 1900, { top: place.buttons - 6 })} />
    </>
  );
}

/* ------------------------------------------------------------------ The performance box */

/** Words solved, as the server last told the board: how many of the plate's lamps are lit (never a score). */
let lamps = { on: 0, of: 5 };
export const setStrikeoutLamps = (on: number, of: number) => { lamps = { on, of }; };

const PART_TONES = ["#72e6f0", "#ffe06a", "#98ecd0", "#ffb3a1"] as const;
const LAMP_TONES = ["#90f7d2", "#7ad7ff", "#ffec70", "#9cf0dc", "#9cf0dc"] as const;

/** The signal plate: an enamel sign that rides in on the lamp rail and locks between its end stops. */
export function StrikeoutPlateBox() {
  const box = usePerformanceBox();
  const digits = /^\d+$/.test(box.score.text);
  return (
    <div data-strikeout-plate="" data-still={box.still ? "" : undefined} className="so-plate-host">
      <span aria-hidden="true" className="so-plate-rail"><i /><i /></span>
      <div className="so-plate">
        <span aria-hidden="true" className="so-plate-wheels"><i /><i /></span>
        <div className="so-plate-edge">
          <div className="so-plate-face">
            <span aria-hidden="true" className="so-plate-trim" />
            {[0, 1, 2, 3].map((i) => <i key={i} aria-hidden="true" className="so-rivet" data-at={i} />)}
            <div className="so-plate-top">
              <strong data-words={digits ? undefined : ""}>{box.score.text}</strong>
              <span aria-hidden="true" className="so-lamps">
                {Array.from({ length: lamps.of }, (_, i) => <i key={i} data-on={i < lamps.on ? "" : undefined} style={{ "--lamp": LAMP_TONES[i % 5], "--lit": `${450 + i * 90}ms` } as CSSProperties} />)}
              </span>
            </div>
            <dl className="so-parts" style={{ gridTemplateColumns: `repeat(${Math.max(1, box.parts.length)}, minmax(0, 1fr))` }}>
              {box.parts.map((part, i) => (
                <div key={part.name} style={{ "--part": PART_TONES[i % 4] } as CSSProperties}><dt>{part.name}</dt><dd data-words={/^\d+$/.test(part.text) ? undefined : ""}>{part.text}</dd></div>
              ))}
            </dl>
            <p className="so-plate-line">{box.line}</p>
            <button type="button" className="so-plate-button" onClick={box.button.onPress}>{box.button.label}</button>
          </div>
        </div>
      </div>
    </div>
  );
}
