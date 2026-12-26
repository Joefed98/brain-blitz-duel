/**
 * Our own analytics (9 Nov 2026; docs/analytics.md): the fixed list of events, shared by the phone and the server.
 * The table is `analytics.events` (supabase/migrations/20261109140000_analytics_events.sql), whose CHECK holds the
 * same list. The server records most events itself (src/lib/data/events.server.ts); the phone may send only the
 * five in CLIENT_EVENTS, through recordClientEventsFn (src/lib/analytics/analytics.functions.ts).
 */

export const ANALYTICS_EVENTS = [
  "app_opened",
  "game_started",
  "game_finished",
  "room_created",
  "room_joined",
  "room_started",
  "room_finished",
  "daily_started",
  "daily_finished",
  "challenge_created",
  "challenge_played",
  "share_tapped",
  "invite_opened",
  "error_shown",
  "offline_game_played",
  // Accounts (10 Nov 2026, docs/accounts/README.md): recorded by the server only (src/lib/account/). sign_up_completed
  // and sign_in carry props.method; under_thirteen_refused never carries a date of birth or an age.
  "sign_up_started",
  "sign_up_completed",
  "sign_in",
  "sign_out",
  "username_changed",
  "account_deletion_requested",
  "under_thirteen_refused",
  // Safety (10 Nov 2026, docs/moderation.md): report_sent carries props.reason only (never the message or who was
  // reported), chat_muted nothing more, moderation_action props.type only (written by the moderation functions).
  "report_sent",
  "chat_muted",
  "moderation_action",
  // Save your progress (10 Nov 2026, the sign-up screens): recorded by the server only, through recordSaveProgressFn
  // (src/lib/account/saveProgress.functions.ts), which accepts these three and nothing else.
  "save_progress_shown",
  "save_progress_tapped",
  "save_progress_dismissed",
  // Coins and items (10 Nov 2026, docs/economy/README.md): recorded by the server only (src/lib/economy/economy.server.ts
  // and the economy admin functions). coins_credited and coins_spent carry props.reason and props.amount,
  // item_granted props.kind, props.rarity and props.source, item_equipped props.kind.
  "coins_credited",
  "coins_spent",
  "item_granted",
  "item_equipped",
  // Identity screens (wave 2, session A2): recorded by the server only, through recordIdentityEventFn
  // (src/lib/identity/identityEvents.functions.ts), which accepts these three with fixed-word props and nothing else.
  // equip_refused carries props.slot and props.reason (A1's refusal type). A1 records item_equipped itself.
  "profile_viewed",
  "customise_opened",
  "equip_refused",
  // Phone notifications (wave 2 train B, session B2, docs/push-notifications.md): recorded by the server only.
  // notification_opt_in carries props.answer (accepted|declined) and props.moment, notification_sent props.event and
  // props.devices, notification_opened props.event (src/lib/push/).
  "notification_opt_in",
  "notification_sent",
  "notification_opened",
  // Friends (wave 2, session B1; docs/friends.md): recorded by the server only (src/lib/friends/friends.server.ts).
  // friend_request_sent and friend_added carry props.via (search or link); never a name or the other player's id.
  "friend_request_sent",
  "friend_added",
  "friend_removed",
  "friend_blocked",
  // Badges and titles (wave 2, session C2; docs/badges/README.md): recorded by the server only (src/lib/badges/
  // badges.server.ts and the backfill). badge_earned carries props.badge and props.rarity, title_equipped props.title.
  "badge_earned",
  "title_equipped",
  // Practice progress (wave 2 C1a, docs/practice-progress.md): recorded by the server only, when a graded practice run
  // is counted (src/lib/practice/progress.server.ts). best_set and star_earned carry the game and props.level,
  // gem_unlocked props.gem.
  "star_earned",
  "best_set",
  "gem_unlocked",
  // Practice challenges (wave 2 C1b, docs/challenges/catalogue.md): recorded by the server only
  // (src/lib/challenges/challenges.server.ts) when a graded Practice run completes one. game is the game, props.challenge
  // the challenge id, props.level its level, props.coins the coins paid with it (0 for a guest, paid on becoming an account).
  "challenge_completed",
  // Leaderboards (wave 4, session W4a; docs/leaderboards.md): recorded by the server only
  // (src/lib/leaderboards/leaderboards.server.ts), once per board opened. leaderboard_viewed carries props.board,
  // props.scope and props.period; daily_board_viewed props.kind and props.day. Never a name or another player's id.
  "leaderboard_viewed",
  "daily_board_viewed",
  // The shop (wave 2, session D1; docs/economy/shop.md): recorded by the server only (src/lib/shop/shop.server.ts).
  // shop_viewed props.section, item_bought props.coins, props.item and props.rarity, bundle_bought props.bundle,
  // props.coins and props.items, pack_bought props.pack, props.coins and props.test, wishlist_added props.item.
  "shop_viewed",
  "item_bought",
  "bundle_bought",
  "pack_bought",
  "wishlist_added",
  // Joulz Plus (wave 2, session E2; docs/economy/plus.md): recorded by the server only (src/lib/plus/plus.server.ts,
  // src/lib/plus/archive.server.ts; Joe's plus.start_test). plus_bought props.plan and props.test, plus_perk_granted
  // props.perk (coins | freezes) and props.month, daily_archive_played props.kind and props.day.
  "plus_bought",
  "plus_perk_granted",
  "daily_archive_played",
  // The Season pass (wave 2, session D2; docs/economy/pass.md): recorded by the server only (src/lib/pass/pass.server.ts).
  // pass_bought props.season and props.test, pass_level_reached props.season and props.level, reward_claimed
  // props.season, props.track, props.level and props.kind, weekly_challenge_completed props.tier and props.challenge.
  "pass_bought",
  "pass_level_reached",
  "reward_claimed",
  "weekly_challenge_completed",
  // Rated play (wave 3 W3a, docs/rated/README.md): recorded by the server only (src/lib/rated/ratings.server.ts).
  // rated_match_finished carries props.format (bo3 / bo5 / bo7 / 4p / 8p), props.choice, props.result and
  // props.opponent (live / recorded); placement_finished props.tier; tier_changed props.from and props.to.
  "rated_match_finished",
  "placement_finished",
  "tier_changed",
  // Seasons (wave 4, session W4d; docs/seasons/README.md): recorded by the database only, from Joe's season close
  // (pass.close_season / pass.close_test_season) through economy.note_event, the same RPC and row shape as
  // src/lib/data/events.server.ts. season_ended props.season and props.players_rewarded, season_reward_granted
  // props.tier and props.season.
  "season_ended",
  "season_reward_granted",
  // Tournaments (wave 4, W4b; docs/tournaments/interface.md section 8): recorded by the server only
  // (src/lib/tournaments/tournaments.server.ts). tournament_entered props.kind and props.entry; tournament_finished
  // props.kind and props.place; prize_paid props.kind, props.place and props.coins.
  "tournament_entered",
  "tournament_finished",
  "prize_paid",
  // Rated 4- and 8-player matches (wave 3, session W3d; docs/rated/multiplayer.md): recorded by the server only
  // (src/lib/rated/multi/multi.server.ts). multiplayer_match_started carries props.size, props.live_seats and
  // props.recorded_seats (once a match, no player); multiplayer_match_finished props.size and props.placing (one a live
  // player).
  "multiplayer_match_started",
  "multiplayer_match_finished",
  // Rated matchmaking (wave 3, W3b; docs/rated/matchmaking-interface.md): recorded by the server only
  // (src/lib/rated/rated.server.ts). queue_joined carries props.format and props.choice; match_found props.kind
  // (live | recorded), props.waited_s, props.format and props.choice; rematch_requested and rematch_accepted
  // props.format.
  "queue_joined",
  "match_found",
  "rematch_requested",
  "rematch_accepted",
  // The rated match screens (wave 3, session W3c): recorded by the server only, through recordRatedEventFn
  // (src/lib/rated/ratedEvents.functions.ts), which accepts these five with fixed-word props and nothing else.
  "play_card_tapped",
  "vs_shown",
  "result_viewed",
  "next_match_tapped",
  "tier_ladder_viewed",
  // Leaving a rated match (W3b, Joe 12 Nov 2026): one row per leaver. rated_match_aborted props.step (the room phase
  // left in) and props.format; rated_match_forfeited props.format and props.games_played.
  "rated_match_aborted",
  "rated_match_forfeited",
  // The Category Cup and the Joulz Championship (wave 4, W4c; docs/tournaments/events.md): recorded by the server only
  // (src/lib/tournaments/eventsFlow.server.ts). swiss_round_paired carries props.round and props.players (the round's
  // players, byes included); knockout_match_played props.round (played matches only, never a walkover).
  "swiss_round_paired",
  "knockout_match_played",
  // The rated queue's cooldown (13 Nov 2026, 20261117100100_analytics_rated_cooldown.sql): recorded by the server only
  // (src/lib/rated/rated.server.ts joinQueue), a search refused while the wait after set-up leaves runs; props.aborts
  // and props.wait_s.
  "rated_cooldown_applied",
  // The arcade wall-clock trial (13 Nov 2026, log only; src/lib/round/wallClock.ts,
  // 20261117200100_analytics_arcade_timing.sql). arcade_run_slow is the server's: a room or practice arcade run that
  // arrived past run length × 1.3 + 15 s (game, mode, props.run_ms, props.over_ms, in practice props.token_age_s).
  // arcade_run_timed is the phone's (CLIENT_EVENTS): one a played run (game, props.wall_ms, props.hidden_ms,
  // props.dropped_ticks, props.run_ticks); never a score.
  "arcade_run_slow",
  "arcade_run_timed",
  // The early-arrival trial (L8, 11 Dec 2026, log only; src/lib/round/wallClock.ts arcadeEarlyArrival,
  // 20261211130500_analytics_arcade_early.sql): the server's, a room, practice, Daily, challenge or Score Attack arcade
  // run that arrived before its own play could have finished (game, mode, props.run_ms, played_ms, early_ms).
  "arcade_run_early",
  // Practice without a clock (25 Dec 2026, src/lib/duel/noClock.server.ts, 20261226100000_analytics_no_clock.sql): the
  // server's, one a no-clock round that was ended (game, completed: solved without the answer, duration, props.shown,
  // props.level). Never a score, and never a game_started or game_finished.
  "no_clock_played",
] as const;
export type AnalyticsEventName = (typeof ANALYTICS_EVENTS)[number];

/** The moments only the phone sees. Everything else is recorded by the server and refused from the phone. */
export const CLIENT_EVENTS = [
  "app_opened",
  "share_tapped",
  "invite_opened",
  "error_shown",
  "offline_game_played",
  "arcade_run_timed",
] as const;
export type ClientEventName = (typeof CLIENT_EVENTS)[number];

// "tournament" (wave 4, W4b): the daily Score Attack's game events (20261115200200_analytics_tournament_events.sql).
export const ANALYTICS_MODES = ["room", "daily", "challenge", "practice", "tournament"] as const;
export type AnalyticsMode = (typeof ANALYTICS_MODES)[number];

/** The most events the phone sends in one call, and the most it keeps queued while offline. */
export const CLIENT_BATCH_MAX = 20;
export const CLIENT_QUEUE_MAX = 100;

/** An event queued on the phone may be at most this old when it arrives; older ones are dropped. */
export const CLIENT_EVENT_MAX_AGE_MS = 30 * 24 * 60 * 60 * 1000;

/** What the phone sends for one event. Never a score, a result or a player id: the server records those. */
export interface ClientEventInput {
  event: ClientEventName;
  /** When it happened on the phone (ms since the epoch); the server's time when missing or out of range. */
  at?: number;
  /** A game id, for offline_game_played. */
  game?: string;
  /** Small extras: a short error code, a share source, a screen. Strings, numbers and booleans only. */
  props?: Record<string, string | number | boolean>;
}
