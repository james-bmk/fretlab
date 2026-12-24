'use strict';
// Bass fill practice: compatible with standard E A D G, including slash-chord bass notes.
const bfModes={simple:[ 'Beginner','Cơ bản'],scale:['Scale-based','Theo âm giai'],arp:['Arpeggio','Rải hợp âm'],chromatic:['Chromatic','Nửa cung']};
const bfScaleModes={major:[0,2,4,5,7,9,11],minor:[0,2,3,5,7,8,10],dorian:[0,2,3,5,7,9,10],mixolydian:[0,2,4,5,7,9,10],lydian:[0,2,4,6,7,9,11],phrygian:[0,1,3,5,7,8,10],locrian:[0,1,3,5,6,8,10]};
const bfDefault={chart:'Dm7 | Fmaj7 | G7 | Cmaj7',key:0,mode:'major',style:'scale',bpm:80,beats:4,division:1,position:5,late:false,loop:false,click:true,variation:0};
let bfDraft=null,bfPickRoot=null,bfPickQuality='',bfPickBass='',bfEditIndex=-1;
let bf={...bfDefault},bfSelected=0,bfError='',bfSource='',bfPlaying=false,bfTimer=null,bfVoiceStops=new Set(),bfActive=-1;
try{const v=JSON.parse(localStorage.getItem('fretlab-bass-fill-v1')||'null');if(v&&bfParse(v.chart).ok)bf={...bfDefault,...v,key:flNumber(v.key,0,11,0,true),mode:flOwn(bfScaleModes,v.mode)?v.mode:'major',style:flOwn(bfModes,v.style)?v.style:'scale',bpm:flNumber(v.bpm,40,220,80),beats:[3,4].includes(v.beats)?v.beats:4,division:v.division===2?2:1,position:flNumber(v.position,0,12,5,true),variation:flNumber(v.variation,0,2,0,true),loop:flBool(v.loop),click:flBool(v.click,true),late:flBool(v.late)};}catch{}
const bfT=(en,vi)=>typeof uiLang!=='undefined'&&uiLang==='vi'?vi:en;
const bfEsc=s=>escapeHTML(s);
const bfMod=n=>(n%12+12)%12;
function bfParse(raw){
 if(typeof raw!=='string'||raw.length>2000)return {ok:false,reason:'length'};
 const tokens=raw.trim().split(/[\s,|]+/).filter(Boolean);
 if(tokens.length<2||tokens.length>32)return {ok:false,reason:'length'};
 const chords=tokens.map(parseSongChord),bad=tokens.filter((_,i)=>!chords[i]);
 return bad.length?{ok:false,reason:'chord',bad}: {ok:true,chords};
}
function bfPersist(){try{localStorage.setItem('fretlab-bass-fill-v1',JSON.stringify(bf))}catch{}}
function bfPositions(pc){const out=[];for(let s=0;s<4;s++)for(let f=0;f<=20;f++){const midi=tuning.bass[s]+f;if(bfMod(midi)===pc)out.push({s,f,midi,pc})}return out}
function bfAnchor(pc,pos){return bfPositions(pc).sort((a,b)=>bfAnchorCost(a,pos)-bfAnchorCost(b,pos))[0]}
function bfAnchorCost(p,pos){return Math.abs(p.f-pos)*1.5+Math.max(0,p.midi-47)*1.25+Math.max(0,35-p.midi)*.08+p.s*.2}
function bfScale(){return bfScaleModes[bf.mode].map(x=>bfMod(x+bf.key))}
function bfDistance(a,b){return Math.min(bfMod(a-b),bfMod(b-a))}
function bfName(c,pc){if(pc===c.bass)return c.bassName;if(c.pcs.includes(pc))return songSpell(c,pc);return songNames[pc]}
function bfRole(c,pc,scale,style){if(pc===c.bass)return 'root';if(c.pcs.includes(pc))return 'chord';return scale.includes(pc)&&style!=='chromatic'?'scale':'passing'}
function bfRoleText(role){return ({root:bfT('Bass / root','Nốt trầm / gốc'),chord:bfT('Chord tone','Nốt hợp âm'),scale:bfT('Scale tone','Nốt âm giai'),passing:bfT('Chromatic','Nốt nửa cung'),target:bfT('Next bass note','Nốt trầm kế tiếp')})[role]}
function bfPlan(c,next,anchor,target,settings){
 const sc=bfScaleModes[settings.mode].map(x=>bfMod(x+settings.key)),n=settings.beats*settings.division,style=settings.style,variation=settings.variation;
 const unique=x=>[...new Set(x)], pool=unique(c.pcs),third=c.pcs.find(p=>[3,4].includes(bfMod(p-c.pc)))??pool[1]??c.bass,fifth=c.pcs.find(p=>[6,7,8].includes(bfMod(p-c.pc)))??pool[1]??c.bass;
 const allowed=style==='scale'?unique([...sc,...pool,c.bass]):unique([...pool,c.bass]);
 const near=allowed.filter(p=>p!==next.bass).sort((a,b)=>bfDistance(a,next.bass)-bfDistance(b,next.bass)||((variation%2?bfMod(a-next.bass):bfMod(next.bass-a))-(variation%2?bfMod(b-next.bass):bfMod(next.bass-b))));
 const approach=style==='chromatic'?bfMod(next.bass+(variation%2?1:-1)):near[0]??c.bass;
 const pitch=[c.bass];
 const fillStart=settings.late?Math.max(1,n-2*settings.division):1;
 for(let i=1;i<n;i++){
  if(i<fillStart){pitch.push(c.bass);continue}
  const k=i-fillStart;
  if(i===n-1){pitch.push(approach);continue}
  if(style==='simple'){pitch.push([fifth,c.bass,third][(k+variation)%3]);continue}
  if(style==='arp'){const tones=pool.filter(p=>p!==c.bass);pitch.push(tones.length?tones[(k+variation)%tones.length]:c.bass);continue}
  if(style==='chromatic'&&i===n-2&&n-fillStart>1){pitch.push(bfMod(next.bass+(variation%2?2:-2)));continue}
  if(style==='chromatic'){pitch.push([third,fifth,c.bass][(k+variation)%3]);continue}
  // Prefer chord notes on the beat, with scale tones on weaker subdivisions.
  const useChord=k%2===0, prev=pitch[pitch.length-1],choices=(useChord?allowed.filter(p=>pool.includes(p)):allowed).filter(p=>p!==prev);
  const ordered=choices.sort((a,b)=>bfDistance(prev,a)-bfDistance(prev,b)||bfDistance(a,approach)-bfDistance(b,approach)||a-b);
  pitch.push(ordered[(variation+k)%Math.min(3,ordered.length)]??c.bass);
 }
 // Dynamic programming picks one real fret for each pitch. The target is fixed to
 // the next bar's starting position so continuous playback doesn't jump octaves.
 const layers=[{p:anchor,cost:0,path:[anchor]}];
 let states=layers;
 for(let i=1;i<pitch.length;i++){
  states=bfPositions(pitch[i]).map(p=>{
   let best=null;
   for(const st of states){const d=Math.abs(p.f-st.p.f)*1.5+Math.abs(p.midi-st.p.midi)*.30+Math.abs(p.s-st.p.s)*.55+Math.max(0,Math.abs(p.f-settings.position)-4)*1.1+Math.max(0,p.midi-52)*.6;const cost=st.cost+d;if(!best||cost<best.cost)best={p,cost,path:[...st.path,p]}}
   return best;
  });
 }
 const best=states.sort((a,b)=>(a.cost+bfMoveCost(a.p,target))-(b.cost+bfMoveCost(b.p,target)))[0];
 return [...best.path.map(p=>({...p,label:bfName(c,p.pc),role:bfRole(c,p.pc,sc,style)})),{...target,label:next.bassName,role:'target'}];
}
function bfMoveCost(a,b){return Math.abs(a.f-b.f)*1.6+Math.abs(a.midi-b.midi)*.45+Math.abs(a.s-b.s)*.5}
function bfAll(){
 const parsed=bfParse(bf.chart);if(!parsed.ok)return [];
 const cs=parsed.chords,anchors=cs.map(c=>bfAnchor(c.bass,bf.position));
 return cs.map((c,i)=>{const j=(i+1)%cs.length;return {c,next:cs[j],notes:bfPlan(c,cs[j],anchors[i],anchors[j],bf)}});
}
function bfApply(raw,source='',index=0){
 const p=bfParse(raw);if(!p.ok){bfError=p.reason==='length'?bfT('Enter between 2 and 32 chords.','Nhập từ 2 đến 32 hợp âm.'):bfT('Unsupported chord: ','Hợp âm chưa hỗ trợ: ')+p.bad.join(', ');const node=$('#bfError');if(node)node.textContent=bfError;return false}
 bfStop(false);bfgSelectedPc=null;bfgSelectedFret=null;bf.chart=raw.trim();bfSource=source;bfSelected=Math.max(0,Math.min(index,p.chords.length-1));bfError='';bfPickerReset();bfPersist();return true;
}


// Click-based chord editor. Edits are staged until Generate so the displayed
// fills never silently correspond to a different chord sequence.
const bfPickRoots=['C','D','E','F','G','A','B','C♯','D♭','D♯','E♭','F♯','G♭','G♯','A♭','A♯','B♭'];
const bfPickQualities=['','m','7','maj7','m7','sus2','sus4','dim','aug','5','6','m6','9','maj9','m9','add9','madd9','m7b5','dim7','mmaj7','7sus4'];
function bfPickerReset(){bfDraft=null;bfPickRoot=null;bfPickQuality='';bfPickBass='';bfEditIndex=-1;}
function bfDraftChords(){if(bfDraft===null)bfDraft=String(bf.chart).trim().split(/[\s,|]+/).filter(Boolean);return bfDraft;}
function bfDraftDirty(){return bfDraftChords().join(' | ')!==String(bf.chart).trim().split(/[\s,|]+/).filter(Boolean).join(' | ')||bfPickRoot!==null;}
function bfPickChange(part,value){
 bfStop(false);
 if(part==='root'){const n=bfPickRoots[Number(value)];if(n)bfPickRoot=n;}
 else if(part==='quality'){const q=bfPickQualities[Number(value)];if(q!==undefined)bfPickQuality=q;}
 else if(part==='bass'){bfPickBass=bfPickRoots.includes(value)?value:'';}
 bfError='';bfRender();
}
function bfPickLabel(){return bfPickRoot===null?'':bfPickRoot+bfPickQuality.replace(/b/g,'♭')+(bfPickBass?'/'+bfPickBass:'');}
function bfPickCancel(){bfPickRoot=null;bfPickQuality='';bfPickBass='';bfEditIndex=-1;bfError='';bfRender();}
function bfPickEdit(i){
 bfStop(false);
 const c=parseSongChord(bfDraftChords()[i]||'');if(!c)return;
 bfEditIndex=i;bfPickRoot=c.rootName;bfPickQuality=c.q;bfPickBass=c.raw.includes('/')?c.bassName:'';bfError='';bfRender();
}
function bfPickCommit(render=true){
 const label=bfPickLabel(),arr=bfDraftChords();if(!label||!parseSongChord(label))return false;
 if(bfEditIndex>=0&&bfEditIndex<arr.length)arr[bfEditIndex]=label;
 else if(arr.length<32)arr.push(label);
 else {bfError=bfT('Maximum 32 chords.','Tối đa 32 hợp âm.');if(render)bfRender();return false;}
 bfPickRoot=null;bfPickBass='';bfEditIndex=-1;bfError='';if(render)bfRender();return true;
}
function bfPickRemove(i){bfStop(false);const arr=bfDraftChords();if(i<0||i>=arr.length)return;arr.splice(i,1);if(bfEditIndex===i){bfPickRoot=null;bfPickBass='';bfEditIndex=-1;}else if(bfEditIndex>i)bfEditIndex--;bfError='';bfRender();}
function bfPickMove(i,delta){bfStop(false);const a=bfDraftChords(),j=i+delta;if(i<0||i>=a.length||j<0||j>=a.length)return;[a[i],a[j]]=[a[j],a[i]];if(bfEditIndex===i)bfEditIndex=j;else if(bfEditIndex===j)bfEditIndex=i;bfRender();}
function bfPickClear(){bfStop(false);bfPickerReset();bfDraft=[];bfError='';bfRender();}
function bfPickGenerate(){
 if(bfPickRoot!==null&&!bfPickCommit(false)){bfRender();return;}
 const arr=bfDraftChords();
 const applied=bfApply(arr.join(' | '));if(applied&&bfgIsGuide())bfgPickerOpen=false;bfRender();if(applied&&bfgIsGuide())document.querySelector('#bfgTransition')?.focus();
}
function bfPicker(){
 const guide=typeof bfg!=='undefined'&&bfgIsGuide();
 const t=bfT,arr=bfDraftChords(),label=bfPickLabel(),editing=bfEditIndex>=0,room=editing||arr.length<32;
 const count=arr.length+(label&&!editing&&room?1:0);
 const rootBtn=(r,i)=>'<button type="button" class="bf-pick-option'+(bfPickRoot===r?' selected':'')+'" aria-pressed="'+(bfPickRoot===r)+'" onclick="bfPickChange(\'root\','+i+')">'+bfEsc(r)+'</button>';
 const qualityBtn=(q,i)=>'<button type="button" class="bf-pick-option'+(bfPickQuality===q?' selected':'')+'" aria-pressed="'+(bfPickQuality===q)+'" onclick="bfPickChange(\'quality\','+i+')">'+(q===''?t('Major','Trưởng'):q==='m'?t('Minor (m)','Thứ (m)'):bfEsc(q.replace(/b/g,'♭')))+'</button>';
 const selected=arr.map((c,i)=>'<div class="bf-pick-slot'+(bfEditIndex===i?' editing':'')+'"><button class="bf-pick-chord" type="button" onclick="bfPickEdit('+i+')" aria-label="'+bfEsc(t('Edit ','Sửa ')+c)+'"><small>'+ (i+1)+'</small><strong>'+bfEsc(c)+'</strong></button><div class="bf-pick-tools"><button type="button" onclick="bfPickMove('+i+',-1)" aria-label="'+t('Move left','Chuyển trái')+'" '+(i===0?'disabled':'')+'>‹</button><button type="button" onclick="bfPickMove('+i+',1)" aria-label="'+t('Move right','Chuyển phải')+'" '+(i===arr.length-1?'disabled':'')+'>›</button><button type="button" onclick="bfPickRemove('+i+')" aria-label="'+bfEsc(t('Remove ','Xóa ')+c)+'">×</button></div></div>').join('<span class="bf-pick-separator" aria-hidden="true">|</span>');
 return '<div class="bf-picker"><div class="bf-pick-top"><strong>'+t('Your chord sequence','Vòng hợp âm của bạn')+'</strong><span class="small">'+arr.length+' / 32</span><button class="linkbtn" type="button" onclick="bfPickClear()" '+(!arr.length&&!label?'disabled':'')+'>'+t('Clear all','Xóa tất cả')+'</button></div><div class="bf-pick-sequence">'+(selected||'<div class="bf-pick-empty">'+t('Choose a root and chord type below to build your progression.','Chọn nốt gốc và loại hợp âm bên dưới để tạo vòng hợp âm.')+'</div>')+'</div><div class="bf-pick-panel"><div><label class="bf-pick-label">'+t('1. Root note','1. Nốt gốc')+'</label><div class="bf-pick-roots">'+bfPickRoots.map(rootBtn).join('')+'</div></div><div><label class="bf-pick-label">'+t('2. Chord type','2. Loại hợp âm')+'</label><div class="bf-pick-quality">'+bfPickQualities.slice(0,12).map(qualityBtn).join('')+'</div><div class="field bf-pick-more"><label for="bfOtherQuality">'+t('More chord types','Loại hợp âm khác')+'</label><select id="bfOtherQuality" onchange="if(this.value!==\'\')bfPickChange(\'quality\',this.value)">'+opts([['',t('Choose…','Chọn…')],...bfPickQualities.slice(12).map((q,i)=>[i+12,q.replace(/b/g,'♭')])],bfPickQualities.indexOf(bfPickQuality)>=12?bfPickQualities.indexOf(bfPickQuality):'')+'</select></div></div><div class="bf-pick-bottom"><div class="field"><label for="bfSlashBass">'+t('Bass note (optional)','Nốt bass (tùy chọn)')+'</label><select id="bfSlashBass" onchange="bfPickChange(\'bass\',this.value)">'+opts([['',t('Same as root','Theo nốt gốc')],...bfPickRoots.map(r=>[r,r])],bfPickBass)+'</select></div><div class="bf-pick-preview"><span class="small">'+(editing?t('Editing chord','Đang sửa hợp âm'):t('Selected chord','Hợp âm đã chọn'))+'</span><strong>'+bfEsc(label||'—')+'</strong></div><button type="button" class="btn secondary" onclick="bfPickCommit()" '+(!label||!room?'disabled':'')+'>'+(editing?t('Update chord','Cập nhật hợp âm'):t('| Add chord','| Thêm hợp âm'))+'</button>'+(label?'<button type="button" class="btn ghost" onclick="bfPickCancel()">'+t('Cancel','Hủy')+'</button>':'')+'</div></div><div class="bf-pick-generate"><span class="small">'+t('Each chord is one bar. Add a chord with |, then choose the next one.','Mỗi hợp âm là một ô nhịp. Bấm | để thêm hợp âm, rồi chọn hợp âm tiếp theo.')+'</span><button type="button" class="btn" onclick="bfPickGenerate()" '+(count<2?'disabled':'')+'>'+(guide?t('Apply chords','Áp dụng hợp âm'):t('Generate','Tạo fill'))+'</button></div>'+(bfDraftDirty()?'<p class="bf-pick-dirty" role="status">'+(guide?t('Apply chords to update the guide.','Áp dụng hợp âm để cập nhật hướng dẫn.'):t('Changes not applied yet. Generate to update the fill below.','Thay đổi chưa áp dụng. Bấm Tạo fill để cập nhật bên dưới.'))+'</p>':'')+'</div>';
}

function bfPreset(i){const charts=['Dm7 | Fmaj7 | G7 | Cmaj7','C | G | Am | F','Dm7 | G7 | Cmaj7','Am | F | C | G','Am7 | D7'];const keys=[0,0,0,9,9],modes=['major','major','major','minor','dorian'];if(bfApply(charts[i])){bf.key=keys[i];bf.mode=modes[i];bfPersist();if(bfgIsGuide())bfgPickerOpen=false;bfRender();if(bfgIsGuide())document.querySelector('#bfgTransition')?.focus()}}
function bfFromBuilder(){
 const entries=builder.items.map(builderEntry).map(e=>e.quality?.label).filter(Boolean);
 if(!bfApply(entries.join(' | '),bfT('Progression builder','Vòng hợp âm'))) {toast(bfT('Create at least two chords first.','Hãy tạo ít nhất hai hợp âm trước.'));return}
 bf.key=builder.key;bf.mode=builder.mode;bf.bpm=builder.bpm;bf.beats=builder.beats===3?3:4;bfPersist();bfgOpenClassic();go('bassfill')
}
function bfFromSong(){
 const s=songCurrent();if(!s)return;
 const all=songTokens(parseSongChart(s.chart)).map(t=>transposeSongChord(t.raw,songTranspose));
 if(all.length<2){toast(bfT('This song needs at least two chords.','Bài hát cần ít nhất hai hợp âm.'));return}
 const start=Math.floor(Math.min(songActive,all.length-2)/31)*31,part=all.slice(start,start+32);
 if(!bfApply(part.join(' | '),String(s.title||bfT('Songbook','Bài hát')),songActive-start)){toast(bfT('Cannot read this song progression.','Không đọc được vòng hợp âm bài này.'));return}
 bf.bpm=Math.max(40,Math.min(220,Number(songBpm)||80));bf.beats=songBeat===3?3:4;
 const songKey=parseSongChord(transposeSongChord(s.key,songTranspose));if(songKey){bf.key=songKey.pc;bf.mode=songKey.q==='m'?'minor':'major';}
 // Song key can be unreliable; keep it editable.
 bfPersist();bfgOpenClassic();go('bassfill')
}
function bfSet(k,v){bfStop(false);if(k==='key')bf.key=flNumber(v,0,11,bf.key,true);else if(k==='mode'&&flOwn(bfScaleModes,v))bf.mode=v;else if(k==='style'&&flOwn(bfModes,v))bf.style=v;else if(k==='bpm')bf.bpm=Math.max(40,Math.min(220,Number(v)||80));else if(k==='beats')bf.beats=Number(v)===3?3:4;else if(k==='division')bf.division=Number(v)===2?2:1;else if(k==='position')bf.position=flNumber(v,0,12,bf.position,true);else if(['loop','click','late'].includes(k))bf[k]=!!v;bfPersist();bfRender();if(bfgIsGuide())document.querySelector({key:'#bfKey',mode:'#bfMode',position:'#bfPosition'}[k]||'#bfgMoreToggle')?.focus()}
function bfSelect(i){if(!Number.isInteger(i)||i<0||i>=(bfParse(bf.chart).chords?.length??0))return;bfStop(false);bfSelected=i;bfgSelectedPc=null;bfgSelectedFret=null;bfRender();(document.querySelector('#bfgTransition')||document.querySelector('.bf-chords button.selected'))?.focus()}
function bfVariation(){bfStop(false);bf.variation=(bf.variation+1)%3;bfPersist();bfRender()}
function bfRender(){if(page==='bassfill'&&$('#view'))$('#view').innerHTML=bfPage()}
function bfDiagram(seq,guide=null){
 const min=Math.max(0,Math.min(...seq.map(p=>p.f))-1),max=Math.min(20,Math.max(min+5,Math.max(...seq.map(p=>p.f))+1)),fs=Array.from({length:max-min+1},(_,i)=>min+i);
 let rows='<div class="bf-fret-head">'+(guide?bfT('Fret','Ngăn'):'Fret')+'</div>'+fs.map(f=>'<div class="bf-fret-head">'+f+([3,5,7,9,12,15,17,19].includes(f)?' ·':'')+'</div>').join('');
 for(let s=3;s>=0;s--){rows+='<div class="bf-string">'+names.bass[s]+(guide&& (s===0||s===3)?'<small>'+ (s===0?bfT('Low','Trầm'):bfT('High','Cao'))+'</small>':'')+'</div>';for(const f of fs){const hits=seq.map((p,i)=>p.s===s&&p.f===f?i:-1).filter(i=>i>=0),p=seq[hits[0]],end=hits.includes(seq.length-1),start=hits.includes(0),cl=start||end?'root':p?.role||'';rows+='<button type="button" class="bf-fret '+(hits.length?'on '+cl:'')+(guide&&end?' bfg-sample-target':'')+'" data-bf-cell="'+s+'-'+f+'" onclick="bfHear('+(tuning.bass[s]+f)+(guide?',-1,'+s+','+f:'')+')" aria-label="'+bfEsc((guide?bfT('String ','Dây ')+names.bass[s]+' · '+bfT('Fret ','Ngăn ')+f:names.bass[s]+' '+f)+' '+(guide?(p?.label||guide.byPc[bfMod(tuning.bass[s]+f)]||songNames[bfMod(tuning.bass[s]+f)]):fullNote(tuning.bass[s]+f))+(guide&&hits.length?' · '+bfT('Steps ','Thứ tự ')+hits.map(i=>i+1).join(', ')+(end?' · '+bfT('Target','Đích'):''):''))+'">'+(p?'<span class="bf-dot"><strong>'+bfEsc(p.label)+'</strong><small>'+hits.map(i=>guide?i+1:i===seq.length-1?'→':i+1).join(' · ')+'</small></span>':'<span class="bf-ghost">'+bfEsc((guide?.byPc[bfMod(tuning.bass[s]+f)])||songNames[bfMod(tuning.bass[s]+f)])+'</span>')+'</button>'}}
 return '<div '+(guide?'id="bfgSampleNeck" aria-label="'+bfT('Numbered bass fretboard','Cần bass đánh số')+'" ':'')+'class="bf-neck-scroll" tabindex="0"><div class="bf-neck" style="--bf-frets:'+fs.length+'">'+rows+'</div></div>';
}
function bfPage(){
 if(typeof bfg!=='undefined'&&bfg.view==='guide')return bfgPage();
 const all=bfAll(),entry=all[Math.min(bfSelected,all.length-1)];if(!entry)return '';
 const {c,next,notes:seq}=entry,scale=bfScale(),outside=c.pcs.filter(p=>!scale.includes(p)),beatLabel=i=>i===seq.length-1?bfT('Next bar','Ô nhịp sau'):String(1+Math.floor(i/bf.division))+(bf.division===2&&i%2?' &':'');
 const field=(id,label,values,value)=>'<div class="field"><label for="'+id+'">'+label+'</label><select id="'+id+'" onchange="bfSet(\''+id.slice(2).toLowerCase()+'\',this.value)">'+opts(values,value)+'</select></div>';
 const t=bfT;
 return heading(t('BASS WORKSHOP','THỰC HÀNH BASS'),t('Bass Fill Builder','Tạo câu bass fill'),t('Build a bass line that leads into the next chord. Follow the numbered frets and hear the result.','Tạo câu bass dẫn tới hợp âm tiếp theo. Đánh theo thứ tự ngăn đàn và nghe kết quả.'))+bfgSwitch()+
 '<section class="card bf-settings"><div class="section-title"><h2>'+t('Chord progression','Vòng hợp âm')+'</h2></div>'+bfPicker()+'<p id="bfError" class="bf-error" role="status">'+bfEsc(bfError)+'</p><div class="bf-presets">'+['Dm7 – Fmaj7 – G7 – Cmaj7','C – G – Am – F','Dm7 – G7 – Cmaj7','Am – F – C – G','Am7 – D7'].map((p,i)=>'<button class="btn secondary" onclick="bfPreset('+i+')">'+p+'</button>').join('')+'</div><p class="small">'+t('Slash chords such as G/B use the selected bass note.','Hợp âm slash như G/B dùng nốt bass đã chọn.')+(bfSource?' · '+bfEsc(bfSource):'')+'</p><div class="bf-controls">'+field('bfKey',t('Key / tonic','Tông / chủ âm'),songNames.map((n,i)=>[i,n]),bf.key)+field('bfMode',t('Scale / mode','Âm giai / mode'),Object.keys(bfScaleModes).map(m=>[m,m==='minor'?t('Natural minor','Thứ tự nhiên'):cap(m)]),bf.mode)+field('bfStyle',t('Fill style','Kiểu fill'),Object.entries(bfModes).map(([k,v])=>[k,t(...v)]),bf.style)+field('bfBeats',t('Beats per chord','Phách mỗi hợp âm'),[3,4],bf.beats)+field('bfDivision',t('Rhythm','Tiết tấu'),[[1,t('Quarter notes','Nốt đen')],[2,t('Eighth notes','Nốt móc đơn')]],bf.division)+field('bfPosition',t('Preferred fret','Vùng ngăn ưu tiên'),[0,3,5,7,9,12],bf.position)+'<div class="field"><label for="bfBpm">BPM</label><input id="bfBpm" type="number" min="40" max="220" value="'+bf.bpm+'" onchange="bfSet(\'bpm\',this.value)"></div></div><div class="bf-checks"><label><input type="checkbox" '+(bf.late?'checked':'')+' onchange="bfSet(\'late\',this.checked)"> '+t('Fill only on last two beats','Chỉ fill ở hai phách cuối')+'</label><label><input type="checkbox" '+(bf.click?'checked':'')+' onchange="bfSet(\'click\',this.checked)"> '+t('Metronome','Máy đếm nhịp')+'</label><label><input type="checkbox" '+(bf.loop?'checked':'')+' onchange="bfSet(\'loop\',this.checked)"> '+t('Loop','Lặp lại')+'</label></div></section>'+
 '<section class="card bf-transition section"><div class="section-title"><h2>'+t('Choose a transition','Chọn đoạn chuyển hợp âm')+'</h2><span class="small">'+t('Last chord returns to first','Hợp âm cuối quay về hợp âm đầu')+'</span></div><div class="bf-chords">'+all.map((e,i)=>'<button type="button" class="'+(bfSelected===i?'selected':'')+'" onclick="bfSelect('+i+')" aria-pressed="'+(bfSelected===i)+'"><small>'+ (i+1)+'</small><strong>'+bfEsc(e.c.label)+'</strong><span>→ '+bfEsc(e.next.label)+'</span></button>').join('')+'</div></section>'+
 '<section class="card section bf-guide"><div class="section-title"><h2>'+bfEsc(c.label)+' → '+bfEsc(next.label)+'</h2><button class="btn secondary" onclick="bfVariation()">'+t('New variation','Đổi câu fill')+' · '+(bf.variation+1)+'/3</button></div><div class="bf-road"><div><span>'+t('START · Beat 1','BẮT ĐẦU · Phách 1')+'</span><strong>'+bfEsc(seq[0].label)+'</strong><small>'+names.bass[seq[0].s]+' · '+t('Fret','Ngăn')+' '+seq[0].f+'</small></div><div><span>'+t('LAND · Next downbeat','NỐT ĐÍCH · Phách 1 tiếp theo')+'</span><strong>'+bfEsc(seq.at(-1).label)+'</strong><small>'+names.bass[seq.at(-1).s]+' · '+t('Fret','Ngăn')+' '+seq.at(-1).f+'</small></div></div><div class="bf-instructions"><p>'+t('Start on the bass note. Play notes in order, then land on the gold target exactly when the next chord begins.','Bắt đầu ở nốt trầm. Đánh các nốt theo số thứ tự, rồi đáp vào nốt vàng đúng lúc hợp âm mới bắt đầu.')+'</p><p>'+t('Chord tones: ','Nốt hợp âm: ')+bfEsc(c.pcs.map(p=>songSpell(c,p)).join(' · '))+'</p>'+(bf.style==='scale'?'<p>'+t('Scale: ','Âm giai: ')+bfEsc(scale.map(p=>songNames[p]).join(' · '))+(outside.length?' · '+t('Some chord tones are outside this scale; they are kept to respect the chord. Check your key.','Một số nốt hợp âm nằm ngoài âm giai; chúng vẫn được giữ để đúng hợp âm. Hãy kiểm tra tông.'):'')+'</p>':'')+'</div>'+bfDiagram(seq)+'<div class="bf-legend"><span><i class="root"></i>'+t('Start / target','Gốc / đích')+'</span><span><i class="chord"></i>'+t('Chord tones','Nốt hợp âm')+'</span><span><i class="scale"></i>'+t('Scale tones','Nốt âm giai')+'</span><span><i class="passing"></i>'+t('Chromatic passing','Nốt chuyển nửa cung')+'</span></div><div class="bf-sequence">'+seq.map((p,i)=>'<button type="button" class="bf-step '+(i===0||p.role==='target'?'root':p.role)+'" data-bf-step="'+i+'" onclick="bfHear('+p.midi+','+i+')" aria-label="'+bfEsc(beatLabel(i)+' '+p.label)+'"><small>'+beatLabel(i)+'</small><strong>'+bfEsc(p.label)+'</strong><span>'+names.bass[p.s]+' · '+p.f+'</span><small>'+bfRoleText(p.role)+'</small></button>').join('')+'</div><div class="bf-transport"><button class="btn" onclick="bfPlay(false)">'+t('Play this fill','Nghe câu fill này')+'</button><button class="btn secondary" onclick="bfPlay(true)">'+t('Play full progression','Nghe cả vòng hợp âm')+'</button><button class="btn secondary" onclick="bfStop()">'+t('Stop','Dừng')+'</button></div><p id="bfStatus" class="small" role="status">'+t('Tap a fret or a note to hear it. Reference bass audio, not a recording.','Chạm ngăn đàn hoặc nốt để nghe. Âm thanh bass mô phỏng, không phải bản thu.')+'</p></section>';
}
function bfFlash(i,p){document.querySelectorAll('.bf-step.active,.bf-fret.active').forEach(x=>x.classList.remove('active'));if(i>=0)document.querySelector('[data-bf-step="'+i+'"]')?.classList.add('active');if(p)document.querySelector('[data-bf-cell="'+p.s+'-'+p.f+'"]')?.classList.add('active');bfActive=i}
function bfSound(m,duration){
 try{const a=audio(),t=a.currentTime,g=a.createGain();g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.18,t+.015);g.gain.exponentialRampToValueAtTime(.0001,t+Math.max(.12,duration));g.connect(a.destination);
 const os=[];let remain=3;for(let h=1;h<=3;h++){const o=a.createOscillator(),v=a.createGain();o.frequency.value=freq(m)*h;v.gain.value=[1,.28,.12][h-1];o.connect(v).connect(g);o.start(t);o.stop(t+duration+.04);os.push(o);o.onended=()=>{o.disconnect();v.disconnect();if(!--remain){g.disconnect();bfVoiceStops.delete(stop)}}}
 const stop=()=>{const now=a.currentTime;g.gain.cancelScheduledValues(now);g.gain.setTargetAtTime(.0001,now,.012);os.forEach(o=>{try{o.stop(now+.05)}catch{}})};bfVoiceStops.add(stop);
 }catch{toast(bfT('Audio unavailable.','Không thể phát âm thanh.'))}
}
function bfHear(m,i=-1,s=-1,f=-1){bfStop(false);bfSound(m,.65);const seq=i>=0?(bfgIsGuide()?bfgExample()?.notes:bfAll()[bfSelected]?.notes):null;bfFlash(i,seq?.[i]||(Number.isInteger(s)&&s>=0&&s<4&&Number.isInteger(f)&&f>=0&&f<=20&&tuning.bass[s]+f===m?{s,f}:null));const status=$('#bfStatus');if(bfgIsGuide()&&status)status.textContent=bfT('Single note · tap Listen to hear all steps.','Một nốt · bấm Nghe để nghe đủ các bước.')}
function bfStop(update=true){if(bfTimer!==null){clearTimeout(bfTimer);bfTimer=null}bfPlaying=false;bfActive=-1;bfVoiceStops.forEach(fn=>{try{fn()}catch{}});bfVoiceStops.clear();if(update&&page==='bassfill')bfRender()}
function bfPlay(full){
 bfStop(false);stopSequence();audio();const guide=bfgIsGuide()&&!full,sample=guide?bfgExample():null,all=guide?(sample?[sample]:[]):bfAll();if(!all.length)return;
 const settings=guide?sample.settings:bf,ms=60000/settings.bpm/settings.division,n=settings.beats*settings.division;let bar=guide||full?0:bfSelected,step=0;bfPlaying=true;
 const status=()=>$('#bfStatus');
 function tick(){
  if(!bfPlaying||page!=='bassfill')return;
  const entry=all[bar],p=entry.notes[step];
  if(!guide&&step===0&&bfSelected!==bar){bfSelected=bar;bfRender()}
  bfSound(p.midi,Math.min(1.5,ms/1000*.80));
  if(settings.click&&step%settings.division===0)clickSound(step===0||step===n);
  bfFlash(step,p);if(status())status().textContent=bfT('Playing: ','Đang phát: ')+entry.c.label+' → '+entry.next.label+' · '+p.label;
  if(step===n&&settings.loop&&!full){step=0;bfTimer=setTimeout(tick,ms);return}if(step===n){bfPlaying=false;bfTimer=setTimeout(()=>{bfFlash(-1);if(status())status().textContent=bfT('Finished.','Hoàn thành.');bfTimer=null},ms);return}
  step++;
  if(step===n){
   if(full){const next=(bar+1)%all.length;if(next!==0||settings.loop){bar=next;step=0;}}
   
  }
  bfTimer=setTimeout(tick,ms);
 }
 tick()
}
