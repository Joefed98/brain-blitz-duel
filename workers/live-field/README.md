# joulz-live-field: the shared-field prototype's Worker

Live server stage 1 (`docs/live/server-plan.md`). One Durable Object a match runs the only copy of the game that counts.

**Never deployed, and off.** `LIVE_FIELD` is `"off"` in `wrangler.jsonc`, so every match is refused (503). Joining it to
Wave 0's `joulz-live` is decision 1 in the plan.

| File | What it does |
|---|---|
| `src/index.ts` | The routes: `/live/field/health`, `/live/field/supported`, `/live/field/ws?room=&gi=&round=`. |
| `src/object.ts` | The Durable Object: sleeping sockets, one SQLite row, one alarm. No rules. |
| `src/env.d.ts` | The few Workers types it uses, so no package is added. |

The rules are in `src/lib/live/field/host.ts`. The check runs this Worker locally, with nothing created on Cloudflare:

```bash
bun scripts/live-field-worker-check.ts
```
