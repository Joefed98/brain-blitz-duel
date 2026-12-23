/** Arcade games' tile scenes, second half (and the retired arcade games), painted with each game's own renderer (scene.tsx has the rules). */
import { BT_PALETTE } from "@/lib/arcade/ballTrack";
import { brassPin, btMarble, strokeChannels, symbol } from "@/lib/arcade/ballTrackArt.renderer";
import { BEAT_LANE_COLOURS } from "@/lib/arcade/beat";
import { paintNote } from "@/lib/arcade/beat.renderer";
import { BINTOSS_FLOOR_Y } from "@/lib/arcade/binToss";
import { BINTOSS_BALL, drawBucket, drawRubberBall } from "@/lib/arcade/binTossArt.renderer";
import { BURST_COLOURS, BURST_RADIUS } from "@/lib/arcade/burst";
import { SHIP_ROWS, paintAtom, plainSprite } from "@/lib/arcade/burst.renderer";
import { drawHero, heroPose, type HeroPose } from "@/lib/arcade/hero.renderer";
import { glow } from "@/lib/arcade/polishA1.renderer";
import { REAL_GOLD } from "@/lib/arcade/realworld.renderer";
import { RETRO_WHITE, pixelRect, retroNeon } from "@/lib/arcade/retro.renderer";
import { STEEL_LIGHT, drawBlock } from "@/lib/arcade/skyline.renderer";
import { SLICE_SILVER } from "@/lib/arcade/slice";
import { paintFood, sprite as sliceSprite } from "@/lib/arcade/slice.renderer";
import { JUNGLE, drawJungleRope } from "@/lib/arcade/swingJungle.renderer";
import { TOY_INK, TOY_OAK } from "@/lib/arcade/toybox.renderer";

import { paintBastionTile } from "@/lib/arcade/bastionTank.renderer";
import { paintReactorTile } from "@/lib/arcade/reactor.renderer";
import { DUAL_GROUND, DUAL_RUNNER, DUAL_RUNNER_R, DUAL_SPIKE, DUAL_SPIKE_H, DUAL_SPIKE_LEAN, DUAL_SPIKE_W } from "@/lib/arcade/dual";
import { HOT_BG, HOT_GOLD, HOT_RED } from "@/lib/arcade/hotFloor";
import { JUNC_CX, JUNC_CY } from "@/lib/arcade/junction";
import { CAR_COLOURS, HALF as JUNC_HALF, LANE as JUNC_LANE, drawCar, drawLight, drawScene } from "@/lib/arcade/junction.renderer";
import { drawKatana, drawLedge, drawNinja, drawSkyLantern } from "@/lib/arcade/ricochetNinja.renderer";
import { ROOF_GOLD, ROOF_LANES, ROOF_LOW, ROOF_WALL, drawRoofObstacle, drawRoofRunner, project as roofProject } from "@/lib/arcade/rooftop";
import { STD_DOT, STD_DOT_R, STD_GOLD } from "@/lib/arcade/steady";
import { SWERVE_LANE_X, swerveGame, type SwerveState } from "@/lib/arcade/swerve";

import { drawStorm } from "@/lib/arcade/storm.renderer";
import { stormGameFor, type StormState } from "@/lib/arcade/storm";
import { drawChargebank } from "@/lib/arcade/chargebank.renderer";
import { chargebankGameFor, type CbState } from "@/lib/arcade/chargebank";
import { chargebankOracleEvents } from "../../chargebank-oracle";
import { drawCircuit } from "@/lib/arcade/circuit.renderer";
import { circuitGameFor, type CtState } from "@/lib/arcade/circuit";
import { ctOracleInput } from "../../circuit-oracle";
import { drawDivide, divideLayout, divideToScreen } from "@/lib/arcade/divide.renderer";
import { divideGameFor, DIVIDE_INPUT, type DivideState } from "@/lib/arcade/divide";

import { VG_RUN } from "@/lib/arcade/vertigo";
import { drawVertigoWorld, vgStill } from "@/lib/arcade/vertigo.renderer";
import { drawOpWorld, opStill } from "@/lib/arcade/outpost.renderer";
import { TILE, at, canvasScene, noText, type SceneSet } from "./scene";

type Ctx = CanvasRenderingContext2D;

/** The Divide's tile: a Great bot's opening on the first Normal deal seed (its turns, [tick, heading]), stilled mid-claim. */
const DIVIDE_TILE_SEED = 1477813776;
const DIVIDE_TILE_TURNS: readonly (readonly [number, number])[] = [[1, 1], [7, 4], [13, 5], [21, 1], [69, 2], [117, 3], [124, 2], [178, 1], [190, 5], [194, 4], [236, 1], [320, 2], [362, 1], [368, 5], [387, 4], [447, 1], [507, 2], [555, 1], [639, 4], [645, 5], [650, 3], [692, 4], [776, 1], [818, 2], [830, 5], [846, 3], [870, 2]];
const DIVIDE_TILE_TICK = 404;

/** A slice food's cached stamp (the game's own sprite, shading included), drawn as a disc of radius r at (x, y). */
function food(c: Ctx, k: number, kind: "bagel" | "cabbage" | "onion" | "meat" | "bread" | "melon" | "orange" | "apple", x: number, y: number, r: number, cut = false): void {
  const stamp = sliceSprite(cut ? `${kind}-face` : kind, r * 2 * k, paintFood(kind, cut));
  if (stamp) c.drawImage(stamp as CanvasImageSource, x - r, y - r, r * 2, r * 2);
}

/** A fresh hero pose for one scene paint, its details judged at the scene's real px per pose unit. */
function sceneHero(scale: number, k: number): HeroPose {
  return Object.assign(heroPose(), { headR: 3.4, stick: 2.4, scale: 1, detailScale: scale * k });
}

/** The Storm's tile: the tick its still is taken at. */
const STORM_TILE_TICK = 740;

export const ARCADE2_SCENES: SceneSet = {
  // Slice (sliceRev 12's food, 3 Nov 2026): the blade's silver swipe through a watermelon (its two halves parting on the
  // red cut face), a loaf of bread and an apple waiting.
  slice: canvasScene((c, k) => {
    food(c, k, "bread", 26, 27, 19);
    food(c, k, "apple", 80, 80, 18);
    // The cut watermelon: each half clipped on the blade's line, the cut face showing along the chord (as the game draws halves).
    const angle = -0.62;
    const cx = 54;
    const cy = 56;
    const r = 20;
    const whole = sliceSprite("melon", r * 2 * k, paintFood("melon"));
    const face = sliceSprite("melon-face", r * 2 * k, paintFood("melon", true));
    for (const side of [-1, 1]) {
      const spread = 6;
      c.save();
      c.translate(cx - Math.sin(angle) * spread * side, cy + Math.cos(angle) * spread * side);
      c.rotate(angle);
      c.beginPath();
      c.rect(-r, side < 0 ? -r : 0, r * 2, r);
      c.clip();
      c.rotate(-angle);
      if (whole) c.drawImage(whole as CanvasImageSource, -r, -r, 2 * r, 2 * r);
      c.rotate(angle);
      c.beginPath();
      c.rect(-r, -5, r * 2, 10);
      c.clip();
      c.rotate(-angle);
      if (face) c.drawImage(face as CanvasImageSource, -r, -r, 2 * r, 2 * r);
      c.restore();
    }
    // The blade: the game's silver swipe with its white core.
    c.lineCap = "round";
    const [x1, y1, x2, y2] = [8, 56 + 46 * Math.tan(-angle), 100, 56 - 46 * Math.tan(-angle)];
    c.strokeStyle = SLICE_SILVER;
    c.lineWidth = 3;
    c.beginPath();
    c.moveTo(x1, y1);
    c.lineTo(x2, y2);
    c.stroke();
    c.strokeStyle = "#FFF9EB";
    c.lineWidth = 1;
    c.stroke();
  }),

  // Fission: the pixel ship firing its green beam up into a big atom, two smaller atoms drifting by.
  burst: canvasScene((c) => {
    const s = 104 / 120;
    at(c, 0, 0, s, () => {
      const atom = (size: number, x: number, y: number) => {
        const r = BURST_RADIUS[size]!;
        const colour = retroNeon(BURST_COLOURS[size]!);
        glow(c, colour, x, y, r + 3, r + 3, 0.42);
        c.save();
        c.translate(x - r, y - r);
        paintAtom(c, r, colour, size);
        c.restore();
      };
      const floor = 118;
      pixelRect(c, 0, floor - 2, 120, 2, "#3DFFE030");
      // The beam: a soft halo and its hard 2 px core, from the ship's nose up to the atom.
      const shipX = 42;
      const top = 30 + BURST_RADIUS[1]! - 2;
      glow(c, "#4BFF7A", shipX, (top + floor - 36) / 2, 6, (floor - 36 - top) / 2 + 4, 0.6);
      pixelRect(c, shipX - 1, top, 2, floor - 36 - top, "#4BFF7A");
      atom(1, shipX, 30);
      atom(2, 96, 42);
      atom(3, 92, 88);
      plainSprite(c, SHIP_ROWS, shipX - 12, floor - 36, 2, "#FFD84A");
      pixelRect(c, shipX - 2, floor - 28, 4, 2, "#000000");
    });
  }),

  // High Rise: a stack of lit glass floors and the next floor hanging from the crane's hook on its slings.
  skyline: canvasScene((c) => {
    const s = 0.5;
    at(c, 0, 0, s, () => {
      const H = 36;
      const base = 200;
      c.fillStyle = "#424F60";
      c.fillRect(0, base, 208, 12);
      const floors: Array<[number, number]> = [
        [26, 150],
        [36, 146],
      ];
      floors.forEach(([x, w], i) => drawBlock(c, x, base - (i + 1) * H, w, H, i, 100));
      // The hanging floor, its cable, slings and gold hook (as the game draws them).
      const bx = 52;
      const bw = 146;
      const top = base - 3 * H - 26;
      const hookX = bx + bw / 2;
      c.strokeStyle = STEEL_LIGHT;
      c.lineWidth = 2.5;
      c.beginPath();
      c.moveTo(hookX, -10);
      c.lineTo(hookX, top - 14);
      c.moveTo(hookX, top - 14);
      c.lineTo(bx + 3, top);
      c.moveTo(hookX, top - 14);
      c.lineTo(bx + bw - 3, top);
      c.stroke();
      c.fillStyle = REAL_GOLD;
      c.fillRect(hookX - 5, top - 20, 10, 8);
      drawBlock(c, bx, top, bw, H, 2);
    });
  }),

  // Ball Tracker: a red marble rolling round a carved channel towards its red cup; a switch channel with its brass pin drops to the blue cup.
  balltrack: canvasScene((c) => {
    at(c, 0, 0, 0.5, () => {
      strokeChannels(
        c,
        (cc) => {
          cc.moveTo(-20, 52);
          cc.quadraticCurveTo(50, 52, 50, 122);
          cc.lineTo(50, 150);
        },
        false,
      );
      strokeChannels(
        c,
        (cc) => {
          cc.moveTo(152, -20);
          cc.lineTo(152, 150);
        },
        true,
      );
      brassPin(c, 152, 72);
      const trayY = 150;
      const h = 34;
      [0, 1].forEach((tray, col) => {
        const x = col * 102 + 6;
        const w = 88;
        c.fillStyle = TOY_OAK;
        c.fillRect(x, trayY, w, h);
        const hollow = c.createLinearGradient(0, trayY + 3, 0, trayY + h - 3);
        hollow.addColorStop(0, "rgba(40,22,8,0.62)");
        hollow.addColorStop(0.45, "rgba(62,39,22,0.34)");
        hollow.addColorStop(1, "rgba(62,39,22,0.18)");
        c.fillStyle = hollow;
        c.fillRect(x + 4, trayY + 3, w - 8, h - 6);
        c.globalAlpha = 0.25;
        c.fillStyle = BT_PALETTE[tray]!;
        c.fillRect(x, trayY, w, h);
        c.globalAlpha = 1;
        c.strokeStyle = BT_PALETTE[tray]!;
        c.globalAlpha = 0.3;
        c.lineWidth = 9;
        c.strokeRect(x, trayY, w, h);
        c.globalAlpha = 1;
        c.lineWidth = 4;
        c.strokeRect(x, trayY, w, h);
        c.lineWidth = 2.5;
        c.strokeStyle = TOY_INK;
        symbol(c, tray, x + w / 2, trayY + h / 2, 8);
        c.stroke();
      });
      btMarble(c, 40, 72, 22.5, BT_PALETTE[0], 2);
      btMarble(c, 152, 20, 22.5, BT_PALETTE[1], 5);
    });
  }),

  // Grappler (the jungle canopy, 3 Nov 2026): the Joulz hero swinging on a vine from a glowing grab point over the river,
  // the canopy overhead and the next vine's loop ahead (the game's own jungle painters).
  swing: canvasScene((c, k) => {
    // The river along the bottom.
    const top = 92;
    c.beginPath();
    c.moveTo(0, 104);
    for (let x = 0; x <= 104; x += 4) c.lineTo(x, top + Math.sin(x * 0.12) * 1.5);
    c.lineTo(104, 104);
    c.closePath();
    const water = c.createLinearGradient(0, top, 0, 104);
    water.addColorStop(0, JUNGLE.water);
    water.addColorStop(1, JUNGLE.waterDeep);
    c.fillStyle = water;
    c.fill();
    c.strokeStyle = JUNGLE.foam;
    c.lineWidth = 1.4;
    c.beginPath();
    for (let x = 0; x <= 104; x += 4) (x ? c.lineTo(x, top + Math.sin(x * 0.12) * 1.5) : c.moveTo(x, top));
    c.stroke();
    // Canopy leaves along the top.
    for (let i = 0; i < 9; i++) {
      c.fillStyle = i % 2 ? JUNGLE.leaf : JUNGLE.leafLight;
      c.beginPath();
      c.ellipse(i * 13, 4 + (i % 3) * 2, 10, 7, (i % 4) * 0.4, 0, Math.PI * 2);
      c.fill();
    }
    // The next grab point ahead: its vine and glowing loop.
    const loop = (x: number, y: number, r: number) => {
      const g = c.createRadialGradient(x, y, 2, x, y, r * 2.6);
      g.addColorStop(0, "rgba(255,236,140,0.7)");
      g.addColorStop(1, "rgba(220,255,130,0)");
      c.fillStyle = g;
      c.beginPath();
      c.arc(x, y, r * 2.6, 0, Math.PI * 2);
      c.fill();
      c.strokeStyle = "#2E4A16";
      c.lineWidth = 5;
      c.beginPath();
      c.arc(x, y, r, 0, Math.PI * 2);
      c.stroke();
      c.strokeStyle = "#CDEB7A";
      c.lineWidth = 2.6;
      c.stroke();
      c.fillStyle = JUNGLE.gold;
      c.beginPath();
      c.arc(x, y - r, 3.4, 0, Math.PI * 2);
      c.fill();
    };
    c.strokeStyle = JUNGLE.vine;
    c.lineWidth = 2.4;
    c.beginPath();
    c.moveTo(86, 6);
    c.lineTo(86, 26);
    c.stroke();
    loop(86, 34, 7);
    // The grab point held and the vine down to the hero's hand.
    const ax = 24;
    const ay = 18;
    const s = 3.2;
    const fx = 56;
    const fy = 58;
    const hx = fx + 1.5 * s;
    const hy = fy - 6 * s;
    c.strokeStyle = JUNGLE.vine;
    c.lineWidth = 2.4;
    c.beginPath();
    c.moveTo(ax, 4);
    c.lineTo(ax, ay - 7);
    c.stroke();
    drawJungleRope(c, ax, ay, hx, hy);
    loop(ax, ay, 7);
    const hero = sceneHero(s, k);
    Object.assign(hero, {
      headX: 0,
      headY: -6.5,
      neckX: 0,
      neckY: -3,
      hipX: 0,
      hipY: 3,
      shoulderX: 0,
      shoulderY: -2,
      handAX: 1.5,
      handAY: -6,
      handBX: -3,
      handBY: 1,
      footAX: -3,
      footAY: 8,
      footBX: 3,
      footBY: 7.5,
      moveX: 0.6,
      moveY: -0.8,
      speed: 0.5,
      face: 0.6,
    });
    at(c, fx, fy, s, () => drawHero(c, hero));
  }),

  // Tempo: neon notes falling down their lanes to the white hit line, one landing on it in a PERFECT burst.
  beat: canvasScene((c) => {
    const laneW = 26;
    const hitY = 80;
    const neon = BEAT_LANE_COLOURS.map(retroNeon);
    neon.forEach((colour, lane) => {
      const x = lane * laneW;
      const tint = c.createLinearGradient(0, 0, 0, hitY);
      tint.addColorStop(0, `${colour}00`);
      tint.addColorStop(1, `${colour}30`);
      c.fillStyle = tint;
      c.fillRect(x, 0, laneW, hitY);
      c.fillStyle = `${colour}A0`;
      c.fillRect(x + 1, 0, 1, hitY + 16);
      c.fillRect(x + laneW - 2, 0, 1, hitY + 16);
    });
    pixelRect(c, 0, hitY - 1, 104, 2, RETRO_WHITE);
    neon.forEach((colour, lane) => {
      const cx = lane * laneW + laneW / 2;
      glow(c, colour, cx, hitY, 15, 5, 0.55);
      pixelRect(c, cx - 8, hitY - 2, 16, 4, colour);
      pixelRect(c, cx - 5, hitY - 1, 10, 2, RETRO_WHITE);
    });
    const note = (lane: number, y: number) =>
      at(c, lane * laneW + 4, y, 0.5, () => paintNote(c, neon[lane]!, 36));
    note(0, 14);
    note(1, 46);
    note(3, 28);
    // Lane 2's note on the line: its PERFECT burst (rays and a glow inside the lane).
    const cx = 2 * laneW + laneW / 2;
    glow(c, neon[2]!, cx, hitY, 18, 18, 0.8);
    note(2, hitY - 4);
    for (let i = 0; i < 10; i++) {
      const a = Math.PI + (i / 9) * Math.PI;
      const d = 14 * (0.7 + ((i * 7) % 5) / 10);
      pixelRect(c, cx + Math.cos(a) * d - 1.5, hitY + Math.sin(a) * d * 0.8 - 6, 3, 3, i % 3 === 0 ? RETRO_WHITE : neon[2]!);
    }
  }),

  // Swish: the red rubber ball dropping into the tin bucket at the end of its arc.
  bintoss: canvasScene((c) => {
    const floor = BINTOSS_FLOOR_Y / 256;
    at(c, 0, 0, 0.8, () => {
      c.translate(0, 132 - floor);
      drawBucket(c, 78, 40, 0, false);
      // The ball's fading trail along its arc, then the ball dropping in over the rim.
      const arc: Array<[number, number]> = [
        [6, 470],
        [18, 440],
        [32, 416],
        [47, 400],
        [62, 393],
      ];
      c.fillStyle = BINTOSS_BALL;
      arc.forEach(([x, y], i) => {
        c.globalAlpha = 0.45 * ((i + 1) / arc.length);
        c.beginPath();
        c.arc(x, y, 13 * (0.5 + (0.5 * (i + 1)) / arc.length), 0, Math.PI * 2);
        c.fill();
      });
      c.globalAlpha = 1;
      drawRubberBall(c, 80, 398, 14, 0.6);
    });
  }),
  // Moon Climb (ricoRev 3): the Joulz hero in ninja gear mid-leap between two temple walls, a paper sky lantern rising
  // ahead of him, a slim mid-ledge hanging in the shaft and a katana in the left wall (the game's own painters).
  // The Reactor (19 Dec 2026): the glowing core in its bezel, the conduits out to the edges and the turbine on the left
  // one (the game's own painters).
  reactor: canvasScene((c) => paintReactorTile(c as CanvasRenderingContext2D, 104)),
  ricochet: canvasScene((c) => {
    const stone = (x0: number, w: number) => {
      c.fillStyle = "#14151D";
      c.fillRect(x0, 0, w, 104);
      for (let r = 0; r < 8; r++)
        for (let bx = x0 - (r % 2 ? 9 : 0); bx < x0 + w; bx += 18) {
          c.fillStyle = (r * 3 + bx) % 5 === 0 ? "#363746" : "#2B2C38";
          const a = Math.max(x0, bx + 1);
          const b = Math.min(x0 + w, bx + 17);
          if (b > a) c.fillRect(a, r * 13 + 1, b - a, 11);
        }
    };
    stone(0, 18);
    stone(86, 18);
    c.save();
    c.translate(18 - 70 * 0.55, 0);
    c.scale(0.55, 0.55);
    drawKatana(c as CanvasRenderingContext2D, 0, 168, 0, 3);
    c.restore();
    c.save();
    c.translate(76, 62);
    c.scale(0.62, 0.62);
    drawLedge(c as CanvasRenderingContext2D, 0, -24, 56);
    c.restore();
    c.save();
    c.translate(64, 19);
    c.scale(0.82, 0.82);
    drawSkyLantern(c as CanvasRenderingContext2D, 0, 0, 0);
    c.restore();
    // The leap's arc, faint dots up towards the lantern.
    c.fillStyle = "rgba(255,226,160,0.55)";
    for (const [x, y] of [[50, 40], [55, 33], [59, 28]] as const) c.fillRect(x, y, 2, 2);
    c.save();
    c.translate(36, 60);
    c.rotate(-0.12);
    c.scale(1.12, 1.12);
    drawNinja(c as CanvasRenderingContext2D, 0, 0, 1, 1, 6);
    c.restore();
  }),

  /* ---------------- Retired arcade games (practice only) ---------------- */

  // Swerve: the gold chevron in its lane, steering for the gap and the coin between the teal blocks (the game's own draw, three lanes in view).
  swerve: canvasScene((c) => {
    const row = (top: number, blocked: number[], coinLane: number) => ({ y0: top * 256, blocked, coinLane, coinCollected: false });
    const state = {
      rows: [row(372, [1, 3], 2)],
      distance: 0,
      x: SWERVE_LANE_X[2],
      crashed: false,
      coins: 0,
      totalCoins: 0,
      tick: 0,
      lastCoinRow: -1,
      lastCoinTick: 0,
    } as unknown as SwerveState;
    const s = 104 / 160;
    c.save();
    c.beginPath();
    c.rect(0, 0, 104, 104);
    c.clip();
    c.scale(s, s);
    c.translate(-115, -340);
    noText(c, () => swerveGame.draw(c, state, { width: 390, height: 560 }));
    c.restore();
  }),

  // Outpost (Dec 2026): crystal towers round the road on the violet rock, glass orbs coming, the core crystal at the foot.
  outpost: canvasScene((c) => {
    const s = opStill(1, "normal", 2400);
    c.save();
    c.scale(TILE / 300, TILE / 300);
    c.translate(-40, -150);
    noText(c, () => drawOpWorld(c, s, { width: 359, height: 471 }, null));
    c.restore();
  }),

  // Iron Wall (id bastion, 3 Nov 2026): a heavy tank with its glowing weak spot seen through the crosshair at dusk,
  // drawn by the game's own art (paintBastionTile).
  bastion: canvasScene((c) => {
    noText(c, () => paintBastionTile(c, 104));
  }),

  // Dual: two runners side by side, one leaping its red spike, the other with a spike coming at it.
  dual: canvasScene((c) => {
    const s = 0.9;
    const ground = 80;
    const panel = (ox: number, lift: number, spikeX: number) => {
      c.fillStyle = DUAL_GROUND;
      c.fillRect(ox + 3, ground, 46, 4);
      at(c, ox + spikeX, ground, s, () => {
        c.fillStyle = DUAL_SPIKE;
        c.beginPath();
        c.moveTo(-DUAL_SPIKE_LEAN, -DUAL_SPIKE_H);
        c.lineTo(-DUAL_SPIKE_LEAN + DUAL_SPIKE_W, -DUAL_SPIKE_H + DUAL_SPIKE_H * (9 / 22));
        c.lineTo(DUAL_SPIKE_W / 2, -4);
        c.lineTo(-DUAL_SPIKE_W / 2, -4);
        c.lineTo(-DUAL_SPIKE_LEAN - DUAL_SPIKE_W, -DUAL_SPIKE_H + DUAL_SPIKE_H * (9 / 22));
        c.closePath();
        c.fill();
      });
      c.fillStyle = DUAL_RUNNER;
      c.beginPath();
      c.arc(ox + 14, ground - DUAL_RUNNER_R * s - lift, DUAL_RUNNER_R * s, 0, Math.PI * 2);
      c.fill();
    };
    panel(0, 30, 16);
    panel(52, 0, 42);
    c.strokeStyle = "rgba(255, 255, 255, 0.12)";
    c.lineWidth = 1;
    c.beginPath();
    c.moveTo(52.5, 10);
    c.lineTo(52.5, 104);
    c.stroke();
  }),

  // Junction: the crossroads (its asphalt, zebras and stop lines), a car waiting at a red light, another crossing on green.
  junction: canvasScene((c) => {
    const s = 104 / 150;
    at(c, 0, 0, s, () => {
      c.translate(75 - JUNC_CX, 75 - JUNC_CY);
      c.save();
      c.beginPath();
      c.rect(JUNC_CX - JUNC_HALF - 3, 0, JUNC_HALF * 2 + 6, 620);
      c.rect(0, JUNC_CY - JUNC_HALF - 3, 390, JUNC_HALF * 2 + 6);
      c.clip();
      drawScene(c);
      c.restore();
      drawCar(c, JUNC_CX - JUNC_HALF - 22, JUNC_CY + JUNC_LANE, 1, 0, CAR_COLOURS[0]!, false, 0);
      drawCar(c, JUNC_CX + JUNC_LANE, JUNC_CY + 26, 0, 1, CAR_COLOURS[3]!, false, 0);
      drawLight(c, JUNC_CX - JUNC_HALF - 16, JUNC_CY + JUNC_HALF + 18, false);
      drawLight(c, JUNC_CX + JUNC_HALF + 16, JUNC_CY - JUNC_HALF - 18, true);
    });
  }),

  // Hot Floor: numbered floor tiles, the gold route hopping across them to the glowing exit, the figure at the start.
  hotfloor: canvasScene((c) => {
    const T = 34;
    const ox = 1;
    const oy = 1;
    const cells: Array<[number, number, number | "exit" | "start" | "gone"]> = [
      [0, 0, 3],
      [0, 1, 2],
      [0, 2, "exit"],
      [1, 0, 1],
      [1, 1, 4],
      [1, 2, 3],
      [2, 0, "start"],
      [2, 1, 5],
      [2, 2, "gone"],
    ];
    const numbers: Array<[number, number, number]> = [];
    for (const [r, col, v] of cells) {
      const x = ox + col * T;
      const y = oy + r * T;
      c.beginPath();
      c.roundRect(x + 2.5, y + 2.5, T - 5, T - 5, 4.5);
      if (v === "gone") {
        c.fillStyle = "#0B0B11";
        c.fill();
        continue;
      }
      c.fillStyle = v === "exit" ? HOT_GOLD : "#1A1A24";
      c.fill();
      if (v === "exit") {
        c.strokeStyle = HOT_GOLD;
        c.globalAlpha = 0.6;
        c.lineWidth = 3;
        c.stroke();
        c.globalAlpha = 1;
      }
      if (typeof v === "number") numbers.push([x, y, v]);
    }
    const centre = (r: number, col: number) => [ox + col * T + T / 2, oy + r * T + T / 2] as const;
    c.strokeStyle = HOT_GOLD;
    c.globalAlpha = 0.85;
    c.lineWidth = 3;
    c.lineCap = "round";
    c.lineJoin = "round";
    c.beginPath();
    ([[2, 0], [1, 0], [1, 1], [0, 1], [0, 2]] as const).forEach(([r, col], i) => {
      const [x, y] = centre(r, col);
      if (i === 0) c.moveTo(x, y);
      else c.lineTo(x, y);
    });
    c.stroke();
    c.globalAlpha = 1;
    c.font = "700 19px JetBrains Mono, monospace";
    c.textAlign = "center";
    c.textBaseline = "middle";
    for (const [x, y, v] of numbers) {
      c.fillStyle = v <= 1 ? HOT_RED : v <= 2 ? "#F28C28" : "#E8E8ED";
      c.fillText(String(v), x + T / 2, y + T / 2 + 1);
    }
    const [fx, fy] = centre(2, 0);
    c.fillStyle = HOT_GOLD;
    c.beginPath();
    c.roundRect(fx - 6, fy - 9, 12, 18, 6);
    c.fill();
    c.strokeStyle = HOT_BG;
    c.lineWidth = 1.5;
    c.stroke();
  }),

  // Steady: the teal dot riding inside the winding gold-edged track.
  steady: canvasScene((c) => {
    const half = 13;
    const centre = (y: number) => 52 + 20 * Math.sin((y - 10) * 0.045);
    const ys: number[] = [];
    for (let y = -4; y <= 108; y += 2) ys.push(y);
    c.fillStyle = "rgba(46, 211, 183, 0.10)";
    c.beginPath();
    ys.forEach((y, i) => (i === 0 ? c.moveTo(centre(y) - half, y) : c.lineTo(centre(y) - half, y)));
    for (let i = ys.length - 1; i >= 0; i--) c.lineTo(centre(ys[i]!) + half, ys[i]!);
    c.closePath();
    c.fill();
    c.strokeStyle = STD_GOLD;
    c.lineWidth = 2;
    for (const side of [-half, half]) {
      c.beginPath();
      ys.forEach((y, i) => (i === 0 ? c.moveTo(centre(y) + side, y) : c.lineTo(centre(y) + side, y)));
      c.stroke();
    }
    c.fillStyle = STD_DOT;
    c.beginPath();
    c.arc(centre(60) + 3, 60, STD_DOT_R * 0.7, 0, Math.PI * 2);
    c.fill();
  }),

  // Rooftop Run: the gold runner leaping down the receding rooftop lanes, teal hazards ahead.
  rooftop: canvasScene((c) => {
    const s = 104 / 220;
    at(c, 0, 0, s, () => {
      c.translate(-85, -326);
      c.lineWidth = 4;
      for (let edge = 0; edge <= ROOF_LANES; edge++) {
        const near = roofProject(edge - 0.5, 0);
        const far = roofProject(edge - 0.5, 2200);
        c.strokeStyle = edge === 0 || edge === ROOF_LANES ? ROOF_GOLD : "rgba(245,184,46,0.25)";
        c.beginPath();
        c.moveTo(near.x, 620);
        c.lineTo(far.x, far.y);
        c.stroke();
      }
      const wall = roofProject(0, 150);
      drawRoofObstacle(c, ROOF_WALL, wall.x, wall.y, wall.s);
      const low = roofProject(2, 70);
      drawRoofObstacle(c, ROOF_LOW, low.x, low.y, low.s);
      const me = roofProject(1, 0);
      drawRoofRunner(c, me.x, me.y - 22, 26, false, 0, true, 0);
    });
  }),
  // The Storm (Joulz, 18 Dec 2026): the game's own art on a real, still moment (a deal seed run with no input to a fixed
  // tick): the storm plain under the front, a threat striking near the spark. No HUD or juice words (noText), cropped
  // to a square round the spark.
  storm: canvasScene((c) => {
    const game = stormGameFor("normal");
    let s: StormState = game.init(301794028);
    while (s.tick < STORM_TILE_TICK && !game.isOver(s)) s = game.step(s, null);
    const sx = s.px / 256;
    const sy = s.py / 256;
    const side = 250;
    const x0 = Math.max(0, Math.min(390 - side, sx - side / 2));
    const y0 = Math.max(110, Math.min(780 - side, sy - side * 0.55));
    noText(c, () => at(c, -x0 * (104 / side), -y0 * (104 / side), 104 / side, () => drawStorm(c, s, { width: 390, height: 780 })));
  }),
  // Charge & Bank (Joulz, 18 Dec 2026): the game's own art on a real moment (a dealt seed played by the oracle to a fixed
  // tick): the CHARGE meter full of gold beside the BANK stack, a warning lit. No figures or words (noText), cropped square.
  chargebank: canvasScene((c) => {
    const game = chargebankGameFor("normal");
    const events = chargebankOracleEvents(301794028, "normal");
    let s: CbState = game.init(301794028);
    while (s.tick < 1500 && !game.isOver(s)) s = game.step(s, events.find((e) => e.t === s.tick + 1) ?? null);
    const side = 470;
    noText(c, () => at(c, 0, -90 * (104 / side), 104 / side, () => drawChargebank(c, s, { width: 390, height: 720 })));
  }),
  // Circuit Duel (Joulz, 18 Dec 2026): the game's own art on a real moment (a dealt seed played by the oracle to a fixed
  // tick): copper tiles on their panels, the live path lit gold. No HUD or juice words (noText), cropped square.
  circuit: canvasScene((c) => {
    const game = circuitGameFor("normal");
    let s: CtState = game.init(301794028);
    while (s.tick < 1200 && !game.isOver(s)) s = game.step(s, ctOracleInput(s));
    const side = 250;
    noText(c, () => at(c, -40 * (104 / side), -70 * (104 / side), 104 / side, () => drawCircuit(c, s, { width: 390, height: 640 })));
  }),
  // Vertigo (Dec 2026): the chase camera behind the Dart on the floating course at dusk, a turn and gems ahead.
  vertigo: canvasScene((c) => {
    const s = { ...vgStill(1, "normal", 420), phase: VG_RUN };
    const k = 0.92;
    c.save();
    c.scale(TILE / (390 * k), TILE / (390 * k));
    c.translate(-(195 - 195 * k), -(455 - 195 * k));
    noText(c, () => drawVertigoWorld(c, s, { width: 390, height: 730 }, null));
    c.restore();
  }),
  // The Divide (Joulz, 19 Dec 2026): the game's own art on a real, still moment (a bot's opening on a dealt seed, stilled
  // as its first big loop's molten claim front sweeps the land): glass tiles, the gold slab and the spark. No HUD or
  // juice words (noText), cropped to a square round the claim.
  divide: canvasScene((c) => {
    const game = divideGameFor("normal");
    const turns = new Map(DIVIDE_TILE_TURNS.map(([t, a]) => [t, a]));
    let s: DivideState = game.init(DIVIDE_TILE_SEED);
    while (s.tick < DIVIDE_TILE_TICK && !game.isOver(s)) {
      const a = turns.get(s.tick + 1);
      s = game.step(s, a ? { t: s.tick + 1, k: DIVIDE_INPUT, a, b: 0, c: 0, d: 0 } : null);
    }
    const size = { width: 390, height: 663 };
    const [sx, sy] = divideToScreen(divideLayout(size), s.px, s.py);
    const side = 240;
    const x0 = Math.max(0, Math.min(size.width - side, sx - side / 2));
    const y0 = Math.max(96, Math.min(size.height - side, sy - side * 0.5));
    noText(c, () => at(c, -x0 * (104 / side), -y0 * (104 / side), 104 / side, () => drawDivide(c, s, size)));
  }),
};
