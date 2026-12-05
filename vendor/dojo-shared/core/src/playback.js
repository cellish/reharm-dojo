/* dojo-shared core — playback.js
 * 伴奏・リズムの型(dojo-pattern/1)とコードの区間から、音の列を作る部品(A10。設計は core/docs/PLAYBACK.md)。
 * 純粋な計算だけ(音は鳴らさない。DOM・保存・音・ネットワークに触れない)。pitch.js・chord.js を使う。
 *
 *   checkPattern(pattern)                        形を調べる。読めない形は例外
 *   expandPattern(pattern, {segments, from?})    区間(拍)に打点を並べる
 *   swingBeat(beat, swing)                       名目の拍 → スウィングした拍
 *   patternNotes(placed, {bpm, origin?, swing?, resolve})  秒の音の列 {t, midi, dur, vel, part}
 *   bassRoles(config)                            名札 root・fifth・third・approach の標準の答え方(D61)
 *
 * 打点の名札(role)の意味を core は知らない。音の高さは patternNotes に渡す resolve(アプリの関数)が決める。
 * bassRoles はその resolve の中で使える標準の答え方で、値(音域・5度の折り返しなど)は設定で受ける。
 * 標準の値は QUEUE D75 で決めるので、既定値を持たない(足りない設定は例外)。
 * 読み込み順: pitch.js → … → chord.js → data/chord-qualities.js → playback.js
 */
(function (root, factory) {
  const isNode = typeof module === 'object' && module.exports;
  const deps = isNode ? Object.assign({}, require('./pitch.js'), require('./chord.js')) : root.DojoCore;
  if (!deps || !deps.pitchClassNumber || !deps.chordQuality) throw new Error('playback.js は pitch.js・chord.js の後に読み込む');
  const ns = factory(deps);
  if (isNode) module.exports = ns;
  else root.DojoCore = Object.assign(root.DojoCore || {}, ns);
})(typeof globalThis !== 'undefined' ? globalThis : this, function (C) {
  'use strict';

  const version = '0.15.0';
  const SCHEMA = 'dojo-pattern/1';
  const EPS = 1e-6;   // beats; positions written as decimals (0.48, 1.45) must still land on the cell edges

  /* ---------- 形 ---------- */
  const isRational = (x) => Array.isArray(x) && x.length === 2 && Number.isInteger(x[0]) && Number.isInteger(x[1]) && x[1] > 0;
  const isNum = (x) => (typeof x === 'number' && Number.isFinite(x)) || isRational(x);
  const num = (x) => (Array.isArray(x) ? x[0] / x[1] : x);

  const LANE_KEYS = { anchor: ['bar', 'segment'] };
  const WHEN = ['segStart', 'notSegStart'];

  function fail(where, msg) { throw new Error(`dojo-pattern: ${where}: ${msg}`); }

  function checkHit(hit, where, cycle, isFallback) {
    if (!hit || typeof hit !== 'object' || Array.isArray(hit)) fail(where, '打点はオブジェクト');
    if (!isFallback) {
      if (!isNum(hit.at)) fail(where, 'at(位置)は数か有理数 [分子, 分母]');
      const at = num(hit.at);
      if (at < -EPS || at >= cycle - EPS) fail(where, `at ${at} が周期 [0, ${cycle}) の外`);
    } else if (hit.at != null) fail(where, 'fallback に at は書かない(区間の頭で鳴る)');
    const lens = ['dur', 'fill', 'sec'].filter((k) => hit[k] != null);
    if (lens.length !== 1) fail(where, `長さは dur・fill・sec のどれか1つ(今は ${lens.length ? lens.join('・') : '無し'})`);
    for (const k of ['dur', 'fill', 'sec', 'maxBeats', 'maxSec', 'vel', 'offsetSec']) {
      if (hit[k] != null && !isNum(hit[k])) fail(where, `${k} は数か有理数`);
    }
    for (const k of ['dur', 'fill', 'maxBeats', 'maxSec']) {
      if (hit[k] != null && !(num(hit[k]) > 0)) fail(where, `${k} は正の数`);
    }
    // sec 0 is a one-shot (PH's drums: the instrument decides how long it rings)
    if (hit.sec != null && !(num(hit.sec) >= 0)) fail(where, 'sec は 0 以上の数');
    if (hit.vel != null && num(hit.vel) < 0) fail(where, 'vel は 0 以上');
    if (hit.maxBeats != null && hit.fill == null) fail(where, 'maxBeats は fill と一緒に書く');
    if (hit.when != null && !WHEN.includes(hit.when)) fail(where, `when は ${WHEN.join('・')} のどれか`);
    if (hit.swing != null && hit.swing !== false) fail(where, 'swing は false だけを書く(スウィングしない打点)');
    if (hit.role != null && typeof hit.role !== 'string') fail(where, 'role は文字列');
    if (hit.inst != null && typeof hit.inst !== 'string') fail(where, 'inst は文字列');
  }

  function checkPattern(pattern) {
    if (!pattern || typeof pattern !== 'object') fail('pattern', 'オブジェクトではない');
    if (pattern.schema !== SCHEMA) fail('schema', `"${SCHEMA}" ではない(${JSON.stringify(pattern.schema)})`);
    const m = pattern.meter;
    if (!m || !Number.isInteger(m.beats) || m.beats < 1 || ![1, 2, 4, 8, 16].includes(m.beatType)) fail('meter', '{beats: 正の整数, beatType: 1・2・4・8・16}');
    const barLen = (4 * m.beats) / m.beatType;
    if (!Array.isArray(pattern.lanes) || !pattern.lanes.length) fail('lanes', '1つ以上のレーンの配列');
    const ids = new Set();
    pattern.lanes.forEach((lane, li) => {
      const w = `lanes[${li}]`;
      if (!lane || typeof lane.id !== 'string' || !lane.id) fail(w, 'id(文字列)が要る');
      if (ids.has(lane.id)) fail(w, `id "${lane.id}" が重なっている`);
      ids.add(lane.id);
      if (lane.anchor != null && !LANE_KEYS.anchor.includes(lane.anchor)) fail(w, 'anchor は bar か segment');
      if (lane.bars != null && !(Number.isInteger(lane.bars) && lane.bars >= 1)) fail(w, 'bars は 1 以上の整数');
      for (const k of ['minBeats', 'trimSec', 'minSec']) if (lane[k] != null && !(typeof lane[k] === 'number' && lane[k] >= 0)) fail(w, `${k} は 0 以上の数`);
      for (const k of ['once', 'clip', 'swingEnd']) if (lane[k] != null && typeof lane[k] !== 'boolean') fail(w, `${k} は true か false`);
      if (lane.swing != null && lane.swing !== false) fail(w, 'swing は false だけを書く(スウィングしないレーン)');
      if (lane.part != null && typeof lane.part !== 'string') fail(w, 'part は文字列');
      const st = lane.strum;
      if (st != null) {
        if (!st || !(typeof st.sec === 'number' && st.sec >= 0)) fail(w, 'strum.sec は 0 以上の数');
        if (st.keepEnd != null && typeof st.keepEnd !== 'boolean') fail(w, 'strum.keepEnd は true か false');
        if (st.minSec != null && !(typeof st.minSec === 'number' && st.minSec >= 0)) fail(w, 'strum.minSec は 0 以上の数');
      }
      if (!Array.isArray(lane.hits)) fail(w, 'hits(打点の配列)が要る');
      const cycle = barLen * (lane.bars || 1);
      lane.hits.forEach((h, hi) => checkHit(h, `${w}.hits[${hi}]`, cycle, false));
      if (lane.fallback != null) checkHit(lane.fallback, `${w}.fallback`, cycle, true);
    });
    return pattern;
  }

  /* ---------- 並べる ---------- */
  // Places the hits of each lane on the segments (chord cells, or one segment for the whole piece), in beats.
  // A "bar" lane is pinned to the piece's bars and the segment is only a window on it; a "segment" lane
  // counts its cycle from the segment's start. Returns one entry per sounding hit, in segment and lane order.
  function expandPattern(pattern, opts) {
    checkPattern(pattern);
    const { segments, from = -Infinity } = opts || {};
    if (!Array.isArray(segments)) throw new TypeError('expandPattern: segments(区間 [{s, e}] の配列)が要る');
    const barLen = (4 * pattern.meter.beats) / pattern.meter.beatType;
    const out = [];
    segments.forEach((seg, si) => {
      if (!seg || !Number.isFinite(seg.s) || !Number.isFinite(seg.e)) throw new TypeError(`expandPattern: segments[${si}] に s・e(拍)が無い`);
      const s = Math.max(seg.s, from), e = seg.e;
      if (e <= s + EPS) return;
      for (const lane of pattern.lanes) {
        const bars = lane.bars || 1, byBar = (lane.anchor || 'bar') === 'bar';
        let count = 0;
        const place = (hit, at, fallback) => {
          const left = e - at;
          let len = null;
          if (hit.dur != null) len = lane.clip ? Math.min(num(hit.dur), left) : num(hit.dur);
          if (hit.fill != null) len = Math.min(left, hit.maxBeats == null ? Infinity : num(hit.maxBeats)) * num(hit.fill);
          // RH drops a clipped hit that is too short to hear; the fallback keeps the whole segment as it is.
          if (!fallback && lane.minBeats != null && len != null && len <= lane.minBeats) return;
          const head = Math.abs(at - s) < EPS;
          if (!fallback && ((hit.when === 'segStart' && !head) || (hit.when === 'notSegStart' && head))) return;
          out.push({ lane, hit, at, len, start: s, end: e, segment: seg, segIndex: si, fallback });
          count++;
        };
        // A bar lane starts from the bar the window begins in. A segment lane starts where the window
        // begins: playback started mid-segment plays the segment's pattern from there (RH's "plain" and
        // VO's once-per-chord notes sound at the start position, as they do today).
        // Which bar of a multi-bar cycle a block plays is the bar number of the piece in both cases
        // (PH's two-bar bossa guitar alternates by the piece's bars even when a chord starts mid-bar).
        const first = byBar ? Math.floor(s / barLen) * barLen : s;
        for (let block = first; block < e - EPS; block += barLen) {
          const bar = ((Math.floor(block / barLen + EPS) % bars) + bars) % bars;
          for (const hit of lane.hits) {
            const p = num(hit.at) - bar * barLen;
            if (p < -EPS || p >= barLen - EPS) continue;
            const at = block + p;
            if (at < s - EPS || at >= e - EPS) continue;
            place(hit, at, false);
          }
          if (lane.once) break;
        }
        if (!count && lane.fallback) place(lane.fallback, s, true);
      }
    });
    return out;
  }

  /* ---------- スウィング ---------- */
  // swing = {ratio, map}. "offbeat" moves only the beat's .5 (±.02) to the ratio (RH, AD); "linear" maps the
  // whole beat piecewise-linearly so that .5 lands on the ratio (PH). null leaves the beat as it is.
  function swingBeat(beat, swing) {
    if (!swing) return beat;
    const r = swing.ratio;
    if (!(r > 0 && r < 1)) throw new RangeError('swingBeat: ratio は 0 より大きく 1 より小さい数');
    const i = Math.floor(beat + EPS), f = beat - i;
    if (swing.map === 'linear') return i + (f <= 0.5 ? (f / 0.5) * r : r + ((f - 0.5) / 0.5) * (1 - r));
    if (swing.map != null && swing.map !== 'offbeat') throw new RangeError('swingBeat: map は offbeat か linear');
    return Math.abs(f - 0.5) < 0.02 ? beat + (r - 0.5) : beat;
  }

  /* ---------- 音の列 ---------- */
  // Placed hits -> notes in the form the audio part plays {t, midi, dur, vel, part}, t in seconds from the beat `origin`.
  // resolve(placed) returns a MIDI number, a list of them (a chord, strummed if the lane says so), or null
  // (the hit stays silent). The notes come out in the order of `placed`; callers that need time order sort.
  function patternNotes(placed, opts) {
    const { bpm, origin = 0, swing = null, resolve } = opts || {};
    if (!(bpm > 0)) throw new RangeError('patternNotes: bpm は正の数');
    if (typeof resolve !== 'function') throw new TypeError('patternNotes: resolve(打点 → MIDI 番号)が要る');
    const spb = 60 / bpm;
    const out = [];
    for (const p of placed) {
      const { hit, lane } = p;
      const sw = hit.swing === false || lane.swing === false ? null : swing;
      const T = (b) => (swingBeat(b, sw) - origin) * spb;
      const t = T(p.at) + (hit.offsetSec ? num(hit.offsetSec) : 0);
      let dur;
      if (hit.sec != null) dur = num(hit.sec);
      else if (lane.swingEnd && !p.fallback) dur = T(p.at + p.len) - T(p.at);
      else dur = p.len * spb;
      dur -= lane.trimSec || 0;
      if (!p.fallback && lane.minSec != null) dur = Math.max(lane.minSec, dur);
      if (hit.maxSec != null) dur = Math.min(num(hit.maxSec), dur);
      const got = resolve(p);
      if (got == null) continue;
      const list = [].concat(got);
      const st = lane.strum;
      const vel = Math.min(1, hit.vel == null ? 1 : num(hit.vel));
      const part = lane.part || lane.id;
      list.forEach((midi, k) => {
        if (!Number.isFinite(midi)) throw new TypeError(`patternNotes: resolve が数でない音を返した(${JSON.stringify(got)}、lane ${lane.id})`);
        const d = st && st.keepEnd ? Math.max(st.minSec || 0, dur - k * st.sec) : dur;
        out.push({ t: t + (st ? k * st.sec : 0), midi, dur: d, vel, part });
      });
    }
    return out;
  }

  /* ---------- 名札の標準の答え方(D61) ---------- */
  // The settings every app differs on (QUEUE D61 memo, T89). No defaults: the standard values are D75's.
  const BASS_KEYS = {
    rootLow: 'ルート(分数コードなら設定 slash による)を置く音域の下の端(MIDI 番号。そこから12半音の中に置く)',
    slash: '分数コードの扱い: "bass"(ベースの音をルートとして弾き、5度・3度もそこから数える)か "root"(分数の指定を見ない)',
    fifth: '5度の音程: "perfect"(いつも完全5度)か "chord"(コードの5度。減5度・増5度も)',
    fifthTop: '5度を上に置くときの上の端(MIDI 番号)。超えたら1オクターヴ下に置く',
    noThird: '3度の無いコード(sus4・5 など)で third が答える音: 半音の数か "tone"(根音の次の構成音)',
    approach: '接近音の決め方: {ref: "root"(今のルートと比べる)か "previous"(直前の音と比べる), equal: "above" か "below"(同じ高さのときに上と下のどちらから入るか)}',
  };

  function bassRoles(config) {
    const c = config || {};
    const missing = Object.keys(BASS_KEYS).filter((k) => c[k] == null);
    if (c.fifth === 'chord' && c.noFifth == null) missing.push('noFifth');
    if (missing.length) {
      throw new Error(`bassRoles: 設定が足りない: ${missing.join('・')}。標準の値はまだ決まっていない(QUEUE D75)ので、使うアプリが渡す\n` +
        missing.map((k) => `  ${k}: ${BASS_KEYS[k] || '5度の無いコード(7alt など)で fifth が使う半音の数'}`).join('\n'));
    }
    if (!Number.isInteger(c.rootLow) || c.rootLow < 0 || c.rootLow > 116) throw new RangeError('bassRoles: rootLow は 0〜116 の整数');
    if (!Number.isInteger(c.fifthTop)) throw new RangeError('bassRoles: fifthTop は整数');
    if (!['bass', 'root'].includes(c.slash)) throw new RangeError('bassRoles: slash は "bass" か "root"');
    if (!['perfect', 'chord'].includes(c.fifth)) throw new RangeError('bassRoles: fifth は "perfect" か "chord"');
    if (c.noFifth != null && !Number.isInteger(c.noFifth)) throw new RangeError('bassRoles: noFifth は半音の数');
    if (!(Number.isInteger(c.noThird) || c.noThird === 'tone')) throw new RangeError('bassRoles: noThird は半音の数か "tone"');
    const ap = c.approach;
    if (!ap || !['root', 'previous'].includes(ap.ref) || !['above', 'below'].includes(ap.equal)) {
      throw new RangeError('bassRoles: approach は {ref: "root" か "previous", equal: "above" か "below"}');
    }

    const tonesOf = (chord) => {
      const q = C.chordQuality(chord.quality);
      if (!q) throw new Error(`bassRoles: コード種類表に無い種類 ${JSON.stringify(chord.quality)}`);
      return q.tones;
    };
    const place = (pc) => c.rootLow + (((pc - c.rootLow) % 12) + 12) % 12;
    const bassPc = (chord) => C.pitchClassNumber(c.slash === 'bass' && chord.bass ? chord.bass : chord.root);

    // The bass note of the chord: its root, or the slash bass when slash is "bass", in [rootLow, rootLow + 11].
    const rootNote = (chord) => place(bassPc(chord));
    function fifthNote(chord) {
      const tones = tonesOf(chord);
      let iv = 7;
      if (c.fifth === 'chord') iv = tones.includes(7) ? 7 : tones.includes(6) ? 6 : tones.includes(8) ? 8 : c.noFifth;
      const r = rootNote(chord), up = r + iv;
      return up <= c.fifthTop ? up : up - 12;
    }
    function thirdNote(chord) {
      const tones = tonesOf(chord);
      let iv;
      if (tones.includes(3) && !tones.includes(4)) iv = 3;
      else if (tones.includes(4)) iv = 4;
      else iv = c.noThird === 'tone' ? tones[1] : c.noThird;
      return rootNote(chord) + iv;
    }
    // A half step into the next chord's bass note: from below when it lies above the reference, from above
    // when below; `equal` decides a tie. The reference is the current bass note or the note just played.
    function approachNote(chord, next, previous) {
      const target = rootNote(next);
      let ref;
      if (ap.ref === 'root') ref = rootNote(chord);
      else {
        if (!Number.isFinite(previous)) throw new TypeError('bassRoles: approach の ref が "previous" なので、直前の音(MIDI 番号)が要る');
        ref = previous;
      }
      if (target > ref) return target - 1;
      if (target < ref) return target + 1;
      return ap.equal === 'above' ? target + 1 : target - 1;
    }
    // One entry point for a resolve function: role is "root" | "fifth" | "third" | "approach".
    function resolveRole(role, ctx) {
      const { chord, next, previous } = ctx || {};
      if (!chord) throw new TypeError('bassRoles.resolveRole: chord が要る');
      if (role === 'root') return rootNote(chord);
      if (role === 'fifth') return fifthNote(chord);
      if (role === 'third') return thirdNote(chord);
      if (role === 'approach') {
        if (!next) throw new TypeError('bassRoles.resolveRole: approach には next(次のコード)が要る');
        return approachNote(chord, next, previous);
      }
      throw new RangeError(`bassRoles.resolveRole: 標準に無い名札 ${JSON.stringify(role)}(アプリの resolve で答える)`);
    }
    return { config: Object.assign({}, c, { approach: Object.assign({}, ap) }), root: rootNote, fifth: fifthNote, third: thirdNote, approach: approachNote, resolveRole };
  }

  return { version, checkPattern, expandPattern, swingBeat, patternNotes, bassRoles };
});
