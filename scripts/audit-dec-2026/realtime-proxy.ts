/**
 * Audit tool (rooms and TV, Dec 2026; not a check). The server-fn harness (scripts/server-fn-harness.ts) serves PostgREST
 * and GoTrue but no Realtime socket, and every phone's phase change in a room arrives over Realtime (useDuel.ts), so a
 * room on the harness alone falls back to its 3 s catch-up reads and measures nothing real. This file stands one up:
 *
 *  - one fixed port (the production build bakes VITE_SUPABASE_URL in), forwarding every HTTP request to the harness;
 *  - /realtime/v1/websocket speaking realtime-js 2.x's Phoenix protocol (vsn 2.0.0 JSON arrays, plus the binary user
 *    broadcast push): joins, heartbeats, broadcast fan-out between a topic's members, and postgres_changes for the
 *    tables the room subscribes to, fed by triggers that pg_notify each row change (the row is read back by id, as
 *    a notify payload is capped at 8 kB), and realtime.send() rows (room reactions) broadcast to their topic.
 *
 * No row level security on the socket (an audit of timings, not of access). `latencyMs` delays every forwarded request
 * and every socket message one way, to stand in for a phone's distance from the live servers.
 */
import type { ServerWebSocket } from "bun";

interface Binding {
  id: number;
  event: string;
  schema: string;
  table: string;
  filter?: string;
}
interface Member {
  ws: ServerWebSocket<Conn>;
  joinRef: string | null;
  topic: string;
  bindings: Binding[];
  self: boolean;
}
interface Conn {
  id: number;
  members: Map<string, Member>;
}

export interface RealtimeProxy {
  url: string;
  /** Messages pushed to sockets, by kind, for the report. */
  stats: { broadcasts: number; changes: number; joins: number };
  stop(): Promise<void>;
}

const TABLES = ["duels", "duel_players", "duel_round_puzzles", "round_results", "room_messages"] as const;

export async function startRealtimeProxy(opts: {
  port: number;
  restUrl: string;
  /** The harness database's socket directory (startLocalDb's socketDir). */
  socketDir: string;
  latencyMs?: number;
  /** Every row change, as it is sent (the audit's server-side phase log). */
  onChange?: (table: string, type: string, record: Record<string, unknown> | null) => void;
}): Promise<RealtimeProxy> {
  const postgres = (await import("postgres")).default;
  const sql = postgres({ path: `${opts.socketDir}/.s.PGSQL.5432`, user: "postgres", database: "postgres", max: 4, onnotice: () => undefined });
  await sql.unsafe(`
    CREATE OR REPLACE FUNCTION public.audit_rt_notify() RETURNS trigger LANGUAGE plpgsql AS $$
    DECLARE r record;
    BEGIN
      IF TG_OP = 'DELETE' THEN r := OLD; ELSE r := NEW; END IF;
      PERFORM pg_notify('audit_rt', json_build_object(
        'table', TG_TABLE_NAME, 'type', TG_OP,
        'id', to_jsonb(r)->'id', 'duel_id', to_jsonb(r)->'duel_id',
        'old', CASE WHEN TG_OP = 'DELETE' THEN to_jsonb(OLD) ELSE NULL END)::text);
      RETURN NULL;
    END $$;
    CREATE OR REPLACE FUNCTION public.audit_rt_send() RETURNS trigger LANGUAGE plpgsql AS $$
    BEGIN
      PERFORM pg_notify('audit_rt_send', json_build_object('id', NEW.id)::text);
      RETURN NULL;
    END $$;
  `);
  for (const t of TABLES) {
    await sql.unsafe(`DROP TRIGGER IF EXISTS audit_rt ON public.${t};
      CREATE TRIGGER audit_rt AFTER INSERT OR UPDATE OR DELETE ON public.${t} FOR EACH ROW EXECUTE FUNCTION public.audit_rt_notify();`);
  }
  await sql.unsafe(`DROP TRIGGER IF EXISTS audit_rt_send ON realtime.messages;
    CREATE TRIGGER audit_rt_send AFTER INSERT ON realtime.messages FOR EACH ROW EXECUTE FUNCTION public.audit_rt_send();`);

  const stats = { broadcasts: 0, changes: 0, joins: 0 };
  const topics = new Map<string, Set<Member>>();
  let nextConn = 1;
  let nextBinding = 1;
  const delay = opts.latencyMs ?? 0;
  const later = (fn: () => void) => (delay > 0 ? setTimeout(fn, delay) : fn());
  const send = (ws: ServerWebSocket<Conn>, msg: unknown[]) =>
    later(() => {
      try {
        ws.send(JSON.stringify(msg));
      } catch {
        /* closed */
      }
    });

  const fanOut = (topic: string, payload: unknown, from: Member | null) => {
    for (const m of topics.get(topic) ?? []) {
      if (m === from && !m.self) continue;
      stats.broadcasts++;
      send(m.ws, [null, null, topic, "broadcast", payload]);
    }
  };

  const matches = (b: Binding, table: string, type: string, row: Record<string, unknown>) => {
    if (b.table !== table && b.table !== "*") return false;
    if (b.event !== "*" && b.event.toUpperCase() !== type) return false;
    if (!b.filter) return true;
    const m = /^(\w+)=eq\.(.+)$/.exec(b.filter);
    return !m || String(row[m[1]!]) === m[2];
  };

  await sql.listen("audit_rt", async (raw) => {
    const n = JSON.parse(raw) as { table: string; type: string; id: unknown; duel_id: unknown; old: Record<string, unknown> | null };
    let record: Record<string, unknown> | null = null;
    if (n.type !== "DELETE" && n.id !== null && n.id !== undefined) {
      const rows = await sql.unsafe(`SELECT to_jsonb(t) AS r FROM public.${n.table} t WHERE id = $1`, [n.id as string]);
      record = (rows[0]?.["r"] as Record<string, unknown>) ?? null;
      if (!record) return;
    }
    const row = record ?? n.old ?? {};
    opts.onChange?.(n.table, n.type, record);
    const data = {
      schema: "public",
      table: n.table,
      commit_timestamp: new Date().toISOString(),
      type: n.type,
      record: record ?? {},
      old_record: n.type === "UPDATE" ? { id: n.id } : (n.old ?? {}),
      columns: [],
      errors: null,
    };
    for (const members of topics.values())
      for (const m of members) {
        const ids = m.bindings.filter((b) => matches(b, n.table, n.type, row)).map((b) => b.id);
        if (!ids.length) continue;
        stats.changes++;
        send(m.ws, [null, null, m.topic, "postgres_changes", { ids, data }]);
      }
  });
  await sql.listen("audit_rt_send", async (raw) => {
    const { id } = JSON.parse(raw) as { id: number };
    const rows = await sql.unsafe(`SELECT topic, event, payload FROM realtime.messages WHERE id = $1`, [id]);
    const r = rows[0];
    if (!r) return;
    fanOut(`realtime:${r["topic"]}`, { type: "broadcast", event: r["event"], payload: r["payload"] }, null);
  });

  const onMessage = (ws: ServerWebSocket<Conn>, msg: [string | null, string | null, string, string, Record<string, unknown>]) => {
    const [joinRef, ref, topic, event, payload] = msg;
    const reply = (response: unknown = {}) => send(ws, [joinRef, ref, topic, "phx_reply", { status: "ok", response }]);
    if (topic === "phoenix" && event === "heartbeat") return reply();
    if (event === "phx_join") {
      const config = (payload?.["config"] ?? {}) as { postgres_changes?: Omit<Binding, "id">[]; broadcast?: { self?: boolean } };
      const bindings = (config.postgres_changes ?? []).map((b) => ({ ...b, id: nextBinding++ }));
      const member: Member = { ws, joinRef, topic, bindings, self: config.broadcast?.self === true };
      const old = ws.data.members.get(topic);
      if (old) topics.get(topic)?.delete(old);
      ws.data.members.set(topic, member);
      if (!topics.has(topic)) topics.set(topic, new Set());
      topics.get(topic)!.add(member);
      stats.joins++;
      return reply({ postgres_changes: bindings });
    }
    if (event === "phx_leave") {
      const m = ws.data.members.get(topic);
      if (m) topics.get(topic)?.delete(m);
      ws.data.members.delete(topic);
      return reply();
    }
    if (event === "broadcast") {
      fanOut(topic, payload, ws.data.members.get(topic) ?? null);
      if (ref) reply();
      return;
    }
    // access_token, presence and anything else: acknowledged.
    if (ref) reply();
  };

  /** realtime-js's binary user broadcast push (kind 3): header lengths, then join_ref, ref, topic, event, metadata, payload. */
  const decodeBinary = (buf: ArrayBuffer): Parameters<typeof onMessage>[1] | null => {
    const v = new DataView(buf);
    if (v.getUint8(0) !== 3) return null;
    const [jl, rl, tl, el, ml, enc] = [1, 2, 3, 4, 5, 6].map((i) => v.getUint8(i)) as [number, number, number, number, number, number];
    const dec = new TextDecoder();
    let o = 7;
    const take = (n: number) => {
      const s = dec.decode(buf.slice(o, o + n));
      o += n;
      return s;
    };
    const joinRef = take(jl) || null;
    const ref = take(rl) || null;
    const topic = take(tl);
    const event = take(el);
    take(ml);
    const body = buf.slice(o);
    const inner = enc === 1 ? JSON.parse(dec.decode(body) || "{}") : {};
    return [joinRef, ref, topic, "broadcast", { type: "broadcast", event, payload: inner }];
  };

  const server = Bun.serve<Conn, undefined>({
    port: opts.port,
    hostname: "127.0.0.1",
    async fetch(req, srv) {
      const url = new URL(req.url);
      if (url.pathname.startsWith("/realtime/v1/websocket")) {
        if (srv.upgrade(req, { data: { id: nextConn++, members: new Map() } })) return undefined;
        return new Response("upgrade failed", { status: 400 });
      }
      if (delay > 0) await new Promise((r) => setTimeout(r, delay));
      const target = `${opts.restUrl}${url.pathname}${url.search}`;
      const headers = new Headers(req.headers);
      headers.delete("host");
      const body = req.method === "GET" || req.method === "HEAD" ? undefined : await req.arrayBuffer();
      const res = await fetch(target, { method: req.method, headers, body, redirect: "manual" });
      const out = new Response(await res.arrayBuffer(), { status: res.status, headers: res.headers });
      out.headers.delete("content-encoding");
      out.headers.delete("content-length");
      if (delay > 0) await new Promise((r) => setTimeout(r, delay));
      return out;
    },
    websocket: {
      message(ws, raw) {
        later(() => {
          try {
            const msg = typeof raw === "string" ? JSON.parse(raw) : decodeBinary(raw instanceof ArrayBuffer ? raw : new Uint8Array(raw).buffer);
            if (msg) onMessage(ws, msg);
          } catch {
            /* ignore a malformed frame */
          }
        });
      },
      close(ws) {
        for (const m of ws.data.members.values()) topics.get(m.topic)?.delete(m);
        ws.data.members.clear();
      },
    },
  });
  return {
    url: `http://127.0.0.1:${server.port}`,
    stats,
    async stop() {
      server.stop(true);
      await sql.end({ timeout: 1 }).catch(() => undefined);
    },
  };
}
