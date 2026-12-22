/**
 * The Sports group's tile scenes (30 Oct 2026). Home Run Derby, Free Kick and Racing: each game's own in-game
 * background at the tile's size (its renderer's tile painter), dimmed a little where it is busy so the tile reads at
 * 44 px. Minigolf, Speed Pool and Curling: each drawn by the game's own renderer (see ./scene.tsx).
 */
import { paintHomerunTile } from "@/lib/arcade/homerun.renderer";
import { paintFreekickTile } from "@/lib/arcade/freekick.renderer";
import { paintRacingIntro } from "@/lib/arcade/racing.renderer";
import { RACING_CAR_SPRITE_NAMES } from "@/lib/arcade/racingCar.renderer";
import { paintMinigolfTileV3 } from "@/lib/arcade/minigolf.renderer";
import { poolGameFor, POOL_H, POOL_REV } from "@/lib/arcade/pool";
import { drawPool } from "@/lib/arcade/pool.renderer";
import { curlingGameFor, CU, CURLING_REV, TEAM_MINE, TEAM_THEIRS } from "@/lib/arcade/curling";
import { curlProject, curlViewFor, drawCurling } from "@/lib/arcade/curling.renderer";

import { AR_FLY } from "@/lib/arcade/alleyroll";
import { paintDownhillTile } from "@/lib/arcade/downhill.renderer";
import { rivalAt, SS_INPUT_RIDE } from "@/lib/arcade/slipstream";
import { drawSlipstream, slipstreamArtGame, SLIPSTREAM_WORLD_H, SLIPSTREAM_WORLD_W } from "@/lib/arcade/slipstream.renderer";
import { AR_WORLD_H, AR_WORLD_W, drawAlleyRoll, ringerStill } from "@/lib/arcade/alleyroll.renderer";
import { PR_LIVE, PR_U } from "@/lib/arcade/puckrush";
import { drawPuckRushWorld, prStill } from "@/lib/arcade/puckrush.renderer";
import { TILE, canvasScene, noText, type SceneSet } from "./scene";

/** A soft dark vignette over a busy scene (the "faded if busy" rule), leaving its middle clear. */
function fade(c: CanvasRenderingContext2D, amount: number): void {
  const g = c.createRadialGradient(TILE / 2, TILE / 2, TILE * 0.25, TILE / 2, TILE / 2, TILE * 0.75);
  g.addColorStop(0, "rgba(0,0,0,0)");
  g.addColorStop(1, `rgba(0,0,0,${amount})`);
  c.fillStyle = g;
  c.fillRect(0, 0, TILE, TILE);
}

export const SPORTS_SCENES: SceneSet = {
  homerun: canvasScene((c) => {
    noText(c, () => paintHomerunTile(c, TILE));
    fade(c, 0.45);
  }),
  freekick: canvasScene((c) => {
    noText(c, () => paintFreekickTile(c, TILE));
    fade(c, 0.4);
  }),
  // Apex (the Sports overhaul): the chase view on Sunset Park with the rendered car and the Captain at the wheel.
  racing: canvasScene(
    (c) => {
      noText(c, () => paintRacingIntro(c, TILE));
      fade(c, 0.35);
    },
    [["racing", RACING_CAR_SPRITE_NAMES]],
  ),
  // Crazy Golf (the overhaul's look, 15 Nov 2026): a pond under a plank bridge, a loop-the-loop, the cup in its bowl,
  // the ball with Captain Joulz addressing it.
  minigolf: canvasScene((c) => paintMinigolfTileV3(c, TILE)),
  // Speed Pool: the bottom-left corner pocket, a spot ball on the lip, a stripe and the cue ball lined up behind.
  pool: canvasScene((c) => {
    const s = poolGameFor(POOL_REV).init(1);
    const ball = (id: number, x: number, y: number) => ({ id, x: x * 256, y: y * 256, vx: 0, vy: 0, down: 0 });
    const tile = { ...s, balls: [ball(0, 112, 610), ball(3, 62, 662), ball(11, 104, 680), ball(8, 50, 600)] };
    c.save();
    c.scale(TILE / 150, TILE / 150);
    c.translate(0, -(POOL_H - 150));
    drawPool(c, tile, null);
    c.restore();
  }, [["pool", ["table"]]]),
  // Curling: the far house down the sheet, a gold-handled stone on the button and a red one being knocked away.
  curling: canvasScene((c) => {
    const base = curlingGameFor(CURLING_REV).init(1);
    const stones: [number, number, number][] = [[0, 4, TEAM_MINE], [58, -40, TEAM_THEIRS], [-70, 60, TEAM_MINE]];
    const s = {
      ...base,
      x: stones.map(([x]) => x * CU),
      y: stones.map(([, y]) => y * CU),
      vx: stones.map(() => 0),
      vy: stones.map(() => 0),
      team: stones.map(([, , t]) => t),
      live: stones.map(() => 1),
      curl: stones.map(() => 0),
      theirs: 1,
      thrown: 2,
    };
    const house = curlProject(0, 0, curlViewFor(CURLING_REV));
    const zoom = TILE / (house.k * 150);
    c.save();
    c.translate(TILE / 2, TILE * 0.56);
    c.scale(zoom, zoom);
    c.translate(-house.sx, -house.sy);
    drawCurling(c, s, null);
    c.restore();
  }, [["curling", ["arena", "stone-gold", "stone-red"]]]),
  // Downhill: Captain Joulz carving down the floodlit piste between the gates, a gold flag ahead (the game's own view).
  downhill: canvasScene((c) => paintDownhillTile(c, TILE)),
  // Slipstream: the chase view behind Captain Joulz on the banked boards, tucked into a rival's lit slipstream with the
  // pack ahead (the game's own 2D view, cropped round him below the HUD).
  slipstream: canvasScene((c) => {
    const g = slipstreamArtGame();
    let s = g.init(11);
    for (let t = 0; t < 200 && !s.ended; t++) {
      // Sit on the nearest wheel ahead (its lane), cruising.
      let lane = s.lane;
      let best = Infinity;
      for (let i = 0; i < 5; i++) {
        const o = rivalAt(s.rivals, i, s.tick);
        const gap = o.pos - s.pos;
        if (gap > 0 && gap < best) {
          best = gap;
          lane = o.lat >= 128 ? 1 : 0;
        }
      }
      s = g.step(s, lane === s.lane ? null : { t: s.tick + 1, k: SS_INPUT_RIDE, a: 0, b: lane, c: 0, d: 0 });
    }
    // Him low in the square, the pack and the banking ahead above.
    const crop = 270;
    const x0 = (SLIPSTREAM_WORLD_W - crop) / 2;
    const y0 = SLIPSTREAM_WORLD_H - crop - 120;
    c.save();
    c.scale(TILE / crop, TILE / crop);
    c.translate(-x0, -y0);
    noText(c, () => drawSlipstream(c, s, { width: SLIPSTREAM_WORLD_W, height: SLIPSTREAM_WORLD_H }));
    c.restore();
  }),
  // Ringer: the funfair board close up, the raised cup tower with a blue ball dropping toward the 50, the gold cup
  // gliding on its track behind and a 100 pocket in the corner.
  alleyroll: canvasScene((c) => {
    const s = { ...ringerStill(60), phase: AR_FLY, x: -26 * 256, y: 196 * 256, z: 13 * 256, balls: [{ release: 0, points: 0, x: 0, y: 0 }] };
    const zoom = TILE / 250;
    c.save();
    c.scale(zoom, zoom);
    c.translate(-82, -140);
    noText(c, () => drawAlleyRoll(c, s, { width: AR_WORLD_W, height: AR_WORLD_H }));
    c.restore();
  }),
  // Puck Rush (Dec 2026): the far end of the arena table close up, the keeper on its track before the lit goal and
  // the red puck sliding up the right side toward the open lip.
  puckrush: canvasScene((c) => {
    const s = { ...prStill(7, "normal", 70), phase: PR_LIVE, x: Math.round(0.36 * PR_U), y: Math.round(0.95 * PR_U), spin: 1 };
    const k = 0.42;
    c.save();
    c.scale(TILE / (390 * k), TILE / (390 * k));
    c.translate(-(195 - 195 * k), -(200 - 195 * k));
    noText(c, () => drawPuckRushWorld(c, s, { width: 390, height: 730 }, null));
    c.restore();
  }),
};
