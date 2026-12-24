'use strict';
// Genre-based harmony reference and a short chord-tone practice example from the existing planner.
const bfgGenres={
 pop:{label:['Pop','Pop'],focus:'scale',tip:['Keep the vocal in front. Prefer chord tones, stepwise movement and a clear landing.','Để giọng hát nổi bật. Ưu tiên nốt hợp âm, chuyển động liền bậc và nốt đích rõ ràng.']},
 rock:{label:['Rock','Rock'],focus:'power',tip:['Play confidently; root, fifth and octave often support the guitar. Use the actual altered fifth when the chord has one.','Đánh chắc tay; nốt gốc, quãng 5 và quãng 8 thường hỗ trợ guitar. Nếu hợp âm có quãng 5 biến đổi, hãy dùng đúng nốt đó.']},
 indie:{label:['Indie Rock','Indie Rock'],focus:'pentatonic',tip:['Look for a melodic contour and shared notes between chords. Leave room for the guitars.','Tìm đường giai điệu và nốt chung giữa các hợp âm. Chừa không gian cho guitar.']},
 funk:{label:['Funk','Funk'],focus:'scale',tip:['Groove comes first: listen to the drums, use space, accents and muted ghost notes. Dorian or Mixolydian can suit the right harmony.','Groove là ưu tiên: nghe trống, dùng khoảng nghỉ, trọng âm và ghost note (nốt tắt). Dorian hoặc Mixolydian phù hợp khi hòa âm cho phép.']},
 blues:{label:['Blues','Blues'],focus:'blues',tip:['A minor pentatonic colour and expressive articulation are common. Blue notes are tensions, not automatically chord tones.','Màu ngũ cung thứ và cách nhấn nhá thường gặp. Blue note là nốt tạo căng thẳng, không mặc định là nốt hợp âm.']},
 jazz:{label:['Jazz','Jazz'],focus:'scale',tip:['Follow the chord changes. Identify thirds, sevenths and common tones, then think about a nearby approach to the next bass note.','Bám sát chuyển hợp âm. Xác định bậc 3, bậc 7 và nốt chung, rồi tìm nốt gần nốt bass kế tiếp.']},
 rnb:{label:['R&B / Neo-Soul','R&B / Neo-Soul'],focus:'scale',tip:['Use smooth movement, extensions and space. Check the actual chord before adding colour tones.','Di chuyển mượt, tận dụng nốt mở rộng và khoảng nghỉ. Kiểm tra hợp âm thực tế trước khi thêm nốt màu sắc.']},
 metal:{label:['Metal','Metal'],focus:'scale',tip:['Prioritize articulation, precise accents and coordination with the kick drum. Phrygian is an option only if the harmony supports it.','Ưu tiên cách nhả nốt, trọng âm chính xác và phối hợp với trống kick. Phrygian chỉ là lựa chọn khi hòa âm phù hợp.']},
 ballad:{label:['Ballad','Ballad'],focus:'chord',tip:['Let notes breathe. A simple chord tone and a clear landing may be enough.','Để nốt ngân và có khoảng nghỉ. Một nốt hợp âm đơn giản và nốt đích rõ ràng có thể đã đủ.']},
 reggae:{label:['Reggae','Reggae'],focus:'power',tip:['Space and groove matter more than note count. Listen for the relationship between bass, drums and offbeat guitar.','Khoảng nghỉ và groove quan trọng hơn số lượng nốt. Nghe sự phối hợp giữa bass, trống và guitar đánh nghịch phách.']}
};
// Genre focus is an emphasis, not a restriction or a sequence. Every chord's defining tones remain visible.
const bfgProfiles={
 pop:{degrees:[0,7],near:true,colours:[2,9]},
 rock:{degrees:[0,6,7,8],colours:[2,5,10]},
 indie:{degrees:[3,4,7,9],common:true,colours:[2,5,9,10,11]},
 funk:{degrees:[0,3,4,10],colours:[2,5,9,10]},
 blues:{degrees:[0,7,10],colours:[5,10]},
 jazz:{degrees:[3,4,5,9,10,11],common:true,near:true,colours:[2,5,9,11]},
 rnb:{degrees:[3,4,9,10,11,2],common:true,colours:[2,5,9,11]},
 metal:{degrees:[0,6,7,8],near:true,colours:[1,3,5,8,10]},
 ballad:{degrees:[0,3,4],common:true,colours:[2,9]},
 reggae:{degrees:[0,7],colours:[5]}
};
const bfgModeLabels={major:['Major','Trưởng'],minor:['Natural minor','Thứ tự nhiên'],dorian:['Dorian','Điệu Dorian'],mixolydian:['Mixolydian','Điệu Mixolydian'],lydian:['Lydian','Điệu Lydian'],phrygian:['Phrygian','Điệu Phrygian'],locrian:['Locrian','Điệu Locrian']};
// Common enharmonic tonic spellings. Auto chooses the least complex signature for the mode.
const bfgTonicAliases=[['C','B♯'],['D♭','C♯'],['D'],['E♭','D♯'],['E','F♭'],['F','E♯'],['F♯','G♭'],['G'],['A♭','G♯'],['A'],['B♭','A♯'],['B','C♭']];
const bfgDefaults={tonic:'auto',view:'guide',genre:'indie',level:'beginner',density:'medium',placement:'end',approach:'auto'};
const bfgOptions={
 tonic:Object.fromEntries(['auto',...bfgTonicAliases.flat()].map(n=>[n,[n,n]])),
 view:{guide:['Genre guide','Hướng dẫn thể loại'],classic:['Full fill practice','Luyện fill đầy đủ']},
 level:{beginner:['Beginner','Cơ bản'],intermediate:['Intermediate','Trung cấp'],advanced:['Advanced','Nâng cao']},
 density:{sparse:['Sparse','Thưa'],medium:['Medium','Vừa'],busy:['Busy','Dày']},
 placement:{end:['End of bar','Cuối ô nhịp'],transition:['Chord transition','Trước khi đổi hợp âm'],gap:['Vocal gap','Khoảng nghỉ vocal']},
 approach:{auto:['By genre','Theo thể loại'],chord:['Chord tones','Nốt hợp âm'],pentatonic:['Pentatonic','Ngũ cung'],scale:['Selected scale','Âm giai đã chọn'],chromatic:['Chromatic approach','Tiếp cận nửa cung']}
};
function bfgSanitize(raw){
 const clean={...bfgDefaults};
 for(const k of Object.keys(clean)){const choices=k==='genre'?bfgGenres:bfgOptions[k];if(flOwn(choices,raw?.[k]))clean[k]=raw[k]}
 if(!bfgApproachAllowed(clean.level,clean.approach))clean.approach='auto';
 return clean;
}
function bfgApproachAllowed(level,approach){
 return approach==='auto'||(level!=='beginner'&&approach!=='chromatic')||level==='advanced';
}
function bfgIsGuide(){return bfg.view==='guide'}
function bfgOpenClassic(){bfg.view='classic';bfgSelectedPc=null;bfgSelectedFret=null}
function bfgTogglePicker(){bfStop(false);bfgPickerOpen=!bfgPickerOpen;bfRender();document.querySelector('#bfgPickerToggle')?.focus()}
function bfgJump(){const neck=document.querySelector(bfg.level==='beginner'?'#bfgSampleNeck':'#bfgNeck');neck?.focus({preventScroll:true});neck?.scrollIntoView({block:'start'})}

let bfg={...bfgDefaults},bfgSelectedPc=null,bfgSelectedFret=null,bfgPickerOpen=false,bfgMoreOpen=false,bfgTheoryOpen=false,bfgSlow=false,bfgGuideClick=false;
try{bfg=bfgSanitize(JSON.parse(localStorage.getItem('fretlab-bass-genre-v1')||'null'))}catch{}
bfgMoreOpen=bfg.level!=='beginner';bfgTheoryOpen=bfg.level!=='beginner';
// The speed preference has its own key; the existing stored objects retain their shape.
try{bfgSlow=localStorage.getItem('fretlab-bass-guide-slow-v1')==='true'}catch{}
function bfgJumpExample(){const transport=document.querySelector('#bfgSampleTransport');document.querySelector('#bfgListen')?.focus({preventScroll:true});transport?.scrollIntoView({block:'start',behavior:'auto'})}
function bfgSetGuideClick(v){bfStop(false);bfgGuideClick=v===true;bfRender();document.querySelector('#bfgGuideClick')?.focus()}
function bfgStopSample(){bfStop();document.querySelector('#bfgStop')?.focus()}
function bfgSetSlow(v){bfStop(false);bfgSlow=v===true;try{localStorage.setItem('fretlab-bass-guide-slow-v1',String(bfgSlow))}catch{}bfRender();document.querySelector('#bfgSlow')?.focus()}
function bfgToggleSection(which){
 if(which!=='more'&&which!=='theory')return;
 bfStop(false);if(which==='more')bfgMoreOpen=!bfgMoreOpen;else bfgTheoryOpen=!bfgTheoryOpen;
 bfRender();document.querySelector(which==='more'?'#bfgMoreToggle':'#bfgTheoryToggle')?.focus()
}
function bfgSet(k,v){
 const choices=k==='genre'?bfgGenres:bfgOptions[k];
 if(!flOwn(bfgDefaults,k)||!flOwn(choices||{},v))return;
 if(k==='approach'&&!bfgApproachAllowed(bfg.level,v))return;
 if(k==='tonic'&&v!=='auto'&&!bfgTonicAliases[bf.key]?.includes(v))return;
 bfStop(false);bfg=bfgSanitize({...bfg,[k]:v});if(k==='level'){bfgTheoryOpen=v!=='beginner';bfgMoreOpen=v!=='beginner';}bfgSelectedPc=null;bfgSelectedFret=null;
 try{localStorage.setItem('fretlab-bass-genre-v1',JSON.stringify(bfg))}catch{}
 bfRender();
 document.querySelector(k==='tonic'?'#bfgTonic':k==='genre'?'#bfgGenre':'[data-bfg-field="'+k+'"] [aria-pressed="true"]')?.focus();
}
function bfgEntry(){
 const p=bfParse(bf.chart);if(!p.ok)return null;
 const i=Math.max(0,Math.min(bfSelected,p.chords.length-1));
 return {c:p.chords[i],next:p.chords[(i+1)%p.chords.length],chords:p.chords,index:i};
}

// Keep the reference at the same viewport position when the whole guide rerenders.
function bfgRenderAtReference(selector){
 const sample=selector==='#bfgSamplePrev'||selector==='#bfgSampleNext';
 const sectionId=sample?'.bfg-example':'#bfgResult',neckId=sample?'#bfgSampleNeck':'#bfgNeck';
 const section=document.querySelector(sectionId),neck=document.querySelector(neckId);
 const rect=section?.getBoundingClientRect(),top=rect?.top,left=neck?.scrollLeft??0;
 const x=window.scrollX??0,y=window.scrollY??0;
 bfRender();
 const newSection=document.querySelector(sectionId),newNeck=document.querySelector(neckId);
 // A shorter last card reduces the document's maximum scroll offset. Keep its
 // previous height during consecutive edits so the sticky controls cannot jump.
 // Grid contents stay aligned to the top; other renders naturally reset the reserve.
 if(!sample&&Number.isFinite(rect?.height)&&rect.height>0&&newSection&&newSection.getBoundingClientRect().height<rect.height){
  newSection.style.minHeight=Math.ceil(rect.height)+'px';
 }
 const delta=top!=null&&newSection?newSection.getBoundingClientRect().top+window.scrollY-(top+y):0;
 if(newNeck)newNeck.scrollLeft=left;
 document.querySelector(selector)?.focus({preventScroll:true});
 window.scrollTo({left:x,top:y+delta,behavior:'instant'});
}
function bfgMoveTransition(delta,sample=false){
 if(page!=='bassfill'||!bfgIsGuide()||(delta!==-1&&delta!==1))return;
 const e=bfgEntry();if(!e)return;
 bfStop(false);bfSelected=(e.index+delta+e.chords.length)%e.chords.length;
 bfgSelectedPc=null;bfgSelectedFret=null;
 bfgRenderAtReference(sample===true?(delta===-1?'#bfgSamplePrev':'#bfgSampleNext'):(delta===-1?'#bfgPrev':'#bfgNext'));
}
function bfgTransitionNav(e,sample=false){
 const t=bfT,prefix=sample?'bfgSample':'bfg',arg=sample?',true':'';
 return '<div class="bfg-reference-nav'+(sample?' bfg-sample-nav':'')+'" role="group" aria-label="'+t('Chord change navigation','Điều hướng đoạn đổi hợp âm')+'">'+
 '<button id="'+prefix+'Prev" type="button" aria-describedby="'+prefix+'ReferenceCurrent" class="btn secondary" onclick="bfgMoveTransition(-1'+arg+')" aria-label="'+t('Previous chord change','Đoạn đổi hợp âm trước')+'">‹ '+t('Previous','Trước')+'</button>'+
 '<div id="'+prefix+'ReferenceCurrent" class="bfg-reference-current" aria-live="polite" aria-atomic="true"><strong>'+bfEsc(e.c.label)+' → '+bfEsc(e.next.label)+'</strong><small>'+ (e.index+1)+' / '+e.chords.length+'</small></div>'+
 '<button id="'+prefix+'Next" type="button" aria-describedby="'+prefix+'ReferenceCurrent" class="btn secondary" onclick="bfgMoveTransition(1'+arg+')" aria-label="'+t('Next chord change','Đoạn đổi hợp âm sau')+'">'+t('Next','Sau')+' ›</button></div>';
}

// A basic chord-tone drill, using the existing bfPlan rather than a second generator.
// All examples retain the current bass and next bass (including slash chords).
// These are practice emphases, not a claim to reproduce a genre's groove.
const bfgPracticeStyles={
 pop:['arp',0],rock:['simple',0],indie:['arp',1],funk:['simple',2],
 blues:['simple',0],jazz:['arp',2],rnb:['arp',1],metal:['simple',0],
 ballad:['simple',1],reggae:['simple',1]
};
function bfgExample(entry=bfgEntry(),prefs=bfg,base=bf,slow=bfgSlow,withClick=bfgGuideClick){
 if(!entry)return null;
 const {c,next}=entry,p=bfgSanitize(prefs),[style,variation]=bfgPracticeStyles[p.genre];
 const settings={...base,style,variation,division:1,beats:base.beats===3?3:4,late:false,loop:false,click:withClick===true,bpm:slow?Math.max(20,Math.round(base.bpm*.65)):base.bpm};
 const notes=bfPlan(c,next,bfAnchor(c.bass,settings.position),bfAnchor(next.bass,settings.position),settings);
 return {c,next,notes,settings};
}
function bfgSampleRole(i,last){
 const t=bfT;return i===last?t('Target: play when the chord changes','Đích: bấm khi đổi hợp âm'):i===0?t('Start here','Bắt đầu ở đây'):t('Next note','Nốt tiếp theo');
}
function bfgSampleCard(e,a){
 const t=bfT,{notes:seq,settings}=bfgExample(e),last=seq.length-1;
 return '<section class="card bfg-example" aria-label="'+t('Play a short example','Tập một câu fill mẫu')+'"><div class="bfg-example-title"><h2>'+t('Follow the numbers','Đánh theo số thứ tự')+'</h2><span class="small">'+seq.length+' '+t('notes','nốt')+'</span></div>'+
 '<div class="bfg-ends"><span><b>1 · '+bfEsc(seq[0].label)+'</b> '+t('Start here','Bắt đầu ở đây')+'</span><span><b>'+seq.length+' · '+bfEsc(seq[last].label)+'</b> '+t('Target: play when the chord changes','Đích: bấm khi đổi hợp âm')+'</span></div>'+
 '<p class="bfg-beat-hint">'+t('One numbered note per beat. Count 1–'+settings.beats+'; the target is beat 1 of the next bar.','Mỗi số ứng với một phách. Đếm 1–'+settings.beats+'; nốt đích là phách 1 của ô nhịp sau.')+'</p>'+
 '<div id="bfgSampleTransport" class="bfg-sample-transport"><button id="bfgListen" type="button" class="btn" onclick="bfPlay(false)">'+t('Listen','Nghe')+'</button><button type="button" id="bfgStop" class="btn secondary" onclick="bfgStopSample()">'+t('Stop','Dừng')+'</button><button id="bfgSlow" type="button" class="btn secondary" aria-pressed="'+bfgSlow+'" onclick="bfgSetSlow('+!bfgSlow+')">'+t('Slow','Chậm')+(bfgSlow?' ✓':'')+'</button><button id="bfgGuideClick" type="button" class="btn secondary" aria-pressed="'+bfgGuideClick+'" aria-label="'+t('Metronome','Máy đếm nhịp')+'" onclick="bfgSetGuideClick('+!bfgGuideClick+')">'+t('Click','Gõ nhịp')+(bfgGuideClick?' ✓':'')+'</button></div>'+
 bfDiagram(seq,a.spelling)+
 '<div class="bfg-sample-steps">'+seq.map((p,i)=>'<button type="button" class="bf-step '+(i===0||i===last?'root':'chord')+'" data-bf-step="'+i+'" onclick="bfHear('+p.midi+','+i+')" aria-label="'+bfEsc((i+1)+'. '+p.label+' · '+t('String','Dây')+' '+names.bass[p.s]+' · '+t('Fret','Ngăn')+' '+p.f+' · '+bfgSampleRole(i,last))+'"><small>'+ (i+1)+(i===last?' →':'')+'</small><strong>'+bfEsc(p.label)+'</strong><span>'+names.bass[p.s]+' · '+p.f+'</span><small>'+ (i===0?t('Start','Bắt đầu'):i===last?t('Target','Đích'):t('Next','Tiếp theo'))+'</small></button>').join('')+'</div>'+
 bfgTransitionNav(e,true)+
 '<p id="bfStatus" class="small" role="status">'+settings.bpm+' '+t('beats/min · Tap a fret to hear it. Swipe if needed.','nhịp/phút · Chạm ngăn đàn để nghe. Vuốt ngang nếu cần.')+'</p>'+
 '<p class="small bfg-honest">'+t('Short chord-note exercise; genres change note emphasis, but some share a pattern. Real genre grooves need rhythm and articulation practice.','Bài tập ngắn dùng nốt hợp âm; thể loại thay đổi nốt ưu tiên, nhưng có thể trùng mẫu. Để chơi đúng phong cách, bạn còn cần luyện nhịp điệu và cách đánh.')+'</p></section>';
}

// A genre only ranks options; the actual chord and selected key constrain them.
function bfgSpell(pc,root,degree){
 const letter=songLetters[(songLetters.indexOf(root[0])+degree-1)%7];
 const delta=bfMod(pc-songNatural[letter]+6)-6;
 return letter+(delta>0?'♯'.repeat(delta):'♭'.repeat(-delta));
}
function bfgScaleInfo(key,mode,requested='auto'){
 const scale=bfScaleModes[flOwn(bfScaleModes,mode)?mode:'major'].map(i=>bfMod(i+key));
 const aliases=bfgTonicAliases[key]||[songNames[key]||'C'];
 const namesFor=root=>scale.map((pc,i)=>bfgSpell(pc,root,i+1));
 // Count accidentals, including double accidentals. Ties use the alias list's conventional default.
 const cost=root=>namesFor(root).reduce((sum,n)=>sum+(n.length-1),0);
 const auto=aliases.slice().sort((a,b)=>cost(a)-cost(b))[0];
 const tonic=aliases.includes(requested)?requested:auto,names=namesFor(tonic);
 return {tonic,auto,scale,names,byPc:Object.fromEntries(scale.map((pc,i)=>[pc,names[i]]))};
}
function bfgAnalyze(c,next,key,mode,prefs){
 const p=bfgSanitize(prefs),spelling=bfgScaleInfo(key,mode,p.tonic),scale=spelling.scale;
 const chord=[...new Set(c.pcs)], intervals=chord.map(pc=>bfMod(pc-c.pc)),profile=bfgProfiles[p.genre];
 const approach=p.approach==='auto'?bfgGenres[p.genre].focus:p.approach;
 const mismatch=chord.filter(pc=>!scale.includes(pc));
 const dominant=intervals.includes(4)&&intervals.includes(10),minor=intervals.includes(3);
 const pent=minor?[0,3,5,7,10]:intervals.includes(4)?[0,2,4,7,9]:[];
 const within=xs=>xs.map(i=>bfMod(c.pc+i)).filter(pc=>scale.includes(pc));
 let extra=[];
 if(p.level!=='beginner'&&!mismatch.length){
  if(approach==='scale')extra=p.approach==='auto'?within(profile.colours):scale;
  if(approach==='pentatonic')extra=within(pent);
  if(approach==='blues'&&(dominant||minor))extra=within([0,3,5,7,10]);
 }
 // A blues tension is a deliberate exception to the selected scale, never a chord tone.
 const blue=p.level==='advanced'&&approach==='blues'&&(dominant||minor)?[3,6].map(i=>bfMod(c.pc+i)).filter(pc=>!chord.includes(pc)&&pc!==c.bass):[];
 const chromatic=(p.level==='advanced'&&approach==='chromatic')?[bfMod(next.bass-1),bfMod(next.bass+1)].filter(pc=>!chord.includes(pc)&&pc!==c.bass):[];
 const candidates=Array.from({length:12},(_,i)=>bfMod(c.pc+i)).filter(pc=>chord.includes(pc)||extra.includes(pc)||chromatic.includes(pc)||blue.includes(pc)||pc===c.bass||pc===next.bass).map(pc=>{
  const degree=c.labels[chord.indexOf(pc)]||'',relative=bfMod(pc-c.pc),common=chord.includes(pc)&&next.pcs.includes(pc),near=pc!==next.bass&&[1,2,10,11].includes(bfMod(pc-next.bass));
  const essential=pc===c.bass||chord.includes(pc)&& (relative===0||degree!=='5');
  const focus=pc===c.bass||chord.includes(pc)&&(profile.degrees.includes(relative)||profile.common&&common||profile.near&&near)||extra.includes(pc)&&profile.colours.includes(relative)||blue.includes(pc)||chromatic.includes(pc);
  const role=pc===c.bass?'bass':chord.includes(pc)?'chord':chromatic.includes(pc)||blue.includes(pc)?'tension':pc===next.bass?'target':'scale';
  const scaleName=spelling.byPc[pc]||songNames[pc];
  return {pc,role,target:pc===next.bass,preferred:essential||focus,essential,focus:!!focus,common,degree,approach:chromatic.includes(pc),blue:blue.includes(pc),blueDegree:blue.includes(pc)?(relative===3?'♭3':'♭5'):'',scaleName};
 });
 const compatible=Object.keys(bfScaleModes).filter(m=>chord.every(pc=>bfScaleModes[m].includes(bfMod(pc-c.pc))));
 return {candidates,scale,mismatch,approach,compatible,spelling};
}
function bfgName(c,next,n){return n.pc===c.bass?c.bassName:c.pcs.includes(n.pc)?songSpell(c,n.pc):n.blue?bfgSpell(n.pc,c.rootName,n.blueDegree==='♭3'?3:5):n.target?next.bassName:n.scaleName||songNames[n.pc]}
function bfgRole(n){
 const t=bfT;return n.role==='bass'?t('Current bass','Nốt bass hiện tại'):n.role==='chord'?t('Chord tone','Nốt hợp âm'):n.role==='target'?t('Next bass','Nốt bass tiếp theo'):n.role==='tension'?t('Tension','Nốt căng'):t('Scale tone','Nốt âm giai');
}
function bfgExplain(n,c,next){
 const t=bfT,parts=[];
 if(n.role==='bass')parts.push(c.bass===c.pc?t('The root anchors the current chord.','Nốt gốc làm điểm tựa cho hợp âm hiện tại.'):t('This slash chord specifies a different bass note from its root.','Hợp âm slash chỉ định nốt bass khác nốt gốc.'));
 if(n.role==='chord')parts.push(t('This is part of the current chord (degree ','Nốt này thuộc hợp âm hiện tại (bậc ')+n.degree+').');
 if(n.role==='scale')parts.push(t('This belongs to the selected scale, not the current chord. Treat it as colour, not a guaranteed resting point.','Nốt này thuộc âm giai đã chọn nhưng không thuộc hợp âm hiện tại. Dùng để tạo màu, không mặc định là nốt nghỉ.'));
 if(n.approach)parts.push(t('One semitone from the next bass. This is a possible tension, not a chord tone.','Cách nốt bass tiếp theo một nửa cung. Đây là nốt căng có thể dùng, không phải nốt hợp âm.'));
 if(n.blue)parts.push(t('Blues colour tension: ','Nốt căng màu blues: ')+n.blueDegree+t('. It may clash with the chord; use it deliberately.','. Có thể nghịch với hợp âm; hãy dùng có chủ đích.'));
 if(n.essential)parts.push(t('Essential harmony or bass note.','Nốt xác định hòa âm hoặc nốt bass.'));
 if(n.focus)parts.push(t('Emphasized by this genre guide, not a mandatory note.','Được ưu tiên theo thể loại, không phải nốt bắt buộc.'));
 if(n.common)parts.push(t('Shared by both chords.','Có mặt trong cả hai hợp âm.'));
 if(n.target)parts.push(t('The bass note of the next chord: ','Nốt bass của hợp âm tiếp theo: ')+next.label+'.');
 return parts.join(' ');
}
function bfgHearOther(s,f){
 if(!Number.isInteger(s)||s<0||s>3||!Number.isInteger(f)||f<0||f>20)return;
 bfHear(tuning.bass[s]+f);document.querySelector('[data-bfg-cell="'+s+'-'+f+'"]')?.classList.add('active');
 const status=document.querySelector('#bfgOtherStatus');if(status)status.textContent=bfT('You heard a note outside the highlighted choices.','Bạn vừa nghe một nốt ngoài các nốt tô sáng.');
}
function bfgSelect(pc,s=-1,f=-1){
 const e=bfgEntry();if(!e||!Number.isInteger(pc)||pc<0||pc>11)return;
 const a=bfgAnalyze(e.c,e.next,bf.key,bf.mode,bfg);
 if(!a.candidates.some(n=>n.pc===pc))return;
 bfStop(false);bfgSelectedPc=pc;bfgSelectedFret=Number.isInteger(s)&&s>=0&&s<4&&Number.isInteger(f)&&f>=0&&f<=20&&bfMod(tuning.bass[s]+f)===pc?{s,f}:null;
 const selector=bfgSelectedFret?'[data-bfg-cell="'+s+'-'+f+'"]':'[data-bfg-note="'+pc+'"]';
 bfgRenderAtReference(selector);
 bfSound(bfgSelectedFret?tuning.bass[s]+f:bfAnchor(pc,bf.position).midi,.65);
}
function bfgSwitch(){return '<div class="bfg-switch" data-bfg-field="view">'+Object.entries(bfgOptions.view).map(([k,l])=>'<button type="button" class="bf-pick-option'+(bfg.view===k?' selected':'')+'" aria-pressed="'+(bfg.view===k)+'" onclick="bfgSet(\'view\',\''+k+'\')">'+bfT(...l)+'</button>').join('')+'</div>'}
function bfgChoices(k,heading,options){return '<fieldset class="bfg-choices" data-bfg-field="'+k+'"><legend>'+heading+'</legend><div>'+Object.entries(options).map(([v,l])=>'<button type="button" class="bf-pick-option'+(bfg[k]===v?' selected':'')+'" aria-pressed="'+(bfg[k]===v)+'" '+(k==='approach'&&!bfgApproachAllowed(bfg.level,v)?'disabled':'')+' onclick="bfgSet(\''+k+'\',\''+v+'\')">'+bfT(...l)+'</button>').join('')+'</div></fieldset>'}
function bfgNeck(c,next,a,selected){
 const start=Math.min(14,Math.max(0,bf.position-2)),fs=Array.from({length:7},(_,i)=>i+start);
 let html='<div class="bf-fret-head">'+bfT('Fret','Ngăn')+'</div>'+fs.map(f=>'<div class="bf-fret-head">'+f+'</div>').join('');
 for(let s=3;s>=0;s--){html+='<div class="bf-string">'+names.bass[s]+'</div>';for(const f of fs){
  const pc=bfMod(tuning.bass[s]+f),n=a.candidates.find(n=>n.pc===pc),name=n?bfgName(c,next,n):(a.spelling.byPc[pc]||songNames[pc]),cls=n?({bass:'root',target:'root',chord:'chord',scale:'scale',tension:'passing'})[n.role]:'';
  html+='<button type="button" class="bf-fret '+cls+(n?' on':'')+(n?.target?' bfg-target':'')+(n?.focus?' bfg-focus':'')+(n&&selected===pc?' active':'')+'" data-bfg-cell="'+s+'-'+f+'" '+(n?'onclick="bfgSelect('+pc+','+s+','+f+')" aria-pressed="'+(selected===pc)+'"':'onclick="bfgHearOther('+s+','+f+')"')+' aria-label="'+bfEsc(names.bass[s]+' '+f+' '+name+(n?' '+bfgRole(n):''))+'">'+(n?'<span class="bf-dot"><strong>'+bfEsc(name)+'</strong><small>'+bfEsc((n.degree||n.blueDegree||'')+(n.target?' →':''))+'</small></span>':'<span class="bf-ghost">'+bfEsc(name)+'</span>')+'</button>';
 }}
 return '<div id="bfgNeck" class="bf-neck-scroll" tabindex="0" aria-label="'+bfT('Bass fretboard, scroll horizontally','Cần bass, cuộn ngang')+'"><div class="bf-neck" style="--bf-frets:7">'+html+'</div></div>';
}
function bfgPage(){
 const e=bfgEntry();if(!e)return '';
 const {c,next,chords,index}=e,t=bfT,a=bfgAnalyze(c,next,bf.key,bf.mode,bfg);
 const n=a.candidates.find(x=>x.pc===bfgSelectedPc)||a.candidates.find(x=>x.pc===c.bass);
 const field=(id,label,values,value)=>'<div class="field"><label for="'+id+'">'+label+'</label><select id="'+id+'" onchange="bfSet(\''+id.slice(2).toLowerCase()+'\',this.value)">'+opts(values,value)+'</select></div>';
 const density={sparse:t('Leave plenty of silence.','Chừa nhiều khoảng nghỉ.'),medium:t('Balance movement with silence.','Cân bằng chuyển động và khoảng nghỉ.'),busy:t('Use more movement only when the arrangement has room.','Chỉ tăng chuyển động khi bản phối còn không gian.')}[bfg.density];
 const place={end:t('Keep the main groove clear; explore the fill near the end of the bar.','Giữ groove chính rõ ràng; thử fill gần cuối ô nhịp.'),transition:t('Focus on the next chord’s bass note and the change of harmony.','Chú ý nốt bass của hợp âm kế tiếp và thời điểm đổi hòa âm.'),gap:t('Listen for an actual gap in the vocal; do not assume the chart shows one.','Nghe để xác định khoảng nghỉ thật của giọng hát; bảng hợp âm không thể hiện điều này.')}[bfg.placement];
 const hasColour=a.candidates.some(x=>x.role==='scale'||x.role==='tension');
 const approachLabel=bfg.level==='beginner'||!hasColour?t('Chord / reference focus','Ưu tiên nốt hợp âm / nốt đích'):{power:t('Root / fifth / octave','Gốc / quãng 5 / quãng 8'),blues:bfg.level==='advanced'&&a.candidates.some(x=>x.blue)?t('Blues colour tensions','Nốt căng màu blues'):t('Blues chord / scale focus','Ưu tiên nốt hợp âm / âm giai blues'),chord:t('Chord tones','Nốt hợp âm'),scale:t('Selected scale','Âm giai đã chọn'),pentatonic:t('Pentatonic','Ngũ cung'),chromatic:t('Chromatic approach','Tiếp cận nửa cung')}[a.approach];
 const basic=bfg.level==='beginner',theoryVisible=!basic||bfgTheoryOpen;
 const presets='<div class="bf-presets">'+['Dm7 – Fmaj7 – G7 – Cmaj7','C – G – Am – F','Dm7 – G7 – Cmaj7','Am – F – C – G','Am7 – D7'].map((p,i)=>'<button class="btn secondary" onclick="bfPreset('+i+')">'+p+'</button>').join('')+'</div>';
 const controls='<div class="bf-controls">'+field('bfKey',t('Key / tonic','Tông / chủ âm'),songNames.map((v,i)=>[i,bfgScaleInfo(i,bf.mode,i===bf.key?bfg.tonic:'auto').tonic]),bf.key)+field('bfMode',t('Scale / mode','Âm giai / mode'),Object.keys(bfScaleModes).map(m=>[m,t(...bfgModeLabels[m])]),bf.mode)+(bfgTonicAliases[bf.key].length>1?'<div class="field"><label for="bfgTonic">'+t('Tonic spelling','Cách viết chủ âm')+'</label><select id="bfgTonic" onchange="bfgSet(\'tonic\',this.value)">'+opts([['auto',t('Auto','Tự động')+' ('+a.spelling.auto+')'],...bfgTonicAliases[bf.key].map(v=>[v,v])],bfgTonicAliases[bf.key].includes(bfg.tonic)?bfg.tonic:'auto')+'</select></div>':'')+field('bfPosition',t('Preferred fret','Vùng ngăn ưu tiên'),[0,3,5,7,9,12],bf.position)+'</div>';
 const exampleExplanation='<section class="card bfg-sample-explanation"><h3>'+t('Why this exercise works','Vì sao câu mẫu này phù hợp?')+'</h3><p>'+t('Start on the bass of the current chord. The middle steps use notes from that chord, or repeat its bass. Repeated notes are separate beats: play each one. Land on the next chord’s bass on beat 1 of the next bar.','Bắt đầu bằng nốt bass của hợp âm hiện tại. Các bước giữa dùng nốt thuộc hợp âm đó hoặc lặp lại nốt bass. Nốt lặp là các phách riêng: đánh lại từng nốt. Đáp vào nốt bass của hợp âm kế tiếp ở phách 1 ô nhịp sau.')+'</p></section>';
 const musicOpen=document.querySelector('#bfgMusicTheory')?.open===true;
 const scaleWarning=(a.mismatch.length?'<p class="bfg-warning" role="status">'+t('The selected scale misses chord tones: ','Âm giai đã chọn thiếu nốt hợp âm: ')+bfEsc(a.mismatch.map(pc=>songSpell(c,pc)).join(', '))+'. '+t('Diatonic colours are hidden; explicitly labelled blues or chromatic tensions may still appear.','Nốt màu trong tông bị ẩn; nốt căng blues hoặc nửa cung có nhãn riêng vẫn có thể xuất hiện.')+'</p>':'');
 const musicTheory='<details id="bfgMusicTheory" class="bfg-music-theory" '+(musicOpen?'open':'')+'><summary>'+t('More music theory','Xem thêm nhạc lý')+'</summary><div>'+
 '<p class="small">'+t('Selected key and scale: ','Tông và âm giai đã chọn: ')+bfEsc(a.spelling.tonic+' '+t(...bfgModeLabels[bf.mode])+' · '+a.spelling.names.join(' · '))+'</p><p class="small">'+t('Chord-root modes containing every chord tone (not a guarantee for the whole song): ','Mode trên nốt gốc chứa đủ nốt hợp âm (không đảm bảo phù hợp cả bài): ')+bfEsc(a.compatible.map(m=>t(...bfgModeLabels[m])).join(', ')||'—')+'</p></div></details>';
 const explanation='<section class="card section bf-guide bfg-guide" id="bfgResult" tabindex="-1"><h2>'+t('Note choices','Các nốt có thể dùng')+'</h2>'+
 '<ol class="bfg-reference-steps"><li>'+t('Start on the bass note ','Bắt đầu ở nốt bass ')+'<strong>'+bfEsc(c.bassName)+'</strong> '+t('(gold).','(vàng).')+'</li><li>'+t('Choose 2–3 highlighted notes in between.','Đi qua 2–3 nốt tô sáng tùy chọn.')+'</li><li>'+t('Land on ','Đáp vào nốt ')+'<strong>'+bfEsc(next.bassName)+' →</strong> '+t('when the chord changes.','khi đổi hợp âm.')+'</li></ol>'+
 '<p class="small bfg-scroll-hint">'+(basic?t('Swipe sideways on small screens. Tap notes to hear and learn.','Vuốt ngang trên màn hình nhỏ. Chạm nốt để nghe và tìm hiểu.'):t('Swipe sideways. Dashed rings mark genre focus. Tap notes to hear and learn.','Vuốt ngang. Viền nét đứt đánh dấu nốt ưu tiên thể loại. Chạm nốt để nghe và tìm hiểu.'))+'</p>'+
 bfgTransitionNav(e)+bfgNeck(c,next,a,n.pc)+'<p id="bfgOtherStatus" class="small" role="status"></p><div class="bf-legend"><span><i class="root"></i>'+t('Bass / target','Bass / đích')+'</span><span><i class="chord"></i>'+t('Chord tone','Nốt hợp âm')+'</span><span><i class="scale"></i>'+t('Scale tone','Nốt âm giai')+'</span><span><i class="passing"></i>'+t('Tension','Nốt căng')+'</span><span>→ '+t('Next bass (can also be a chord tone)','Bass kế tiếp (có thể đồng thời là nốt hợp âm)')+'</span></div>'+
 scaleWarning+'<div class="bfg-notes">'+a.candidates.map(x=>'<button type="button" class="bf-pick-option'+(n.pc===x.pc?' selected':'')+'" data-bfg-note="'+x.pc+'" aria-pressed="'+(n.pc===x.pc)+'" onclick="bfgSelect('+x.pc+')"><strong>'+bfEsc(bfgName(c,next,x))+(x.target?' →':'')+'</strong><small>'+bfgRole(x)+(x.blue?' · '+x.blueDegree:'')+(x.essential?' · '+t('Essential','Cốt lõi'):'')+(x.focus?' · '+t('Genre focus','Ưu tiên thể loại'):'')+'</small></button>').join('')+'</div><div class="bfg-tip" role="status"><strong>'+bfEsc(bfgName(c,next,n))+' · '+bfgRole(n)+'</strong><p>'+bfEsc(bfgExplain(n,c,next))+'</p></div>'+musicTheory+'</section>';
 return '<div class="bfg-page'+(basic?' bfg-basic':'')+'">'+heading(t('BASS WORKSHOP','THỰC HÀNH BASS'),t('Bass Fill Builder','Tạo câu bass fill'),t('Choose a chord change, listen, then follow the numbered frets.','Chọn đoạn đổi hợp âm, nghe và đánh theo số trên cần đàn.'))+bfgSwitch()+
 '<section class="card bfg-settings bfg-quick"><div class="bfg-selects"><div class="field"><label for="bfgTransition">'+t('Chord change','Đổi hợp âm')+'</label><select id="bfgTransition" onchange="bfSelect(Number(this.value))">'+opts(chords.map((x,i)=>[i,(i+1)+'. '+x.label+' → '+chords[(i+1)%chords.length].label]),index)+'</select></div><div class="field"><label for="bfgGenre">'+t('Genre','Thể loại')+'</label><select id="bfgGenre" onchange="bfgSet(\'genre\',this.value)">'+opts(Object.entries(bfgGenres).map(([k,g])=>[k,t(...g.label)]),bfg.genre)+'</select></div></div><button class="btn secondary bfg-quick-jump" type="button" onclick="bfgJumpExample()">'+t('Go to exercise ↓','Đến bài tập ↓')+'</button></section>'+
 bfgSampleCard(e,a)+
 '<section class="card bfg-settings bfg-edit"><button id="bfgPickerToggle" type="button" class="btn secondary" aria-expanded="'+bfgPickerOpen+'" onclick="bfgTogglePicker()">'+t('Edit progression','Sửa vòng hợp âm')+'</button><p id="bfError" class="bf-error" role="status">'+bfEsc(bfError)+'</p>'+(bfgPickerOpen?'<div><p class="bfg-chart">'+bfEsc(bf.chart)+'</p>'+bfPicker()+presets+'</div>':'')+'</section>'+
 (!basic?'<button class="btn secondary bfg-theory-toggle" type="button" onclick="bfgJump()">'+t('See all highlighted notes ↓','Xem toàn bộ nốt tô sáng ↓')+'</button>':'')+
 '<section class="card bfg-settings section bfg-extras">'+bfgChoices('level',t('Difficulty','Độ khó'),bfgOptions.level)+'<button id="bfgMoreToggle" class="btn secondary" type="button" aria-expanded="'+bfgMoreOpen+'" aria-controls="bfgMore" onclick="bfgToggleSection(\'more\')">'+t('More settings','Tùy chỉnh thêm')+' '+(bfgMoreOpen?'▴':'▾')+'</button><div id="bfgMore" '+(bfgMoreOpen?'':'hidden')+'><h2>'+t('Genre & approach','Thể loại và cách xử lý')+'</h2>'+controls+'<div class="bfg-tip"><strong>'+t(...bfgGenres[bfg.genre].label)+' · '+approachLabel+'</strong><p>'+t(...bfgGenres[bfg.genre].tip)+'</p><p class="small">'+t('The short example always uses chord notes; the settings below change this reference and practice advice, not its rhythm.','Câu mẫu ngắn luôn dùng nốt hợp âm; tùy chỉnh bên dưới đổi phần tham khảo và lời khuyên luyện tập, không đổi tiết tấu câu mẫu.')+'</p></div>'+bfgChoices('density',t('Fill density','Mật độ fill'),bfgOptions.density)+bfgChoices('placement',t('Placement','Vị trí fill'),bfgOptions.placement)+bfgChoices('approach',t('Note approach','Cách chọn nốt'),bfgOptions.approach)+'<p class="small">'+density+' '+place+'</p><p class="small">'+t('Beginner uses genre emphasis on chord/reference notes only; other approaches unlock at Intermediate, chromatic at Advanced. Density and placement are practice advice, not a timed pattern.','Cơ bản: ưu tiên theo thể loại trên nốt hợp âm và nốt đích. Trung cấp mở cách chọn nốt khác; nâng cao mở tiếp cận nửa cung. Mật độ và vị trí là hướng dẫn thực hành, không phải mẫu tiết tấu.')+'</p></div></section>'+
 (basic?'<button id="bfgTheoryToggle" class="btn secondary bfg-theory-toggle" type="button" aria-expanded="'+bfgTheoryOpen+'" aria-controls="bfgTheory" onclick="bfgToggleSection(\'theory\')">'+t('Why these notes?','Vì sao dùng các nốt này?')+' '+(bfgTheoryOpen?'▴':'▾')+'</button>':'')+
 '<div id="bfgTheory" '+(theoryVisible?'':'hidden')+'>'+exampleExplanation+explanation+'</div></div>';
}
