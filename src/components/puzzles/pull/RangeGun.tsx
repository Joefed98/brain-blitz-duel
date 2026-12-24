/**
 * Pull!'s signed double barrel, its two shells and the marks for the next launch (clayRev 14, December 2026). Display only:
 * nothing here takes a touch (the stage owns the swipe down to reload).
 */
import { useMemo, useRef } from "react";

import { useBeforePaint } from "@/components/puzzles/useBeforePaint";
import { drawNextMark } from "@/lib/arcade/clayRange.renderer";
import { arcadeCanvasRatio } from "@/lib/fx/lowEnd";

/* The gun at 140 x 151: barrels, rib and bead, then the breech with its two notches. One object for every render. */
const BARRELS = {
  __html: `<defs>
<linearGradient id="pg-l" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#2b4263"/><stop offset=".22" stop-color="#47648d"/><stop offset=".55" stop-color="#5f7fa9"/><stop offset=".86" stop-color="#46638c"/><stop offset="1" stop-color="#101a2b"/></linearGradient>
<linearGradient id="pg-r" x1="1" y1="0" x2="0" y2="0"><stop offset="0" stop-color="#2b4263"/><stop offset=".22" stop-color="#47648d"/><stop offset=".55" stop-color="#5f7fa9"/><stop offset=".86" stop-color="#46638c"/><stop offset="1" stop-color="#101a2b"/></linearGradient>
<linearGradient id="pg-far" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8fa9c8" stop-opacity=".4"/><stop offset=".3" stop-color="#4b6690" stop-opacity=".05"/><stop offset="1" stop-color="#142541" stop-opacity=".5"/></linearGradient>
<linearGradient id="pg-rib" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#05080f"/><stop offset=".3" stop-color="#232c3e"/><stop offset=".45" stop-color="#4b566b"/><stop offset=".62" stop-color="#161d2b"/><stop offset="1" stop-color="#030509"/></linearGradient>
<radialGradient id="pg-bead" cx=".4" cy=".3" r=".8"><stop offset="0" stop-color="#fff2c4"/><stop offset=".5" stop-color="#d2b87c"/><stop offset="1" stop-color="#6d5426"/></radialGradient></defs>
<path d="M50 20Q52 12 58 12Q63 12 64 18L62 122H14Q12 126 6 142L0 151L4 138Q24 96 32 72Z" fill="url(#pg-l)"/>
<path d="M90 20Q88 12 82 12Q77 12 76 18L78 122H126Q128 126 134 142L140 151L136 138Q116 96 108 72Z" fill="url(#pg-r)"/>
<path d="M50 20Q52 12 58 12Q63 12 64 18L62 122H12L32 72ZM90 20Q88 12 82 12Q77 12 76 18L78 122H128L108 72Z" fill="url(#pg-far)"/>
<path d="M65 13Q62 26 60 44L56 126H84L80 44Q78 26 75 13Z" fill="#070b13"/>
<path d="M66.6 9H73.4L78 126H62Z" fill="url(#pg-rib)"/><path d="M68.6 40L66.6 126H69.4L70 40Z" fill="#93a1ba" opacity=".34"/>
<path d="M67 6H73V11H67Z" fill="#0c1220"/><circle cx="70" cy="4" r="3" fill="url(#pg-bead)"/>`,
};
const BREECH = {
  __html: `<defs><linearGradient id="pg-br" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8ba3c4"/><stop offset=".5" stop-color="#a0b6d3"/><stop offset="1" stop-color="#86a0c2"/></linearGradient>
<linearGradient id="pg-shade" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2b3d5b" stop-opacity=".62"/><stop offset="1" stop-color="#5c7499" stop-opacity="0"/></linearGradient></defs>
<path d="M12 131L0 151H12L15 132ZM128 131L140 151H128L125 132Z" fill="#04070d"/>
<path d="M15.5 121H124.500L134.5 151H5.500Z" fill="url(#pg-br)"/><path d="M15.5 121H124.5" stroke="#b9cae0" stroke-width=".9"/>
<path d="M30 121Q38 124 40 138Q43 126 48 121ZM92 121Q97 126 100 138Q102 124 110 121ZM56 121Q60 128 62 136H78Q80 128 84 121Z" fill="url(#pg-shade)"/>
<path d="M28 121Q38 117.6 47 121Q38 123.4 28 121ZM93 121Q102 117.6 112 121Q102 123.4 93 121Z" fill="#05080f"/>
<path d="M30 151Q70 138 110 151Z" fill="#b7c9df" opacity=".6"/>`,
};
/** Broken open: the two chambers face you and fresh shells slide in. */
const CHAMBERS = {
  __html: [50, 90].map((x) => `<g transform="translate(${x} 100)"><ellipse rx="17" ry="15" fill="#8fa6c6"/><ellipse rx="13.5" ry="12" fill="#05080f"/><g class="pull-load"><ellipse rx="12" ry="10.6" fill="#c98622"/><ellipse rx="10.4" ry="9" fill="#f2b84e"/><ellipse rx="4" ry="3.5" fill="#a4681a"/></g></g>`).join(""),
};

export function RangeGun({ height, open, kick, empty }: { height: number; open: boolean; kick: number; empty: boolean }) {
  const tall = height * 0.1907;
  return (
    <div data-clay-gun="" className="pull-gun" data-open={open ? "" : undefined} style={{ width: (tall * 140) / 151, height: tall }}>
      {/* A new shot restarts the kick. */}
      <div key={kick} className={kick > 0 ? "pull-kick" : undefined}>
        <svg viewBox="0 0 140 151" aria-hidden="true">
          <g className="pull-barrels" dangerouslySetInnerHTML={BARRELS} />
          {open ? <g className="pull-chambers" dangerouslySetInnerHTML={CHAMBERS} /> : null}
          <g dangerouslySetInnerHTML={BREECH} />
          <path className="pull-chevrons" data-empty={empty ? "" : undefined} d="M56.5 116.500L70 125L83.5 116.500M56.5 128.500L70 137L83.5 128.5" fill="none" stroke="#fff" strokeWidth="3.6" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </div>
    </div>
  );
}

const FULL = {
  __html: `<defs><linearGradient id="ps-red" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#8d1014"/><stop offset=".16" stop-color="#ef4031"/><stop offset=".5" stop-color="#ff5a45"/><stop offset=".78" stop-color="#d41f1f"/><stop offset="1" stop-color="#7a0b12"/></linearGradient>
<linearGradient id="ps-brass" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#8a4c10"/><stop offset=".2" stop-color="#e09a35"/><stop offset=".45" stop-color="#ffe3a0"/><stop offset=".72" stop-color="#d98f2c"/><stop offset="1" stop-color="#7a4210"/></linearGradient></defs>
<path d="M2.5 5V34H23.500V5Z" fill="url(#ps-red)"/><path d="M6 6V34M9.5 7V34M13 7V34M16.5 7V34M20 6V34" stroke="#a5141a" stroke-width=".8" opacity=".75"/>
<ellipse cx="13" cy="4.8" rx="11" ry="3.9" fill="#ff8a6c"/><ellipse cx="13" cy="4.9" rx="8.7" ry="2.7" fill="#a11318"/>
<path d="M2 34Q13 38 24 34V47H2Z" fill="url(#ps-brass)"/><path d="M2 34Q13 38 24 34" fill="none" stroke="#ffd98a" stroke-width="1"/><path d="M.500 47H25.500V50Q13 53 .500 50Z" fill="url(#ps-brass)"/><path d="M1 47.300H25" stroke="#7a4210" stroke-width=".8"/>`,
};
const SPENT = {
  __html: `<defs><linearGradient id="ps-steel" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#5c6a80"/><stop offset=".35" stop-color="#b9c5d6"/><stop offset=".6" stop-color="#8b99ae"/><stop offset="1" stop-color="#4d5a70"/></linearGradient></defs>
<path d="M2.5 6V38H23.500V6Z" fill="#1d2f27"/><path d="M3 6V38M23 6V38" stroke="#c3cdbf" stroke-width="1.3" opacity=".85"/>
<ellipse cx="13" cy="5.5" rx="11" ry="3.9" fill="#0a111f" stroke="#a9b8d8" stroke-width="1.5"/>
<path d="M2.5 37H23.500V47H2.500Z" fill="url(#ps-steel)"/><path d="M.500 47.500L25.5 46.500V49.500L.500 51Z" fill="#d7e2f2"/>`,
};

/** The two shells in the gun: red and brass while loaded, an empty case once fired. */
export function RangeShells({ loaded, count, height }: { loaded: number; count: number; height: number }) {
  const k = height / 792, tall = 52 * Math.min(1.25, Math.max(0.8, 0.396 + 0.604 * k));
  return (
    <div data-clay-shells={loaded} className="pull-shells" aria-hidden="true" style={{ bottom: Math.min(36, Math.max(12, 40.3 * k - 12.3)) }}>
      {Array.from({ length: count }, (_, i) => (
        <svg key={i} viewBox="0 0 26 52" width={tall / 2} height={tall} dangerouslySetInnerHTML={i < loaded ? FULL : SPENT} />
      ))}
    </div>
  );
}

function Mark({ side }: { side: number }) {
  const canvas = useRef<HTMLCanvasElement | null>(null);
  useBeforePaint(() => {
    const node = canvas.current, c = node?.getContext("2d");
    if (!node || !c) return;
    const ratio = arcadeCanvasRatio();
    node.width = node.height = Math.round(50 * ratio);
    c.setTransform(node.width / 46, 0, 0, node.height / 46, 0, 0);
    drawNextMark(c, side === 0 ? 1 : -1, node.width / 46);
  }, [side]);
  return <canvas ref={canvas} data-clay-mark={side === 0 ? "left" : "right"} />;
}

/** The next launch, at the edge each clay comes from (never its path or its time). */
export function RangeMarks({ sides, top }: { sides: string; top: number }) {
  const list = useMemo(() => [...sides].map(Number), [sides]);
  return (
    <>
      {[0, 1].map((side) => (
        <div key={side} className="pull-marks" data-side={side ? "right" : "left"} style={{ top }} aria-hidden="true">
          {list.filter((s) => s === side).map((s, i) => <Mark key={i} side={s} />)}
        </div>
      ))}
    </>
  );
}
