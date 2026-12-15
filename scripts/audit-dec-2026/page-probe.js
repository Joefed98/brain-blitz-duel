// Audit probe (rooms and TV, Dec 2026; not a check). Injected into every phone and TV page by room-run.ts before the
// app loads. It watches, every animation frame, which room moment the page is showing (from markers the room's
// components already draw), notes each change with the wall clock, notes frames that took over 100 ms, the reveal
// score's text as it counts, and each sound the page starts (its decoded length and loop flag, mapped back to the
// file it came from where the length is unique). It changes nothing the app does, except, when the runner asks, to
// tap an enabled Ready on the round intro (as a player would).
(() => {
  try {
    localStorage.setItem("duelz-terms:v1", JSON.stringify({ version: 1, agreedAt: "2026-10-20T12:00:00.000Z" }));
    localStorage.setItem("duelz-onboarding:v1", "1");
    localStorage.setItem("duelz_onboarding_seen", "1");
  } catch {
    /* ignore */
  }
  const A = (window.__audit = { ev: [], gaps: [], score: [], sounds: [], files: [], cues: [], lanes: [] });
  const q = (s) => document.querySelector(s);
  const visible = (el) => {
    if (!el) return false;
    const r = el.getBoundingClientRect();
    if (r.width < 2 || r.height < 2) return false;
    let n = el;
    while (n && n !== document.body) {
      const cs = getComputedStyle(n);
      if (cs.visibility === "hidden" || cs.display === "none" || Number(cs.opacity) < 0.05) return false;
      n = n.parentElement;
    }
    return true;
  };
  const label = () => {
    const tv = q("[data-tv-show]");
    if (tv) {
      const leaving = document.querySelectorAll("[data-tv-leaving]").length;
      return "tv:" + tv.getAttribute("data-tv-show") + (leaving ? "~" : "");
    }
    if (q("[data-tv-entry]")) return q("[data-tv-connect]") ? "tv:entry-connect" : "tv:entry";
    if (q("[data-podium-list]") || q("[data-podium-actions]")) return "podium";
    if (q('[data-show="winner"]') || q(".winner-reveal-text") || q('[aria-label="Winner reveal"]')) return "winner";
    if (q('[aria-label="Round title"]') || q("[data-round-title-motif]")) return "title";
    if (q('[data-show="lineup"]') || q('[data-show="versus"]') || q('[aria-label="Duel starting"]') || q(".duel-start-screen")) return "prepare";
    if (q("[data-answer-reveal]")) {
      const lanes = q("[data-race-lanes]");
      return lanes && visible(lanes) ? "reveal:lanes" : "reveal:you";
    }
    if (q("[data-scores-in]")) return "scoresin";
    if (q("[data-standings-motif]") || q("[data-standings-scoring]") || q("[data-next-round]") || q("[data-round-winner]")) return "standings";
    if (q("[data-round-motif]") || q("[data-round-title]")) return "result";
    if (q(".round-intro") || q("[data-intro-header]")) return "intro";
    if (q("[data-game-stage]") || q("[data-arcade-play]") || q("[data-puzzle-play]")) return "play";
    if (q("[data-veto-screen]") || q("[data-veto-reveal]")) return "format:veto";
    if (q("[data-draft-screen]") || q("[data-draft-reveal]")) return "format:draft";
    if (q("[data-underdog-choose]") || q("[data-underdog-wait]") || q("[data-underdog-pick]")) return "format:underdog";
    if (q("[data-format-wheel]") || q("[data-format-reveal]")) return "format:wheel";
    if (q("[data-knockout-watcher]")) return "format:watcher";
    if (q("[data-knockout-standings]")) return "standings";
    if (q("[data-lobby-grid]") || q("[data-lobby-player]") || q("[data-lobby-waiting]")) return "lobby";
    if (q("#link-name")) return "join";
    if (q(".animate-spin") || q('[role="progressbar"]') || q('[aria-busy="true"]')) return "spinner";
    const text = (document.body?.innerText || "").trim();
    if (text.length < 3) return "blank";
    return "other:" + text.slice(0, 40).replace(/\s+/g, " ");
  };
  let cur = "";
  let lastT = performance.now();
  let lastScore = null;
  const frame = (t) => {
    const gap = t - lastT;
    lastT = t;
    if (gap > 100 && !document.hidden) A.gaps.push([Date.now(), Math.round(gap), cur]);
    let l;
    try {
      l = label();
    } catch {
      l = "err";
    }
    if (l !== cur) {
      cur = l;
      A.ev.push([Date.now(), l]);
    }
    const s = q("[data-reveal-score]");
    const st = s ? s.textContent.trim() : null;
    if (st !== lastScore) {
      lastScore = st;
      A.score.push([Date.now(), st]);
    }
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
  // Ready on the round intro, when the runner asks (window.__auditAutoReady).
  setInterval(() => {
    if (!window.__auditAutoReady) return;
    for (const b of document.querySelectorAll("button")) {
      const text = (b.textContent || "").trim();
      if (text === "Ready" && !b.disabled && b.closest(".round-intro, [data-intro-header], [data-room-footer], footer, body")) {
        b.click();
        A.cues.push([Date.now(), "auto-ready"]);
        break;
      }
    }
  }, 400);
  // Sounds: each fetched file's size, each decode's length, each start.
  const sizeOf = new WeakMap();
  const origAB = Response.prototype.arrayBuffer;
  Response.prototype.arrayBuffer = function () {
    const url = this.url;
    return origAB.call(this).then((buf) => {
      if (/\/sounds\//.test(url)) sizeOf.set(buf, url.split("/sounds/")[1].split("?")[0]);
      return buf;
    });
  };
  const AC = window.AudioContext || window.webkitAudioContext;
  if (AC) {
    const origDecode = AC.prototype.decodeAudioData;
    AC.prototype.decodeAudioData = function (buf, ...rest) {
      const file = sizeOf.get(buf);
      const p = origDecode.call(this, buf, ...rest);
      if (p && p.then)
        p.then((decoded) => {
          if (file) A.files.push([file, Math.round(decoded.duration * 1000)]);
        }).catch(() => undefined);
      return p;
    };
    const origStart = AudioBufferSourceNode.prototype.start;
    AudioBufferSourceNode.prototype.start = function (...args) {
      try {
        A.sounds.push([Date.now(), this.buffer ? Math.round(this.buffer.duration * 1000) : -1, this.loop ? 1 : 0]);
      } catch {
        /* ignore */
      }
      return origStart.apply(this, args);
    };
  }
  window.addEventListener("duelz-cue", (e) => A.cues.push([Date.now(), "cue:" + e.detail]));
  window.addEventListener("duelz-sound", (e) => A.cues.push([Date.now(), "sound:" + (e.detail && e.detail.cue)]));
})();
