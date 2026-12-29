import type { Page } from "playwright";

import { applyMove, decodeMoves, position } from "../../../src/lib/duel/unblock";
import { unblockLot, type UnblockVehicle } from "../../../src/lib/duel/types";
import { drag, type Driver, type FullPuzzle } from "../driver";

/** The grid the cars stand on: today's yard (unblockRev 6, bays that need not be square), else the older lot's. */
const BOARD = "[data-unblock-grid], .unblock-grid";

/**
 * Plays the solution's first `count` moves with real pointer drags (Gridlock keeps its state in the component, so
 * nothing can be seeded). Each move is "vehicleId:newPosition": a column for a horizontal vehicle, a row for a
 * vertical one.
 */
async function play(page: Page, full: FullPuzzle, count: number) {
  const lot = unblockLot(full as never), moves = decodeMoves(full.solution as string);
  let vehicles = (full.vehicles as UnblockVehicle[]).map((v) => ({ ...v }));
  for (const [i, move] of moves.slice(0, count).entries()) {
    const vehicle = vehicles.find((v) => v.id === move.id)!, along = vehicle.axis === "h";
    const box = (await page.locator(BOARD).first().boundingBox())!, w = box.width / lot.cols, h = box.height / lot.rows;
    const centre = { x: box.x + (vehicle.col + (along ? vehicle.len : 1) / 2) * w, y: box.y + (vehicle.row + (along ? 1 : vehicle.len) / 2) * h };
    const delta = move.to - position(vehicle);
    await drag(page, [centre, along ? { x: centre.x + delta * w, y: centre.y } : { x: centre.x, y: centre.y + delta * h }], 12);
    vehicles = applyMove(vehicles, move, lot) ?? vehicles;
    if (i < moves.length - 1) await page.waitForTimeout(260);
  }
}

export const driver: Driver = {
  solveFromStart: true,
  board: ".gl-lot, .unblock-lot",
  partial: ({ page, puzzle: full }) => play(page, full, Math.floor(decodeMoves(full.solution).length / 2)),
  // Resolves on the solving drop (the last drag's release).
  solve: ({ page, puzzle: full }) => play(page, full, decodeMoves(full.solution).length),
};
