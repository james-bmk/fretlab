'use strict';
// Phase 2: a blank, monophonic editor. Only explicit user selections become notes.
const bfeKey='fretlab-bass-editor-v1',bfeLimit=40,bfeHistoryLimit=60;
const bfeT=(en,vi)=>bfT(en,vi);
const bfeCopy=v=>JSON.parse(JSON.stringify(v));
function bfeEmpty(beats,division){return Array(beats*division+1).fill(null)}
function bfeValidNote(v){return v&&v.kind==='note'&&Number.isInteger(v.s)&&v.s>=0&&v.s<4&&Number.isInteger(v.f)&&v.f>=0&&v.f<=20}
// Optional duration in sixteenth-note units; older records imply one grid cell.
function bfeCell(v,division){return bfeValidNote(v)?{kind:'note',s:v.s,f:v.f,...([1,2,4].includes(v.ticks)&&v.ticks!==4/division?{ticks:v.ticks}:{})}:v?.kind==='rest'?{kind:'rest'}:null}
function bfeTicks(v,division){return [1,2,4].includes(v?.ticks)?v.ticks:4/division}
function bfeDurationTicks(d,i){
 const v=d.slots[i];if(!bfeValidNote(v))return 0;
 let ticks=bfeTicks(v,d.division);for(let j=i+1;j<d.slots.length&&(j-i)*4/d.division<ticks;j++)if(d.slots[j]){ticks=(j-i)*4/d.division;break}
 return ticks;
}
function bfeHeld(d,i){if(d.slots[i])return false;for(let j=i-1;j>=0;j--)if(d.slots[j])return bfeDurationTicks(d,j)>(i-j)*4/d.division;return false}
function bfeName(v){return typeof v==='string'?v.trim().slice(0,80):''}
function bfeSource(i){
 const cs=bfParse(bf.chart).chords||[],index=Math.max(0,Math.min(Number.isInteger(i)?i:0,cs.length-1));
 const c=cs[index],next=cs[(index+1)%cs.length];
 return {current:c?.label||'C',next:next?.label||'G',key:bf.key,mode:bf.mode,tonic:bfg.tonic,genre:bfg.genre};
}
function bfeDefault(){
 const beats=bf.beats===3?3:4,division=bf.division===2?2:1;
 return {name:'',...bfeSource(bfSelected),beats,division,bpm:bf.bpm,position:Math.max(0,Math.min(14,bf.position-2)),slots:bfeEmpty(beats,division)};
}
function bfeSanitize(v,fallback=bfeDefault()){
 const beats=[3,4].includes(v?.beats)?v.beats:fallback.beats,division=[1,2,4].includes(v?.division)?v.division:fallback.division;
 const key=flNumber(v?.key,0,11,fallback.key,true),mode=flOwn(bfScaleModes,v?.mode)?v.mode:fallback.mode;
 const tonic=bfgTonicAliases[key].includes(v?.tonic)?v.tonic:'auto';
 const current=parseSongChord(v?.current),next=parseSongChord(v?.next);
 const slots=bfeEmpty(beats,division).map((_,i)=>bfeCell(Array.isArray(v?.slots)?v.slots[i]:null,division));
 return {name:bfeName(v?.name),current:current?.label||fallback.current,next:next?.label||fallback.next,key,mode,tonic,genre:flOwn(bfgGenres,v?.genre)?v.genre:fallback.genre,beats,division,bpm:flNumber(v?.bpm,40,220,fallback.bpm,true),position:flNumber(v?.position,0,14,fallback.position,true),slots};
}
function bfeRead(raw){
 const draftDefault=bfeSanitize(bfeDefault());
 if(typeof raw!=='string'||raw.length>180000)return {draft:draftDefault,saved:[],activeId:null};
 try{
  const v=JSON.parse(raw),seen=new Set(),saved=[];
  if(Array.isArray(v?.saved))for(const item of v.saved.slice(0,bfeLimit)){
   if(!item||!Number.isInteger(item.id)||item.id<1||item.id>1000000000||seen.has(item.id)||!item.draft||typeof item.draft!=='object'||!bfeName(item.draft.name))continue;
   if(!parseSongChord(item.draft.current)||!parseSongChord(item.draft.next))continue;
   const d=bfeSanitize(item.draft,draftDefault);
   if(!d.slots.some(bfeValidNote))continue;
   seen.add(item.id);saved.push({id:item.id,draft:d});
  }
  return {draft:v?.draft&&typeof v.draft==='object'?bfeSanitize(v.draft,draftDefault):draftDefault,saved,activeId:seen.has(v?.activeId)?v.activeId:null};
 }catch{return {draft:draftDefault,saved:[],activeId:null}}
}
// Only the open draft is tab-local. Every write reads the current saved library.
let bfeState=null,bfeCursor=0,bfeUndoStack=[],bfeRedoStack=[],bfeMessage='',bfeStorageError=false;
let bfeActiveRecord=null,bfeRecoveryRaw=null,bfeRecoveryKey=null,bfeRecoveryNotice=false,bfeConflict=false,bfeDisplayedSaved=null;
const bfeRecord=(state,id)=>state.saved.find(x=>x.id===id);
const bfeFingerprint=item=>item?JSON.stringify(item):null;
function bfeLatest(){
 try{
  const raw=localStorage.getItem(bfeKey),state=bfeRead(raw);let damaged=false;
  if(raw!==null){try{damaged=raw.length>180000||JSON.stringify(JSON.parse(raw))!==JSON.stringify(state)}catch{damaged=true}}
  return {raw,state,damaged};
 }catch{bfeStorageError=true;return null}
}
function bfeInit(){
 if(bfeState)return;
 const latest=bfeLatest();bfeState=latest?.state||bfeRead(null);
 bfeActiveRecord=bfeFingerprint(bfeRecord(bfeState,bfeState.activeId));
}
function bfeRefresh(latest=bfeLatest()){
 if(!latest)return false;
 bfeState.saved=latest.state.saved;
 bfeConflict=bfeState.activeId!==null&&bfeFingerprint(bfeRecord(bfeState,bfeState.activeId))!==bfeActiveRecord;
 return true
}
function bfeBackup(latest){
 if(!latest.damaged)return true;
 if(bfeRecoveryRaw===latest.raw&&bfeRecoveryKey&&localStorage.getItem(bfeRecoveryKey)===latest.raw)return true;
 const prefix='fretlab-bass-editor-recovery-'+Date.now();let key=prefix,i=0;
 while(localStorage.getItem(key)!==null)key=prefix+'-'+(++i);
 localStorage.setItem(key,latest.raw);
 if(localStorage.getItem(key)!==latest.raw)throw Error('Recovery copy not saved');
 bfeRecoveryRaw=latest.raw;bfeRecoveryKey=key;bfeRecoveryNotice=true;return true;
}
function bfeWrite(state,latest){
 try{
  if(!latest||localStorage.getItem(bfeKey)!==latest.raw)throw Error('Concurrent write');
  bfeBackup(latest);
  if(localStorage.getItem(bfeKey)!==latest.raw)throw Error('Concurrent write');
  localStorage.setItem(bfeKey,JSON.stringify(state));bfeStorageError=false;return true;
 }catch{bfeStorageError=true;return false}
}
// Serialize all editor writes across cooperating tabs when Web Locks is available
// (HTTPS). Older browsers retain the fresh-read + conflict-check fallback.
function bfeWithLock(fn){
 const locks=typeof navigator!=='undefined'?navigator.locks:null;
 if(!locks?.request)return fn();
 const failed=()=>{bfeStorageError=true;if(page==='bassfill'&&bfg.view==='editor'&&document.activeElement?.id!=='bfe-name')bfeRender();return false};
 try{return locks.request(bfeKey,fn).catch(failed)}catch{return failed()}
}
function bfeStore(){return bfeWithLock(bfeStoreNow)}
function bfeStoreNow(){
 const latest=bfeLatest();if(!bfeRefresh(latest))return false;
 // Do not persist a stale association to an externally changed/deleted record.
 const ok=bfeWrite({...bfeState,activeId:bfeConflict?null:bfeState.activeId},latest);
 const el=document.querySelector('#bfeStorageStatus');if(el)el.textContent=bfeStatusText();
 return ok;
}
function bfeFocusSelector(){
 const a=document.activeElement;if(!a)return null;
 if(/^bfe-[a-zA-Z0-9-]+$|^bfeUndo$|^bfeRedo$/.test(a.id||''))return '#'+a.id;
 if(/^\d+$/.test(a.dataset?.bfeStep||''))return '[data-bfe-step="'+a.dataset.bfeStep+'"]';
 if(/^\d-\d+$/.test(a.dataset?.bfeFret||''))return '[data-bfe-fret="'+a.dataset.bfeFret+'"]';
 return null;
}
function bfeStorageChanged(event){
 if(!bfeState||event.key!==bfeKey)return;
 const before=JSON.stringify(bfeState.saved),conflict=bfeConflict;
 if(!bfeRefresh())return;
 // Other tabs' draft autosaves don't justify rerendering this tab's editor.
 if((before!==JSON.stringify(bfeState.saved)||conflict!==bfeConflict)&&page==='bassfill'&&bfg.view==='editor'&&!bfPlaying&&document.activeElement?.id!=='bfe-name')bfeRender(bfeFocusSelector())
}
window.addEventListener?.('storage',bfeStorageChanged);
function bfeStatusText(){return bfeMessage+(bfeRecoveryNotice?' '+bfeT('A recovery copy of unreadable data is stored in this browser. Do not clear site storage.','Đã giữ bản khôi phục dữ liệu lỗi trong trình duyệt. Không xóa dữ liệu trang.'):'')+(bfeConflict?' '+bfeT('The open saved fill changed in another tab. Save as new to keep this draft.','Fill đã lưu thay đổi ở tab khác. Chọn Lưu thành bản mới để giữ bản nháp.'):'')+(bfeStorageError?' '+bfeT('Storage unavailable; current changes may be lost on reload.','Không thể ghi bộ nhớ; thay đổi hiện tại có thể mất khi tải lại.'):'')}
function bfeRender(focus){
 const scroll=document.querySelector('#bfeNeck')?.scrollLeft||0,slotScroll=document.querySelector('.bfe-slots')?.scrollLeft||0;bfRender();
 const neck=document.querySelector('#bfeNeck');if(neck)neck.scrollLeft=scroll;const slots=document.querySelector('.bfe-slots');if(slots)slots.scrollLeft=slotScroll;
 if(focus){
  const target=document.querySelector(focus);
  const fallback=focus==='#bfeUndo'?'#bfeRedo':focus==='#bfeRedo'?'#bfeUndo':'#bfe-library-title';
  const other=document.querySelector(fallback);
  const el=target&&!target.disabled?target:other&&!other.disabled?other:document.querySelector(bfeCursorFocus());
  el?.focus({preventScroll:true});
  if(el?.dataset?.bfeStep!==undefined&&slots){const r=el.getBoundingClientRect(),outer=slots.getBoundingClientRect();if(r.left<outer.left)slots.scrollLeft+=r.left-outer.left;else if(r.right>outer.right)slots.scrollLeft+=r.right-outer.right}
 }
}
function bfeStatus(message,focus){bfeMessage=message;bfeRender(focus)}
function bfeCommit(d,focus){
 bfeInit();const next=bfeSanitize(d);
 if(JSON.stringify(next)===JSON.stringify(bfeState.draft)){bfeRender(focus);return false}
 bfStop(false);bfeUndoStack.push(bfeCopy(bfeState.draft));if(bfeUndoStack.length>bfeHistoryLimit)bfeUndoStack.shift();bfeRedoStack=[];
 bfeState.draft=next;bfeCursor=Math.min(bfeCursor,next.slots.length-1);bfeMessage='';bfeStore();bfeRender(focus);return true;
}
function bfeCursorFocus(){return '[data-bfe-step="'+bfeCursor+'"]'}
function bfeSelect(i){bfeInit();if(!Number.isInteger(i)||i<0||i>=bfeState.draft.slots.length)return;bfStop(false);bfeCursor=i;bfeMessage='';bfeRender(bfeCursorFocus())}
function bfePut(s,f){
 bfeInit();const cell={kind:'note',s,f};if(!bfeValidNote(cell))return;
 const d=bfeCopy(bfeState.draft);d.slots[bfeCursor]=cell;bfeCommit(d,'[data-bfe-fret="'+s+'-'+f+'"]');
}
function bfeSetCell(kind){
 bfeInit();if(!['rest','empty'].includes(kind))return;
 const d=bfeCopy(bfeState.draft);d.slots[bfeCursor]=kind==='rest'?{kind:'rest'}:null;bfeCommit(d,bfeCursorFocus())
}
function bfeMove(delta){
 bfeInit();if(![-1,1].includes(delta))return;const d=bfeCopy(bfeState.draft),j=bfeCursor+delta;
 if(j<0||j>=d.slots.length||!d.slots[bfeCursor])return;
 [d.slots[bfeCursor],d.slots[j]]=[d.slots[j],d.slots[bfeCursor]];bfeCursor=j;bfeCommit(d,bfeCursorFocus())
}
function bfeDuplicate(){
 bfeInit();const d=bfeCopy(bfeState.draft),cell=d.slots[bfeCursor];if(!cell)return;
 const j=d.slots.findIndex((v,i)=>i>bfeCursor&&v===null);
 if(j<0){bfeStatus(bfeT('No later empty slot. Remove a slot first.','Không còn ô trống phía sau. Hãy xóa một ô trước.'));return}
 d.slots[j]=bfeCopy(cell);bfeCursor=j;bfeCommit(d,bfeCursorFocus())
}
function bfeUndo(redo=false){
 bfeInit();const from=redo?bfeRedoStack:bfeUndoStack,to=redo?bfeUndoStack:bfeRedoStack;if(!from.length)return;
 bfStop(false);to.push(bfeCopy(bfeState.draft));bfeState.draft={...from.pop(),name:bfeState.draft.name};bfeCursor=Math.min(bfeCursor,bfeState.draft.slots.length-1);bfeMessage='';bfeStore();bfeRender(redo?'#bfeRedo':'#bfeUndo')
}
// Exact beat conversion only. Reject edits that would discard or quantize authored notes/rests.
function bfeResize(d,beats,division){
 const slots=bfeEmpty(beats,division),oldEnd=d.slots.length-1,newEnd=slots.length-1;
 for(let i=0;i<=oldEnd;i++){
  if(!d.slots[i])continue;
  const j=i===oldEnd?newEnd:i*division/d.division;
  if(!Number.isInteger(j)||j<0||j>newEnd||(i!==oldEnd&&j===newEnd)||slots[j])return null;
  const cell=d.slots[i];slots[j]=bfeValidNote(cell)?bfeCell({...cell,ticks:bfeTicks(cell,d.division)},division):bfeCopy(cell);
 }
 return {...d,beats,division,slots};
}
function bfeSetting(k,value){
 bfeInit();let d=bfeCopy(bfeState.draft);
 if(k==='beats'||k==='division'){
  const v=Number(value);if(!(k==='beats'?[3,4]:[1,2,4]).includes(v))return;
  const changed=bfeResize(d,k==='beats'?v:d.beats,k==='division'?v:d.division);
  if(!changed){bfeStatus(bfeT('Grid change would move or remove authored slots. Clear conflicting slots first.','Đổi lưới sẽ làm lệch hoặc mất ô đã nhập. Hãy xóa các ô xung đột trước.'),'#bfe-'+k);return}d=changed;
 }else if(k==='bpm')d.bpm=flNumber(value,40,220,d.bpm,true);
 else if(k==='position')d.position=flNumber(value,0,14,d.position,true);
 else if(k==='genre'&&flOwn(bfgGenres,value))d.genre=value;
 else if(k==='key'){d.key=flNumber(value,0,11,d.key,true);d.tonic='auto'}
 else if(k==='mode'&&flOwn(bfScaleModes,value))d.mode=value;
 else if(k==='name'){bfeDraftName(value);return}
 else return;
 bfeCommit(d,'#bfe-'+k)
}
// Avoid replacing the DOM during text entry: a blur before Save must not swallow its click.
function bfeDraftName(value){
 bfeInit();bfeState.draft.name=bfeName(value);bfeStore();
}
function bfeUseTransition(value){
 bfeInit();const i=Number(value),cs=bfParse(bf.chart).chords||[];if(!Number.isInteger(i)||i<0||i>=cs.length)return;
 bfeCommit({...bfeState.draft,...bfeSource(i)},'#bfe-transition');
}
function bfeFromGuide(){
 bfeInit();const next={...bfeState.draft,...bfeSource(bfSelected)};
 if(JSON.stringify(next)!==JSON.stringify(bfeState.draft))bfeCommit(next);
 bfgSet('view','editor');
}
function bfeClear(){
 bfeInit();const d=bfeCopy(bfeState.draft);d.slots=bfeEmpty(d.beats,d.division);bfeCursor=0;bfeCommit(d,bfeCursorFocus())
}
function bfeNew(){
 bfeInit();if(bfeDirty()&&!confirm(bfeT('Start a blank draft? Save the current fill first if needed.','Tạo bản nháp trống? Hãy lưu fill hiện tại trước nếu cần.')))return;
 bfStop(false);const draft=bfeSanitize(bfeDefault());bfeState={...bfeState,draft,activeId:null};bfeActiveRecord=null;bfeConflict=false;bfeUndoStack=[];bfeRedoStack=[];bfeCursor=0;bfeMessage='';bfeStore();bfeRender('#bfe-name')
}
function bfeLibraryConflict(){
 bfeStatus(bfeT('This saved fill changed in another tab. Open the latest copy or save your draft as new.','Fill đã thay đổi ở tab khác. Mở bản mới nhất hoặc lưu bản nháp thành bản mới.'),'#bfe-save-new');
}
function bfePersistLibrary(next,latest,message,focus,preserveConflict=false){
 const stale=preserveConflict&&bfeConflict&&next.activeId!==null;
 if(!bfeWrite(stale?{...next,activeId:null}:next,latest)){bfeRefresh();bfeStatus(bfeT('Storage unavailable or changed. Library not changed; retry after checking the latest copies.','Bộ nhớ không khả dụng hoặc vừa thay đổi. Thư viện chưa được ghi; hãy kiểm tra bản mới nhất rồi thử lại.'),focus);return false}
 bfeState=next;if(!stale){bfeActiveRecord=bfeFingerprint(bfeRecord(next,next.activeId));bfeConflict=false}bfeStatus(message,focus);return true
}
function bfeSave(asNew=false){
 bfeInit();const draft=bfeCopy(bfeState.draft),name=bfeName(draft.name);
 if(!name||!draft.slots.some(bfeValidNote)){bfeStatus(bfeT('Enter a name and at least one note before saving.','Nhập tên và ít nhất một nốt trước khi lưu.'),'#bfe-name');return}
 const activeId=bfeState.activeId,activeRecord=bfeActiveRecord;
 return bfeWithLock(()=>{
 if(JSON.stringify(draft)!==JSON.stringify(bfeState.draft)||activeId!==bfeState.activeId||activeRecord!==bfeActiveRecord){bfeStatus(bfeT('The draft changed while waiting to save. Please retry.','Bản nháp đã thay đổi trong lúc chờ lưu. Hãy thử lại.'),'#bfe-save');return}
 const latest=bfeLatest();if(!bfeRefresh(latest)){bfeStatus(bfeT('Storage unavailable.','Không thể đọc bộ nhớ.'),'#bfe-save');return}
 if(!asNew&&bfeConflict){bfeLibraryConflict();return}
 const next=bfeCopy(bfeState);let id=asNew?null:next.activeId;
 if(!next.saved.some(x=>x.id===id)){
  if(next.saved.length>=bfeLimit){bfeStatus(bfeT('Library full (40 fills). Delete one first.','Thư viện đầy (40 fill). Hãy xóa một fill trước.'),'#bfe-library-title');return}
  id=1;while(next.saved.some(x=>x.id===id))id++;
  next.saved.push({id,draft})
 }else next.saved=next.saved.map(x=>x.id===id?{id,draft}:x);
 next.activeId=id;return bfePersistLibrary(next,latest,bfeT('Fill saved on this device.','Đã lưu fill trên thiết bị này.'),'#bfe-save')
 })
}
function bfeLoad(id){
 bfeInit();if(!bfeRefresh())return;const item=bfeRecord(bfeState,id);if(!item)return;
 if(bfeDirty()&&!confirm(bfeT('Replace the current draft with this saved fill?','Thay bản nháp hiện tại bằng fill đã lưu?')))return;
 if(!bfeRefresh()||bfeFingerprint(bfeRecord(bfeState,id))!==bfeFingerprint(item)){bfeLibraryConflict();return}
 bfStop(false);bfeState={...bfeState,draft:bfeCopy(item.draft),activeId:id};bfeActiveRecord=bfeFingerprint(item);bfeConflict=false;bfeCursor=0;bfeUndoStack=[];bfeRedoStack=[];bfeStore();bfeStatus(bfeT('Loaded saved fill.','Đã mở fill đã lưu.'),'#bfe-name')
}
function bfeDirty(){
 const saved=bfeRecord(bfeState,bfeState.activeId);
 return saved?JSON.stringify(saved.draft)!==JSON.stringify(bfeState.draft):bfeState.draft.slots.some(Boolean)||!!bfeState.draft.name
}
function bfeDelete(id){
 bfeInit();const expected=bfeFingerprint(bfeRecord({saved:bfeDisplayedSaved||bfeState.saved},id));
 if(!expected||!confirm(bfeT('Delete this saved fill? The open draft stays intact.','Xóa fill đã lưu này? Bản nháp đang mở sẽ được giữ.')))return;
 return bfeWithLock(()=>{const latest=bfeLatest();if(!bfeRefresh(latest)||bfeFingerprint(bfeRecord(bfeState,id))!==expected){bfeLibraryConflict();return}
 const next={...bfeState,saved:bfeState.saved.filter(x=>x.id!==id),activeId:bfeState.activeId===id?null:bfeState.activeId};
 // A library action on a different fill must not silently bless a stale active draft.
 return bfePersistLibrary(next,latest,bfeT('Deleted saved fill.','Đã xóa fill đã lưu.'),'#bfe-library-title',true)
 })
}
function bfeRename(id){
 bfeInit();const item=bfeRecord({saved:bfeDisplayedSaved||bfeState.saved},id);if(!item)return;
 const expected=bfeFingerprint(item),name=bfeName(prompt(bfeT('Rename saved fill','Đổi tên fill đã lưu'),item.draft.name));if(!name)return;
 return bfeWithLock(()=>{const latest=bfeLatest();if(!bfeRefresh(latest)||bfeFingerprint(bfeRecord(bfeState,id))!==expected){bfeLibraryConflict();return}
 const next=bfeCopy(bfeState);next.saved.find(x=>x.id===id).draft.name=name;if(next.activeId===id&&!bfeConflict)next.draft.name=name;
 return bfePersistLibrary(next,latest,bfeT('Renamed saved fill.','Đã đổi tên fill.'),'#bfe-rename-'+id,true)
 })
}
function bfeMidi(v){return tuning.bass[v.s]+v.f}
function bfeContext(d,i){
 const current=parseSongChord(d.current),next=parseSongChord(d.next),landing=i===d.slots.length-1;
 return {c:landing?next:current,next,landing,spelling:bfgScaleInfo(d.key,d.mode,d.tonic)};
}
function bfeAnalyze(v,d,i,ctx=bfeContext(d,i)){
 if(!bfeValidNote(v))return null;
 const midi=bfeMidi(v),pc=bfMod(midi),{c,next,landing,spelling}=ctx;
 const a=bfgAnalyze(c,next,d.key,d.mode,{genre:d.genre,level:'advanced',tonic:d.tonic}),guide=a.candidates.find(n=>n.pc===pc);
 const bass=pc===c.bass,chord=c.pcs.includes(pc),scale=spelling.scale.includes(pc),target=pc===next.bass;
 const role=bass?'bass':chord?'chord':scale?'scale':'tension';
 const name=bass?c.bassName:chord?songSpell(c,pc):target?next.bassName:guide?.blue?bfgName(c,next,guide):spelling.byPc[pc]||songNames[pc];
 return {midi,pc,name:name+(Math.floor(midi/12)-1),role,target,landing,common:!landing&&chord&&next.pcs.includes(pc),focus:!!guide?.focus,blue:guide?.blueDegree||'',near:!landing&&[1,11].includes(bfMod(pc-next.bass)),degree:chord?c.labels[c.pcs.indexOf(pc)]:'',out:!chord&&!scale&&!bass};
}
function bfeExplain(n,ctx){
 const t=bfeT;if(!n)return '';
 const parts=[];
 if(n.role==='bass')parts.push(ctx.c.bass===ctx.c.pc?t('Root of the active chord.','Nốt gốc của hợp âm hiện tại.'):t('Specified slash-chord bass.','Nốt bass được chỉ định của hợp âm slash.'));
 if(n.role==='chord')parts.push(t('Chord degree ','Bậc hợp âm ')+n.degree+'.');
 if(n.role==='scale')parts.push(t('In the selected scale but not the active chord; check how it sounds against the harmony.','Thuộc âm giai nhưng không thuộc hợp âm đang xét; hãy nghe mức độ phù hợp.'));
 if(n.out)parts.push(t('Outside the active chord and selected scale. A possible tension, not automatically wrong.','Ngoài hợp âm và âm giai đang xét. Có thể tạo căng thẳng, không mặc nhiên là sai.'));
 if(n.blue)parts.push(t('Blues colour: ','Màu blues: ')+n.blue+'.');
 if(n.near)parts.push(t('One semitone from the target; potential chromatic approach.','Cách nốt đích nửa cung; có thể dùng để tiếp cận.'));
 if(n.common)parts.push(t('Shared by both chords.','Nốt chung của hai hợp âm.'));
 if(n.target)parts.push(ctx.landing?t('Matches the next chord bass on its downbeat.','Đúng nốt bass của hợp âm mới ở phách đầu.'):t('Matches the upcoming bass pitch; you may anticipate the change.','Trùng cao độ bass kế tiếp; có thể dùng để báo trước chuyển hợp âm.'));
 if(ctx.landing&&!n.target)parts.push(t('On the next downbeat, compare this choice with the specified target bass.','Ở phách đầu tiếp theo, hãy so với nốt bass đích được chỉ định.'));
 if(n.focus)parts.push(t('Emphasized by the genre guide.','Nốt được ưu tiên theo hướng dẫn thể loại.'));
 return parts.join(' ');
}
function bfeBeat(d,i){
 if(i===d.slots.length-1)return bfeT('Next bar · beat 1','Ô sau · phách 1');
 const beat=Math.floor(i/d.division)+1,sub=i%d.division;
 return d.division===1?String(beat):d.division===2?beat+(sub?' &':''):beat+['',' e',' &',' a'][sub];
}
function bfeBeatLabel(d,i){return i===d.slots.length-1?bfeBeat(d,i):bfeT('Beat ','Phách ')+bfeBeat(d,i)}
function bfePlay(){
 bfeInit();const d=bfeCopy(bfeState.draft);if(!d.slots.some(bfeValidNote))return;
 bfStop(false);stopSequence();bfPlaying=true;let i=0;const ms=60000/d.bpm/d.division,now=()=>typeof performance!=='undefined'?performance.now():Date.now(),start=now();let soundEnd=start;
 // Playback is strictly of user-entered fret positions. Empty slots/rests remain silent.
 function tick(){
  if(!bfPlaying||page!=='bassfill'||bfg.view!=='editor'){bfStop(false);return}
  document.querySelectorAll('.bfe-playing').forEach(el=>el.classList.remove('bfe-playing'));
  if(i>=d.slots.length){bfStop(false);const status=document.querySelector('#bfePlayStatus');if(status)status.textContent=bfeT('Finished.','Hoàn thành.');return}
  const v=d.slots[i];document.querySelector('[data-bfe-step="'+i+'"]')?.classList.add('bfe-playing');
  if(bfeValidNote(v)){const length=Math.max(.04,60/d.bpm*bfeDurationTicks(d,i)/4*.82);bfSound(bfeMidi(v),length);soundEnd=Math.max(soundEnd,now()+length*1000+40)}
  const status=document.querySelector('#bfePlayStatus');if(status)status.textContent=bfeT('Playing slot ','Đang phát ô ')+bfeBeat(d,i);
  i++;const due=i===d.slots.length?Math.max(start+i*ms,soundEnd):start+i*ms;bfTimer=setTimeout(tick,Math.max(0,due-now()));
 }
 tick()
}
function bfeStop(){bfStop(false);bfeRender('#bfe-stop')}
function bfePage(){
 bfeInit();bfeDisplayedSaved=bfeCopy(bfeState.saved);const t=bfeT,d=bfeState.draft,ctx=bfeContext(d,bfeCursor),selected=d.slots[bfeCursor],n=bfeAnalyze(selected,d,bfeCursor,ctx),cs=bfParse(bf.chart).chords||[];
 const field=(k,label,values,v)=>'<div class="field"><label for="bfe-'+k+'">'+label+'</label><select id="bfe-'+k+'" onchange="bfeSetting(\''+k+'\',this.value)">'+opts(values,v)+'</select></div>';
 const btn=(label,action,disabled=false,id='')=>'<button type="button" class="btn secondary" '+(id?'id="'+id+'" ':'')+'onclick="'+action+'" '+(disabled?'disabled':'')+'>'+label+'</button>';
 const transition='<div class="field"><label for="bfe-transition">'+t('Use a transition from the current progression','Dùng đoạn chuyển từ vòng hợp âm hiện tại')+'</label><select id="bfe-transition" onchange="if(this.value!==\'\')bfeUseTransition(this.value)">'+opts([['',t('Choose a transition…','Chọn đoạn chuyển…')],...cs.map((c,i)=>[i,c.label+' → '+cs[(i+1)%cs.length].label])],'')+'</select></div>';
 const missing=ctx.c.pcs.filter(pc=>!ctx.spelling.scale.includes(pc));
 const warning=missing.length?'<p class="bfg-warning">'+t('The key omits active chord tones: ','Tông đã chọn thiếu nốt hợp âm hiện tại: ')+bfEsc(missing.map(pc=>songSpell(ctx.c,pc)).join(', '))+'. '+t('Prioritize the actual chord.','Ưu tiên hợp âm thực tế.')+'</p>':'';
 const roleClass=r=>({bass:'root',chord:'chord',scale:'scale',tension:'passing'})[r]||'';
 const slots=d.slots.map((v,i)=>{const p=bfeAnalyze(v,d,i),label=p?p.name:v?.kind==='rest'?t('Rest','Nghỉ'):bfeHeld(d,i)?t('Hold','Giữ nốt'):t('Empty','Trống');return '<button type="button" class="bfe-slot '+roleClass(p?.role)+(i===bfeCursor?' selected':'')+(i===d.slots.length-1?' landing':'')+'" data-bfe-step="'+i+'" aria-pressed="'+(i===bfeCursor)+'" onclick="bfeSelect('+i+')"><small>'+bfeBeatLabel(d,i)+'</small><strong>'+bfEsc(label)+'</strong><small>'+(p?bfEsc(names.bass[v.s]+' · '+v.f+(v.ticks?' · '+bfeTicks(v,d.division)+'/4 '+t('beat','phách'):'')):'—')+'</small></button>'}).join('');
 let neck='<div class="bf-fret-head">'+t('Fret','Ngăn')+'</div>';for(let f=d.position;f<=d.position+6;f++)neck+='<div class="bf-fret-head">'+f+'</div>';
 for(let s=3;s>=0;s--){neck+='<div class="bf-string">'+names.bass[s]+'</div>';for(let f=d.position;f<=d.position+6;f++){
  const p=bfeAnalyze({kind:'note',s,f},d,bfeCursor,ctx),active=bfeValidNote(selected)&&selected.s===s&&selected.f===f;
  neck+='<button type="button" class="bf-fret '+roleClass(p.role)+(active?' active':'')+'" data-bfe-fret="'+s+'-'+f+'" aria-pressed="'+active+'" aria-label="'+bfEsc(names.bass[s]+' '+f+' '+p.name+' '+bfgRole(p))+'" onclick="bfePut('+s+','+f+')"><span class="bf-dot"><strong>'+bfEsc(p.name)+'</strong><small>'+bfEsc(p.target?'→':p.degree||'')+'</small></span></button>';
 }}
 return heading(t('BASS WORKSHOP','THỰC HÀNH BASS'),t('Bass Fill Builder','Tạo câu bass fill'),t('Create your own fills, one fret and beat at a time.','Tự tạo câu fill bằng cách chọn ngăn đàn và phách.'))+bfgSwitch()+
 '<div class="bfe-content"><section class="card bfe-context"><div class="section-title"><h2>'+t('Custom Fill Editor','Tự tạo bass fill')+'</h2>'+btn(t('New draft','Bản nháp mới'),'bfeNew()')+'</div><div class="bfe-route"><strong>'+bfEsc(d.current)+'</strong><span>→</span><strong>'+bfEsc(d.next)+'</strong><small>'+t('Target bass','Bass đích')+': '+bfEsc(ctx.next.bassName)+'</small></div>'+
 transition+'<p class="small">'+t('Changing the transition keeps your entered notes; only the harmonic analysis changes.','Đổi đoạn chuyển vẫn giữ các nốt đã nhập; chỉ thay đổi phân tích hòa âm.')+'</p><div class="bfe-controls">'+field('genre',t('Genre','Thể loại'),Object.entries(bfgGenres).map(([k,g])=>[k,t(...g.label)]),d.genre)+field('key',t('Key','Tông'),songNames.map((v,i)=>[i,bfgScaleInfo(i,d.mode,i===d.key?d.tonic:'auto').tonic]),d.key)+field('mode',t('Scale','Âm giai'),Object.keys(bfScaleModes).map(m=>[m,t(...bfgModeLabels[m])]),d.mode)+field('beats',t('Beats per bar','Phách mỗi ô nhịp'),[3,4],d.beats)+field('division',t('Subdivisions','Chia phách'),[[1,t('Quarter','Nốt đen')],[2,t('Eighth','Móc đơn')],[4,t('Sixteenth','Móc kép')]],d.division)+'<div class="field"><label for="bfe-bpm">BPM</label><input id="bfe-bpm" type="number" min="40" max="220" value="'+d.bpm+'" onchange="bfeSetting(\'bpm\',this.value)"></div></div><p class="small">'+bfEsc(ctx.spelling.tonic+' '+t(...bfgModeLabels[d.mode])+' · '+ctx.spelling.names.join(' · '))+'</p></section>'+
 '<section class="card section bfe-work"><div class="section-title"><h2>'+t('Your fill','Câu fill của bạn')+'</h2><span class="small">'+d.slots.filter(bfeValidNote).length+' '+t('notes','nốt')+'</span></div><p>'+t('Select a beat slot, then tap a fret to place or replace its note. The last slot is the next chord’s downbeat. A held slot continues the previous note; truly empty slots and rests are silent.','Chọn ô phách rồi bấm ngăn đàn để thêm hoặc thay nốt. Ô cuối là phách đầu của hợp âm kế tiếp. Ô giữ nốt tiếp tục nốt trước; ô trống và ô nghỉ im lặng.')+'</p><div class="bfe-slots">'+slots+'</div><div class="bfe-fret-top"><strong>'+t('Editing: ','Đang sửa: ')+bfeBeatLabel(d,bfeCursor)+'</strong>'+field('position',t('First fret','Ngăn đầu'),Array.from({length:15},(_,i)=>i),d.position)+'</div><p class="small">'+t('All frets are selectable, including notes outside the scale. Scroll sideways on phones.','Có thể chọn mọi ngăn, kể cả nốt ngoài âm giai. Vuốt ngang trên điện thoại.')+'</p><div id="bfeNeck" class="bf-neck-scroll" tabindex="0" aria-label="'+t('Bass fretboard','Cần đàn bass')+'"><div class="bf-neck" style="--bf-frets:7">'+neck+'</div></div><div class="bfe-actions">'+btn(t('Rest','Thêm nghỉ'),"bfeSetCell('rest')")+btn(t('Remove','Xóa nốt'),"bfeSetCell('empty')",!selected)+btn(t('← Move','← Chuyển'),"bfeMove(-1)",!selected||bfeCursor===0)+btn(t('Move →','Chuyển →'),"bfeMove(1)",!selected||bfeCursor===d.slots.length-1)+btn(t('Duplicate','Nhân đôi'),'bfeDuplicate()',!selected||!d.slots.some((v,i)=>i>bfeCursor&&v===null))+btn(t('Undo','Hoàn tác'),'bfeUndo()',!bfeUndoStack.length,'bfeUndo')+btn(t('Redo','Làm lại'),'bfeUndo(true)',!bfeRedoStack.length,'bfeRedo')+btn(t('Clear all','Xóa tất cả'),'bfeClear()',!d.slots.some(Boolean))+'</div><div class="bf-legend"><span><i class="root"></i>'+t('Bass','Bass')+'</span><span><i class="chord"></i>'+t('Chord tone','Nốt hợp âm')+'</span><span><i class="scale"></i>'+t('Scale tone','Nốt âm giai')+'</span><span><i class="passing"></i>'+t('Tension','Nốt căng')+'</span><span>→ '+t('Next bass','Bass kế tiếp')+'</span></div>'+
 warning+'<div class="bfe-analysis" role="status"><strong>'+bfEsc(n?n.name+' · '+bfgRole(n):selected?.kind==='rest'?t('Rest','Nghỉ'):bfeHeld(d,bfeCursor)?t('Held note','Giữ nốt trước'):t('Empty slot','Ô trống'))+'</strong><p>'+bfEsc(n?bfeExplain(n,ctx):t('Tap a fret to see why its note may work with the active chord.','Bấm ngăn đàn để hiểu vì sao nốt có thể phù hợp với hợp âm đang xét.'))+'</p><small>'+t(...bfgGenres[d.genre].tip)+'</small></div><div class="bfe-actions"><button type="button" class="btn" onclick="bfePlay()" '+(!d.slots.some(bfeValidNote)?'disabled':'')+'>'+t('Play my fill','Nghe fill của tôi')+'</button>'+btn(t('Stop','Dừng'),'bfeStop()',false,'bfe-stop')+'</div><p id="bfePlayStatus" class="small" role="status">'+t('Playback uses only the notes you enter.','Chỉ phát các nốt do bạn nhập.')+'</p></section>'+
 '<section class="card section bfe-library"><div class="section-title"><h2 id="bfe-library-title" tabindex="-1">'+t('My saved fills','Fill đã lưu')+'</h2><span class="small">'+bfeState.saved.length+'/'+bfeLimit+'</span></div><div class="field"><label for="bfe-name">'+t('Fill name','Tên fill')+'</label><input id="bfe-name" maxlength="80" value="'+bfEsc(d.name)+'" oninput="bfeDraftName(this.value)" placeholder="'+t('Name your fill','Đặt tên cho fill')+'"></div><div class="bfe-actions">'+btn(t('Save','Lưu'),'bfeSave()',false,'bfe-save')+btn(t('Save as new','Lưu thành bản mới'),'bfeSave(true)',false,'bfe-save-new')+'</div><p class="small">'+t('Fills and the draft are stored in this browser, not synced. Rename and delete affect saved copies only.','Fill và bản nháp lưu trong trình duyệt, không đồng bộ. Đổi tên và xóa áp dụng cho bản đã lưu.')+'</p><p id="bfeStorageStatus" class="small" role="status">'+bfEsc(bfeStatusText())+'</p>'+
 (bfeState.saved.length?'<div class="bfe-saved">'+bfeState.saved.map(x=>'<div class="bfe-item"><div><strong>'+bfEsc(x.draft.name)+'</strong><small>'+bfEsc(x.draft.current+' → '+x.draft.next)+(x.id===bfeState.activeId?' · '+t('Open','Đang mở'):'')+'</small></div><div class="bfe-actions">'+btn(t('Open','Mở'),'bfeLoad('+x.id+')')+btn(t('Rename','Đổi tên'),'bfeRename('+x.id+')',false,'bfe-rename-'+x.id)+btn(t('Delete','Xóa'),'bfeDelete('+x.id+')')+'</div></div>').join('')+'</div>':'<p class="small">'+t('No saved fills yet.','Chưa có fill đã lưu.')+'</p>')+'</section></div>';
}
