/**
 * The scripted players and the clock for daily-tournaments-play-check (Dec 2026; docs/audit-dec24/daily-tournaments.md):
 * a throwaway PostgreSQL 16 with every migration (server-fn-harness.ts), the app's own server functions called as each
 * player's phone calls them, and one clock every server call reads (`at`, `skip`). The clock runs on by itself from
 * wherever it is set, so a round takes the time it takes. The database's own now() is left alone.
 */
import { readFileSync } from "node:fs";

import {
  accountToken,
  ANON_KEY,
  callServerFn,
  installServerFnPlugin,
  SERVICE_KEY,
  startLocalDb,
  startRestServer,
  userToken,
  type LocalDb,
  type RestServer,
} from "./server-fn-harness";
import type { PuzzleData, PuzzleType } from "../src/lib/duel/types";

/* ------------------------------------------------------------------ the clock */

const RealDate = Date;
let shift = 0;
class ShiftedDate extends RealDate {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  constructor(...args: any[]) {
    if (args.length === 0) super(RealDate.now() + shift);
    else super(...(args as [number]));
  }
  static override now(): number {
    return RealDate.now() + shift;
  }
}
export function installClock(): void {
  globalThis.Date = ShiftedDate as DateConstructor;
}
/** Sets every server call's clock to this moment (ms); it runs on from there. */
export const at = (ms: number): void => void (shift = ms - RealDate.now());
/** Moves the clock on. */
export const skip = (ms: number): void => void (shift += ms);

/* ------------------------------------------------------------------ the stage */

export interface Stage {
  db: LocalDb;
  rest: RestServer;
  /** One SQL statement's answer (rows joined by newlines). */
  q: (sql: string) => string;
  /** A player with an account (a tester, with coins), or a guest. */
  player: (name: string, opts?: { guest?: boolean; coins?: number }) => Player;
  stop: () => Promise<void>;
}
export interface Player {
  id: string;
  name: string;
  guest: boolean;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  call: <T = any>(fn: unknown, data?: unknown) => Promise<T>;
}

export async function startStage(name: string): Promise<Stage> {
  const db = startLocalDb(`${name}-`);
  if (db.failed) throw new Error(`migration ${db.failed.file}: ${db.failed.error}`);
  const rest = await startRestServer(db.socketDir);
  process.env["SUPABASE_URL"] = rest.url;
  process.env["SUPABASE_PUBLISHABLE_KEY"] = ANON_KEY;
  process.env["SUPABASE_SERVICE_ROLE_KEY"] = SERVICE_KEY;
  await installServerFnPlugin();
  const q = (sql: string): string => {
    const out = db.psql(sql);
    if (!out.ok) throw new Error(`psql: ${out.err}`);
    return out.out.trim();
  };
  let made = 0;
  const player: Stage["player"] = (label, opts = {}) => {
    const n = ++made;
    const id = `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
    q(`INSERT INTO auth.users (id, is_anonymous, email) VALUES ('${id}', ${!!opts.guest}, ${opts.guest ? "NULL" : `'p${n}@example.test'`})`);
    if (!opts.guest) {
      q(`SELECT public.create_profile('${id}', '${label}', ${n % 32}::smallint, DATE '1990-01-01', NULL)`);
      q(`INSERT INTO shop.testers (user_id, note) VALUES ('${id}', '${name}') ON CONFLICT DO NOTHING`);
      if (opts.coins) q(`SELECT public.economy_credit('${id}', ${opts.coins}, 'admin_adjustment', NULL, NULL, 'seed:${id}')`);
    }
    // The token's own times are read by the harness, never the app: always a fresh one on the shifted clock.
    const token = () => (opts.guest ? userToken(id) : accountToken(id, id));
    return { id, name: label, guest: !!opts.guest, call: (fn, data = {}) => callServerFn(fn, data, token()) };
  };
  return {
    db,
    rest,
    q,
    player,
    stop: async () => {
      await rest.stop();
      db.stop();
    },
  };
}

/* ------------------------------------------------------------------ what a player sends */

type Run = { type: string; answer: string; score: number };
let runs: Run[] | null = null;
/** A real answer to a dealt round: a recorded arcade log (replayed on this deal), or the fairness kits' own play. */
export async function answerFor(puzzle: PuzzleData, pick = 0): Promise<string> {
  runs ??= (JSON.parse(readFileSync("scripts/fixtures/replay-runs.json", "utf8")) as { runs: Run[] }).runs;
  const type = puzzle.type as PuzzleType;
  const mine = runs.filter((r) => r.type === type);
  if (mine.length) return mine[mine.length - 1 - (pick % Math.min(3, mine.length))]!.answer;
  const { wordAnswer } = await import("./shots/word-answers");
  const { KITS } = await import("./puzzle-fairness/kits");
  const { makeRng } = await import("./puzzle-fairness/kit");
  const { asPhoneSends } = await import("./standard-lib");
  const { puzzleTimeLimitMs } = await import("../src/lib/duel/registry");
  try {
    const word = wordAnswer(puzzle);
    if (word) return word;
    const kit = KITS[type];
    if (kit) {
      const steps = asPhoneSends(puzzle, kit.play(puzzle, makeRng(1 + pick), { level: "near", pace: 0.3, err: 0, reactionMs: 150, reactionSd: 1 }, puzzleTimeLimitMs(puzzle)).steps);
      if (steps.length) return steps[steps.length - 1]!.answer;
    }
  } catch {
    /* no kit for this deal: an empty answer, as a phone sends at the buzzer */
  }
  return "";
}
