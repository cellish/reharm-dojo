// Playback: the notes come from playback.js (pure, tested) and are played by the shared DojoAudio
// (vendor/dojo-shared/audio/): a piano / electric piano / acoustic bass SoundFont, or DojoAudio's own
// oscillators while it loads, on file:// and on Claude's page.
// ---------- audio ----------
// Three parts, melody, chords and bass, each on the timbre chosen in the ⚙ (below). Volumes are each part's
// own level; the melody/chord slider multiplies them (below).
const PART_VOL = {mel:1, chord:0.55, bass:0.85};
// The timbres a part can be played on (QUEUE T111): the basic SoundFont's piano (0), electric piano (4, Tine)
// and acoustic bass (32), and the shared synthesised organ (DojoAudio's ha-organ, no extra file to load).
// The default is the piano for all three (the author, 2026-12-05), so the default sound is as before.
const TIMBRES = {piano:{program:0}, epiano:{program:4}, organ:{synth:"ha-organ"}, wbass:{program:32}};
const PART_TIMBRES = {mel:["piano","epiano","organ"], chord:["piano","epiano","organ"], bass:["piano","wbass"]};
// The chosen timbres are saved under rehamo:timbre as {mel, chord, bass}, written only when one is picked,
// so the other keys and their shapes stay as they were. Anything unknown in it falls back to the piano.
function partTimbre(name){
  const t = state.timbre && typeof state.timbre==="object" ? state.timbre[name] : null;
  return PART_TIMBRES[name].includes(t) ? t : "piano";
}
// The whole setting of a part: setPart replaces it, so the timbre goes along with every volume change.
function partSetting(name, gain=1){ return Object.assign({}, TIMBRES[partTimbre(name)], {volume:PART_VOL[name]*gain}); }
function setTimbre(name, t){
  if(!PART_TIMBRES[name] || !PART_TIMBRES[name].includes(t)) return;
  state.timbre = Object.assign({mel:partTimbre("mel"), chord:partTimbre("chord"), bass:partTimbre("bass")}, {[name]:t});
  store.set("rehamo:timbre", state.timbre);
  // the next notes (also those of a playing range) take it
  if(player) setMix();
  timbreListeners.forEach(f=>f());
}
const timbreListeners = [];
const onTimbre = fn => { timbreListeners.push(fn); return () => { const i=timbreListeners.indexOf(fn); if(i>=0) timbreListeners.splice(i,1); }; };
// 強弱を付ける (the ⚙, QUEUE T117; default on, saved under rehamo:dyn only as false): on, the notes keep the
// strengths the styles and the melody give them; off, every note of a part sounds at one strength. A part on the
// organ is always even, since an organ does not change with how hard a key is struck. The one strength is the
// part's average over the notes of that pass, so the balance between the parts and the overall level stay as
// they were (the velocities are 0..1 and DojoAudio scales them the same way for every note).
function evenVel(notes){
  const even = ["mel","chord","bass"].filter(p => !state.dyn || partTimbre(p)==="organ");
  if(!even.length) return notes;
  const sum={}, n={};
  for(const x of notes) if(even.includes(x.part)){ sum[x.part]=(sum[x.part]||0)+x.vel; n[x.part]=(n[x.part]||0)+1; }
  return notes.map(x => even.includes(x.part) ? Object.assign({}, x, {vel:sum[x.part]/n[x.part]}) : x);
}
function setDyn(on){
  state.dyn = !!on;
  if(state.dyn) store.remove("rehamo:dyn"); else store.set("rehamo:dyn", false);
  timbreListeners.forEach(f=>f());   // the ⚙'s playback rows re-sync (they share the listeners)
}
const player = window.DojoAudio ? DojoAudio.create({base:"vendor/dojo-shared/audio/", volume:0.8, release:1.2,
  parts:{mel:partSetting("mel"), chord:partSetting("chord"), bass:partSetting("bass")}}) : null;
let play=null;
// unlock() makes the AudioContext synchronously, so calling it inside a click or key handler satisfies the
// browsers' autoplay rule; later calls resume a suspended context. False when nothing can sound.
function ensureCtx(){ if(!player) return false; player.unlock(); return player.state!=="silent"; }
// After the page has settled, fetch the SoundFont and wasm (needs no click), so the first note is already a piano.
// Not done with the browser's data saver on or on file:// (DojoAudio.prefetch decides). RH has no service worker:
// the browser's own cache keeps the files.
if(player && player.prefetch) setTimeout(()=>{ try{ player.prefetch().catch(()=>{}); }catch(e){} }, 1500);
// Melody/chord balance from the mix slider (0 = melody only … 50 = both as before … 100 = chords only).
// Squared so the fade sounds even to the ear rather than dropping off only at the end.
const melGain = () => Math.min(1,(100-state.mix)/50)**2;
const chordGain = () => Math.min(1,state.mix/50)**2;
// setPart replaces the whole setting of a part, and a setting without a program is a piano (program 0): so the
// timbre goes along with every volume change (partSetting). Until 2026-12-05 it did not, and the chords and the
// bass played on the piano from the first play on (found when a slight crackle was heard on Twinkle Twinkle).
// test/audio.test.mjs and tools/smoke.py check that setMix keeps the chosen timbres.
function setMix(){
  const part = (name, gain) => player.setPart(name, partSetting(name, gain));
  part("mel", melGain());
  // the bass belongs to the chords
  part("chord", chordGain()); part("bass", chordGain());
}
function activeStyle(mode){
  if(state.style && state.style!=="auto") return state.style;
  if(mode==="orig" || state.harm || state.tab!=="course") return "plain";
  return state.genre==="basic" ? "plain" : state.genre;
}
function stop(){
  if(!play) return; cancelAnimationFrame(play.raf); play.clock.stop();
  player.stop(); play=null; markPlaying(-1); playButtons();
}
// startBeat: where play begins (a restart after a tempo or mix change begins mid-way);
// origin: where the range began when it was first played, where each repeat starts.
// The shared playback clock (DojoAudio player.clock, QUEUE T91) hands the notes to the player a little ahead
// and, when repeating, goes back to `origin` at the end beat without a gap (before T91 the player was stopped
// and the range scheduled again once a 100 ms timer noticed the end, which left a short gap at every seam).
function playRange(from,to,chords,mode,startBeat,origin){
  stop(); if(!ensureCtx()) return; setMix();
  const repeat = state.loop && !ONCE.has(mode);
  // played once: a range reaching the song's last chord ends on it (QUEUE D78); a repeat goes on with the beat
  const bpm=state.bpm, r=rangeEvents(from, to, chords, {bpm, style:activeStyle(mode), melOn:state.melOn, startBeat, ending:!repeat}), b0=r.b0, b1=r.b1;
  const start = origin ?? b0;
  const me={mode,raf:0, from,to,chords, start, end:b1, clock:null, beat:()=>me.clock.position().beat};
  // Pass 0 plays from b0; each repeat plays the whole span from `start`, made when the clock first asks for it,
  // from the cells and settings of that moment (cells may have been merged or split, the melody turned off).
  let made={pass:0, notes:evenVel(rangeBeats(r, bpm))};
  const passNotes=k=>{ if(made.pass!==k) made={pass:k, notes:evenVel(rangeBeats(repeatRange(me, bpm), bpm))}; return made.notes; };
  me.clock=player.clock({bpm, end:b1, loop:repeat?{start, end:b1}:null,
    source:w=>passNotes(w.pass).filter(n=>n.beat>=w.from-1e-9 && n.beat<w.to-1e-9),
    // the clock's timer runs in hidden tabs too, where animation frames stop
    onEnd:()=>{ if(play!==me) return; cancelAnimationFrame(me.raf); play=null; markPlaying(-1); playButtons(); }});
  play=me;
  me.clock.start(b0);
  const tick=()=>{ if(play!==me) return;
    const beat=me.beat(); markPlaying(beat>=0 && !OTHER_CELLS.has(mode) ? unitAt(beat):-1); me.raf=requestAnimationFrame(tick); };
  me.raf=requestAnimationFrame(tick); playButtons();
}
// The notes of one repeat: the same span of beats from p.start. Cells may have been merged or split since the
// range was chosen, so the cell indices are found anew from the beats (the original's cells never change).
function repeatRange(p, bpm){
  const U = OTHER_CELLS.has(p.mode) ? p.chords : state.chords;
  const from=U.findIndex(x=>x.s+x.l>p.start+1e-6), to=U.findIndex(x=>x.s>=p.end-1e-6);
  return rangeEvents(Math.max(0,from), to<0?U.length:to, U, {bpm, style:activeStyle(p.mode), melOn:state.melOn, startBeat:p.start});
}
// Play the same span of beats again from startBeat, on a new clock (app.js: after a tempo, style or mix change,
// whose notes rangeEvents bakes in). Cells may have been merged or split since the range was chosen, so the
// cell indices are found anew from the beats (the original's cells never change).
function replayBeats(p, startBeat){
  const U = OTHER_CELLS.has(p.mode) ? p.chords : state.chords;
  const from=U.findIndex(x=>x.s+x.l>p.start+1e-6), to=U.findIndex(x=>x.s>=p.end-1e-6);
  playRange(Math.max(0,from), to<0?U.length:to, U, p.mode, startBeat, p.start);
}
// modes that play cells other than the open plan's (the original, another plan): no position marks on the score
const OTHER_CELLS = new Set(["orig","plan","plancmp"]);
// modes that play once even when repeat is on: a cell's audition, and the course's phrase and four-bar plays
const ONCE = new Set(["slot","corig","ccmp"]);
let lastPlaying=-1;
function markPlaying(i){
  if(i===lastPlaying) return; lastPlaying=i;
  document.querySelectorAll("#sheet .playing").forEach(e=>e.classList.remove("playing"));
  if(i>=0) document.querySelectorAll(`#sheet [data-i="${i}"]`).forEach(e=>e.classList.add("playing"));
}
function playButtons(){
  // the play bar's button stops whatever is playing (also what the right-hand panel started)
  $("#playBtn").textContent = play ? "■ 停止" : "▶ 再生";
  // the beginner course's playback: a stop button, and the review step's two buttons
  const cs=$("#cStop"); if(cs) cs.hidden = !(play && COURSE_PLAY.has(play.mode));
  const co=$("#cHearO"), cn=$("#cHearN");
  if(co) co.textContent = play&&play.mode==="orig" ? "■ 停止" : "▶ 原曲を聴く";
  if(cn) cn.textContent = play&&play.mode==="all" ? "■ 停止" : "▶ いまの案を聴く";
  const pc=$("#planPlayCmp"); if(pc && cmpPlan!=null) pc.textContent = play&&play.mode==="plan" ? "■ 停止" : `▶ ${plans.list[cmpPlan].name}を再生`;
}
function previewSel(){ const i=state.sel, [a,b]=previewSpan||[i, Math.min(i+2,state.chords.length)]; previewSpan=null; if(state.autoPlay) playRange(a, b, state.chords, "slot"); }
