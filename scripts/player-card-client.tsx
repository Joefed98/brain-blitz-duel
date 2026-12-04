/**
 * The player card harness's client (stage 6, PR 7): mounts the cards a page's spec lists with React in the browser, so
 * measured pieces (FitName: names shrink, then take two lines) lay out as they do in the app. Built once per run by
 * player-card-lib.tsx (Bun.build) and served at /__card-client.js. Marks <html data-ready> once the cards, the fonts and
 * two frames are done.
 */
import { createRoot } from "react-dom/client";
import type { ReactNode } from "react";

import { FullCard, MiniPlayerCard, PlayerBand, PlayerChip, PlayerDisc } from "../src/design/identity/card";
import type { CardSpec } from "./player-card-spec";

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
  requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(() => document.documentElement.setAttribute("data-ready", "")))),
);
