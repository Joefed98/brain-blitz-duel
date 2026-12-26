-- The in-game event ticker's switch (25 Dec 2026; docs/live/ticker.md): a second row in public.app_switches, on.
-- To turn the ticker off, in the Supabase SQL editor (each phone's next round no longer has it):
--   UPDATE public.app_switches SET is_on = false, updated_at = now() WHERE name = 'event_ticker';
-- A missing row reads as off, so an app without this migration never shows the ticker.
INSERT INTO public.app_switches (name, is_on) VALUES ('event_ticker', true) ON CONFLICT (name) DO NOTHING;
