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
//   bass roles: "root" (the cell's bass), "alt" (its 5th, below when the bass is high). The first hit of a cell
//   is always the root. Jazz has no bass lane: its walking bass is made for the whole song at once (walkLine below).
const RH_PATTERNS = {
  bossa: {strum:0.014, chordFall:{fill:1, vel:.95},
    4:{bass:[[0,1.45,"root",1],[1.5,.48,"alt",.82],[2,1.45,"alt",.92],[3.5,.48,"root",.80]], chord:[[0,1.35,.95],[1.5,1.35,.85],[3,.9,.84]]},
    3:{bass:[[0,1.45,"root",1],[1.5,1.4,"alt",.86]], chord:[[0,1.35,.95],[1.5,.9,.82],[2.5,.48,.76]]}},
  // jazz: the chords' lengths end on a swung beat too, and never shorter than 80 ms
  jazz: {strum:0.012, chordFall:{fill:1, vel:.9}, chordLane:{swingEnd:true, minSec:.08},
    // bass: null, the walking bass (jazzWalk) is played instead (QUEUE D77, T97)
    4:{bass:null, chord:[[0,.7,.92],[1.5,1.25,.85],[3,.7,.78]]},
    3:{bass:null, chord:[[0,.75,.92],[1.5,1.2,.84]]}},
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
    ...(p.bass ? [{id:"bass", clip:true, minBeats:.04, hits:p.bass.map(([at,dur,role,vel])=>({at, dur, vel, role})), fallback:{fill:1, vel:1, role:"root"}}] : []),
    Object.assign({id:"chord", clip:true, minBeats:.04, strum:{sec:d.strum, keepEnd:true, minSec:.06},
      hits:p.chord.map(([at,dur,vel])=>({at, dur, vel, role:"voicing"})), fallback:Object.assign({role:"voicing"}, d.chordFall)}, d.chordLane)]};
}
// The pitch of a placed hit (core expandPattern's entry), with RH's rules as they were in cellEvents (before QUEUE T91):
// a cell's first hit and its fallback are the bass; "alt" is a 5th (a 4th below from A2 up).
function rhResolve(p){
  const {v}=p.segment, role=p.hit.role;
  if(role==="voicing") return v.ups;
  if(p.fallback || Math.abs(p.at-p.start)<1e-6 || role==="root") return v.bass;
  return v.bass>=45 ? v.bass-5 : v.bass+7;   // "alt"
}
// All events of cells [from, to) of `chords` (and the melody when melOn), from beat b0 to the end of the last cell,
// with the first note at 0 seconds. o = {bpm, style (one of STYLES), melOn, startBeat?, ending?}. Returns {events, b0, b1}.
// ending: the range is played once (not repeated), so when it reaches the song's last chord, that chord ends the
// song (endSong below). A repeat must not stop on it, and a range ending earlier is not the end of the song.
function rangeEvents(from, to, chords, o){
  const spb=60/o.bpm, b0=o.startBeat ?? chords[from].s-(from===0?song.pk:0), b1=chords[to-1].s+chords[to-1].l;
  const isJazz=o.style==="jazz";
  const last=chords[chords.length-1];
  const fin=o.ending && to===chords.length && last.root && last.s>=b0-1e-6 ? last : null;
  // The voicing leads from the previous cell's (prevUps), so every cell of the range is voiced in order,
  // also those before the start beat; expandPattern then skips what lies before b0.
  const segments=[];
  let prevUps=null;
  for(let i=from;i<to;i++){ if(!chords[i].root) continue; const u=chords[i], v=voicing(u, prevUps);
    prevUps=v.ups;
    segments.push({s:u.s, e:u.s+u.l, u, v, next:chords[i+1]}); }
  const placed=DojoCore.expandPattern(rhPattern(o.style, song.bpb), {segments, from:b0});
  const notes=DojoCore.patternNotes(placed, {bpm:o.bpm, origin:b0, swing:isJazz?{ratio:.62}:null, resolve:rhResolve});
  // jazz: the song's walking line, the notes of this range (the same notes whatever range or start is played)
  if(isJazz) for(const w of jazzWalk(chords)) if(w.beat>=b0-1e-6 && w.beat<b1-1e-6)
    note(notes, w.midi, (w.beat-b0)*spb, w.dur*spb, "bass", w.vel);
  if(fin) endChord(notes, fin, beatTime(fin.s,b0,spb,0,isJazz), (b1-b0)*spb);
  const out=apartFromBass(notes);
  addMelody(out, b0, b1, spb, isJazz, o.melOn);
  if(fin) holdMelody(out, beatTime(fin.s,b0,spb,0,isJazz), (b1-b0)*spb);
  out.sort((a,b)=>a.t-b.t);
  return {events:out, b0, b1};
}
// ---------- How the song ends (QUEUE D78, T98) ----------
// The author chose by ear (overview/experiments/rh-walk2/, ending "1+2") that in every style the last chord is
// struck once on its first beat and held to its end, without the style's later hits; its chord is the full,
// fuller-sounding voicing below and a little stronger. No ritardando.
// A note belongs to the last chord's first hit when it starts within 80 ms of it (strums spread up to ~70 ms).
const END_NEAR=.08;
// notes: the bass and chord notes (seconds); ts, te: the last chord's start and end.
function endChord(notes, u, ts, te){
  const inCell=e=>e.t>=ts-.01, near=e=>e.t<=ts+END_NEAR;
  const keep=notes.filter(e=>!inCell(e) || (e.part==="bass" && near(e)));
  for(const e of keep) if(inCell(e)){ e.dur=Math.max(e.dur, te-e.t); e.vel=Math.min(1, e.vel*1.08); }
  // a pattern counted from the bar may have no bass on a chord that starts mid-bar (neosoul): strike its root
  if(!keep.some(e=>inCell(e) && e.part==="bass")) keep.push({t:ts, midi:voicing(u).bass, dur:te-ts, vel:1, part:"bass"});
  fullVoicing(u).forEach((m,j)=>keep.push({t:ts+j*.012, midi:m, dur:te-ts-j*.012, vel:1, part:"chord"}));
  notes.length=0; notes.push(...keep);
}
// The last melody note, when it sounds into the last chord (starts there or is held into it), lasts to the
// chord's end (fills a rest after it).
function holdMelody(out, ts, te){
  const mel=out.filter(e=>e.part==="mel");
  const e=mel.reduce((a,x)=>!a || x.t>a.t ? x : a, null);
  if(e && e.t+e.dur>ts-.01) e.dur=Math.max(e.dur, te-e.t);
}
// The chord tones from its 3rd up, from C3, stacked to four notes, the root among them
// (C → E3 G3 C4 E4, Am → C3 E3 A3 C4): the prototype's voicing (make-events.mjs, `full`).
function fullVoicing(u){
  const root=mod(rootPc(u.root)+xp.semis);
  const pcs=[...new Set(Object.keys(Q[u.q].ct).map(Number).map(i=>mod(root+i)))];
  const third=pcs.find(pc=>[3,4].includes(mod(pc-root))) ?? pcs[1] ?? pcs[0];
  const order=pcs.slice().sort((a,b)=>mod(a-third)-mod(b-third));
  const full=[]; let m=48+mod(third-48);
  for(let i=0; full.length<4; i++){ const pc=order[i%order.length]; while(mod(m-pc)) m++; full.push(m); m++; }
  if(!full.some(x=>mod(x)===root)) full[3]=full[2]+mod(root-full[2]) || full[2]+12;
  return full;
}
// The melody's notes from beat b0 to b1 (ties joined; swung offbeats in jazz), added to out.
function addMelody(out, b0, b1, spb, isJazz, melOn){
  if(melOn) song.notes.forEach(n=>{
    if(n.tiedFrom && n.start>b0+1e-6) return;
    let dur=n.dur, k=n.idx; while(song.notes[k].tie && song.notes[k+1]){ k++; dur+=song.notes[k].dur; }
    if(n.start<b1 && n.start+dur>b0){
      const s=Math.max(n.start,b0), e=Math.min(n.start+dur,b1);
      const ts=beatTime(s,b0,spb,0,isJazz), te=beatTime(e,b0,spb,0,isJazz);
      note(out, n.midi+xp.semis, ts, Math.max(.05,te-ts), "mel"); }});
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

// ---------- The jazz walking bass (QUEUE D77, T97) ----------
// The author chose this walk by ear (overview/experiments/rh-walk2/, "C"), over the old fixed-shape walk and a
// two-beat bass. One quarter note per beat; the line is made for the whole song at once, by dynamic programming
// over every beat (no randomness), so that any range, start or repeat plays the same notes.
//   - a chord's first beat is its root (a slash chord's bass);
//   - its last beat leads into the next root by a half or whole step (a chord tone, else a scale tone, else a
//     half step from below: from above it is a ♭9 or ♭13 on a dominant, which the author found odd), or by
//     the dominant leap (a 4th up, a 5th down);
//   - the other beats are chord tones; a scale tone only as a passing tone (entered within a 3rd, left by step);
//   - nothing a minor 2nd or major 7th from what the melody and chords sound on that beat, and no non-chord
//     tone a tritone from the melody;
//   - a 7th in the bass falls by step; each note close to the one before, in B1..F3 around G2; no repeated
//     note, tritone or leap above a 6th, two leaps the same way, D-E-D wobbles or zigzags if avoidable;
//   - over a long chord, the line goes up after the root in even bars and down in odd ones (variety);
//   - the last chord holds its root to the end.
// Costs below are the listening page's (make-events.mjs walkLine), so the app plays what the author heard;
// test/playback.test.mjs checks the five songs of that page against its note lists.
const WALK_LO=35, WALK_HI=53, WALK_CENTER=43;   // B1..F3, around G2
const WALK_SCALES={
  major:[0,2,4,5,7,9,11], dorian:[0,2,3,5,7,9,10], mixo:[0,2,4,5,7,9,10], locrian:[0,1,3,5,6,8,10],
  wholeHalf:[0,2,3,5,6,8,9,11], melMinor:[0,2,3,5,7,9,11], whole:[0,2,4,6,8,10]};
// The scale for passing tones, from the chord tones (semitones above the root)
function walkScale(tones){
  const has=i=>tones.includes(i);
  if(has(6) && has(9) && has(3)) return WALK_SCALES.wholeHalf;                     // dim7
  if(has(6) && has(3) && !has(9)) return has(10) ? WALK_SCALES.locrian : WALK_SCALES.wholeHalf;  // m7(♭5), dim
  if(has(8) && has(4)) return WALK_SCALES.whole;                                    // aug
  if(has(3) && has(11)) return WALK_SCALES.melMinor;                                // mM7
  if(has(3)) return WALK_SCALES.dorian;                                             // m, m7, m6 …
  if(has(10)) return WALK_SCALES.mixo;                                              // 7, 7sus4 …
  return WALK_SCALES.major;                                                         // maj7, 6, triads
}
const walkLeapCost=d=>d===0?4 : d<=2?0 : d<=4?.35 : d===5?.7 : d===6?3 : d===7?1 : d<=9?2 : d<=12?2.6 : Infinity;
// slots: one per beat that the bass plays, in order: {beat, bpb, idx (beat in its chord), n (beats in its chord),
// chord:{root, bass (pitch classes), tones, scale}, sounding:[[pitch class, is melody], …]}. Returns one
// {midi, kind} per slot ("root", "chord", "pass", "chrom").
function walkLine(slots){
  const cand=slots.map((s,k)=>{
    const out=[], c=s.chord, nextFirst=slots.slice(k+1).find(x=>x.idx===0);
    const add=(pc,cost,kind)=>{ for(let m=WALK_LO;m<=WALK_HI;m++) if(mod(m-pc)===0) out.push({midi:m, cost, kind}); };
    if(s.idx===0){ add(c.bass, 0, "root"); return out; }
    const tones=new Set(c.tones.map(i=>(c.root+i)%12)), scale=new Set(c.scale.map(i=>(c.root+i)%12));
    const last=s.idx===s.n-1 && nextFirst;
    for(let pc=0;pc<12;pc++){
      if(pc===c.bass && !last){ add(pc, 1.2, "chord"); continue; }   // the root again: rarely
      if(tones.has(pc)) add(pc, .2, "chord");
      else if(scale.has(pc)) add(pc, .9, "pass");
      else if(last && pc===(nextFirst.chord.bass+11)%12) add(pc, 1.4, "chrom");
    }
    for(const x of out){
      const pc=x.midi%12;
      for(const [q,isMel] of s.sounding){
        const iv=mod(q-pc);
        if(iv===1 || iv===11) x.cost+=x.kind==="chord" ? 1.2 : 3;
        else if(iv===6 && isMel && x.kind!=="chord") x.cost+=1.5;
      }
      const iv7=mod(pc-c.root);
      x.seventh=x.kind==="chord" && (iv7===10 || iv7===11) && c.tones.includes(iv7);
    }
    return out;
  });
  const best=cand.map(c=>c.map(()=>({cost:Infinity, from:-1})));
  cand[0].forEach((x,i)=>{ best[0][i]={cost:x.cost+.06*Math.abs(x.midi-WALK_CENTER), from:-1}; });
  for(let k=1;k<cand.length;k++){
    const contiguous=slots[k].beat===slots[k-1].beat+1;
    cand[k].forEach((b,j)=>{
      cand[k-1].forEach((a,i)=>{
        if(best[k-1][i].cost===Infinity) return;
        const d=Math.abs(b.midi-a.midi);
        let c=best[k-1][i].cost+b.cost+.06*Math.abs(b.midi-WALK_CENTER)+(contiguous ? walkLeapCost(d) : .3*walkLeapCost(d));
        if(b.kind==="pass" && d>4) c+=4;                                   // a passing tone: entered within a 3rd …
        if((a.kind==="pass" || a.kind==="chrom") && d>2) c+=4;            // … and left by step
        if(a.seventh && !(b.midi<a.midi && d<=2)) c+=1.5;                  // a 7th falls by step
        if(slots[k].idx===0 && !(d<=2 || d===5 || d===7)) c+=1.2;         // into a chord: a step or the dominant leap
        if(k>=2 && best[k-1][i].from>=0){
          const p=cand[k-2][best[k-1][i].from], d1=a.midi-p.midi, d2=b.midi-a.midi;
          if(Math.abs(d1)>4 && Math.abs(d2)>2 && Math.sign(d1)===Math.sign(d2)) c+=.8;   // two leaps the same way
          if(p.midi===b.midi && d<=2) c+=.6;                                              // D-E-D
          if(d1!==0 && b.midi!==a.midi && Math.sign(d1)!==Math.sign(b.midi-a.midi)) c+=.3; // zigzag
        }
        if(slots[k].idx===1 && b.midi!==a.midi){
          const up=Math.floor(slots[k].beat/slots[k].bpb)%2===0;
          if((b.midi>a.midi)!==up) c+=.8;
        }
        if(c<best[k][j].cost) best[k][j]={cost:c, from:i};
      });
    });
  }
  const line=[];
  let j=best[best.length-1].reduce((bj,x,i,arr)=>x.cost<arr[bj].cost ? i : bj, 0);
  for(let k=best.length-1;k>=0;k--){ line.unshift(cand[k][j]); j=best[k][j].from; }
  return line;
}
// What sounds on each beat (the melody and the chords, without the bass) is read from the jazz notes at this
// tempo, so the line does not change with the tempo or with the melody switched off.
const WALK_BPM=100;
let walkCache={song:null, key:"", line:[]};
// The song's walking line over `chords` (all of them): [{beat, midi, dur (beats), vel}]. Made again only when
// the song, the chords or the key change.
function jazzWalk(chords){
  const key=xp.semis+"|"+song.bpb+"|"+chords.map(u=>[u.s,u.l,u.root||"",u.q||"",u.bass||""].join(",")).join(";");
  if(walkCache.song===song && walkCache.key===key) return walkCache.line;
  const bpb=song.bpb, spb=60/WALK_BPM, b0=chords.length ? chords[0].s-song.pk : 0;
  // the melody and chords as rangeEvents plays them in jazz (the chord lane only)
  const segments=[]; let prevUps=null;
  chords.forEach((u,i)=>{ if(!u.root) return; const v=voicing(u, prevUps); prevUps=v.ups; segments.push({s:u.s, e:u.s+u.l, u, v, next:chords[i+1]}); });
  const rest=DojoCore.patternNotes(DojoCore.expandPattern(rhPattern("jazz", bpb), {segments, from:b0}),
    {bpm:WALK_BPM, origin:b0, swing:{ratio:.62}, resolve:rhResolve});
  addMelody(rest, b0, Infinity, spb, true, true);
  const soundingAt=t=>rest.filter(x=>x.t<=t+.05 && x.t+x.dur>t+.02).map(x=>[mod(x.midi), x.part==="mel"]);
  const lastRoot=chords.reduce((k,u,i)=>u.root ? i : k, -1);
  const slots=[];
  chords.forEach((u,ci)=>{
    if(!u.root) return;
    const end=u.s+u.l, beats=[];
    for(let b=Math.ceil(u.s-1e-6); b<end-1e-6; b++) beats.push(b);
    const final=ci===lastRoot;
    if(final) beats.length=Math.min(beats.length, 1);   // the last chord: its root, held
    const root=mod(rootPc(u.root)+xp.semis), bass=u.bass ? mod(rootPc(u.bass)+xp.semis) : root;
    const tones=Object.keys(Q[u.q].ct).map(Number);
    beats.forEach((b,idx)=>slots.push({beat:b, bpb, idx, n:beats.length, hold:final ? end-b : 0,
      chord:{root, bass, tones, scale:walkScale(tones)}, sounding:soundingAt((b-b0)*spb)}));
  });
  const VEL=bpb===3 ? [1,.86,.88] : [1,.86,.9,.88];
  const line=slots.length ? walkLine(slots).map((x,k)=>({beat:slots[k].beat, midi:x.midi, dur:slots[k].hold || .95, vel:VEL[mod(slots[k].beat, bpb)] ?? .88})) : [];
  walkCache={song, key, line};
  return line;
}
