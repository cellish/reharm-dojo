// Playback: the notes come from playback.js (pure, tested) and are played by the shared DojoAudio
// (vendor/dojo-shared/audio/): a piano / electric piano / acoustic bass SoundFont, or DojoAudio's own
// oscillators while it loads, on file:// and on Claude's page.
// ---------- audio ----------
// Parts and their timbres (General MIDI programs of the SoundFont dojo-basic): the melody is a piano, the
// chords an electric piano (Tine, so they sit apart from the melody), the bass an acoustic bass. Volumes are
// each part's own level; the melody/chord slider multiplies them (below).
const PART_VOL = {mel:1, chord:0.55, bass:0.85};
// All three on the piano for now (the author, 2026-12-05: choosing the bass and chord sounds may come later).
// The electric piano (4) and the acoustic bass (32) of the first plan are in the SoundFont.
const PART_PROGRAM = {mel:0, chord:0, bass:0};
const player = window.DojoAudio ? DojoAudio.create({base:"vendor/dojo-shared/audio/", volume:0.8, release:1.2,
  parts:{mel:{program:PART_PROGRAM.mel, volume:PART_VOL.mel}, chord:{program:PART_PROGRAM.chord, volume:PART_VOL.chord}, bass:{program:PART_PROGRAM.bass, volume:PART_VOL.bass}}}) : null;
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
// program goes along with every volume change. Until 2026-12-05 it did not, and the chords and the bass played
// on the piano from the first play on (found when a slight crackle was heard on Twinkle Twinkle).
function setMix(){
  const part = (name, gain) => player.setPart(name, {program:PART_PROGRAM[name], volume:PART_VOL[name]*gain});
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
  let made={pass:0, notes:rangeBeats(r, bpm)};
  const passNotes=k=>{ if(made.pass!==k) made={pass:k, notes:rangeBeats(repeatRange(me, bpm), bpm)}; return made.notes; };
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
  $("#playAll").textContent = play&&play.mode==="all" ? "■ 停止" : "▶ 全体を再生";
  $("#playOrig").textContent = play&&play.mode==="orig" ? "■ 停止" : "原曲で再生";
  const hh=$("#hearHere"), hp=$("#hearPrev");
  if(hh) hh.textContent = play&&play.mode==="here" ? "■ 停止" : "▶ ここから";
  if(hp) hp.textContent = play&&play.mode==="prevbar" ? "■ 停止" : "▶ 前小節から";
  // the beginner course's playback: a stop button, and the review step's two buttons
  const cs=$("#cStop"); if(cs) cs.hidden = !(play && COURSE_PLAY.has(play.mode));
  const co=$("#cHearO"), cn=$("#cHearN");
  if(co) co.textContent = play&&play.mode==="orig" ? "■ 停止" : "▶ 原曲を聴く";
  if(cn) cn.textContent = play&&play.mode==="all" ? "■ 停止" : "▶ いまの案を聴く";
  const pc=$("#planPlayCmp"); if(pc && cmpPlan!=null) pc.textContent = play&&play.mode==="plan" ? "■ 停止" : `▶ ${plans.list[cmpPlan].name}を再生`;
}
function previewSel(){ const i=state.sel, [a,b]=previewSpan||[i, Math.min(i+2,state.chords.length)]; previewSpan=null; if(state.autoPlay) playRange(a, b, state.chords, "slot"); }
