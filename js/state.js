// App state, saving, undo/redo, and edits to the chord cells.
// ---------- state ----------
// Saving goes through the shared DojoUI.createValue (QUEUE T70): one value per key, JSON, the keys and stored
// strings exactly as before. A fresh one per call, so every get reads the storage as before: the keys grow per
// song (rehamo:p:<song> ...) and resetCourse removes some of them.
function store0(k){ return DojoUI.createValue({key:k}).get(); }
const state = {songId:"twinkle", genre:"basic", pendingGenre:null, chords:[], sel:0, bpm:88, melOn:true, tab:"rev", harm:!!store0("rehamo:harm"), reveal:false, roman:!!store0("rehamo:roman"),
  loop:!!store0("rehamo:loop"), autoPlay:store0("rehamo:autoplay")!==false, laMinor:!!store0("rehamo:la"), mix:Number.isFinite(store0("rehamo:mix"))?store0("rehamo:mix"):50, style:store0("rehamo:style")||"auto",
  // the playback timbres of the three parts (audio.js partTimbre; QUEUE T111)
  timbre:store0("rehamo:timbre")};
let rev = {target:null, chain:[]};   // chain: [{i, prev}] from the target backwards
const openTech = new Set();
let song;
const store = {
  get(k){ return DojoUI.createValue({key:k}).get(); },
  set(k,v){ DojoUI.createValue({key:k}).set(v); },
  remove(k){ DojoUI.createValue({key:k}).remove(); }
};
// ---------- the user's songs (rehamo:songs) ----------
// A deleted song leaves no saves behind. Its keys are rehamo:<id> and rehamo:<kind>…:<id> (plans, key, course
// steps and tasks per genre), so they are found by name rather than listed one by one. Only ids the editor makes
// ("u…") are accepted, so a fixed key can never match.
function removeSongData(id){
  if(!/^u[a-z0-9]+$/.test(id||"")) return;
  const keys=[];
  try{ for(let i=0;i<localStorage.length;i++) keys.push(localStorage.key(i)); }catch(e){ return; }
  keys.filter(k=>k==="rehamo:"+id || (k.startsWith("rehamo:") && k.endsWith(":"+id))).forEach(k=>store.remove(k));
}
// chordsV 2: a bare "dim" in the typed chords is the diminished triad (core 0.6.0, D01). Before, it meant dim7.
// Songs without chordsV were typed in an older version, so their bare "dim" becomes "dim7" once, in the same key
// (older versions read dim7 the same way, so going back to one still works; it simply drops chordsV again).
const CHORDS_V = 2;
const dimTo7 = s => s.replace(/(^|[\s|])([A-G][#b♭♯]?)dim(?=(?:\/[A-Ga-g][#b♭♯]?)?(?:$|[\s|]))/g, "$1$2dim7");
function migrateCustomSongs(){
  const list = store.get("rehamo:songs");
  if(!Array.isArray(list)) return 0;
  let n = 0;
  const out = list.map(d=>{
    if(!d || typeof d!=="object" || d.chordsV>=CHORDS_V) return d;
    n++;
    const nd = {...d, chordsV:CHORDS_V};
    if(typeof d.chords==="string") nd.chords = dimTo7(d.chords);
    if(d.raw && typeof d.raw.chords==="string") nd.raw = {...d.raw, chords:dimTo7(d.raw.chords)};
    return nd;
  });
  if(n) store.set("rehamo:songs", out);
  return n;
}
// The tempo is not saved (as before): each song starts at its own default, and a tempo the user picks is kept
// for that song until the page is closed (tempoMemo), so going back to a song finds it as it was left.
const DEFAULT_BPM = 88, tempoMemo = {};
function songTempo(id){ return tempoMemo[id] ?? (SONGS[id] && SONGS[id].bpm) ?? DEFAULT_BPM; }
function loadSong(id){
  stop(); state.songId=id; song=buildSong(id);
  state.bpm=songTempo(id);
  if(typeof document!=="undefined" && document.getElementById("bpm")){ $("#bpm").value=state.bpm; $("#bpmOut").textContent=state.bpm; }
  const isOrig = n => song.origKey && rootPc(n)===rootPc(song.origKey);
  $("#keySel").innerHTML = KEYS_NOW().map(([n])=>`<option value="${n}">${keyName(n)}${isOrig(n)?"（原調）":""}</option>`).join("");
  xp.name=null; applyKey();
  const fresh = () => state.harm ? emptyUnits() : origUnits();
  // plans (案): kept per song and mode; saves from before plans existed become the first plan
  const sp=store.get(plansKey(id)), saved=store.get(saveKey(id));
  const list = sp && Array.isArray(sp.list) ? sp.list.filter(x=>x && validChords(x.chords)).slice(0,PLAN_MAX) : [];
  if(!list.length) list.push({name:"自分の案", chords: validChords(saved) ? saved : fresh()});
  plans={list, cur:Math.min(Math.max(0, sp&&sp.cur|0), list.length-1)}; cmpPlan=null;
  state.chords = JSON.parse(JSON.stringify(plans.list[plans.cur].chords));
  // the genre is kept per song: carrying the last song's genre over would pair its tasks with a sheet
  // that was never set up for them
  const gs = COURSES[id] ? Object.keys(COURSES[id]).filter(k=>k!=="harm") : [], sg = store.get(genreKey(id));
  if(gs.length) state.genre = gs.includes(sg) ? sg : gs.includes("basic") ? "basic" : gs[0];
  state.pendingGenre = null;
  state.sel=0; rev={target:null, chain:[]}; store.set("rehamo:last", id);
  hist={undo:[], redo:[], last:JSON.stringify(state.chords)}; histButtons();
  $("#editSong").hidden = !song.custom; render();
}
// The key the player chose for this song (or the song's own), as a name of KEYS_NOW.
function chosenKey(){
  const want = store.get("rehamo:key:"+state.songId) || song.home || song.origKey || (isMinor()?"A":"C");
  const kk = KEYS_NOW().find(x=>rootPc(x[0])===rootPc(want));
  return kk?kk[0]:KEYS_NOW()[0][0];
}
// QUEUE T124: while the 入門 tab shows a course, the song is shown, explained and played in C (A minor for a
// minor song) and the key menu is held there; the chosen key (rehamo:key:<id>) is left as it is and comes
// back when the tab is left. Returns whether the key changed, so a caller that redraws only the panel can
// redraw the score too.
// (guide.js is loaded after this file and is left out of some tools, hence the typeof)
const courseInC = () => state.tab==="course" && typeof courseAvail==="function" && courseAvail() && !!courseData();
function applyKey(){
  const inC = courseInC(), k = inC ? (isMinor()?"A":"C") : chosenKey(), sel=$("#keySel");
  sel.value=k; sel.disabled=inC;
  sel.title = inC ? "入門ではハ長調（短調の曲はイ短調）で説明します" : "";
  if(xp.name===k) return false;
  stop(); setKey(k); setGeom();
  return true;
}
const tabKey = () => state.harm?"rehamo:tab:h":"rehamo:tab";
const restoreTab = () => { state.tab = store.get(tabKey()) || (state.harm ? "guide" : "course"); };
const saveKey = id => (state.harm?"rehamo:h:":"rehamo:")+id;
// a saved chord list still fits the song (cells cover exactly the song's beats, qualities known)
const validChords = cs => Array.isArray(cs) && cs.length>0
  && cs.every(u=>u && typeof u.s==="number" && u.l>0 && (u.q===null || Q[u.q]!==undefined))
  && Math.abs(cs.reduce((a,u)=>a+u.l,0)-totalBeats())<1e-6;

// ---------- plans (案) ----------
// Several versions of the chords for one song and mode, to keep and compare. The open plan is
// state.chords; save() copies it back into plans.list[plans.cur]. cmpPlan is the plan shown beside it.
const PLAN_MAX = 5;
const plansKey = id => (state.harm?"rehamo:hp:":"rehamo:p:")+id;
let plans = {list:[], cur:0}, cmpPlan = null;
function storePlans(){ store.set(plansKey(state.songId), plans); }
function switchPlan(k){
  if(k===plans.cur || !plans.list[k]) return;
  stop(); plans.cur=k; if(cmpPlan===k) cmpPlan=null;
  state.chords=JSON.parse(JSON.stringify(plans.list[k].chords));
  rev={target:null, chain:[]}; state.sel=Math.min(state.sel, state.chords.length-1);
  hist={undo:[], redo:[], last:JSON.stringify(state.chords)}; histButtons();
  storePlans(); render();
}
// a new plan starts as a copy of the open one, and the open one becomes the comparison
function newPlan(forcedName, initialChords){
  if(plans.list.length>=PLAN_MAX) return;
  let name = forcedName;
  const used = new Set(plans.list.map(p=>p.name));
  if(!name){
    let k=1; while(used.has(`別案 ${k}`)) k++;
    name = `別案 ${k}`;
  }
  const srcChords = initialChords || state.chords;
  plans.list.push({name, chords:JSON.parse(JSON.stringify(srcChords))});
  const from=plans.cur; switchPlan(plans.list.length-1); cmpPlan=from; render();
}
function deletePlan(k){
  if(plans.list.length<2) return;
  plans.list.splice(k,1);
  if(cmpPlan!=null) cmpPlan = cmpPlan===k ? null : cmpPlan>k ? cmpPlan-1 : cmpPlan;
  const cur = plans.cur===k ? Math.min(k, plans.list.length-1) : plans.cur>k ? plans.cur-1 : plans.cur;
  plans.cur=-1; switchPlan(cur);
}
// the chord of plan k sounding where cell u starts, and whether that plan differs over u's span
const planCells = k => plans.list[k].chords;
function planDiff(k, u){
  const cs=planCells(k), o=cs.find(x=>u.s>=x.s-1e-6 && u.s<x.s+x.l-1e-6);
  return {o, differs: !o || !same(o,u) || !sameCell(o,u)};
}
const emptyUnits = () => Array.from({length:song.nbars},(x,b)=>({s:b*song.bpb, l:song.bpb, root:null, q:null}));
let hist={undo:[], redo:[], last:null};
function save(){
  const snap=JSON.stringify(state.chords);
  if(hist.last!=null && snap!==hist.last){ hist.undo.push(hist.last); if(hist.undo.length>60) hist.undo.shift(); hist.redo=[]; }
  hist.last=snap; histButtons(); keepChords(snap);
}
// The plans hold the saved sheet; the old single save (saveKey) is read only when there are no plans yet,
// so it is written only in that case instead of on every edit.
function keepChords(snap){
  if(plans.list[plans.cur]){ plans.list[plans.cur].chords=JSON.parse(snap); storePlans(); }
  else store.set(saveKey(state.songId), state.chords);
}
function histGo(dir){
  const from=dir<0?hist.undo:hist.redo, to=dir<0?hist.redo:hist.undo; if(!from.length) return;
  stop(); to.push(hist.last); hist.last=from.pop(); state.chords=JSON.parse(hist.last);
  rev={target:null, chain:[]}; state.sel=Math.min(state.sel, state.chords.length-1);
  histButtons(); keepChords(hist.last);
  render();
}
function histButtons(){ $("#undoBtn").disabled=!hist.undo.length; $("#redoBtn").disabled=!hist.redo.length; }
function setChord(i, c, tech){
  const u=state.chords[i], o=origAt(i);
  state.chords[i] = !state.harm && same(c,o) && sameCell(u,o) ? {s:u.s, l:u.l, root:o.root, q:o.q} : {s:u.s, l:u.l, root:c.root, q:c.q, tech};
  if(c.bass && rootPc(c.bass)!==rootPc(c.root)) state.chords[i].bass=c.bass;
  save(); render();
}
const isChanged = i => { const u=state.chords[i]; if(state.harm) return !!u.root; const o=origAt(i); return !same(u,o) || !sameCell(u,o); };
// put back the original chord cells over the span of unit i (undoes splits/merges there)
function restoreOrig(i){
  const u=state.chords[i], a=u.s, b=u.s+u.l;
  const os=song.orig.filter(c=>c.s+c.l>a+1e-6 && c.s<b-1e-6);
  const lo=Math.min(a, ...os.map(c=>c.s)), hi=Math.max(b, ...os.map(c=>c.s+c.l));
  const first=state.chords.findIndex(x=>x.s+x.l>lo+1e-6), last=state.chords.findIndex(x=>x.s>=hi-1e-6);
  const end = last<0 ? state.chords.length : last;
  const repl=song.orig.filter(c=>c.s>=lo-1e-6 && c.s<hi-1e-6).map(c=>({...c}));
  state.chords.splice(first, end-first, ...repl);
  rev={target:null, chain:[]}; state.sel=Math.min(first, state.chords.length-1); save();
}
function shiftRev(from, by){
  if(rev.target!=null && rev.target>=from) rev.target+=by;
  rev.chain.forEach(e=>{ if(e.i>=from) e.i+=by; });
}
function splitUnit(i, quiet){   // quiet: the caller goes on editing and saves once at the end
  const u=state.chords[i]; if(u.l<2) return;
  const a=Math.ceil(u.l/2);
  state.chords.splice(i,1,{...u, l:a},{...u, s:u.s+a, l:u.l-a, tech:u.tech||"分割"});
  shiftRev(i+1,1); if(!quiet) save();
}
function canMerge(i){ const u=state.chords[i], v=state.chords[i+1];
  return v && Math.floor(u.s/song.bpb)===Math.floor(v.s/song.bpb); }
function mergeNext(i){
  if(!canMerge(i)) return;
  const u=state.chords[i], v=state.chords[i+1];
  if(rev.target===i+1 || rev.chain.some(e=>e.i===i+1)) clearRev(false);
  state.chords.splice(i,2,{...u, l:u.l+v.l});
  shiftRev(i+2,-1);
  const m=state.chords[i];   // back to the original cell shape and chord: drop the edit mark
  const om=origAt(i); if(sameCell(m,om) && same(m,om)) state.chords[i]={...om};
  save();
}
function clearRev(restore){
  if(restore) rev.chain.slice().reverse().forEach(e=>{ state.chords[e.i]=e.prev; });
  rev={target:null, chain:[]}; save();
}
