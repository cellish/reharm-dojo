// The score: VexFlow engraving plus the app's own overlay, and the main render().
// ---------- render ----------
const $ = s=>document.querySelector(s);
const esc = s=>String(s).replace(/[&<>"]/g, c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
function slotName(i){
  const u=state.chords[i], bar=Math.floor(u.s/song.bpb)+1, beat=fmtDur(u.s%song.bpb)+1;
  if(u.l===song.bpb) return `第${bar}小節`;
  if(u.l===2 && song.bpb===4 && (beat===1||beat===3)) return `第${bar}小節・${beat===1?"前半":"後半"}`;
  return `第${bar}小節 ${beat}拍目（${fmtDur(u.l)}拍）`;
}

// ---------- staff (lead sheet) ----------
// vertical layout of one system, in SVG units: staff top/bottom, degree row, bass row, total height
let HB=86, BASS_Y=95, T=20, B=60, H=86, DEG_Y=78, BEATW=55;
const isNarrow = () => ($("#sheet").clientWidth || 800) < 600;
const barsPerSystem = () => isNarrow()?2:4;
function setGeom(){
  const ps=song.notes.map(n=>staffPos(n.midi).p), maxP=Math.max(...ps), minP=Math.min(...ps);
  BEATW=220/song.bpb; T=Math.max(20,(maxP-38)*5+16); B=T+40;
  DEG_Y=Math.max(B+26, yOf(minP)+18); H=DEG_Y+8;
}
function staffPos(midi){ const d=dnote(midi); return {p:d.oct*7+d.li, li:d.li, alter:d.alter}; }
const yOf = p => B-(p-30)*5;   // E4 (p=30) sits on the bottom line
// ---------- engraving (the shared DojoEngrave) ----------
// The shared engraving part (vendor/dojo-shared/engrave/, VexFlow inside) places noteheads, accidentals,
// beams, ties and rests from a Score (dojo-shared core); this code keeps the app's own overlay (cell
// highlights, degree labels, bass row) and reads where each note landed from the returned geo, through
// DojoEngrave.xAt / edgeAt (the time → x of the old vfMap).
const VF = () => window.VexFlow;
// VexFlow gives each note space growing like factor^(share of the bar); its default (100) lets a long note
// swallow most of a sparse bar, so a gentler factor keeps beat positions closer to where they fall in time.
const VF_SOFTMAX = 10;
const vfOn = () => !!VF() && vfFontOk;   // the score is drawn once VexFlow and its music font are in
let vfFontOk = false, vfFailed = false;
// The song as a Score: one part "m" in the shown key, spelled as dnote spells it (the C frame stays inside
// the app). The pickup becomes the meter's pickup, so positions are start + pickup (core 0.13.0, from 0).
// Events are in start order, notes before rests at the same start; evs[i] is the song note of event i.
const FIFTHS=["Cb","Gb","Db","Ab","Eb","Bb","F","C","G","D","A","E","B","F#","C#"];
const q48 = x => DojoCore.frac(Math.round(x*48), 48);   // durations are multiples of 1/48 of a quarter (triplets, 32nds)
let scoreMemo = null;
// A song with pickupBar (QUEUE T118) shows its pickup as a whole first bar opening with a rest, so the
// systems hold 4 bars each from the start. Only the drawing changes: the song's times, its bar numbers
// (the pickup stays bar "0"), the saved cells and the playback are the same as with a plain pickup.
const padsPickup = () => !!(song.pickupBar && song.pk);
function songScore(){
  if(scoreMemo && scoreMemo.song===song && scoreMemo.xp===xp.name) return scoreMemo;
  const pad=padsPickup(), pk=pad ? song.bpb : (song.pk||0);   // pk: the score time of the song's beat 0
  const evs=[...song.notes.map(n=>({n,start:n.start,dur:n.dur})), ...song.rests.map(r=>({rest:true,start:r.start,dur:r.dur}))]
    .sort((a,b)=>a.start-b.start);
  if(pad) evs.unshift({rest:true, start:-song.bpb, dur:song.bpb-song.pk});
  const events=evs.map(e=>{
    const ev={t:q48(e.start+pk), dur:q48(e.dur), pitches:[]};
    if(!e.rest){ const d=dnote(e.n.midi); ev.pitches=[{step:d.oct*7+d.li, alter:d.alter}];
      if(e.n.tie) ev.tieNext=true; if(e.n.tiedFrom) ev.tieFrom=true; }
    return ev; });
  const meter={beats:song.bpb, beatType:4}; if(pk && !pad) meter.pickup=q48(pk);
  const sc=DojoCore.createScore({meter, keys:{tonic:DojoCore.parsePitchClass(FIFTHS[xp.sig+7]), mode:"major"}});
  sc.parts=[{id:"m", role:"given", clef:"treble", events}];   // always the treble clef (D50)
  return scoreMemo={song, xp:xp.name, sc, evs, pk};
}
// Engraving a system is the slow part of render(), so its result is cached per system. The key holds
// everything that changes the engraving; the selection, the 「着地点から」 marks and the play position are not in
// it, because svg() reads them from state each time it builds the markup.
let VF_CACHE = true;   // false: engrave every time (tools/smoke.py compares both)
const vfCache = new Map(), VF_CACHE_MAX = 32;
function vfSystem(b0,bars,first,last,bps,units){
  const cs=getComputedStyle(document.documentElement), cv=v=>cs.getPropertyValue(v).trim();
  const col={ct:cv("--ct"),tn:cv("--tn"),av:cv("--av"),nc:cv("--nc"),pk:cv("--ink-2"),un:cv("--ink")};
  // the colours are in the key too: they are baked into the note heads and follow the light/dark theme
  const key=JSON.stringify([state.songId, xp.name, bps, b0, HB, T, DEG_Y, Object.values(col), state.laMinor,
    units.map(i=>{ const u=state.chords[i]; return [u.s, u.l, u.root, u.q, u.bass||null]; })]);
  let E = VF_CACHE && vfCache.get(key);
  if(E){ vfCache.delete(key); vfCache.set(key, E); }   // keep recently used systems at the end
  else {
    E = engraveSystem(b0,bars,first,last,bps,col);
    if(VF_CACHE){ vfCache.set(key, E); if(vfCache.size>VF_CACHE_MAX) vfCache.delete(vfCache.keys().next().value); }
  }
  const {geo, heads, inner, pk}=E, sys=geo.systems[0], clefW=sys.clefW, W=geo.W;
  const barW=(sys.bars.find(b=>!b.pickup)||sys.bars[0]).w;
  // song time (pickup notes negative) → x on this system
  const M={x:t=>DojoEngrave.xAt(geo,t+pk), edge:t=>DojoEngrave.edgeAt(geo,t+pk)}, {x, edge}=M;
  const svg = () => {
    let g=""; const cells=[];
    units.forEach(i=>{ const u=state.chords[i], x1=edge(u.s), x2=edge(u.s+u.l); cells.push([+x1.toFixed(1),+x2.toFixed(1),i]);
      g+=`<rect class="hl${i===state.sel?" sel":""}" data-i="${i}" x="${x1}" y="0" width="${x2-x1}" height="${HB}"/>`; });
    g+=`<g class="vfw">${inner}</g>`;
    heads.forEach(h=>{ if(h.rest || h.kind==="pk") return;
      g+=`<text class="deg f-${h.kind}${h.strong?"":" weak"}" x="${h.x}" y="${DEG_Y}" text-anchor="middle">${esc(h.label)}</text>`; });
    if(HB>H){
      g+=`<text class="blab" x="4" y="${BASS_Y}">ベース</text>`;
      units.forEach(k=>{ const u=state.chords[k]; if(!u.root) return; const pv=state.chords[k-1];
        const d = pv&&pv.root ? mod(bassPc(u)-bassPc(pv)) : -1;
        const cls = d===0?"pedal": [1,2,10,11].includes(d)?"step":"";
        g+=`<text class="bnote ${cls}${u.bass?" sl":""}" x="${x(u.s)}" y="${BASS_Y}" text-anchor="middle">${esc(droot(u.bass||u.root))}</text>`; });
    }
    return `<svg viewBox="0 0 ${W} ${HB}" data-cells='${JSON.stringify(cells)}' data-w="${W}" role="img" aria-label="${b0+1}小節目からの旋律">${g}</svg>`;
  };
  return {clefW, W, M, svg, barW};
}
// The role of a song note against its chord cell (colour and degree label); pickup notes are "pk".
function noteRole(e){
  if(e.rest || e.start<0) return {kind:"pk", label:"", strong:false};
  const ui=unitAt(e.start), u=state.chords[ui], r=roleOf(u,e.n.midi,keyAt(e.start));
  return {kind:r.kind, label:r.label, strong: u.root ? isStrong(e.n,u.s,u.l) : skelIdx(ui).has(e.n.idx)};
}
// One system: DojoEngrave's SVG as a string and its geo, plus each drawn note's x and role for the degree
// row. Only plain values, so the result can sit in vfCache.
function engraveSystem(b0,bars,first,last,bps,col){
  const S=songScore(), {sc, evs, pk}=S, pad=padsPickup();
  const style=(pid,i)=>{ const e=evs[i]; if(e.rest) return null; return {key:{fillStyle:col[noteRole(e).kind]||col.un}}; };
  if(!VF_CACHE) DojoEngrave.clearCache();
  const r=DojoEngrave.engrave(sc, {layout:"beats", staves:[{parts:["m"], clef:"treble"}], beatWidth:BEATW,
    system:{from:b0+(pk&&!pad?1:0), count:bars, slots:bps, first, last}, top:T, height:HB,
    keySignature:true, timeSignature:"first", beams:"auto", softmax:VF_SOFTMAX, style});
  const heads=(r.geo.notes.m||[]).map(n=>{ const e=evs[n.ev];
    if(e.rest) return {rest:true, x:n.mid};
    const ro=noteRole(e); return {rest:false, x:n.x, kind:ro.kind, label:ro.label, strong:ro.strong}; });
  // a JSON copy: the cache keeps plain values only (engrave's geo has keys set to undefined, e.g. bars[].pickup)
  return {inner:r.inner, geo:JSON.parse(JSON.stringify(r.geo)), heads, pk};
}
function vfWaitFonts(){
  if(!window.DojoEngrave) return;
  DojoEngrave.whenReady(ok=>{ if(ok && song){ vfFontOk=true; setGeom(); render(); } else { vfFailed=true; render(); } });
}
// Changing only the selection: move the marks on the score instead of rebuilding it, then redo the
// right-hand panel. The whole render() is still used when the score itself may look different.
function selectCell(i){
  const prev=state.sel; state.sel=i;
  const sheet=$("#sheet");
  if(!vfOn() || !sheet.querySelector(`.slot[data-i="${i}"]`)
     || (state.harm && keyOfCell(prev).minor!==keyOfCell(i).minor)){ render(); return; }   // the ラ toggle in #summary may come or go
  sheet.querySelectorAll(".slot.sel, rect.hl.sel").forEach(e=>e.classList.remove("sel"));
  sheet.querySelectorAll(`.slot[data-i="${i}"], rect.hl[data-i="${i}"]`).forEach(e=>e.classList.add("sel"));
  renderInsp();
}
// the comparison plan's chord over cell i, shown on the line above the chord name when it differs
function cmpMark(i){
  const d=planDiff(cmpPlan, state.chords[i]);
  return d.differs ? `<span class="cmpc">${esc(plans.list[cmpPlan].name)} ${d.o&&d.o.root?symH(d.o):"—"}</span>` : "";
}
function renderPlans(){
  const L=plans.list, n=L.length, cur=plans.cur;
  const diffs = cmpPlan!=null ? state.chords.filter(u=>planDiff(cmpPlan,u).differs).length : 0;
  const isMihon = L[cur].name === "見本" || !!L[cur].isExample;
  const canDelete = !isMihon && L.filter(p=>p.name!=="見本").length > 1;
  $("#plansBar").innerHTML = `<span class="tlabel" title="いま楽譜に表示・編集中のアレンジ案です">アレンジ案</span>
    ${L.map((p,k)=>`<button class="btn small plan${k===cur?" on":""}" data-plan="${k}" aria-pressed="${k===cur}" title="${k===cur?"編集中："+esc(p.name):esc(p.name)}">${esc(p.name)}</button>`).join("")}
    ${!isMihon ? `<button class="btn small" id="planRen" title="この案の名前を変えます">✎</button>` : ""}
    ${n<PLAN_MAX?`<button class="btn small" id="planNew" title="いまの案を写して、新しい案を作ります">＋ 新しい案</button>`:""}
    ${n>1?`<label class="chk" style="margin-left:8px">比べる相手 <select id="planCmp" class="btn small"><option value="">なし</option>${L.map((p,k)=>k===cur?"":`<option value="${k}"${k===cmpPlan?" selected":""}>${esc(p.name)}</option>`).join("")}</select></label>`:""}
    ${cmpPlan!=null?`<span style="margin-left:4px">違う枠 <b>${diffs}</b></span><button class="btn small" id="planPlayCmp">${play&&play.mode==="plan"?"■ 停止":`▶ ${esc(L[cmpPlan].name)}を再生`}</button>`:""}
    <span class="sp"></span>
    ${canDelete?`<button class="btn small warn" id="planDel">${esc(L[cur].name)}を削除</button>
      <span class="confirm" id="planDelConfirm" hidden>${esc(L[cur].name)}を削除しますか？
        <button class="btn small warn" id="planDelYes">削除</button><button class="btn small" id="planDelNo">やめる</button></span>`:""}`;
  if(typeof renderSrcSeg==="function") renderSrcSeg();   // the play bar's 原曲 | いまの案 follows the plans
}
function render(){
  $("#songSel").value=state.songId;
  applyKey();   // the 入門 tab holds the key at C (T124); any way into or out of the tab ends in a render
  const n=state.chords.length, bpb=song.bpb, nb=song.nbars, bps=barsPerSystem();
  $("#sheet").classList.toggle("narrow", isNarrow());
  const chainSet=new Set(rev.chain.map(e=>e.i));
  const cOn = state.tab==="course" && courseAvail() && !!courseData(), cMarks = cOn ? courseMarks() : new Set();
  const showBass = state.chords.some(u=>u.bass) || (!state.harm && ((cOn && cStepId()==="bass") || (state.tab==="guide" && rflow()==="bass")));
  BASS_Y = DEG_Y+17; HB = showBass ? DEG_Y+24 : H;
  const gs = (!state.harm && state.tab==="guide" && !cOn) ? rflow() : null;
  const canSet = new Set(TECH[gs] ? state.chords.map((u,k)=>k).filter(k=>rStepUsable(gs,k)) : []);
  $("#legendCan").hidden = !canSet.size;
  let html="", cnt={good:0,ok:0,bad:0,none:0}, changed=0, match=0, fnMatch=0;
  const ready=vfOn();
  if(!ready) html=`<p class="hint sheetmsg">${vfFailed||!VF() ? "楽譜を描く部品（VexFlow）を読み込めませんでした。通信の状態を確かめて、ページを読み込み直してください。" : "楽譜を準備しています…"}</p>`;
  // with a padded pickup (padsPickup), b0 counts the drawn bars, the pickup bar being 0; song bar = b0-1
  const pb=padsPickup()?1:0, nd=nb+pb;
  for(let b0=0; ready && b0<nd; b0+=bps){
    const bars=Math.min(bps,nd-b0), first=b0===0, last=b0+bars>=nd, sys0=(b0-pb)*bpb, sys1=(b0-pb+bars)*bpb, pad=(bps-bars)*bpb;
    const units=state.chords.map((u,i)=>i).filter(i=>state.chords[i].s>=sys0-1e-6 && state.chords[i].s<sys1-1e-6);
    const L=vfSystem(b0,bars,first,last,bps,units), clefW=L.clefW, M=L.M;
    // the padded pickup bar has no cell: an empty column of its drawn width
    const pkCol = pb && first ? `${(M.edge(0)-clefW).toFixed(2)}fr ` : "";
    html+=`<div class="sys" style="grid-template-columns:${clefW}fr ${pkCol}${units.map(i=>{ const u=state.chords[i]; return `${(M.edge(u.s+u.l)-M.edge(u.s)).toFixed(2)}fr`; }).join(" ")}${pad?` ${pad/bpb*L.barW}fr`:""}"><span class="lead">${pb ? (first ? "" : b0) : b0+1}</span>${pkCol?`<span style="grid-row:1" aria-hidden="true"></span>`:""}`;
    units.forEach(i=>{
      const c=state.chords[i], o=origAt(i), v=verdict(rolesFor(c,i));
      cnt[v]++; const mod_=isChanged(i); if(mod_) changed++; if(state.harm && same(c,o)) match++;
      else if(state.harm && state.reveal && c.root){ const K=keyAt(c.s), A=analyze(c,K); if(A.fn && A.fn===analyze(o,K).fn) fnMatch++; }
      const cls = (canSet.has(i)?" can":"")+(i===state.sel?" sel":"")+(i===rev.target?" tgt":"")+(chainSet.has(i)?" chain":"")+(cMarks.has(i)?" task":"")+(c.l<=1?" small":"");
      html+=`<button class="slot${cls}" data-i="${i}" aria-label="${slotName(i)} ${esc(sym(c))}">
        <span class="orig">${cmpPlan!=null ? cmpMark(i) : state.harm ? (state.reveal?`<span class="ans${same(c,o)?" hit":""}">原曲 ${symH(o)}</span>`:esc(c.tech||"")) : (mod_?`<s>${symH(o)}</s> ${esc(c.tech||"")}`:"")}</span>
        <span class="chord">${symH(c)}<i class="dot ${v}"></i></span>${state.roman?`<span class="rom">${c.root?esc(analyze(c,keyAt(c.s),state.chords[i+1]).roman):"&nbsp;"}</span>`:""}
      </button>`;
    });
    html+=L.svg()+`</div>`;
  }
  $("#sheet").innerHTML=html;
  renderPlans();
  $("#summary").innerHTML = state.harm ? `<span>コードを置いた枠 <b>${changed}</b> / ${n}</span>
    <span class="pill good">○ ${cnt.good}</span><span class="pill ok">△ ${cnt.ok}</span><span class="pill bad">✕ ${cnt.bad}</span>
    <label class="chk"><input type="checkbox" id="revealOn" ${state.reveal?"checked":""}>原曲のコードを見る</label>
    <label class="chk"><input type="checkbox" id="romanOn" ${state.roman?"checked":""}>度数を表示</label>
    ${isMinor() || keyOfCell(state.sel).minor ? `<label class="chk"><input type="checkbox" id="laOn" ${state.laMinor?"checked":""}>短調はラから読む</label>` : ""}
    ${state.reveal&&cmpPlan==null?`<span>原曲と同じ：<b>${match}</b> 枠、同じ機能：<b>${fnMatch}</b> 枠（違っていても、合っていれば正解です）</span>`:""}` :
    `<span>置き換え <b>${changed}</b> / ${n} か所</span>
    <span class="pill good">○ ${cnt.good}</span><span class="pill ok">△ ${cnt.ok}</span><span class="pill bad">✕ ${cnt.bad}</span>
    <span>${cnt.bad? "赤い点の枠は、骨格の音（強拍や長い音）がコードとぶつかっています。":"骨格の音がぶつかっている枠はありません。"}</span>
    <label class="chk"><input type="checkbox" id="romanOn" ${state.roman?"checked":""}>度数を表示</label>`;
  renderInsp();
}
