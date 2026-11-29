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
function voicing(c, prevUps){
  const r=mod(rootPc(c.root)+xp.semis), ivs=Object.keys(Q[c.q].ct).map(Number);
  const bass=40+mod(bassPc(c)+xp.semis-4);
  const keepRoot = ivs.length<4 || (c.bass && rootPc(c.bass)!==rootPc(c.root));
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
// the accompaniment styles cellEvents knows; app.js resets a saved style outside these (it would play nothing)
const STYLES = new Set(["plain","jpop","jazz","bossa","neosoul","country","rock"]);
// Light swing delay for eighth-note offbeats in jazz style (~62:38)
function beatTime(beat, b0, spb, t0, isJazz){
  const frac = beat - Math.floor(beat);
  const sw = isJazz && Math.abs(frac-0.5)<0.02 ? 0.12 : 0;
  return t0 + (beat + sw - b0) * spb;
}
function playChordHit(out, ups, t, d, vel=1, strum=0.011){
  ups.forEach((m,k)=>note(out, m, t+k*strum, Math.max(.06, d-k*strum), "chord", vel));
}
// Schedule genre-specific accompaniment patterns inside cell [s, e)
function cellEvents(out, u, nextU, v, s, e, b0, spb, style){
  const bpb=song.bpb, isJazz=style==="jazz";
  const T = b => beatTime(b, b0, spb, 0, isJazz);
  const altBass = v.bass>=45 ? v.bass-5 : v.bass+7;   // 5th below (or above if too low)
  const nextBass = nextU && nextU.root ? 40+mod(bassPc(nextU)+xp.semis-4) : v.bass;
  const bar0 = Math.floor(s/bpb)*bpb;
  const emit = (list, fn) => {
    let hit=0;
    for(let bar=bar0; bar<e-1e-6; bar+=bpb){
      for(const ev of list){
        const b=bar+ev[0];
        if(b<s-1e-6 || b>=e-1e-6) continue;
        const dur=Math.min(ev[1], e-b);
        if(dur<=0.04) continue;
        fn(b, dur, ev); hit++;
      }
    }
    return hit;
  };
  if(style==="plain"){
    const t=T(s), d=(e-s)*spb;
    note(out, v.bass, t, d, "bass", 1);
    playChordHit(out, v.ups, t, d, 1, 0.011);
    return;
  }
  if(style==="bossa"){
    const bPat = bpb===3 ? [[0,1.45,0,1],[1.5,1.4,1,.86]]
      : [[0,1.45,0,1],[1.5,.48,1,.82],[2,1.45,1,.92],[3.5,.48,0,.80]];
    const cPat = bpb===3 ? [[0,1.35,.95],[1.5,.9,.82],[2.5,.48,.76]]
      : [[0,1.35,.95],[1.5,1.35,.85],[3,.9,.84]];
    if(!emit(bPat, (b,d,ev)=>note(out, (Math.abs(b-s)<1e-6 || !ev[2])?v.bass:altBass, T(b), d*spb, "bass", ev[3])))
      note(out, v.bass, T(s), (e-s)*spb, "bass", 1);
    if(!emit(cPat, (b,d,ev)=>playChordHit(out, v.ups, T(b), d*spb, ev[2], 0.014)))
      playChordHit(out, v.ups, T(s), (e-s)*spb, .95, 0.014);
    return;
  }
  if(style==="jazz"){
    // Walking bass (root -> 5th -> 3rd/root -> chromatic approach to next chord's bass)
    const walkNote = (step, isLast) => {
      if(step===0) return v.bass;
      if(isLast && nextU && nextU.root){
        const diff = nextBass - v.bass;
        return diff>0 ? nextBass-1 : nextBass+1;
      }
      if(step===1) return altBass;
      return v.bass + (isMinorish(u.q) ? 3 : 4);
    };
    // 3/4 walks in quarters too (root, 5th, then the 3rd or an approach), as a jazz waltz does
    const bSteps = bpb===3 ? [[0,.95,0,1],[1,.95,1,.86],[2,.95,2,.88]] : [[0,.95,0,1],[1,.95,1,.86],[2,.95,2,.90],[3,.95,3,.88]];
    let bHit=0;
    for(let bar=bar0; bar<e-1e-6; bar+=bpb){
      bSteps.forEach((ev, idx)=>{
        const b=bar+ev[0]; if(b<s-1e-6 || b>=e-1e-6) return;
        const dur=Math.min(ev[1], e-b); if(dur<=0.04) return;
        const isLast = (b+1 >= e-1e-6) && (e-s>=2);
        note(out, Math.abs(b-s)<1e-6 ? v.bass : walkNote(ev[2], isLast), T(b), dur*spb, "bass", ev[3]); bHit++;
      });
    }
    if(!bHit) note(out, v.bass, T(s), (e-s)*spb, "bass", 1);
    const cPat = bpb===3 ? [[0,.75,.92],[1.5,1.2,.84]] : [[0,.7,.92],[1.5,1.25,.85],[3,.7,.78]];
    if(!emit(cPat, (b,d,ev)=>playChordHit(out, v.ups, T(b), Math.max(.08, T(b+d)-T(b)), ev[2], 0.012)))
      playChordHit(out, v.ups, T(s), (e-s)*spb, .9, 0.012);
    return;
  }
  if(style==="country"){
    // Boom-chick (4/4: root on 1, 5th on 3, short chords on 2 & 4; 3/4: waltz boom-chick-chick)
    const bPat = bpb===3 ? [[0,.92,0,1]] : [[0,.92,0,1],[2,.92,1,.92]];
    const cPat = bpb===3 ? [[1,.55,.88],[2,.55,.82]] : [[1,.48,.90],[3,.48,.86]];
    if(!emit(bPat, (b,d,ev)=>note(out, (Math.abs(b-s)<1e-6 || !ev[2])?v.bass:altBass, T(b), d*spb, "bass", ev[3])))
      note(out, v.bass, T(s), (e-s)*spb, "bass", 1);
    if(!emit(cPat, (b,d,ev)=>playChordHit(out, v.ups, T(b), d*spb, ev[2], 0.008)))
      playChordHit(out, v.ups, T(s), Math.min(0.6, e-s)*spb, .9, 0.008);
    return;
  }
  if(style==="neosoul"){
    // Laid-back lush arpeggio strum with mellow offbeat push
    const bPat = bpb===3 ? [[0,1.9,0,1],[2,.95,0,.78]] : [[0,2.3,0,1],[2.5,1.4,0,.82]];
    const cPat = bpb===3 ? [[0,1.9,.95],[2,.95,.75]] : [[0,2.2,.95],[2.5,1.4,.80]];
    if(!emit(bPat, (b,d,ev)=>note(out, v.bass, T(b), d*spb, "bass", ev[3])))
      note(out, v.bass, T(s), (e-s)*spb, "bass", 1);
    if(!emit(cPat, (b,d,ev)=>playChordHit(out, v.ups, T(b), d*spb, ev[2], 0.024)))
      playChordHit(out, v.ups, T(s), (e-s)*spb, .95, 0.024);
    return;
  }
  if(style==="jpop"){
    const bPat = bpb===3 ? [[0,2.8,0,1]] : [[0,1.4,0,1],[1.5,.48,0,.80],[2,1.4,0,.92],[3.5,.48,0,.80]];
    const cPat = bpb===3 ? [[0,.95,.96],[1,.9,.72],[2,.9,.74]] : [[0,.95,.96],[1,.9,.74],[2,.48,.88],[2.5,.48,.76],[3,.9,.80]];
    if(!emit(bPat, (b,d,ev)=>note(out, v.bass, T(b), d*spb, "bass", ev[3])))
      note(out, v.bass, T(s), (e-s)*spb, "bass", 1);
    if(!emit(cPat, (b,d,ev)=>playChordHit(out, v.ups, T(b), d*spb, ev[2], 0.010)))
      playChordHit(out, v.ups, T(s), (e-s)*spb, .95, 0.010);
    return;
  }
  if(style==="rock"){
    // Driving 8th-note bass + punchy chord hits
    const bPat = bpb===3 ? [[0,.46,0,1],[.5,.46,0,.76],[1,.46,0,.88],[1.5,.46,0,.76],[2,.46,0,.92],[2.5,.46,0,.80]]
      : [[0,.46,0,1],[.5,.46,0,.76],[1,.46,0,.88],[1.5,.46,0,.78],[2,.46,0,.94],[2.5,.46,0,.78],[3,.46,0,.88],[3.5,.46,0,.80]];
    const cPat = bpb===3 ? [[0,1.4,1.05],[1.5,.48,.92],[2,.95,.96]]
      : [[0,1.4,1.05],[1.5,.48,.92],[2,.95,.98],[3,.95,.92]];
    if(!emit(bPat, (b,d,ev)=>note(out, v.bass, T(b), d*spb, "bass", ev[3])))
      note(out, v.bass, T(s), (e-s)*spb, "bass", 1);
    if(!emit(cPat, (b,d,ev)=>playChordHit(out, v.ups, T(b), d*spb, ev[2], 0.005)))
      playChordHit(out, v.ups, T(s), (e-s)*spb, 1.02, 0.005);
    return;
  }
}

// All events of cells [from, to) of `chords` (and the melody when melOn), from beat b0 to the end of the last cell,
// with the first note at 0 seconds. o = {bpm, style (one of STYLES), melOn, startBeat?}. Returns {events, b0, b1}.
function rangeEvents(from, to, chords, o){
  const spb=60/o.bpm, b0=o.startBeat ?? chords[from].s-(from===0?song.pk:0), b1=chords[to-1].s+chords[to-1].l;
  const isJazz=o.style==="jazz", out=[];
  let prevUps=null;
  for(let i=from;i<to;i++){ if(!chords[i].root) continue; const u=chords[i], v=voicing(u, prevUps), s=Math.max(u.s,b0), e=u.s+u.l;
    prevUps=v.ups;
    if(e<=s+1e-6) continue;
    cellEvents(out, u, chords[i+1], v, s, e, b0, spb, o.style); }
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
