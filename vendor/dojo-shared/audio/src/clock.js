/* dojo-shared audio — clock.js
 * The playback clock (A10, QUEUE T90, D63): feeds notes to the player a little ahead of time, loops
 * without a gap at the seam, and pauses, resumes and stops what it scheduled. Design: audio/docs/CLOCK.md.
 * Load order: schedule.js, osc.js, clock.js, audio.js (clock.js is optional: only apps that call
 * player.clock() load it).
 *
 *   createTransport(opts)        the pure part: positions in beats, times in seconds, `now` passed in.
 *                                Node tests drive it with a fake clock.
 *   createClock(player, opts)    runs a transport on a player through its public functions
 *                                (now, schedule, stop, latency) and a timer. player.clock(opts) calls it.
 *   toBeats(events, {bpm, origin})  {t (s), …} → {beat, …}: a note list made for one tempo, as beats.
 *
 * Beats: the piece's beats (4/4: 4 per bar), as the app counts them. A note is
 *   {beat, dur, midi, vel?, part, cents?}   beat: where it starts; dur: seconds (as in schedule()).
 * A source function may instead give {t, …}: seconds from the window's start at the window's tempo
 * (what core's patternNotes returns with origin = the window's start).
 */
(function (root, factory) {
  const ns = factory();
  if (typeof module === 'object' && module.exports) module.exports = ns;
  else root.DojoAudio = Object.assign(root.DojoAudio || {}, ns);
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  const EPS = 1e-9;   // beats: a note on a window's edge belongs to the window that starts there

  function check(cond, msg) { if (!cond) throw new Error('DojoAudio clock: ' + msg); }

  function toBeats(events, opts) {
    const { bpm, origin = 0 } = opts || {};
    check(bpm > 0, 'toBeats: bpm must be a positive number');
    return events.map((e) => {
      const n = Object.assign({}, e, { beat: origin + e.t * bpm / 60 });
      delete n.t;
      return n;
    });
  }

  /* createTransport(opts)
   *   bpm        tempo (beats per minute; a beat is whatever the app counts)
   *   notes      a fixed list [{beat, dur, midi, vel, part, cents}], or
   *   source     ({from, to, bpm, pass}) → notes in [from, to): called once per window, windows are
   *              half-open, back to back and never overlap (a note on `to` belongs to the next one)
   *   loop       {start, end} in beats: after `end` play goes back to `start`, pass 1, 2, … The seam is
   *              exact: pass k's beat b sounds at the time of timeline beat end + (k-1)·len + (b - start)
   *   end        the beat where play ends (no loop). Default: the end of the last fixed note; none for a source
   *   horizon    how far ahead (s) notes are handed over (default 0.2: the player's 0.15 look-ahead and a tick)
   *   startDelay seconds from start()/resume() to the first beat (default 0.06, like schedule())
   *   dropLate   null (default: a note whose time has passed still plays, late) or seconds: notes that
   *              start more than this before `now` are not handed over (after a stalled main thread)
   *
   * Timeline: beats counted from the start without folding the loop ("τ"). Pass 0 is τ = the piece's
   * beat; pass k ≥ 1 is τ ∈ [end + (k-1)·len, end + k·len). Tempo changes are anchors {τ, time, bpm}.
   */
  function createTransport(opts) {
    const o = Object.assign({ horizon: 0.2, startDelay: 0.06, dropLate: null }, opts || {});
    check(o.bpm > 0, 'bpm must be a positive number');
    check(!!o.notes !== !!o.source, 'give either notes (a fixed list) or source (a function)');
    check(!o.source || typeof o.source === 'function', 'source must be a function');
    const loop = o.loop || null;
    if (loop) check(Number.isFinite(loop.start) && Number.isFinite(loop.end) && loop.end > loop.start, 'loop must be {start, end} with end > start');
    let fixed = null;
    if (o.notes) {
      check(Array.isArray(o.notes), 'notes must be an array');
      o.notes.forEach((n, i) => check(Number.isFinite(n && n.beat), `notes[${i}] has no beat`));
      fixed = o.notes.slice().sort((a, b) => a.beat - b.beat);
    }
    let end = o.end != null ? o.end : null;
    if (end == null && fixed && !loop) end = fixed.reduce((m, n) => Math.max(m, n.beat + (n.dur || 0) * o.bpm / 60), -Infinity);
    const len = loop ? loop.end - loop.start : 0;

    let state = 'stopped';            // 'stopped' | 'playing' | 'paused' | 'ended'
    let bpm = o.bpm;
    let anchors = [];                 // [{tau, time, bpm}] in order
    let cursor = 0;                   // τ up to which notes have been handed over
    let pausedTau = null;
    let stoppedTau = null;            // where stop() left the position
    let holdTau = null;               // hold(): notes up to here are handed over, the position stops here
    // beats: the held beat's own notes belong to the window before the hold. Wider than core's expandPattern
    // tolerance (1e-6), which leaves out a hit that close to a window's end (audio 0.6.1)
    const HOLD_EPS = 1e-4;
    let nextSeam = 0;                 // the next loop pass to announce (1, 2, …)
    let endSent = false;

    // τ <-> piece beat
    function passOf(tau) { return !loop || tau < loop.end - EPS ? 0 : 1 + Math.floor((tau - loop.end) / len + EPS); }
    function pieceOf(tau) { const k = passOf(tau); return k === 0 ? tau : loop.start + (tau - loop.end - (k - 1) * len); }
    function tauOfPass(k, beat) { return k === 0 ? beat : loop.end + (k - 1) * len + (beat - loop.start); }
    // τ <-> time through the tempo anchors
    function anchorForTau(tau) { let a = anchors[0]; for (const x of anchors) if (x.tau <= tau + EPS) a = x; return a; }
    function anchorForTime(t) { let a = anchors[0]; for (const x of anchors) if (x.time <= t) a = x; return a; }
    function timeOf(tau) { const a = anchorForTau(tau); return a.time + (tau - a.tau) * 60 / a.bpm; }
    function tauAt(t) { const a = anchorForTime(t); return a.tau + (t - a.time) * a.bpm / 60; }

    function notesIn(from, to, pass, curBpm) {
      if (fixed) return fixed.filter((n) => n.beat >= from - EPS && n.beat < to - EPS);
      const got = o.source({ from, to, bpm: curBpm, pass }) || [];
      check(Array.isArray(got), 'source must return an array of notes');
      return got.map((n) => {
        if (Number.isFinite(n.beat)) return n;
        check(Number.isFinite(n.t), 'a note from source needs beat or t');
        const m = Object.assign({}, n, { beat: from + n.t * curBpm / 60 });
        delete m.t;
        return m;
      });
    }

    // Hands over [cursor, upTo) in τ, split at the loop seams; returns notes with absolute times.
    function advance(upTo, now) {
      const out = [];
      if (end != null && !loop) upTo = Math.min(upTo, end);
      if (holdTau != null) upTo = Math.min(upTo, holdTau + HOLD_EPS);
      while (cursor < upTo - EPS) {
        const k = passOf(cursor);
        let stop = upTo;
        if (loop) stop = Math.min(stop, k === 0 ? loop.end : loop.end + k * len);
        const a = anchorForTau(cursor);
        const from = pieceOf(cursor), to = from + (stop - cursor);
        for (const n of notesIn(from, to, k, a.bpm)) {
          const time = timeOf(tauOfPass(k, n.beat));
          if (o.dropLate != null && time < now - o.dropLate) continue;
          const note = { time, beat: n.beat, pass: k, dur: n.dur, midi: n.midi, vel: n.vel, part: n.part };
          if (n.cents != null) note.cents = n.cents;
          out.push(note);
        }
        cursor = stop;
      }
      return out;
    }

    function begin(tau, now) {
      anchors = [{ tau, time: now + o.startDelay, bpm }];
      cursor = tau;
      state = 'playing';
      nextSeam = passOf(tau) + 1;
      endSent = false;
      return advance(tauAt(now + o.horizon), now);
    }

    return {
      /* start(beat, now) → notes: play from the piece's `beat` (it may be before the loop, e.g. a
       * count-in at -4). Notes: [{time, beat, pass, dur, midi, vel, part, cents?}], time in seconds. */
      start(beat, now) {
        check(Number.isFinite(beat), 'start needs a beat');
        holdTau = null;
        if (loop) check(beat < loop.end - EPS, 'start must be before loop.end');
        pausedTau = null;
        return begin(beat, now);
      },
      /* tick(now) → {notes, events}: what to hand over now, and the seams and the end that the clock has
       * reached: events [{type: 'loop', pass, time} | {type: 'end', time}] (time: when it sounds). */
      tick(now) {
        if (state !== 'playing') return { notes: [], events: [] };
        const notes = advance(tauAt(now + o.horizon), now), events = [];
        while (loop) {
          const t = timeOf(loop.end + (nextSeam - 1) * len);
          if (t > now) break;
          events.push({ type: 'loop', pass: nextSeam, time: t });
          nextSeam++;
        }
        // not while holding: the held beat is where play stands until release()
        if (end != null && !loop && !endSent && holdTau == null && now >= timeOf(end)) {
          endSent = true; state = 'ended';
          events.push({ type: 'end', time: timeOf(end) });
        }
        return { notes, events };
      },
      /* pause(now) → the piece's beat where it paused. The caller silences what was handed over. */
      pause(now) {
        if (state !== 'playing') return pausedTau == null ? null : pieceOf(pausedTau);
        pausedTau = Math.max(anchors[0].tau, Math.min(cursor, tauAt(now), holdTau == null ? Infinity : holdTau));
        state = 'paused';
        return pieceOf(pausedTau);
      },
      /* resume(now) → notes: from the paused beat, in the same pass. Notes from that beat on are
       * handed over again (the caller silenced them when pausing); a source is asked again. */
      resume(now) {
        if (state !== 'paused') return [];
        const tau = pausedTau;
        pausedTau = null;
        return begin(tau, now);
      },
      /* seek(beat, now) → notes: jump to the piece's beat (pass 0 if before loop.end). The caller
       * silences what was handed over first. */
      seek(beat, now) { pausedTau = null; return this.start(beat, now); },
      /* stop(now?): the position stays where it stopped (when `now` is given). */
      stop(now) {
        stoppedTau = state === 'playing' && now != null ? Math.max(anchors[0].tau, end != null && !loop ? Math.min(end, tauAt(now)) : tauAt(now)) : pausedTau;
        state = 'stopped'; pausedTau = null;
      },
      /* setTempo(bpm): takes effect from what has not been handed over yet (at most `horizon` ahead). */
      /* hold(beat): a game that waits at a line (VO's practice mode). Notes up to the piece's `beat` (its own
       * notes included) are still handed over and ring; the position stops at `beat` until release(). */
      hold(beat) {
        check(Number.isFinite(beat), 'hold needs a beat');
        check(state === 'playing' || state === 'paused', 'hold while playing');
        holdTau = tauOfPass(passOf(cursor), beat);   // in the pass being handed over
      },
      /* release(now): go on from the held beat. If the clock had reached it, the beat after it comes one
       * beat after `now` (the hold took that long); if not, nothing moves. */
      release(now) {
        if (holdTau == null) return;
        if (state === 'playing' && now > timeOf(holdTau)) {
          anchors = anchors.filter((a) => a.tau < holdTau - EPS);
          anchors.push({ tau: holdTau, time: now, bpm });
        }
        holdTau = null;
      },
      get holding() { return holdTau != null; },
      setTempo(newBpm) {
        check(newBpm > 0, 'bpm must be a positive number');
        bpm = newBpm;
        if (state === 'playing') anchors.push({ tau: cursor, time: timeOf(cursor), bpm: newBpm });
        else if (anchors.length) anchors = [{ tau: anchors[anchors.length - 1].tau, time: anchors[anchors.length - 1].time, bpm: newBpm }];
      },
      /* position(time) → {beat, pass, state}: the piece's beat sounding at `time` (pass the time
       * minus the output latency for what is being heard). Before the first beat, beat < start. */
      position(time) {
        if (!anchors.length) return { beat: null, pass: 0, state };
        if (state === 'paused') return { beat: pieceOf(pausedTau), pass: passOf(pausedTau), state };
        if (holdTau != null && state === 'playing') { const tau = Math.min(holdTau, tauAt(time)); return { beat: pieceOf(tau), pass: passOf(tau), state }; }
        if (state === 'stopped' && stoppedTau != null) return { beat: pieceOf(stoppedTau), pass: passOf(stoppedTau), state };
        let tau = tauAt(time);
        if (end != null && !loop) tau = Math.min(tau, end);
        return { beat: pieceOf(tau), pass: passOf(tau), state };
      },
      /* timeOf(beat, pass = current) → seconds: when the piece's beat sounds (sounded) in that pass. */
      timeOf(beat, pass) {
        check(anchors.length, 'timeOf before start');
        const k = pass == null ? passOf(cursor) : pass;
        return timeOf(tauOfPass(k, beat));
      },
      get state() { return state; },
      get bpm() { return bpm; },
    };
  }

  /* createClock(player, opts) → clock. player needs now(), schedule(events, at), stop(part, {hard}),
   * latency(). opts: createTransport's, and
   *   onLoop(pass, time), onEnd(time)   called from the timer when the audio clock reaches them
   *   hard        true: pause/stop cut the sound at once (default false: let it release)
   *   interval    timer period in seconds (default 0.025, the player's look-ahead timer)
   *   timers      {setInterval, clearInterval} (tests)
   * The parts the clock plays are silenced on pause, stop and seek, so give the clock parts of its own
   * (a part shared with the keyboard would be silenced too). */
  function createClock(player, opts) {
    const o = Object.assign({ hard: false, interval: 0.025 }, opts || {});
    const tm = o.timers || { setInterval: (f, ms) => setInterval(f, ms), clearInterval: (h) => clearInterval(h) };
    const tr = createTransport(o);
    const parts = new Set();
    let timer = null;

    function hand(notes) {
      if (!notes.length) return;
      notes.forEach((n) => parts.add(n.part));
      player.schedule(notes.map((n) => {
        const e = { t: n.time, midi: n.midi, dur: n.dur, vel: n.vel, part: n.part };
        if (n.cents != null) e.cents = n.cents;
        return e;
      }), 0);
    }
    function silence() { for (const p of parts) player.stop(p, { hard: o.hard }); }
    function run() {
      if (timer == null) timer = tm.setInterval(tick, o.interval * 1000);
    }
    function halt() { if (timer != null) { tm.clearInterval(timer); timer = null; } }
    function tick() {
      const r = tr.tick(player.now());
      hand(r.notes);
      for (const e of r.events) {
        if (e.type === 'loop' && typeof o.onLoop === 'function') o.onLoop(e.pass, e.time);
        if (e.type === 'end') { halt(); if (typeof o.onEnd === 'function') o.onEnd(e.time); }
      }
    }
    return {
      start(beat = 0) { silence(); hand(tr.start(beat, player.now())); run(); return this; },
      pause() { const b = tr.pause(player.now()); halt(); silence(); return b; },
      resume() { hand(tr.resume(player.now())); if (tr.state === 'playing') run(); return this; },
      seek(beat) { silence(); hand(tr.seek(beat, player.now())); run(); return this; },
      stop() { tr.stop(player.now()); halt(); silence(); },
      setTempo(bpm) { tr.setTempo(bpm); },
      hold(beat) { tr.hold(beat); },
      release() { tr.release(player.now()); if (tr.state === 'playing') tick(); },
      get holding() { return tr.holding; },
      /* position({heard}) → {beat, pass, state}. heard: subtract the output latency (what is heard now). */
      position(opt) { return tr.position(player.now() - (opt && opt.heard ? player.latency() : 0)); },
      timeOf(beat, pass) { return tr.timeOf(beat, pass); },
      tick,
      get state() { return tr.state; },
      get bpm() { return tr.bpm; },
    };
  }

  return { createTransport, createClock, toBeats };
});
