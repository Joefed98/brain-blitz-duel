-- The doors of the kind of room, Connect a TV and watching (docs/rooms-tv-jan2.md; Joe, 2 Jan 2027: only the rooms he hosts). One
-- row each, all shut. Open, it lets in rooms hosted by the accounts on live_door's own list, so there is one list of hosts and not
-- two; unticking `open` is the off switch. Additive: read by the server alone, and written only by scripts/room-features.sh or by hand.
-- No stored room, round or result changes.

CREATE TABLE IF NOT EXISTS public.room_features (
  feature text PRIMARY KEY CHECK (feature IN ('kinds', 'tv', 'watch')),
  open boolean NOT NULL DEFAULT false
);
INSERT INTO public.room_features (feature) VALUES ('kinds'), ('tv'), ('watch') ON CONFLICT (feature) DO NOTHING;
ALTER TABLE public.room_features ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.room_features FROM PUBLIC, anon, authenticated;
GRANT ALL ON public.room_features TO service_role;
