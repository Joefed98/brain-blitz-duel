/**
 * A stand-in for Supabase Realtime, for the room playthrough only (scripts/room-playthrough/stage.ts). The server-fn
 * harness speaks Supabase's REST and Auth; a phone in a room also needs its live channel, or it falls back to reading
 * the room every 8 s and every hand-over looks late. This speaks the part of the protocol supabase-js 2 uses (the 2.0.0
 * wire format): join, heartbeat, `postgres_changes` and broadcasts.
 *
 *  - A private topic is joined only where row level security on realtime.messages lets that user read it, tried the way
 *    Supabase tries it (a probe row in a transaction that is rolled back).
 *  - A row change is sent as that user reads the row: under their role and claims, only the columns granted to them. A row
 *    they may not read is not sent.
 *  - Rows the database broadcasts itself (realtime.send) go out as broadcasts.
 */
import type { Server, ServerWebSocket } from "bun";
import { join as joinPath } from "node:path";

import { verifyJwt } from "../server-fn-harness";

// postgres.js (a dev dependency), as the harness uses it.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Sql = any;

interface Binding {
  id: number;
  event: string;
  schema: string;
  table: string;
  filter?: string;
}
interface Joined {
  joinRef: string | null;
  bindings: Binding[];
  self: boolean;
  user: string | null;
}
interface Socket {
  token: string;
  topics: Map<string, Joined>;
  queue: Promise<void>;
}

const TABLES = ["duels", "duel_players", "duel_round_puzzles", "round_results"] as const;
const enc = new TextEncoder();
const dec = new TextDecoder();

/** A broadcast as the 2.0.0 serializer reads it (kind 4, JSON payload). */
function broadcastFrame(topic: string, event: string, payload: unknown): Uint8Array {
  const t = enc.encode(topic);
  const e = enc.encode(event);
  const p = enc.encode(JSON.stringify(payload ?? {}));
  const out = new Uint8Array(5 + t.length + e.length + p.length);
  out.set([4, t.length, e.length, 0, 1], 0);
  out.set(t, 5);
  out.set(e, 5 + t.length);
  out.set(p, 5 + t.length + e.length);
  return out;
}

/** A client's broadcast push (kind 3): its header fields and JSON payload. */
function readPush(bytes: Uint8Array): { joinRef: string; ref: string; topic: string; event: string; payload: unknown } | null {
  if (bytes[0] !== 3) return null;
  const [, j = 0, r = 0, t = 0, e = 0, m = 0, kind = 1] = bytes;
  let at = 7;
  const take = (n: number) => dec.decode(bytes.subarray(at, (at += n)));
  const joinRef = take(j);
  const ref = take(r);
  const topic = take(t);
  const event = take(e);
  take(m);
  const rest = bytes.subarray(at);
  return { joinRef, ref, topic, event, payload: kind === 1 ? JSON.parse(dec.decode(rest)) : {} };
}

export interface Realtime {
  /** Counts, for the run's report. */
  stats: { joins: number; refused: number; changes: number; broadcasts: number };
  handlers: {
    open(ws: ServerWebSocket<Socket>): void;
    message(ws: ServerWebSocket<Socket>, message: string | Buffer): void;
    close(ws: ServerWebSocket<Socket>): void;
  };
  upgrade(request: Request, server: Server<Socket>): boolean;
  stop(): Promise<void>;
}

export async function startRealtime(socketDir: string): Promise<Realtime> {
  const postgres = (await import("postgres")).default;
  const sql: Sql = postgres({ path: joinPath(socketDir, ".s.PGSQL.5432"), user: "postgres", database: "postgres", max: 12, onnotice: () => {} });
  const sockets = new Set<ServerWebSocket<Socket>>();
  const stats = { joins: 0, refused: 0, changes: 0, broadcasts: 0 };

  // The local test copy's own triggers: each committed row change is announced with its key.
  await sql.unsafe(`
    CREATE OR REPLACE FUNCTION public.playthrough_notify() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER AS $$
    DECLARE r jsonb := to_jsonb(CASE WHEN TG_OP = 'DELETE' THEN OLD ELSE NEW END);
    BEGIN
      PERFORM pg_notify('playthrough', jsonb_build_object('t', TG_TABLE_NAME, 'op', TG_OP, 'id', r->'id', 'duel_id', r->'duel_id', 'round_number', r->'round_number')::text);
      RETURN NULL;
    END $$;
    ${TABLES.map((t) => `DROP TRIGGER IF EXISTS playthrough_notify ON public.${t}; CREATE TRIGGER playthrough_notify AFTER INSERT OR UPDATE OR DELETE ON public.${t} FOR EACH ROW EXECUTE FUNCTION public.playthrough_notify();`).join("\n")}
    CREATE OR REPLACE FUNCTION public.playthrough_message() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER AS $$
    BEGIN PERFORM pg_notify('playthrough', jsonb_build_object('t', 'messages', 'id', NEW.id)::text); RETURN NULL; END $$;
    DROP TRIGGER IF EXISTS playthrough_message ON realtime.messages;
    CREATE TRIGGER playthrough_message AFTER INSERT ON realtime.messages FOR EACH ROW EXECUTE FUNCTION public.playthrough_message();`);

  const granted = new Map<string, string>();
  for (const table of TABLES) {
    const rows = await sql`SELECT a.attname AS name FROM pg_attribute a WHERE a.attrelid = ${`public.${table}`}::regclass AND a.attnum > 0 AND NOT a.attisdropped
      AND has_column_privilege('authenticated', a.attrelid, a.attnum, 'SELECT') ORDER BY a.attnum`;
    granted.set(table, rows.map((r: { name: string }) => `"${r.name}"`).join(", "));
  }

  const claimsOf = (token: string) => verifyJwt(token) as { sub?: string } | null;
  /** Runs `body` as the token's user, then rolls back. */
  async function asUser<T>(claims: Record<string, unknown>, topic: string | null, body: (tx: Sql) => Promise<T>, before?: (tx: Sql) => Promise<void>): Promise<T> {
    let out!: T;
    const undo = new Error("rollback");
    await sql
      .begin(async (tx: Sql) => {
        if (before) await before(tx);
        await tx`SELECT set_config('request.jwt.claims', ${JSON.stringify(claims)}, true), set_config('request.jwt.claim.sub', ${String(claims["sub"] ?? "")}, true), set_config('realtime.topic', ${topic ?? ""}, true)`;
        await tx.unsafe("SET LOCAL ROLE authenticated");
        out = await body(tx);
        throw undo;
      })
      .catch((e: unknown) => {
        if (e !== undo) throw e;
      });
    return out;
  }
  const probes = new Set<string>();
  async function mayRead(topic: string, claims: Record<string, unknown>): Promise<boolean> {
    let probe = "";
    const rows = await asUser(
      claims,
      topic,
      (tx) => tx`SELECT id FROM realtime.messages WHERE id = ${probe}::bigint`,
      async (tx) => {
        const [row] = await tx`INSERT INTO realtime.messages (topic, extension, private) VALUES (${topic}, 'broadcast', true) RETURNING id`;
        probe = String(row.id);
        probes.add(probe);
      },
    );
    return (rows as unknown[]).length > 0;
  }

  const send = (ws: ServerWebSocket<Socket>, joinRef: string | null, ref: string | null, topic: string, event: string, payload: unknown) =>
    void ws.send(JSON.stringify([joinRef, ref, topic, event, payload]));

  function relay(topic: string, event: string, payload: unknown, from?: ServerWebSocket<Socket>) {
    stats.broadcasts++;
    const frame = broadcastFrame(topic, event, payload);
    for (const ws of sockets) {
      const joined = ws.data.topics.get(topic);
      if (joined && (ws !== from || joined.self)) ws.send(frame);
    }
  }

  await sql.listen("playthrough", (raw: string) => {
    const n = JSON.parse(raw) as { t: string; op: string; id: string | number | null; duel_id: string | null; round_number: number | null };
    if (n.t === "messages") {
      if (probes.delete(String(n.id))) return;
      void sql`SELECT topic, event, payload FROM realtime.messages WHERE id = ${String(n.id)}::bigint`.then((rows: { topic: string; event: string; payload: unknown }[]) => {
        const m = rows[0];
        if (m) relay(`realtime:${m.topic}`, m.event, m.payload);
      });
      return;
    }
    const cols = granted.get(n.t);
    if (!cols) return;
    const commit = new Date().toISOString();
    for (const ws of sockets)
      for (const [topic, joined] of ws.data.topics) {
        const wants = joined.bindings.filter((b) => {
          if (b.table !== n.t || (b.event !== "*" && b.event !== n.op)) return false;
          const f = /^(\w+)=eq\.(.+)$/.exec(b.filter ?? "");
          return !f || String(f[1] === "id" ? n.id : n.duel_id) === f[2];
        });
        const claims = wants.length ? claimsOf(ws.data.token) : null;
        if (!claims) continue;
        // One change after another on each socket, in the order they were committed.
        ws.data.queue = ws.data.queue.then(async () => {
          let record: Record<string, unknown> | null = null;
          if (n.op !== "DELETE") {
            const where = n.t === "duel_round_puzzles" ? `duel_id = '${n.duel_id}' AND round_number = ${Number(n.round_number)}` : `id = '${n.id}'`;
            const rows = await asUser(claims, null, (tx) => tx.unsafe(`SELECT to_jsonb(x) AS row FROM (SELECT ${cols} FROM public.${n.t} WHERE ${where}) x`)).catch(() => []);
            record = (rows as { row: Record<string, unknown> }[])[0]?.row ?? null;
            if (!record) return;
          }
          stats.changes++;
          send(ws, joined.joinRef, null, topic, "postgres_changes", {
            ids: wants.map((b) => b.id),
            data: { schema: "public", table: n.t, commit_timestamp: commit, type: n.op, columns: [], record: record ?? {}, old_record: n.id === null ? {} : { id: n.id }, errors: null },
          });
        });
      }
  });

  let nextBinding = 1;
  async function onJoin(ws: ServerWebSocket<Socket>, joinRef: string | null, ref: string | null, full: string, payload: Record<string, unknown>) {
    const config = (payload["config"] ?? {}) as { private?: boolean; broadcast?: { self?: boolean }; postgres_changes?: Omit<Binding, "id">[] };
    if (typeof payload["access_token"] === "string") ws.data.token = payload["access_token"];
    const claims = claimsOf(ws.data.token) as Record<string, unknown> | null;
    const topic = full.replace(/^realtime:/, "");
    const allowed = !config.private || (!!claims && (await mayRead(topic, claims).catch(() => false)));
    if (!allowed) {
      stats.refused++;
      send(ws, joinRef, ref, full, "phx_reply", { status: "error", response: { reason: `Unauthorized: You do not have permissions to read from this Channel topic: ${topic}` } });
      return;
    }
    stats.joins++;
    const bindings = (config.postgres_changes ?? []).map((b) => ({ ...b, id: nextBinding++ }));
    ws.data.topics.set(full, { joinRef, bindings, self: config.broadcast?.self === true, user: (claims?.["sub"] as string) ?? null });
    send(ws, joinRef, ref, full, "phx_reply", { status: "ok", response: { postgres_changes: bindings } });
    if (bindings.length) send(ws, joinRef, null, full, "system", { status: "ok", extension: "postgres_changes", message: "Subscribed to PostgreSQL", channel: topic });
  }

  return {
    stats,
    upgrade: (request, server) => server.upgrade(request, { data: { token: new URL(request.url).searchParams.get("apikey") ?? "", topics: new Map(), queue: Promise.resolve() } }),
    handlers: {
      open: (ws) => void sockets.add(ws),
      close: (ws) => void sockets.delete(ws),
      message(ws, message) {
        if (typeof message !== "string") {
          const push = readPush(new Uint8Array(message));
          if (push && ws.data.topics.has(push.topic)) {
            relay(push.topic, push.event, push.payload, ws);
            send(ws, push.joinRef || null, push.ref || null, push.topic, "phx_reply", { status: "ok", response: {} });
          }
          return;
        }
        const [joinRef, ref, topic, event, payload] = JSON.parse(message) as [string | null, string | null, string, string, Record<string, unknown>];
        if (event === "phx_join") void onJoin(ws, joinRef, ref, topic, payload);
        else if (event === "phx_leave") {
          ws.data.topics.delete(topic);
          send(ws, joinRef, ref, topic, "phx_reply", { status: "ok", response: {} });
        } else if (event === "heartbeat") send(ws, null, ref, "phoenix", "phx_reply", { status: "ok", response: {} });
        else if (event === "access_token" && typeof payload["access_token"] === "string") ws.data.token = payload["access_token"];
        else if (event === "broadcast") relay(topic, String(payload["event"]), payload["payload"], ws);
      },
    },
    async stop() {
      for (const ws of sockets) ws.close();
      await sql.end({ timeout: 2 });
    },
  };
}
