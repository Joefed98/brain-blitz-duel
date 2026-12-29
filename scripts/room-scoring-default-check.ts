/**
 * room-scoring-default-check (24 Dec 2026; scoringMode.ts, Joe's decision of 22 Dec): new rooms start on position
 * points (Placings), Total score stays the host's option, and no stored room changes. Real PostgreSQL 16, no browser.
 *
 *  1. The migration alone: on a database holding rooms from before it (Total score, Placings, and one that took the old
 *     default), every stored row is byte for byte and version for version (xmin, ctid) the same after it, the column's
 *     default is the only thing in the schema that differs, and a row inserted later without a mode is Placings.
 *  2. The real server functions on every migration: a first room, and a new room of a host whose last room is on Total
 *     score, start on Placings (the older room untouched); the host can choose Total score; settings sent without a mode
 *     leave it; Play again keeps the room's own mode and saves the winner that mode gives.
 *  3. The TV's view of the stored rows: the same results, each room ordered and counted by its own mode; a room with no
 *     stored mode is Total score.
 */
import { readdirSync, readFileSync } from "node:fs";

import { postgresBin, startLocalDb } from "./server-fn-harness";
import { lobby, roomCheck, uid, withRoomHarness } from "./room-checks-lib";

const MIGRATION = "20261224120000_room_scoring_default_placings.sql";
const t = roomCheck(
  "room-scoring-default-check",
  "new rooms start on Placings, Total score is still the host's choice, every stored room keeps its mode, and Play again and the TV follow it",
);
const { check, section } = t;
const [HOST, GUEST, OLD, OLD_GUEST] = [uid(1), uid(2), uid(3), uid(4)];

/* ------------------------------------------------------------------ 1. the migration alone */
await section("migration", async () => {
  if (!postgresBin()) return; // withRoomHarness below reports it (a FAIL on CI, a NOTE locally).
  const db = startLocalDb("scoring-default-", { applyMigrations: false });
  try {
    const run = (sql: string) => {
      const out = db.psql(sql);
      if (!out.ok) throw new Error(out.err);
      return out.out;
    };
    const files = readdirSync("supabase/migrations").filter((f) => f.endsWith(".sql")).sort();
    const at = files.indexOf(MIGRATION);
    check(at > 0, "migration: the file is there");
    run(files.slice(0, at).map((f) => readFileSync(`supabase/migrations/${f}`, "utf8")).join("\n;\n"));
    run(`INSERT INTO auth.users (id) VALUES ('${HOST}')`);
    const insert = (code: string, mode?: string) =>
      run(
        `INSERT INTO public.duels (room_code, status, host_user_id, round_order${mode ? ", scoring_mode" : ""}) VALUES ('${code}', 'waiting', '${HOST}', '[]'${mode ? `, '${mode}'` : ""})`,
      );
    insert("AAAA", "total");
    insert("BBBB", "placings");
    insert("CCCC");
    const rows = () => run(`SELECT xmin, ctid, row_to_json(d) FROM public.duels d WHERE room_code IN ('AAAA', 'BBBB', 'CCCC') ORDER BY room_code`);
    const modes = () => run(`SELECT string_agg(room_code || ':' || scoring_mode, ',' ORDER BY room_code) FROM public.duels`);
    const schema = () =>
      run(
        `SELECT table_name || '.' || column_name || ' ' || data_type || ' ' || is_nullable || ' ' || coalesce(column_default, '-') FROM information_schema.columns WHERE table_schema = 'public' ORDER BY 1;
         SELECT conrelid::regclass || ' ' || conname || ' ' || pg_get_constraintdef(oid) FROM pg_constraint WHERE connamespace = 'public'::regnamespace ORDER BY 1;`,
      ).split("\n");
    check(modes() === "AAAA:total,BBBB:placings,CCCC:total", `migration: before it, a room with no mode given is Total score (${modes()})`);
    const [rowsBefore, schemaBefore] = [rows(), schema()];
    run(readFileSync(`supabase/migrations/${MIGRATION}`, "utf8"));
    check(rows() === rowsBefore, "migration: every stored room is unchanged, and no row was rewritten");
    const after = schema();
    const changed = after.filter((l) => !schemaBefore.includes(l));
    const gone = schemaBefore.filter((l) => !after.includes(l));
    check(
      changed.length === 1 && gone.length === 1 && gone[0] === "duels.scoring_mode text NO 'total'::text" && changed[0] === "duels.scoring_mode text NO 'placings'::text",
      `migration: only the column's default changes (${gone.join("; ")} -> ${changed.join("; ")})`,
    );
    insert("DDDD");
    insert("EEEE", "total");
    check(modes() === "AAAA:total,BBBB:placings,CCCC:total,DDDD:placings,EEEE:total", `migration: after it, a room with no mode given is Placings; Total score still stores (${modes()})`);
  } finally {
    db.stop();
  }
});

/* ------------------------------------------------------------------ 2 and 3. the real functions */
await withRoomHarness(t, "room-scoring-default", [HOST, GUEST, OLD, OLD_GUEST], async (h) => {
  const { buildTvView } = await import("../src/lib/tv/tv.server");
  const modeOf = (id: string) => h.q(`SELECT scoring_mode FROM public.duels WHERE id = '${id}'`);
  const create = async (user: string) => (await h.call(h.duel.createRoomFn, { displayName: "Host" }, h.token(user))) as { roomId: string };
  const settings = (roomId: string, user: string, scoring?: string) =>
    h.call(h.duel.setRoomSettingsFn, { roomId, picks: ["retro"], rounds: 3, ...(scoring ? { scoring } : {}) }, h.token(user)) as Promise<{ ok: boolean }>;
  // Three rounds: Total score gives Guest1 (0 + 0 + 200 against 50 + 50 + 0); Placings gives Host (two rounds to one).
  const finish = (roomId: string) => {
    h.q(`UPDATE public.duels SET status = 'finished', phase = 'finished', current_round = 3, round_count = 3, round_order = '["snake","snake","snake"]'::jsonb,
           puzzles_public = '[{"type":"snake","tieRev":1},{"type":"snake","tieRev":1},{"type":"snake","tieRev":1}]'::jsonb, phase_started_at = now() WHERE id = '${roomId}'`);
    h.q(`INSERT INTO public.round_results (duel_id, player_slot, round_number, is_correct, ms_remaining, score) VALUES ${[
      [1, 1, 50], [2, 1, 0], [1, 2, 50], [2, 2, 0], [1, 3, 0], [2, 3, 200],
    ].map(([slot, round, score]) => `('${roomId}', ${slot}, ${round}, ${score! > 0}, 1000, ${score})`).join(", ")}`);
  };
  const tv = (roomId: string, over: Record<string, unknown> = {}) => {
    const json = (sql: string) => JSON.parse(h.q(sql));
    const room = { ...json(`SELECT row_to_json(d) FROM public.duels d WHERE id = '${roomId}'`), ...over };
    if (over["scoring_mode"] === undefined && "scoring_mode" in over) delete room.scoring_mode;
    const view = buildTvView(
      room,
      json(`SELECT json_agg(p ORDER BY player_slot) FROM public.duel_players p WHERE duel_id = '${roomId}'`),
      json(`SELECT json_agg(r) FROM public.round_results r WHERE duel_id = '${roomId}'`),
      Date.now(),
    );
    return view.standings.map((s) => `${s.position}:${s.slot}:${s.total}`).join(",");
  };
  const winner = (roomId: string) => h.q(`SELECT tournament_history->-1->>'winner' FROM public.duels WHERE id = '${roomId}'`);

  await section("new rooms", async () => {
    const first = await create(HOST);
    check(modeOf(first.roomId) === "placings", `create: a host's first room is Placings (${modeOf(first.roomId)})`);

    // A host from before the change: their last room is stored on Total score.
    const before = await create(OLD);
    h.q(`UPDATE public.duels SET scoring_mode = 'total' WHERE id = '${before.roomId}'`);
    const stored = h.q(`SELECT md5(row_to_json(d)::text) FROM public.duels d WHERE id = '${before.roomId}'`);
    const next = await create(OLD);
    check(modeOf(next.roomId) === "placings", `create: a host whose last room was on Total score starts the next on Placings (${modeOf(next.roomId)})`);
    check(h.q(`SELECT md5(row_to_json(d)::text) FROM public.duels d WHERE id = '${before.roomId}'`) === stored, "create: the older room is untouched");
  });

  await section("the host's choice, Play again and the TV", async () => {
    const points = await lobby(h, HOST, [GUEST]);
    check(modeOf(points.roomId) === "placings", "settings: sent without a mode, they leave the room on Placings");
    const total = await lobby(h, OLD, [OLD_GUEST]);
    const chose = await settings(total.roomId, OLD, "total");
    check(chose.ok && modeOf(total.roomId) === "total", `settings: the host can still choose Total score (${modeOf(total.roomId)})`);

    finish(points.roomId);
    finish(total.roomId);
    check(tv(points.roomId) === "1:1:2,2:2:1", `TV: a Placings room lists placing points (${tv(points.roomId)})`);
    check(tv(total.roomId) === "1:2:200,2:1:100", `TV: a Total score room lists total scores (${tv(total.roomId)})`);
    check(tv(points.roomId, { scoring_mode: undefined }) === "1:2:200,2:1:100", "TV: a room with no stored mode reads as Total score");

    for (const [room, host, mode, name] of [
      [points, HOST, "placings", "Host"],
      [total, OLD, "total", "Guest1"],
    ] as const) {
      const again = (await h.call(h.duel.rematchFn, { roomId: room.roomId }, h.token(host))) as { ok: boolean };
      check(again.ok && modeOf(room.roomId) === mode, `Play again: the room stays on ${mode} (${modeOf(room.roomId)})`);
      check(winner(room.roomId) === name, `Play again: the saved game's winner is the ${mode} winner (${winner(room.roomId)})`);
    }
  });
});

t.finish();
