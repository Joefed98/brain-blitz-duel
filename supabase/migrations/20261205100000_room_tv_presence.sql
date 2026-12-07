-- The TV as the show (5 Dec 2026). Additive; no stored row changes.
--
-- The room's TV notes when it last asked for the room and whether its sound is on (src/lib/tv/tvShow.ts). While a TV
-- asked within 10 seconds with its sound on, the room's heartbeat tells the phones, which leave the room's own sounds
-- (music, voice lines, the crowd, the moments' stings) to the TV and keep only their own game's sounds. Written by the
-- server at most every 5 seconds a TV; only the service role reaches the table (unchanged).
ALTER TABLE public.room_tv_codes ADD COLUMN IF NOT EXISTS last_seen_at timestamptz;
ALTER TABLE public.room_tv_codes ADD COLUMN IF NOT EXISTS sound_on boolean NOT NULL DEFAULT false;
