/**
 * The player card harness's client (stage 6, PR 7): mounts the cards a page's spec lists with React in the browser, so
 * measured pieces (FitName: names shrink, then take two lines) lay out as they do in the app. Built once per run by
 * player-card-lib.tsx (Bun.build) and served at /__card-client.js. Marks <html data-ready> once the cards, the fonts and
 * two frames are done.
 */
import { createRoot } from "react-dom/client";
import { useEffect, useRef, type ReactNode } from "react";

import { CardInBox, FullCard, MiniPlayerCard, OpenedCard, paintCard, PlayerBand, PlayerChip, PlayerDisc } from "../src/design/identity/card";
import type { CardSpec } from "./player-card-spec";

/** Every canvas's paint, so the page is ready only once each has finished (stage 6 PR 9). */
const PAINTS: Promise<unknown>[] = [];

function Painted({ spec }: { spec: Extract<CardSpec, { kind: "paint" }> }) {
  const ref = useRef<HTMLCanvasElement | null>(null);
  const scale = spec.scale ?? 1;
  const margin = spec.margin ?? 0;
  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d")!;
    const done = paintCard(ctx, spec.player, { x: margin * scale, y: margin * scale, w: spec.width * scale, h: spec.height * scale }, { blank: spec.blank, size: spec.size }).then((painted) => {
      canvas.setAttribute("data-painted", JSON.stringify(painted));
    });
    PAINTS.push(done);
  }, [spec, scale, margin]);
  const w = spec.width + 2 * margin;
  const h = spec.height + 2 * margin;
  return <canvas ref={ref} width={Math.round(w * scale)} height={Math.round(h * scale)} style={{ width: w, height: h, display: "block" }} data-paint={spec.id ?? ""} />;
}

function draw(spec: CardSpec, key: number): ReactNode {
  switch (spec.kind) {
    case "full":
      return <FullCard key={key} player={spec.player} width={spec.width} />;
    case "mini":
      return <MiniPlayerCard key={key} player={spec.player} height={spec.height} blank={spec.blank} landing={spec.landing} />;
    case "chip":
      return (
        <span key={key} className="harness-chip" style={{ width: spec.width, display: "flex", minWidth: 0 }}>
          <PlayerChip player={spec.player} signature={spec.signature} />
        </span>
      );
    case "disc":
      return <PlayerDisc key={key} player={spec.player} size={spec.size} />;
    case "band":
      return (
        <span key={key} className="harness-band" style={{ width: spec.width, display: "flex", minWidth: 0 }}>
          <PlayerBand player={spec.player} {...(spec.height ? { height: spec.height } : {})} />
        </span>
      );
    case "box":
      return (
        <span key={key} data-box-id={spec.id ?? ""} style={{ display: "inline-flex" }}>
          <CardInBox player={spec.player} width={spec.width} height={spec.height} size={spec.size} blank={spec.blank} />
        </span>
      );
    case "paint":
      return <Painted key={key} spec={spec} />;
    case "opened":
      return <OpenedCard key={key} player={spec.player} width={spec.width} sound={false} />;
    case "html":
      return <div key={key} className={spec.className} dangerouslySetInnerHTML={{ __html: spec.html }} />;
    case "group":
      return (
        <div key={key} className={spec.className}>
          {spec.items.map(draw)}
        </div>
      );
  }
}

const specs = (window as unknown as { __SPEC: CardSpec[] }).__SPEC;
createRoot(document.getElementById("root")!).render(<>{specs.map(draw)}</>);
void document.fonts.ready.then(() =>
  requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(() => void Promise.all(PAINTS).then(() => document.documentElement.setAttribute("data-ready", ""))))),
);
