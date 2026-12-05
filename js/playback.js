// What the accompaniment and melody play, as note lists (pure: no DOM, no Web Audio).
// app.js hands these lists to DojoAudio's player.schedule; times are tested in Node (test/playback.test.mjs).
//
// An event is DojoAudio's {t, midi, dur, vel, part}: t and dur in seconds, t counted from the beat the
// playback starts at, part "mel" | "chord" | "bass", vel 0..1 (the pattern's own strength; the melody/chord
// mix is the parts' volume, set by the player's setPart). The times, pitches and lengths are what the
// oscillator version asked of tone(); only the chord's left-right spread (±0.24 across its notes) is not kept,
// because DojoAudio pans per part.
// The voicing and patterns read the key shift xp and the chord tables from music.js and theory.js.
const note = (out, midi, t, dur, part, vel=1) => out.push({t, midi, dur, vel:Math.min(1, vel), part});
// The author's rule (2026-12-05): with a bass the chords are rootless; chords without a bass keep the root.
// Every style here has a bass, so withBass is true; a slash chord keeps its root in the chord, because the bass
// plays the other note. (Before, triads kept their root and only chords of four or more notes dropped it.)
function voicing(c, prevUps, withBass=true){
  const r=mod(rootPc(c.root)+xp.semis), ivs=Object.keys(Q[c.q].ct).map(Number);
  const bass=40+mod(bassPc(c)+xp.semis-4);
  const keepRoot = !withBass || (c.bass && rootPc(c.bass)!==rootPc(c.root));
  const pcs=(keepRoot?ivs:ivs.filter(x=>x!==0)).map(iv=>mod(r+iv));
  // Smooth voice leading: place each chord tone near the previous chord's center (within C3..G4)
  const center = prevUps && prevUps.length ? prevUps.reduce((a,m)=>a+m,0)/prevUps.length : 57;
  const ups = pcs.map(pc=>{
    let best=48+pc, bestD=99;
    for(const oct of [48,60]){
      const m=oct+pc; if(m<48 || m>67) continue;
      const dist=Math.abs(m-center);
      if(dist<bestD){ bestD=dist; best=m; }
    }
    return best;
  }).sort((a,b)=>a-b);
  return {bass, ups};
}
// the accompaniment styles rhPattern knows; app.js resets a saved style outside these (it would play nothing)
const STYLES = new Set(["plain","jpop","jazz","bossa","neosoul","country","rock"]);
// Light swing delay for eighth-note offbeats in jazz style (~62:38)
function beatTime(beat, b0, spb, t0, isJazz){
  const frac = beat - Math.floor(beat);
  const sw = isJazz && Math.abs(frac-0.5)<0.02 ? 0.12 : 0;
  return t0 + (beat + sw - b0) * spb;
}
// The seven styles as shared accompaniment patterns (dojo-pattern/1, core playback.js; QUEUE T91, D62).
// Per style and beats per bar: bass hits [beat, length in beats, role, strength] and chord hits
// [beat, length, strength], placed in each bar and cut at the cell's end. The roles are RH's own names;
// rhResolve below answers them with today's rules (D61: the app answers its roles).
//   bass roles: "root" (the cell's bass), "alt" (its 5th, below when the bass is high), "walk1".."walk3"
//   (jazz: 5th, 3rd, and the half-step approach on a cell's last beat). The first hit of a cell is always the root.
const RH_PATTERNS = {
  bossa: {strum:0.014, chordFall:{fill:1, vel:.95},
    4:{bass:[[0,1.45,"root",1],[1.5,.48,"alt",.82],[2,1.45,"alt",.92],[3.5,.48,"root",.80]], chord:[[0,1.35,.95],[1.5,1.35,.85],[3,.9,.84]]},
    3:{bass:[[0,1.45,"root",1],[1.5,1.4,"alt",.86]], chord:[[0,1.35,.95],[1.5,.9,.82],[2.5,.48,.76]]}},
  // jazz: the chords' lengths end on a swung beat too, and never shorter than 80 ms
  jazz: {strum:0.012, chordFall:{fill:1, vel:.9}, chordLane:{swingEnd:true, minSec:.08},
    4:{bass:[[0,.95,"root",1],[1,.95,"walk1",.86],[2,.95,"walk2",.90],[3,.95,"walk3",.88]], chord:[[0,.7,.92],[1.5,1.25,.85],[3,.7,.78]]},
    // 3/4 walks in quarters too (root, 5th, then the 3rd or an approach), as a jazz waltz does
    3:{bass:[[0,.95,"root",1],[1,.95,"walk1",.86],[2,.95,"walk2",.88]], chord:[[0,.75,.92],[1.5,1.2,.84]]}},
  // country: boom-chick (4/4: root on 1, 5th on 3, short chords on 2 & 4; 3/4: waltz boom-chick-chick)
  country: {strum:0.008, chordFall:{fill:1, maxBeats:.6, vel:.9},
    4:{bass:[[0,.92,"root",1],[2,.92,"alt",.92]], chord:[[1,.48,.90],[3,.48,.86]]},
    3:{bass:[[0,.92,"root",1]], chord:[[1,.55,.88],[2,.55,.82]]}},
  // neosoul: laid-back lush arpeggio strum with a mellow offbeat push
  neosoul: {strum:0.024, chordFall:{fill:1, vel:.95},
    4:{bass:[[0,2.3,"root",1],[2.5,1.4,"root",.82]], chord:[[0,2.2,.95],[2.5,1.4,.80]]},
    3:{bass:[[0,1.9,"root",1],[2,.95,"root",.78]], chord:[[0,1.9,.95],[2,.95,.75]]}},
  jpop: {strum:0.010, chordFall:{fill:1, vel:.95},
    4:{bass:[[0,1.4,"root",1],[1.5,.48,"root",.80],[2,1.4,"root",.92],[3.5,.48,"root",.80]], chord:[[0,.95,.96],[1,.9,.74],[2,.48,.88],[2.5,.48,.76],[3,.9,.80]]},
    3:{bass:[[0,2.8,"root",1]], chord:[[0,.95,.96],[1,.9,.72],[2,.9,.74]]}},
  // rock: driving 8th-note bass and punchy chord hits
  rock: {strum:0.005, chordFall:{fill:1, vel:1.02},
    4:{bass:[1,.76,.88,.78,.94,.78,.88,.80].map((v,i)=>[i/2,.46,"root",v]), chord:[[0,1.4,1.05],[1.5,.48,.92],[2,.95,.98],[3,.95,.92]]},
    3:{bass:[1,.76,.88,.76,.92,.80].map((v,i)=>[i/2,.46,"root",v]), chord:[[0,1.4,1.05],[1.5,.48,.92],[2,.95,.96]]}},
};
// The pattern of a style in bpb beats per bar. "plain" plays each cell's bass and chord once, as long as the cell.
// A cell where no hit lands (shorter than the first hit's offset) plays the fallback once at its start.
function rhPattern(style, bpb){
  const meter={beats:bpb, beatType:4};
  if(style==="plain") return {schema:"dojo-pattern/1", meter, lanes:[
    {id:"bass", anchor:"segment", once:true, hits:[{at:0, fill:1, vel:1, role:"root"}]},
    {id:"chord", anchor:"segment", once:true, strum:{sec:.011, keepEnd:true, minSec:.06}, hits:[{at:0, fill:1, vel:1, role:"voicing"}]}]};
  const d=RH_PATTERNS[style], p=d[bpb];
  return {schema:"dojo-pattern/1", meter, lanes:[
    {id:"bass", clip:true, minBeats:.04, hits:p.bass.map(([at,dur,role,vel])=>({at, dur, vel, role})), fallback:{fill:1, vel:1, role:"root"}},
    Object.assign({id:"chord", clip:true, minBeats:.04, strum:{sec:d.strum, keepEnd:true, minSec:.06},
      hits:p.chord.map(([at,dur,vel])=>({at, dur, vel, role:"voicing"})), fallback:Object.assign({role:"voicing"}, d.chordFall)}, d.chordLane)]};
}
// The pitch of a placed hit (core expandPattern's entry), with RH's rules as they were in cellEvents (before QUEUE T91):
// a cell's first hit and its fallback are the bass; "alt" is a 5th (a 4th below from A2 up); the jazz walk is
// root, 5th, 3rd, and on a cell's last beat (cells of two beats or more) a half step into the next cell's bass,
// from below when it is higher. The walk's 3rd is the chord's own (minor when its tones have a minor 3rd and no
// major one), and on dim and dim7 its 5th is the diminished one (D66, QUEUE T94: isMinorish, which the theory
// also uses, left out dim, dim7, m11, m11b5 and m69, so the walk played a major 3rd and a perfect 5th there).
function rhResolve(p){
  const {u, v, next}=p.segment, role=p.hit.role;
  if(role==="voicing") return v.ups;
  if(p.fallback || Math.abs(p.at-p.start)<1e-6 || role==="root") return v.bass;
  const altBass = v.bass>=45 ? v.bass-5 : v.bass+7;
  if(role==="alt") return altBass;
  const isLast = (p.at+1 >= p.end-1e-6) && (p.end-p.start>=2);
  if(isLast && next && next.root){
    const nextBass = 40+mod(bassPc(next)+xp.semis-4);
    return nextBass-v.bass>0 ? nextBass-1 : nextBass+1;
  }
  if(role==="walk1") return DIM_Q.has(u.q) ? (v.bass>=45 ? v.bass-6 : v.bass+6) : altBass;
  return v.bass + (hasMinorThird(u.q) ? 3 : 4);
}
const DIM_Q = new Set(["dim","dim7"]);
// From the core's table of qualities; a quality it does not know (none today) falls back to isMinorish
function hasMinorThird(q){
  const t=DojoCore.chordQuality(q);
  return t ? t.tones.includes(3) && !t.tones.includes(4) : isMinorish(q);
}
// All events of cells [from, to) of `chords` (and the melody when melOn), from beat b0 to the end of the last cell,
// with the first note at 0 seconds. o = {bpm, style (one of STYLES), melOn, startBeat?}. Returns {events, b0, b1}.
function rangeEvents(from, to, chords, o){
  const spb=60/o.bpm, b0=o.startBeat ?? chords[from].s-(from===0?song.pk:0), b1=chords[to-1].s+chords[to-1].l;
  const isJazz=o.style==="jazz";
  // The voicing leads from the previous cell's (prevUps), so every cell of the range is voiced in order,
  // also those before the start beat; expandPattern then skips what lies before b0.
  const segments=[];
  let prevUps=null;
  for(let i=from;i<to;i++){ if(!chords[i].root) continue; const u=chords[i], v=voicing(u, prevUps);
    prevUps=v.ups;
    segments.push({s:u.s, e:u.s+u.l, u, v, next:chords[i+1]}); }
  const placed=DojoCore.expandPattern(rhPattern(o.style, song.bpb), {segments, from:b0});
  const out=apartFromBass(DojoCore.patternNotes(placed, {bpm:o.bpm, origin:b0, swing:isJazz?{ratio:.62}:null, resolve:rhResolve}));
  if(o.melOn) song.notes.forEach(n=>{
    if(n.tiedFrom && n.start>b0+1e-6) return;
    let dur=n.dur, k=n.idx; while(song.notes[k].tie && song.notes[k+1]){ k++; dur+=song.notes[k].dur; }
    if(n.start<b1 && n.start+dur>b0){
      const s=Math.max(n.start,b0), e=Math.min(n.start+dur,b1);
      const ts=beatTime(s,b0,spb,0,isJazz), te=beatTime(e,b0,spb,0,isJazz);
      note(out, n.midi+xp.semis, ts, Math.max(.05,te-ts), "mel"); }});
  out.sort((a,b)=>a.t-b.t);
  return {events:out, b0, b1};
}
// The chords and the bass are both played on the piano (the author's choice, 2026-12-05), so a chord note on the
// very pitch of a bass note sounding at the same time doubles it on one key: such a chord note goes an octave up,
// or is left out when the chord already has that octave (the author asked that the two never share a pitch).
// The bass line and the rest of the voicing stay as they are. Returns a new list; the order is kept.
function apartFromBass(events){
  const bass=events.filter(e=>e.part==="bass");
  const clash=(c, m)=>bass.some(b=>b.midi===m && c.t<b.t+b.dur-1e-9 && b.t<c.t+c.dur-1e-9);
  const out=[];
  for(const e of events){
    if(e.part!=="chord" || !clash(e, e.midi)){ out.push(e); continue; }
    // the other notes of the same chord hit: same strength, started within the strum (under 0.1 s)
    const hit=events.filter(c=>c!==e && c.part==="chord" && c.vel===e.vel && Math.abs(c.t-e.t)<0.1);
    if(hit.some(c=>c.midi===e.midi+12) || clash(e, e.midi+12)) continue;
    out.push(Object.assign({}, e, {midi:e.midi+12}));
  }
  return out;
}
// rangeEvents' notes with their start as a beat (b0 + seconds at the range's tempo) instead of seconds, for
// the shared playback clock (DojoAudio player.clock, QUEUE T91): it hands the notes over by beat.
function rangeBeats(r, bpm){
  return r.events.map(e=>({beat:r.b0+e.t*bpm/60, dur:e.dur, midi:e.midi, vel:e.vel, part:e.part}));
}
