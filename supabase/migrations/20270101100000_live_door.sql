-- Whose rooms may be dealt live rounds (docs/live/server-plan.md section 20; Joe, 1 Jan 2027: only the rooms he hosts). One row,
-- closed and with nobody on it: a room is dealt live only where its host's account is on the list and the door is open.
-- Unticking `open` is the one off switch. Additive: read by the server alone, and written only by scripts/live-server.sh or by
-- hand. No stored round, result or room changes.

CREATE TABLE IF NOT EXISTS public.live_door (
  -- There is only ever the one row.
  only_row boolean PRIMARY KEY DEFAULT true CHECK (only_row),
  open boolean NOT NULL DEFAULT false,
  hosts uuid[] NOT NULL DEFAULT '{}' CHECK (cardinality(hosts) <= 20)
);
INSERT INTO public.live_door (only_row) VALUES (true) ON CONFLICT (only_row) DO NOTHING;
ALTER TABLE public.live_door ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.live_door FROM PUBLIC, anon, authenticated;
GRANT ALL ON public.live_door TO service_role;
