/**
 * Database failures for the reliability checks (24 Dec 2026): the server's real supabase-js client over the harness's
 * local PostgreSQL (scripts/server-fn-harness.ts), with chosen requests failed. The client then answers its usual
 * `{ data: null, error }` and throws nothing, exactly what a statement timeout or a dropped connection gives the live
 * server, so a check sees whether the code that called it noticed.
 *
 *   refused   the database never does the work
 *   lost      it does the work and the reply never arrives (the uncertain case)
 *
 * `capRows(n)` stands in for Supabase's own row limit: every table read answers at most n rows, as a plain success.
 *
 * `installDbFaults()` before the first server call; then `fault({ ... })`, and `clearFaults()` between cases.
 */
export interface DbFault {
  /** A table's name, or `rpc/<function>`. */
  on: string;
  method?: "GET" | "POST" | "PATCH" | "DELETE" | "HEAD";
  mode?: "refused" | "lost";
  /** How many matching requests fail (default: every one). */
  times?: number;
  /** How many matching requests go through first (default 0). */
  after?: number;
  /** Only requests whose query string or body contains this. */
  containing?: string;
}

interface Live extends DbFault {
  hits: number;
  seen: number;
}

let faults: Live[] = [];
let cap: number | null = null;
let real: typeof fetch | null = null;

export function installDbFaults(): void {
  if (real) return;
  real = globalThis.fetch;
  const passOn = real;
  globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = new URL(typeof input === "string" ? input : input instanceof URL ? input.href : input.url);
    const at = url.pathname.indexOf("/rest/v1/");
    if (at < 0 || (faults.length === 0 && cap === null)) return passOn(input, init);
    const target = url.pathname.slice(at + "/rest/v1/".length);
    const method = (init?.method ?? "GET").toUpperCase();
    const text = `${decodeURIComponent(url.search)} ${typeof init?.body === "string" ? init.body : ""}`;
    const hit = faults.find((f) => {
      if (f.on !== target || (f.method && f.method !== method) || (f.containing && !text.includes(f.containing))) return false;
      f.seen += 1;
      return f.seen > (f.after ?? 0) && f.hits < (f.times ?? Number.POSITIVE_INFINITY);
    });
    if (!hit) {
      const answer = await passOn(input, init);
      if (cap === null || method !== "GET" || !answer.ok) return answer;
      const body: unknown = await answer.json();
      return Response.json(Array.isArray(body) ? body.slice(0, cap) : body, { status: answer.status });
    }
    hit.hits += 1;
    if (hit.mode === "lost") await (await passOn(input, init)).arrayBuffer();
    return Response.json(
      { code: "57014", message: "canceling statement due to statement timeout", details: null, hint: null },
      { status: 500 },
    );
  }) as typeof fetch;
}

/** Fails matching requests from now on; `hits` on the answer says how many it has failed. */
export function fault(f: DbFault): { readonly hits: number } {
  const live: Live = { ...f, hits: 0, seen: 0 };
  faults.push(live);
  return live;
}

/** Answers at most `rows` rows of any table read from now on, saying nothing (Supabase's limit is 1,000). */
export function capRows(rows: number): void {
  cap = rows;
}

export function clearFaults(): void {
  faults = [];
  cap = null;
}
