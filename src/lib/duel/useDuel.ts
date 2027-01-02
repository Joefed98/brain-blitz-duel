import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import { batched, usePageHidden } from "@/lib/battery";
import { setRoomSoundsOnTv } from "@/lib/tv/tvSoundGate";
import { useArcadeScreenTickMs } from "@/lib/fx/useArcadeScreenTick";
import { supabase } from "@/integrations/supabase/client";

import { readingRoom, readingState } from "./momentTimings";
import { fetchDuelById, checkHostPresence, fetchDuelByCode, fetchPlayers, fetchReleasedRounds, fetchResults, fetchRoundBrief, heartbeat } from "./api";
import { ownResultFrom, roomHandover } from "./roomHandover";
import { calibrateServerClock, initServerClock, serverNow } from "./clock";
import { roomReadOrder } from "./roomReadOrder";
import { roomTickMs } from "./roomTick";
import { applyPlayerUpdate, noteSeen, replyMoment, UNANSWERED_MS, withSeen, type SeenMap } from "./roomSeen";
import { isSeat, hostKey, myKeyAmong, myPublicId, seatKey } from "./seatKey";
import { liveWordFor, liveWordReady } from "@/lib/live/match/phoneWord";
import { ensureSession } from "./session";
import { INTRO_WAIT_MS, type DuelPlayerRow, type DuelRow, type PuzzleData, type RoundResultRow } from "./types";

export interface DuelState {
  loading: boolean;
  notFound: boolean;
  duel: DuelRow | null;
  /** A match's round before its deal is out (fairRule.ts): enough for its intro, nothing of the board. Null otherwise. */
  brief: PuzzleData | null;
  players: DuelPlayerRow[];
  results: RoundResultRow[];
  me: DuelPlayerRow | null;
  /**
   * This phone's key among the room's players (Security C1b, seatKey.ts): its public id, compared with seatKey(row),
   * hostKey(duel) and senderKey(message). Null until known.
   */
  myKey: string | null;
  /** Only meaningful in a two-player room. */
  opponent: DuelPlayerRow | null;
  /** Everyone who has not tapped Leave, in slot order. */
  roomPlayers: DuelPlayerRow[];
  isHost: boolean;
  /** True for a room of three or more: standings and podium replace the VS screens. */
  isMulti: boolean;
  now: number;
  /** The moment this phone's last-seen times are from (its last answered heartbeat; 0 before one): whoever is away is judged as of it (roomSeen.ts replyMoment). */
  seenAt: number;
  /** This phone's own heartbeats have had no answer for UNANSWERED_MS while the room was open in front of it. */
  unanswered: boolean;
  refresh: () => Promise<void>;
}

/** How often a phone whose round has begun without its puzzle asks for it again. */
export const PUZZLE_AGAIN_MS = 1_500;

/** Ticking clock so timers and deadlines re-render smoothly. */
export function useNow(intervalMs = 100): number {
  const [now, setNow] = useState(() => serverNow());
  // Low-end performance (16 Oct 2026): 4 Hz instead of 10 while reduced effects are on in a live arena (lib/fx/lowEnd.ts).
  const tickMs = useArcadeScreenTickMs(intervalMs);
  useEffect(() => {
    const id = window.setInterval(() => setNow(serverNow()), tickMs);
    return () => window.clearInterval(id);
  }, [tickMs]);
  return now;
}

/** Whether a room's puzzles come round by round (a new room playing: its stored list is empty until it finishes). */
function needsReleased(room: DuelRow | null): boolean {
  return !!room && room.status === "in_progress" && (!Array.isArray(room.puzzles_public) || room.puzzles_public.length === 0);
}

/** The game a room is on (Play again's count): released rounds belong to it alone. */
function gameKey(room: DuelRow | null): string {
  return room ? `${room.id}:${room.tournament_history?.length ?? 0}` : "";
}

const roundPhase = (room: DuelRow) => `${gameKey(room)}:${room.current_round}:${room.phase}`;

export function useDuel(roomCode: string): DuelState {
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  // One published snapshot. A full read either commits together or loses to a
  // later phase. Pushes can update a slice without replacing newer siblings.
  const [{ row, rows, results, released }, publish] = useState<{
    row: DuelRow | null;
    rows: DuelPlayerRow[];
    results: RoundResultRow[];
    released: { key: string; list: PuzzleData[] };
  }>({ row: null, rows: [], results: [], released: { key: "", list: [] } });
  const playerOrder = useRef(roomReadOrder());
  const scoreOrder = useRef(roomReadOrder());
  const setPlayers = useCallback((rows: DuelPlayerRow[]) => {
    publish((prev) => ({ ...prev, rows }));
  }, []);
  const setResults = useCallback((next: RoundResultRow[] | ((rows: RoundResultRow[]) => RoundResultRow[])) => {
    publish((prev) => ({ ...prev, results: typeof next === "function" ? next(prev.results) : next }));
  }, []);
  // Security C1a: a new room's rounds are readable one at a time, from each round's intro (duel_round_puzzles). They
  // stand in for the room's stored list while it plays, so every screen reads `duel.puzzles_public` as before; a room
  // started earlier, or a finished one, carries its full list itself.
  const noteReleased = useCallback((room: DuelRow | null, list: PuzzleData[]) => {
    const key = gameKey(room);
    publish((prev) => {
      if (gameKey(prev.row) !== key || (prev.released.key === key && prev.released.list.length >= list.length)) return prev;
      return { ...prev, released: { key, list } };
    });
  }, []);
  const duel = useMemo(() => {
    if (!row || !needsReleased(row) || released.key !== gameKey(row) || released.list.length === 0) return row;
    return { ...row, puzzles_public: released.list };
  }, [row, released]);
  const duelRef = useRef<DuelRow | null>(null);
  duelRef.current = row;
  // Speed fix 3 (9 Nov 2026): when each player was last seen, from this phone's heartbeat replies (and, on a database
  // without duel_presence, the player rows' realtime updates); laid over the rows below (roomSeen.ts).
  const seenRef = useRef<SeenMap>(new Map());
  const [seenTick, setSeenTick] = useState(0);
  const noteTimes = useCallback((record: Record<string, string> | null | undefined) => {
    if (noteSeen(seenRef.current, record)) setSeenTick((n) => n + 1);
  }, []);
  // The last answered heartbeat, and since when this phone has been asking (the room opened, or back from the background).
  const answeredRef = useRef(0);
  const askingSinceRef = useRef<number | null>(null);
  const noteRoomSeen = useCallback((record: Record<string, string> | null | undefined) => {
    answeredRef.current = Math.max(answeredRef.current, replyMoment(record) ?? 0);
    noteTimes(record);
  }, [noteTimes]);
  const players = useMemo(() => withSeen(rows, seenRef.current), [rows, seenTick]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    seenRef.current = new Map();
    answeredRef.current = 0;
  }, [roomCode]);
  const playersRef = useRef<DuelPlayerRow[]>(rows);
  playersRef.current = rows;
  // The round results screen opens with everyone's scores (roomHandover.ts): the phase whose rows are already in.
  const resultsReadFor = useRef<string | null>(null);
  const [userId, setUserId] = useState<string | null>(null);
  const duelIdRef = useRef<string | null>(null);
  // This device's id and slot: the results refetch fetches only this slot's stored answers (roomResults.ts).
  const userIdRef = useRef<string | null>(null);
  // Its public id (Security C1b): how it finds its own seat among rows that carry no account ids.
  const publicIdRef = useRef<string | null>(null);
  const keyAmong = useCallback(
    (list: readonly DuelPlayerRow[]) => myKeyAmong(list, { publicId: publicIdRef.current, userId: userIdRef.current }),
    [],
  );
  const mySlotRef = useRef<number | null>(null);
  // Rows that carry public ids need this device's own to find its seat (asked for once; a stand-in's rows carry none).
  const learnPublicId = useCallback(async (list: readonly DuelPlayerRow[]) => {
    const id = userIdRef.current;
    if (publicIdRef.current || !id || !list.some((p) => !!p.public_id)) return;
    publicIdRef.current = await myPublicId(id);
  }, []);
  const notePlayers = useCallback((list: DuelPlayerRow[]) => {
    const key = keyAmong(list);
    mySlotRef.current = key ? (list.find((p) => isSeat(p, key))?.player_slot ?? null) : null;
    return list;
  }, [keyAmong]);
  // Battery (31 Oct 2026): 10 a second during a round's phases, 4 between rounds (roomTick.ts).
  const now = useNow(roomTickMs(duel));

  // A read never puts up a room older than the one on screen (roomReadOrder.ts).
  const roomOrder = useRef(roomReadOrder());

  const load = useCallback(async () => {
    const playersCurrent = playerOrder.current.begin();
    const scoresCurrent = scoreOrder.current.begin();
    const newest = roomOrder.current.begin();
    const found = await fetchDuelByCode(roomCode);
    if (!found) {
      if (!newest()) return;
      setNotFound(true);
      setLoading(false);
      return;
    }
    // Start the independent reads together, including the clock on first
    // entry. Only this seat's stored answers need the public identity first.
    liveWordFor(found.id, found.status !== "in_progress");
    const seat = mySlotRef.current;
    const people = fetchPlayers(found.id).then(async (list) => {
      await learnPublicId(list);
      return list;
    });
    const scores = seat !== null
      ? fetchResults(found.id, seat)
      : people.then((list) => {
          const key = keyAmong(list);
          return fetchResults(found.id, key ? list.find((p) => isSeat(p, key))?.player_slot ?? null : null);
        });
    const [nextPlayers, nextResults, list, seen] = await Promise.all([
      people,
      scores,
      needsReleased(found) ? fetchReleasedRounds(found.id) : [],
      heartbeat(found.id).catch(() => null),
      initServerClock(),
    ]);

    const setDuel = (room: DuelRow) => {
      duelIdRef.current = room.id;
      noteRoomSeen(seen);
      const usePlayers = playersCurrent();
      const useScores = scoresCurrent();
      if (usePlayers) {
        playersRef.current = notePlayers(nextPlayers);
      }
      if (useScores && room.status === "in_progress" &&
          (!duelRef.current || roundPhase(duelRef.current) !== roundPhase(room))) {
        resultsReadFor.current = roundPhase(room);
      }
      const key = gameKey(room);
      publish((prev) => ({
        row: room,
        rows: usePlayers ? nextPlayers : prev.rows,
        results: useScores ? nextResults : prev.results,
        released: prev.released.key === key && prev.released.list.length >= list.length ? prev.released : { key, list },
      }));
    };
    if (newest()) setDuel(found);
    else return;
    setNotFound(false);
    setLoading(false);
  }, [roomCode, notePlayers, noteRoomSeen, keyAmong, learnPublicId]);

  // This device's anonymous identity has to exist before anything is readable.
  useEffect(() => {
    const order = roomOrder.current;
    let cancelled = false;
    setLoading(true);
    setNotFound(false);
    void (async () => {
      try {
        // The clock's three samples need no session: asked while it is made or read, not after it.
        const clock = initServerClock();
        clock.catch(() => undefined);
        const id = await ensureSession();
        if (cancelled) return;
        userIdRef.current = id;
        setUserId(id);
        await load();
      } catch {
        if (!cancelled) {
          setNotFound(true);
          setLoading(false);
        }
      }
    })();
    return () => {
      cancelled = true;
      order.begin()();
    };
  }, [load]);

  // Realtime: every phone reacts to room, player and result changes instantly. Battery (31 Oct 2026): player and
  // result refetches are batched to at most one a second; the first change still fetches at once.
  // Speed fix 3 (9 Nov 2026; docs/audit-nov-2026/performance.md item 3): the channel is opened once
  // the room's id is known and subscribes to this room's rows only (`filter`), so Realtime no longer checks every
  // change in every room against every phone. A player row's update is applied in place (a heartbeat's time alone
  // redraws nothing); only a new row, or one that can't be applied, reads the list afresh.
  const deliver = useRef<((row: DuelRow) => void) | null>(null);
  const [live, setLive] = useState(false);
  const roomId = duel?.id ?? null;
  useEffect(() => {
    if (!userId || !roomId) return;
    // A timed-out background read leaves the last complete view in place. The
    // next push, phase change or reconnect reads again. Never substitute an empty list.
    const players = batched(() => {
      const id = duelIdRef.current;
      const current = playerOrder.current.begin();
      if (id) void fetchPlayers(id).then((list) => {
        if (current() && duelIdRef.current === id) setPlayers(notePlayers(list));
      }, () => undefined);
    });
    const results = batched(() => {
      const id = duelIdRef.current;
      const current = scoreOrder.current.begin();
      if (id) void fetchResults(id, mySlotRef.current).then((list) => {
        if (current() && duelIdRef.current === id) setResults(list);
      }, () => undefined);
    });
    // The results screen opens with everyone's scores already in (roomHandover.ts).
    let scoresReady = () => true;
    const handover = roomHandover<DuelRow>({
      current: () => duelRef.current,
      show: (row) => publish((prev) => ({ ...prev, row })),
      read: (id) => {
        scoresReady = scoreOrder.current.begin();
        return fetchResults(id, mySlotRef.current);
      },
      results: (list, room, inTime) => {
        if (!scoresReady()) return;
        if (inTime) resultsReadFor.current = roundPhase(room);
        setResults(list);
      },
    });
    deliver.current = handover.next;
    const channel = supabase
      // A private channel (13 Nov 2026): only the room's players may join it (RLS on realtime.messages).
      .channel(`duel-${roomCode}`, { config: { private: true } })
      .on("postgres_changes", { event: "*", schema: "public", table: "duels", filter: `id=eq.${roomId}` }, (payload) => {
        const row = payload.new as DuelRow | undefined;
        if (row?.id && row.id === duelIdRef.current && roomOrder.current.begin()()) handover.next(row);
      })
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "duel_players", filter: `duel_id=eq.${roomId}` },
        (payload) => {
          const row = (payload.new ?? payload.old) as DuelPlayerRow | undefined;
          if (!row || row.duel_id !== duelIdRef.current) return;
          if (payload.eventType === "UPDATE") {
            const next = applyPlayerUpdate(playersRef.current, payload.new as Partial<DuelPlayerRow>);
            if (next === "seen") {
              const key = seatKey(row);
              if (key) noteTimes({ [key]: row.last_seen_at });
              return;
            }
            if (next !== "refetch") {
              playerOrder.current.begin()();
              playersRef.current = next;
              setPlayers(notePlayers(next));
              return;
            }
          }
          players.call();
        },
      )
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "duel_round_puzzles", filter: `duel_id=eq.${roomId}` },
        () => {
          // A round released: read the room's released rounds (row level security decides which).
          const room = duelRef.current;
          if (room && needsReleased(room)) void fetchReleasedRounds(room.id).then((list) => noteReleased(room, list));
        },
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "round_results", filter: `duel_id=eq.${roomId}` },
        (payload) => {
          const row = (payload.new ?? payload.old) as RoundResultRow | undefined;
          if (!row || row.duel_id !== duelIdRef.current) return;
          // My own score, straight from the event; the read that follows stands.
          const own = payload.eventType === "INSERT" ? ownResultFrom(payload.new as Partial<RoundResultRow>, mySlotRef.current) : null;
          if (own) {
            scoreOrder.current.begin()();
            setResults((prev) => (prev.some((r) => r.id === own.id) ? prev : [...prev, own]));
          }
          results.call();
        },
      )
      .subscribe((status: string) => {
        const up = status === "SUBSCRIBED";
        setLive(up);
        // (Re)connected: catch up on anything sent while the channel was down.
        if (up) void load().catch(() => undefined);
      });

    return () => {
      deliver.current = null;
      handover.stop();
      players.cancel();
      results.cancel();
      setLive(false);
      void supabase.removeChannel(channel);
    };
  }, [roomCode, userId, roomId]); // eslint-disable-line react-hooks/exhaustive-deps

  // Other players' answers become readable when a round closes (results screen),
  // with no round_results event to announce them: fetch on every phase change.
  useEffect(() => {
    const duelId = duelIdRef.current;
    if (!userId || !duelId || duel?.status !== "in_progress") return;
    let cancelled = false;
    // Already in for this phase: read just before it was shown (roomHandover above).
    const inHand = duelRef.current !== null && resultsReadFor.current === roundPhase(duelRef.current);
    resultsReadFor.current = null;
    const current = scoreOrder.current.begin();
    if (!inHand)
      void fetchResults(duelId, mySlotRef.current).then((rows) => {
        if (!cancelled && current()) setResults(rows);
      }, () => undefined);
    // The round's puzzle is released as its intro begins (Security C1a): ask for it with each phase change.
    const room = duelRef.current;
    if (room && needsReleased(room) && (released.key !== gameKey(room) || released.list.length < room.current_round) && room.phase !== "starting" && room.phase !== "round_title")
      void fetchReleasedRounds(room.id).then((list) => {
        if (!cancelled) noteReleased(room, list);
      });
    return () => {
      cancelled = true;
    };
  }, [userId, duel?.status, duel?.current_round, duel?.phase]); // eslint-disable-line react-hooks/exhaustive-deps

  // A match's board lands at the 3-2-1 (fairRule.ts; 20261227110000_round_deal_at_countdown.sql): until then its intro reads
  // the round's brief. The three seconds of the count cover the read, asked again every 400 ms until it is in.
  const [briefed, setBriefed] = useState<{ key: string; value: PuzzleData | null }>({ key: "", value: null });
  const roundKey = row ? `${gameKey(row)}:${row.current_round}` : "";
  const waitingForDeal = !!row && needsReleased(row) && row.phase === "intro" && (released.key === gameKey(row) ? released.list.length : 0) < row.current_round;
  const countdownAt = waitingForDeal && row.phase_started_at ? Date.parse(row.phase_started_at) + INTRO_WAIT_MS : null;
  useEffect(() => {
    const room = duelRef.current;
    if (!waitingForDeal || !room || briefed.key === roundKey) return;
    let cancelled = false;
    let timer = 0;
    // The intro (and its Ready) waits for it: a read that failed is asked again.
    const ask = () =>
      void fetchRoundBrief(room.id, room.current_round).then((value) => {
        if (cancelled) return;
        if (value) setBriefed({ key: roundKey, value });
        else timer = window.setTimeout(ask, 1_000);
      });
    ask();
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [waitingForDeal, roundKey, briefed.key]);
  useEffect(() => {
    if (countdownAt === null) return;
    let timer = 0;
    let stopped = false;
    const ask = () => {
      const room = duelRef.current;
      if (stopped || !room) return;
      void fetchReleasedRounds(room.id).then((list) => {
        if (stopped) return;
        noteReleased(room, list);
        if (list.length < room.current_round) timer = window.setTimeout(ask, 400);
      });
    };
    timer = window.setTimeout(ask, Math.max(0, countdownAt - serverNow()));
    return () => {
      stopped = true;
      window.clearTimeout(timer);
    };
  }, [countdownAt, noteReleased]);

  // Re-measure the shared clock the moment the room starts playing, and again at every round, so a
  // device clock that moved since (lib/duel/clock.ts) never carries into a round's taps.
  useEffect(() => {
    if (duel?.status !== "in_progress") return;
    void calibrateServerClock();
  }, [duel?.id, duel?.status, duel?.current_round]);

  // And whenever the app comes back to the foreground (a phone asleep, the app switched away), with
  // the room read afresh (battery: nothing is fetched while hidden).
  useEffect(() => {
    const onVisible = () => {
      if (document.visibilityState === "visible") void calibrateServerClock();
      if (document.visibilityState === "visible" && duelIdRef.current) void load().catch(() => undefined);
    };
    // Back on the network (a lift, a dead spot): the room now, not when the live channel notices it was cut off (up to 25 s).
    const onOnline = () => {
      if (document.visibilityState === "visible" && duelIdRef.current) void load().catch(() => undefined);
    };
    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener("online", onOnline);
    return () => {
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("online", onOnline);
    };
  }, [load]);

  const myKey = userId ? keyAmong(players) : null;
  const me = myKey ? (players.find((p) => isSeat(p, myKey)) ?? null) : null;
  const roomPlayers = players.filter((p) => p.status !== "left");
  const opponent = me ? (roomPlayers.find((p) => p.player_slot !== me.player_slot) ?? null) : null;
  const isMulti = roomPlayers.length > 2;
  const isHost = !!me && !!duel && !!myKey && hostKey(duel) === myKey;

  // Battery (31 Oct 2026): nothing below runs while the app is hidden (an iPhone freezes a hidden app
  // anyway); each starts again, at once, on return.
  const hidden = usePageHidden();

  const wordDue = duel ? duel.status !== "in_progress" : null;
  useEffect(() => {
    if (duelIdRef.current && wordDue !== null) liveWordFor(duelIdRef.current, wordDue);
  }, [wordDue]);
  // Heartbeat so the opponent can tell we are still here.
  useEffect(() => {
    if (!me || hidden) return;
    const duelId = me.duel_id;
    // Its reply carries the room's last-seen times (Speed fix 3), which is how this phone sees the others.
    // One at a time: a slow server isn't sent the next before it has answered this one.
    let out = false;
    const beat = () => {
      if (out) return;
      out = true;
      void heartbeat(duelId).then(noteRoomSeen, () => {}).finally(() => (out = false));
    };
    askingSinceRef.current = serverNow();
    beat();
    // The first word on live games goes as soon as there is one, not with the next beat (nothing while they are off).
    void liveWordReady().then((some) => some && askingSinceRef.current !== null && beat(), () => {});
    const id = window.setInterval(beat, 4000);
    return () => {
      askingSinceRef.current = null;
      window.clearInterval(id);
    };
  }, [me?.id, hidden]);
  // A join can race a full room read or land during a channel gap. An existing
  // heartbeat then names a player missing from the lobby, leaving the host with
  // no Start button. Read only on that mismatch, never once per ordinary beat.
  const repairing = useRef(false);
  useEffect(() => {
    if (hidden || !roomId || row?.status !== "waiting" || repairing.current) return;
    const before = playersRef.current;
    const missing = [...seenRef.current].some(([key, at]) =>
      answeredRef.current - at < UNANSWERED_MS && !before.some((player) => isSeat(player, key)),
    );
    if (!missing) return;
    repairing.current = true;
    const latest = playerOrder.current.begin();
    void fetchPlayers(roomId).then((list) => {
      const current = duelRef.current;
      if (current?.id === roomId && current.status === "waiting" && playersRef.current === before && latest()) {
        setPlayers(notePlayers(list));
      }
    }, () => undefined).finally(() => { repairing.current = false; });
  }, [seenTick, hidden, roomId, row?.status, notePlayers, setPlayers]);
  const seenAt = Math.min(now, answeredRef.current);
  const unanswered = askingSinceRef.current !== null && now - Math.max(answeredRef.current, askingSinceRef.current) > UNANSWERED_MS;
  // The TV as the show (5 Dec 2026): out of the room, this phone plays every sound again (the heartbeat sets it in one).
  useEffect(() => () => setRoomSoundsOnTv(false), []); // eslint-disable-line react-hooks/exhaustive-deps

  // A round that has begun without its puzzle on this phone: ask again until it comes (the whole-app audit's finding 3,
  // 26 Dec 2026). It was asked for once a phase, so one lost or early read left the round's title empty for the whole intro.
  const awaitingPuzzle =
    !!row && needsReleased(row) && (row.phase === "intro" || row.phase === "puzzle") && (released.key !== gameKey(row) || released.list.length < row.current_round) &&
    // A match's board is kept back on purpose while its intro runs on the brief; the read above fetches it for the count.
    !(row.phase === "intro" && briefed.key === roundKey && briefed.value !== null);
  useEffect(() => {
    if (!awaitingPuzzle || hidden) return;
    let asking = false;
    const id = window.setInterval(() => {
      const room = duelRef.current;
      if (asking || !room) return;
      asking = true;
      void fetchReleasedRounds(room.id).then((list) => {
        asking = false;
        noteReleased(room, list);
      });
    }, PUZZLE_AGAIN_MS);
    return () => window.clearInterval(id);
  }, [awaitingPuzzle, hidden, noteReleased]);

  // The full reconnect read below can take an entire answer. While push
  // is down, read just the public room row across a reading boundary,
  // through the same ordering and handover as a push. Never stack reads.
  const watchPhase = row && row.status === "in_progress" && readingRoom(row) &&
    (row.phase === "puzzle" || row.phase === "result" ||
      ((row.phase === "reveal" || row.phase === "standings") &&
        readingState(row, row.phase).delay === null)) ? row.phase : null;
  useEffect(() => {
    if (!roomId || !watchPhase || !userId || live || hidden) return;
    let cancelled = false;
    let timer = 0;
    const watch = async () => {
      const newest = roomOrder.current.begin();
      const found = await fetchDuelById(roomId).catch(() => null);
      if (cancelled) return;
      const current = duelRef.current;
      if (current && found && found.id === current.id &&
          (roundPhase(current) !== roundPhase(found) ||
            JSON.stringify(current.selected_categories) !== JSON.stringify(found.selected_categories)) &&
          newest()) deliver.current?.(found);
      timer = window.setTimeout(watch, watchPhase === "puzzle" ? 1400 : 450);
    };
    timer = window.setTimeout(watch, 450);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [roomId, watchPhase, userId, live, hidden]);

  // Safety net against a missed realtime event, only while the live channel is down (it reloads the
  // room each time it (re)connects, and the phase-change and foreground reads above catch the rest).
  useEffect(() => {
    if (!userId || live || hidden) return;
    const id = window.setInterval(() => void load().catch(() => undefined), 8000);
    return () => window.clearInterval(id);
  }, [load, userId, live, hidden]);

  useEffect(() => {
    if (!duel || duel.status !== "waiting" || !me || isHost || hidden) return;
    // A slow presence request must not stack up with its own retry. It can
    // finish after the host starts the room, when this interval is gone.
    let pending = false;
    const id = window.setInterval(async () => {
      if (pending) return;
      pending = true;
      try {
        await checkHostPresence(duel.id);
      } catch {
        // Keep the host on screen. Only a successful server check can change it.
      } finally {
        pending = false;
      }
    }, 8000);
    return () => window.clearInterval(id);
  }, [duel?.id, duel?.status, me?.id, isHost, hidden]); // eslint-disable-line react-hooks/exhaustive-deps

  return {
    loading,
    notFound,
    duel,
    brief: briefed.key === roundKey ? briefed.value : null,
    players,
    results,
    me,
    myKey,
    opponent,
    roomPlayers,
    isHost,
    isMulti,
    now,
    seenAt,
    unanswered,
    refresh: load,
  };
}
