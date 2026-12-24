'use strict';
// Piano Companion: voicings, voice leading, two-hand guide and reverse chord finder.
// Bilingual text lives here (see cpT); vi.js skips .cp-content. Selections are saved in cpKey_.
const cpQualities={...songQualities,
 add11:{name:'Added eleventh',ints:[0,4,7,17],labels:['1','3','5','11']},'69':{name:'Six-nine',ints:[0,4,7,9,14],labels:['1','3','5','6','9']},
 '7b9':{name:'Dominant flat ninth',ints:[0,4,7,10,13],labels:['1','3','5','♭7','♭9']},'7#9':{name:'Dominant sharp ninth',ints:[0,4,7,10,15],labels:['1','3','5','♭7','♯9']},
 '11':{name:'Dominant eleventh',ints:[0,7,10,14,17],labels:['1','5','♭7','9','11']},m11:{name:'Minor eleventh',ints:[0,3,7,10,14,17],labels:['1','♭3','5','♭7','9','11']},
 '13':{name:'Dominant thirteenth',ints:[0,4,7,10,14,21],labels:['1','3','5','♭7','9','13']},maj13:{name:'Major thirteenth',ints:[0,4,7,11,14,21],labels:['1','3','5','7','9','13']},m13:{name:'Minor thirteenth',ints:[0,3,7,10,14,21],labels:['1','♭3','5','♭7','9','13']}};
const cpViNames={'':'Trưởng',m:'Thứ','5':'Hợp âm quãng 5','6':'Sáu trưởng',m6:'Sáu thứ','7':'Bảy át',maj7:'Bảy trưởng',m7:'Bảy thứ',mmaj7:'Thứ bảy trưởng',sus2:'Treo quãng 2',sus4:'Treo quãng 4','7sus4':'Bảy át treo 4',dim:'Giảm',dim7:'Bảy giảm',m7b5:'Bảy nửa giảm',aug:'Tăng',add9:'Thêm quãng 9',madd9:'Thứ thêm quãng 9','9':'Chín át',maj9:'Chín trưởng',m9:'Chín thứ',add11:'Thêm quãng 11','69':'Sáu-chín','7b9':'Bảy át giáng 9','7#9':'Bảy át thăng 9','11':'Mười một át',m11:'Mười một thứ','13':'Mười ba át',maj13:'Mười ba trưởng',m13:'Mười ba thứ'};
const cpGroups=[['Triads','Hợp âm ba',['','m','dim','aug','5']],['Suspended','Hợp âm treo',['sus2','sus4','7sus4']],['Sixth & added','Sáu & nốt thêm',['6','m6','69','add9','madd9','add11']],['Sevenths','Hợp âm bảy',['7','maj7','m7','mmaj7','m7b5','dim7']],['Extensions','Hợp âm mở rộng',['9','maj9','m9','7b9','7#9','11','m11','13','maj13','m13']]];
const cpVoicingTypes={close:['Close','Hẹp','Chord tones stacked as near to each other as possible.','Các nốt hợp âm xếp gần nhau nhất có thể.'],open:['Open','Mở','The second-lowest note moves up an octave, which adds space.','Nốt trầm thứ hai được đưa lên một quãng tám, tạo độ thoáng.'],shell:['Shell','Khung (shell)','Only the root, 3rd and 7th (or 6th): the notes that name the chord.','Chỉ nốt gốc, quãng 3 và quãng 7 (hoặc 6): những nốt xác định hợp âm.'],spread:['Spread','Trải rộng','Root and 5th low in the left hand, colour tones higher in the right.','Tay trái chơi nốt gốc và quãng 5 ở dưới, tay phải chơi nốt màu ở trên.'],rootless:['Rootless','Không nốt gốc','The root is left out. Use it when a bass player or your other hand covers the root.','Bỏ nốt gốc. Dùng khi người chơi bass hoặc tay còn lại đã chơi nốt gốc.']};
const cpHandStyles={root:['Root','Nốt gốc'],rootfifth:['Root + fifth','Gốc + quãng 5'],octave:['Octave bass','Bass quãng tám'],basic:['Basic','Cơ bản'],shell:['Shell','Khung (shell)'],jazz:['Jazz','Jazz'],open:['Open','Mở']};
let cpTab='voicing',cpRoot=0,cpQuality='',cpType='close',cpInv=0,cpOct=4,
 cpSeq=[{pc:2,q:'m7'},{pc:7,q:'7'},{pc:0,q:'maj7'}],cpStep=1,cpLocks={},cpStyle='full',
 cpHand='basic',cpHandOct=3,cpFingers=true,cpPicked=[],cpHistory=[],cpFindStart=48;
const cpKey_='fretlab-companion-v1',cpTabIds=['voicing','leading','hands','finder'],cpStyleIds=['full','shell','rootless'];
// Stored data is untrusted: every field is checked and anything invalid keeps its default. Loading never writes.
function cpLoad(){
 let v;try{v=JSON.parse(localStorage.getItem(cpKey_))}catch{return}
 if(!v||typeof v!=='object'||Array.isArray(v))return;
 const int=(x,min,max,d)=>Number.isInteger(x)&&x>=min&&x<=max?x:d,id=(x,list,d)=>list.includes(x)?x:d,chord=s=>s&&Number.isInteger(s.pc)&&s.pc>=0&&s.pc<12&&flOwn(cpQualities,s.q);
 cpTab=id(v.tab,cpTabIds,cpTab);cpRoot=int(v.root,0,11,cpRoot);if(flOwn(cpQualities,v.quality))cpQuality=v.quality;
 if(flOwn(cpVoicingTypes,v.type))cpType=v.type;cpInv=int(v.inv,0,6,cpInv);cpOct=int(v.oct,2,5,cpOct);
 if(Array.isArray(v.seq))cpSeq=v.seq.slice(0,12).filter(chord).map(s=>({pc:s.pc,q:s.q}));
 cpStep=int(v.step,0,Math.max(0,cpSeq.length-1),Math.max(0,Math.min(cpStep,cpSeq.length-1)));cpStyle=id(v.style,cpStyleIds,cpStyle);
 cpLocks={};if(v.locks&&typeof v.locks==='object')for(let i=0;i<cpSeq.length;i++){const lock=flOwn(v.locks,String(i))?v.locks[i]:null;if(typeof lock==='string'&&/^\d{2}(,\d{2}){0,5}$/.test(lock))cpLocks[i]=lock;}
 if(flOwn(cpHandStyles,v.hand))cpHand=v.hand;cpHandOct=int(v.handOct,3,4,cpHandOct);cpFingers=flBool(v.fingers,cpFingers);
 if(Array.isArray(v.picked))cpPicked=[...new Set(v.picked.filter(m=>Number.isInteger(m)&&m>=24&&m<=107))].slice(0,10);
 cpFindStart=[24,36,48,60,72].includes(v.findStart)?v.findStart:cpFindStart;
}
function cpSave(){
 try{localStorage.setItem(cpKey_,JSON.stringify({v:1,tab:cpTab,root:cpRoot,quality:cpQuality,type:cpType,inv:cpInv,oct:cpOct,seq:cpSeq,step:cpStep,style:cpStyle,locks:cpLocks,hand:cpHand,handOct:cpHandOct,fingers:cpFingers,picked:cpPicked,findStart:cpFindStart}))}catch{toast(cpT('Your selections could not be saved on this browser.','Không thể lưu lựa chọn trên trình duyệt này.'))}
}
const cpT=(en,vi)=>uiLang==='vi'?vi:en;
const cpMod=n=>((n%12)+12)%12;
function cpChord(pc,q){
 const quality=cpQualities[q],name=songNames[pc];
 return {raw:name+q,rootName:name,pc,q,bass:pc,bassName:name,label:name+q.replace(/b/g,'♭').replace(/#/g,'♯').replace(/^69$/,'6/9'),...quality,pcs:quality.ints.map(i=>(pc+i)%12)};
}
const cpQName=q=>cpT(cpQualities[q].name,cpViNames[q]);
const cpDegree=(c,m)=>c.labels[c.pcs.indexOf(cpMod(m))]||'';
const cpNote=(c,m)=>songPianoFullName(c,m);
// Index of the first chord tone whose label matches.
const cpFind=(c,labels)=>c.labels.findIndex(l=>labels.includes(l));
const cpThird=c=>cpFind(c,['3','♭3','sus','2','4']);
const cpSeventh=c=>cpFind(c,['7','♭7','𝄫7']);
const cpFifth=c=>cpFind(c,['5','♭5','♯5']);
// Stack the given intervals upward, each above the previous, starting at or above `from`.
function cpStack(c,ints,from){const out=[];let floor=from;for(const i of ints){let m=floor+cpMod(c.pc+i-floor);out.push(m);floor=m+1;}return out;}
// The most identifying intervals of a chord, at most `max` of them, in pitch order within one octave.
function cpCore(c,max=4){
 const rank=l=>/^(3|♭3|2|4)$/.test(l)?0:/^(7|♭7|𝄫7|6)$/.test(l)?1:/^(♭5|♯5)$/.test(l)?2:/^(13|11|♭9|♯9)$/.test(l)?3:l==='9'?4:l==='1'?5:6;
 return c.ints.map((v,i)=>[rank(c.labels[i]),v]).sort((a,b)=>a[0]-b[0]).slice(0,max).map(x=>x[1]%12).sort((a,b)=>a-b);
}
function cpRootlessInts(c){
 const third=cpThird(c),seventh=cpSeventh(c);if(seventh<0)return null;
 const nine=cpFind(c,['9','♭9','♯9']),top=cpFind(c,['13','11']),fifth=cpFifth(c);
 if(third<0)return [c.ints[fifth],c.ints[seventh],c.ints[nine],c.ints[top]];
 const second=top>=0?c.ints[top]:c.ints[fifth];
 return [c.ints[third],second,c.ints[seventh],...(nine>=0?[c.ints[nine]]:[])];
}
function cpInversions(c,type){
 if(type==='close'||type==='open'){
  if(type==='open'&&c.ints.length<3)return [];
  const shift=(cpOct+1)*12+c.pc-((c.pc>=7?48:60)+c.pc);
  return songPianoVoicings(c).map(v=>{let notes=v.notes.map(m=>m+shift);if(type==='open'){notes=[...notes];notes[1]+=12;notes.sort((a,b)=>a-b);}return {notes,label:v.label};});
 }
 const base=(cpOct+1)*12+c.pc,third=cpThird(c),seventh=cpFind(c,['7','♭7','𝄫7','6']),fifth=cpFifth(c);
 if(type==='shell'){if(third<0||seventh<0)return [];return [[c.ints[third],c.ints[seventh]],[c.ints[seventh],c.ints[third]]].map((p,i)=>({notes:cpStack(c,[0,...p],base),label:'Form '+'AB'[i]}));}
 if(type==='spread'){if(c.ints.length<3)return [];const low=cpStack(c,[0,c.ints[fifth<0?1:fifth]],base-12),upper=c.ints.filter((v,i)=>i&&i!==fifth);if(upper.length<2)upper.push(0);const rh=cpStack(c,upper.map(v=>v%12).sort((a,b)=>a-b),base);return [{notes:[...low,...rh],hands:{lh:low,rh},label:'Root position'}];}
 if(type==='rootless'){const ints=cpRootlessInts(c);if(!ints)return [];const half=Math.ceil(ints.length/2);return [ints,[...ints.slice(half),...ints.slice(0,half)]].map((p,i)=>({notes:cpStack(c,p,base),label:'Form '+'AB'[i]}));}
 return [];
}
// One hand: at most five notes within an octave. Otherwise divide between hands with the smallest stretch.
function cpSplit(notes){
 const span=a=>a.length?a[a.length-1]-a[0]:0;
 if(notes.length<=5&&span(notes)<=12)return {lh:[],rh:notes};
 let best=null;
 for(let i=1;i<notes.length;i++){const lh=notes.slice(0,i),rh=notes.slice(i);if(lh.length>5||rh.length>5)continue;const score=Math.max(span(lh),span(rh))*10+Math.abs(lh.length-rh.length);if(!best||score<best.score)best={lh,rh,score};}
 return best||{lh:notes.slice(0,-5),rh:notes.slice(-5)};
}
// Standard block-chord fingerings; none are suggested for a stretch beyond an octave.
function cpFingering(notes,hand){
 const n=notes.length;if(!n)return [];
 const span=notes[n-1]-notes[0],left=hand==='lh';if(span>12||n>5)return null;
 if(n===1)return left?[5]:[1];
 if(n===2){const f=span>=7?5:span>=3?3:2;return left?[f,1]:[1,f];}
 const first=notes[1]-notes[0],last=notes[n-1]-notes[n-2];
 if(n===3)return left?(first>=5?[5,2,1]:[5,3,1]):(last>=5?[1,2,5]:[1,3,5]);
 if(n===4)return left?(first<=2?[5,4,2,1]:[5,3,2,1]):(last<=2?[1,2,4,5]:[1,2,3,5]);
 return left?[5,4,3,2,1]:[1,2,3,4,5];
}
function cpCurrentVoicing(){
 const c=cpChord(cpRoot,cpQuality);if(!cpInversions(c,cpType).length)cpType='close';
 const list=cpInversions(c,cpType);cpInv=Math.min(cpInv,list.length-1);
 return {c,list,voicing:list[cpInv],hands:list[cpInv].hands||cpSplit(list[cpInv].notes)};
}
// Basic right hand: 3rd or suspension, 5th, 7th or 6th, plus the note an "add" or 11th chord is named after.
// Triads keep the root on top of the shape; larger chords leave the root to the left hand.
function cpBasicInts(c){
 const keep=c.ints.filter((v,i)=>/^(3|♭3|2|4|5|♭5|♯5|7|♭7|𝄫7|6)$/.test(c.labels[i])||/add/.test(c.q)&&/^(9|11)$/.test(c.labels[i])||c.q==='11'&&c.labels[i]==='11');
 return (keep.length<3?[0,...keep]:keep).map(v=>v%12).sort((a,b)=>cpMod(a)-cpMod(b));
}
// Names every chord tone a shape does not play.
function cpOmitted(c,notes){
 const played=new Set(notes.map(m=>m%12)),gone=c.labels.map((l,i)=>[l,c.pcs[i]]).filter(([,pc])=>!played.has(pc));
 if(!gone.length)return '';
 return '<p class="small cp-omitted">'+cpT('Left out of this shape: ','Thế này bỏ các nốt: ')+escapeHTML(gone.map(([l,pc])=>songSpell(c,pc)+' ('+l+')').join(', '))+'. '+
 (gone.some(([l])=>l==='1')?cpT('The root (1) must come from a bass player or your other hand. ','Nốt gốc (1) cần người chơi bass hoặc tay còn lại đảm nhận. '):'')+
 (gone.some(([l])=>/^(♭5|♯5|9|♭9|♯9|11|13|6)$/.test(l))?cpT('This is a simplified version, so some of the chord’s colour is missing.','Đây là bản giản lược nên thiếu một phần màu sắc của hợp âm.'):cpT('This simplification keeps the chord recognisable.','Cách giản lược này vẫn giữ được nét của hợp âm.'))+'</p>';
}
// Two-hand arrangements. Left hand sits below the right hand.
function cpTwoHands(c,style,oct){
 const low=(oct)*12+c.pc,fifth=cpFifth(c),third=cpThird(c),seventh=cpFind(c,['7','♭7','𝄫7','6']),rhFrom=Math.max(55,(oct+2)*12);
 const rhClose=ints=>cpStack(c,ints,rhFrom+cpMod(c.pc+ints[0]-rhFrom));
 const full=rhClose(cpCore(c,4));
 if(style==='root')return {lh:[low],rh:full};
 if(style==='rootfifth')return fifth<0?null:{lh:cpStack(c,[0,c.ints[fifth]],low),rh:full};
 if(style==='octave')return {lh:[low,low+12],rh:full};
 if(style==='basic')return {lh:[low],rh:rhClose(cpBasicInts(c))};
 if(style==='shell'){if(third<0||seventh<0)return null;const lh=cpStack(c,[0,c.ints[seventh]],low),rest=c.ints.filter((v,i)=>i&&i!==seventh&&c.labels[i]!=='5').map(v=>v%12).sort((a,b)=>a-b);return {lh,rh:rhClose(rest.slice(0,4))};}
 if(style==='jazz'){const ints=cpRootlessInts(c);return ints?{lh:[low],rh:cpStack(c,ints,rhFrom)}:null;}
 if(style==='open'){if(third<0||fifth<0)return null;const top=seventh<0?[c.ints[third],0]:[c.ints[third],c.ints[seventh]];return {lh:cpStack(c,[0,c.ints[fifth]],low),rh:cpStack(c,top,rhFrom)};}
 return null;
}
function cpDifficulty(hands){
 const span=a=>a.length?Math.max(...a)-Math.min(...a):0,worst=Math.max(span(hands.lh),span(hands.rh)),count=hands.lh.length+hands.rh.length;
 return worst>12||count>=7?2:worst>9||count>=5?1:0;
}
// Voice leading: right-hand candidates (close position, one-octave span) and the smoothest path through them.
// A style the chord cannot form falls back to the full chord, which the view labels.
function cpHasStyle(c,style){return style==='shell'?cpThird(c)>=0&&cpFind(c,['7','♭7','𝄫7','6'])>=0:style==='rootless'?!!cpRootlessInts(c):true;}
function cpCandidates(c){
 const style=cpHasStyle(c,cpStyle)?cpStyle:'full';
 const ints=style==='shell'?[c.ints[cpThird(c)],c.ints[cpFind(c,['7','♭7','𝄫7','6'])]]:style==='rootless'?cpRootlessInts(c):cpCore(c,4);
 const pcs=[...new Set(ints.map(i=>(c.pc+i)%12))],out=[];
 for(let low=52;low<=72;low++){if(!pcs.includes(low%12))continue;out.push(pcs.map(pc=>low+cpMod(pc-low)).sort((a,b)=>a-b));}
 return out;
}
// Retained notes stay; the others are paired in pitch order with the least total movement (max one octave).
function cpCompare(a,b){
 const kept=a.filter(m=>b.includes(m)),x=a.filter(m=>!b.includes(m)),y=b.filter(m=>!a.includes(m)),memo=new Map();
 const solve=(i,j)=>{
  const key=i*16+j;if(memo.has(key))return memo.get(key);
  let best;
  if(i===x.length)best={cost:(y.length-j)*7,moved:[],released:[],added:y.slice(j)};
  else if(j===y.length)best={cost:(x.length-i)*7,moved:[],released:x.slice(i),added:[]};
  else{
   const d=Math.abs(x[i]-y[j]),pair=solve(i+1,j+1),drop=solve(i+1,j),add=solve(i,j+1);
   best={...drop,cost:drop.cost+7,released:[x[i],...drop.released]};
   if(add.cost+7<best.cost)best={...add,cost:add.cost+7,added:[y[j],...add.added]};
   if(d<=12&&pair.cost+d<=best.cost)best={...pair,cost:pair.cost+d,moved:[[x[i],y[j]],...pair.moved]};
  }
  memo.set(key,best);return best;
 };
 return {kept,...solve(0,0)};
}
// Finger numbers for retained right-hand notes, taken from the two suggested fingerings.
function cpRetainedFingers(prev,next){
 const a=cpFingering(prev,'rh'),b=cpFingering(next,'rh');
 return a&&b?next.filter(m=>prev.includes(m)).map(m=>({m,from:a[prev.indexOf(m)],to:b[next.indexOf(m)]})):[];
}
function cpFingerAdvice(c,prev,next,kept){
 if(!kept.length)return '';
 return '<p class="small cp-fingers"><b>'+cpT('Right-hand fingers on retained notes: ','Ngón tay phải trên các nốt giữ lại: ')+'</b>'+escapeHTML(cpRetainedFingers(prev,next).map(r=>cpNote(c,r.m)+' '+(r.from===r.to?cpT('stays on finger '+r.to,'vẫn dùng ngón '+r.to):cpT('changes from finger '+r.from+' to '+r.to,'đổi từ ngón '+r.from+' sang ngón '+r.to))).join('; '))+'.</p>';
}
const cpRegister=v=>Math.abs(v.reduce((a,b)=>a+b,0)/v.length-64)*.8;
function cpPlan(seq,locks={}){
 const options=seq.map((s,i)=>{const all=cpCandidates(cpChord(s.pc,s.q));const locked=locks[i]&&all.find(v=>v.join()===locks[i]);return locked?[locked]:all;});
 let prev=options[0]?.map(v=>({cost:cpRegister(v),path:[v]}))||[];
 for(let i=1;i<options.length;i++)prev=options[i].map(v=>{let best=null;for(const p of prev){const cost=p.cost+cpCompare(p.path[i-1],v).cost+cpRegister(v);if(!best||cost<best.cost)best={cost,path:[...p.path,v]};}return best;});
 return prev.length?prev.reduce((a,b)=>b.cost<a.cost?b:a).path:[];
}
// Reverse finder: exact chords, chords with the perfect 5th left out, and slash chords over a non-chord bass.
function cpIdentify(midis){
 if(!midis.length)return [];
 const bass=Math.min(...midis)%12,pcs=[...new Set(midis.map(m=>m%12))],results=[];
 if(pcs.length<2)return [];
 const order=['','m','7','m7','maj7','5','sus4','sus2','6','m6','dim','aug','m7b5','dim7','add9','9'];
 for(let pc=0;pc<12;pc++)for(const q of Object.keys(cpQualities)){
  const c=cpChord(pc,q),simple=order.indexOf(q),penalty=simple<0?order.length:simple;
  const add=(score,slash,noFifth)=>results.push({c,slash,noFifth,bass,score:score-penalty*.5-(c.pcs.length*.1),name:c.label+(slash?'/'+(c.pcs.includes(bass)?songSpell(c,bass):songNames[bass]):'')});
  const same=(a,b)=>a.length===b.length&&a.every(x=>b.includes(x));
  const fifth=c.labels.indexOf('5'),without=fifth>=0&&cpThird(c)>=0&&c.pcs.length>=4?c.pcs.filter((x,i)=>i!==fifth):null;
  // A 9th or 11th in the bass reads more naturally as a slash chord (C/D rather than Cadd9/D).
  if(same(pcs,c.pcs))add(/^(9|11)$/.test(c.labels[c.pcs.indexOf(bass)])?65:100+(pc===bass?20:0),pc!==bass,false);
  else if(without&&same(pcs,without))add(80+(pc===bass?20:0),pc!==bass,true);
  if(!c.pcs.includes(bass)&&c.pcs.length>=3&&same(pcs.filter(x=>x!==bass),c.pcs))add(70,true,false);
 }
 return results.sort((a,b)=>b.score-a.score).slice(0,6);
}
// ---- UI ----
function cpBtn(label,fn,on=false,extra='',key=fn){return '<button type="button" class="cp-opt'+(on?' selected':'')+'" data-cp="'+escapeHTML(key)+'" aria-pressed="'+on+'" onclick="'+fn+'" '+extra+'>'+label+'</button>';}
function cpAct(label,fn,kind='',extra=''){return button(label,fn,kind,'data-cp="'+escapeHTML(fn)+'" '+extra);}
function cpRootPicker(selected,fn){return '<div class="cp-label">'+cpT('Root note','Nốt gốc')+'</div><div class="cp-roots">'+songNames.map((n,i)=>cpBtn(n,fn+'('+i+')',selected===i)).join('')+'</div>';}
function cpQualityPicker(pc,selected,fn){return cpGroups.map(([en,vi,list])=>'<div class="cp-label">'+cpT(en,vi)+'</div><div class="cp-row">'+list.map(q=>cpBtn(escapeHTML(cpChord(pc,q).label),fn+"('"+q+"')",selected===q,'title="'+escapeHTML(cpQName(q))+'"')).join('')+'</div>').join('');}
// marks: midi -> {cls, top, name, sub}
function cpKeyboard(marks,press,lo,hi){
 const all=[...marks.keys()];
 if(lo===undefined){lo=Math.floor(Math.min(...all)/12)*12;hi=Math.max(lo+23,Math.ceil((Math.max(...all)+1)/12)*12-1);}
 const mids=Array.from({length:hi-lo+1},(_,i)=>lo+i),count=mids.filter(m=>!pianoBlack.has(m%12)).length;
 let w=0;const keys=[];
 for(const m of mids){
  const k=marks.get(m),isBlack=pianoBlack.has(m%12),style=isBlack?'left:'+((w-.31)*100/count)+'%;width:'+(100/count*.62)+'%':'width:'+(100/count)+'%';
  const html='<button type="button" class="piano-key '+(isBlack?'piano-black':'piano-white')+(k?' piano-shape-key '+k.cls:'')+'" style="'+style+'" data-piano-midi="'+m+'" data-cp="key'+m+'" onclick="'+press+'('+m+')" aria-label="'+escapeHTML(k?.aria||songNames[m%12]+(Math.floor(m/12)-1))+'"'+(press==='cpToggle'?' aria-pressed="'+!!k+'"':'')+'><span class="piano-key-top">'+(k?.top?'<b class="piano-order">'+escapeHTML(k.top)+'</b>':'')+'</span><span class="piano-key-text">'+(k?'<strong>'+escapeHTML(k.name)+'</strong><small>'+escapeHTML(k.sub||'')+'</small>':'')+(m%12===0?'<span class="piano-octave">C'+(Math.floor(m/12)-1)+'</span>':'')+'</span></button>';
  keys.push(html);if(!isBlack)w++;
 }
 return '<div class="piano-scroll" tabindex="0" aria-label="'+cpT('Piano keyboard','Bàn phím piano')+'"><div class="piano-keyboard" style="--white-count:'+count+'"><div class="piano-white-row">'+keys.join('')+'</div></div></div>';
}
function cpMarks(c,hands,fingers=true){
 const marks=new Map();
 for(const hand of ['lh','rh']){
  const f=cpFingering(hands[hand],hand);
  hands[hand].forEach((m,i)=>{const degree=cpDegree(c,m),finger=fingers&&f?String(f[i]):'';marks.set(m,{cls:'cp-'+hand+(cpMod(m)===c.pc?' cp-rootkey':''),top:finger,name:songSpell(c,m%12),sub:degree,aria:cpNote(c,m)+', '+degree+', '+(hand==='lh'?cpT('left hand','tay trái'):cpT('right hand','tay phải'))});});
 }
 return marks;
}
function cpHandList(c,hands,fingers=true){
 return '<div class="cp-hands">'+[['lh',cpT('Left hand','Tay trái')],['rh',cpT('Right hand','Tay phải')]].filter(([h])=>hands[h].length).map(([h,name])=>{
  const f=cpFingering(hands[h],h);
  return '<div class="cp-hand cp-hand-'+h+'"><strong>'+name+'</strong><div class="cp-row">'+hands[h].map(m=>'<button type="button" class="cp-chip" data-cp="note'+h+m+'" onclick="cpPlay(['+m+'])"><b>'+escapeHTML(cpNote(c,m))+'</b><small>'+escapeHTML(cpDegree(c,m))+'</small></button>').join('')+'</div>'+
  (fingers?'<p class="small">'+(f?cpT('Fingers (low to high): ','Ngón (trầm đến cao): ')+f.join(' · '):cpT('Wider than an octave: roll the notes, or leave one out.','Rộng hơn một quãng tám: hãy rải nốt hoặc bỏ bớt một nốt.'))+'</p>':'')+'</div>';
 }).join('')+'</div>';
}
function cpListen(notes){return '<div class="cp-row cp-actions">'+cpAct(cpT('Play chord','Phát hợp âm'),'cpPlay(['+notes+'])')+cpAct(cpT('Play arpeggio','Phát rải'),'cpPlay(['+notes+'],true)','secondary')+cpAct(cpT('Stop','Dừng'),'pianoStop(false)','ghost')+'</div>';}
const cpInvLabel=l=>uiLang==='vi'?l.replace('Root position','Thế gốc').replace(/(\d)(st|nd|rd|th) inversion/,'Đảo $1').replace('Inversion','Đảo').replace('Form','Dạng'):l;
function cpVoicingView(){
 const {c,list,voicing,hands}=cpCurrentVoicing(),type=cpVoicingTypes[cpType],notes=voicing.notes;
 return '<section class="card cp-panel">'+cpRootPicker(cpRoot,'cpSetRoot')+cpQualityPicker(cpRoot,cpQuality,'cpSetQuality')+
 '<div class="cp-label">'+cpT('Voicing (how the notes are arranged)','Thế bấm (cách sắp xếp nốt)')+'</div><div class="cp-row">'+Object.entries(cpVoicingTypes).map(([k,v])=>cpBtn(cpT(v[0],v[1]),"cpSetType('"+k+"')",cpType===k,cpInversions(c,k).length?'':'disabled')).join('')+'</div>'+
 (list.length>1?'<div class="cp-label">'+cpT('Inversion (which note is lowest)','Đảo (nốt nào thấp nhất)')+'</div><div class="cp-row">'+list.map((v,i)=>cpBtn(escapeHTML(cpInvLabel(v.label)),'cpSetInv('+i+')',cpInv===i)).join('')+'</div>':'')+
 '<div class="cp-label">'+cpT('Octave (4 starts at middle C)','Quãng tám (4 bắt đầu từ Đô giữa)')+'</div><div class="cp-row">'+[2,3,4,5].map(o=>cpBtn(String(o),'cpSetOct('+o+')',cpOct===o)).join('')+'</div></section>'+
 '<section class="card section cp-panel"><h2>'+escapeHTML(c.label)+' · '+escapeHTML(cpQName(c.q))+'</h2><p>'+cpT(type[2],type[3])+' '+cpT('Formula: ','Công thức: ')+c.labels.join(' – ')+cpT(' (numbers count scale steps above the root).',' (số là bậc tính từ nốt gốc).')+
 (c.q==='11'?' '+cpT('The 3rd is left out because it clashes with the 11th.','Bỏ quãng 3 vì nó chỏi với quãng 11.'):/13/.test(c.q)?' '+cpT('The 11th is usually left out of 13th chords.','Hợp âm 13 thường bỏ quãng 11.'):'')+'</p>'+
 cpOmitted(c,notes)+cpKeyboard(cpMarks(c,hands),'cpKey')+cpLegend()+cpHandList(c,hands)+cpListen(notes)+'</section>';
}
function cpLegend(){return '<p class="small cp-scroll-hint">'+cpT('Swipe the keyboard sideways to see both hands.','Vuốt ngang bàn phím để xem cả hai tay.')+'</p><div class="cp-legend"><span><i class="cp-lh"></i>'+cpT('Left hand','Tay trái')+'</span><span><i class="cp-rh"></i>'+cpT('Right hand','Tay phải')+'</span><span>'+cpT('White outline = root · circle = finger (1 is the thumb)','Viền trắng = nốt gốc · số tròn = ngón (1 là ngón cái)')+'</span></div>';}
function cpLeadView(){
 const usable=style=>style==='full'||cpSeq.some(s=>cpHasStyle(cpChord(s.pc,s.q),style));if(!usable(cpStyle))cpStyle='full';
 const path=cpPlan(cpSeq,cpLocks);cpStep=Math.max(0,Math.min(cpStep,cpSeq.length-1));
 const styles=[['full',cpT('Full chord','Đủ nốt')],['shell',cpT('Shell (3rd + 7th)','Khung (quãng 3 + 7)')],['rootless',cpT('Rootless','Không nốt gốc')]];
 let h='<section class="card cp-panel"><h2>'+cpT('Your chord sequence','Vòng hợp âm của bạn')+'</h2><div class="cp-seq">'+cpSeq.map((s,i)=>{const c=cpChord(s.pc,s.q);return '<div class="cp-slot'+(i===cpStep?' selected':'')+'">'+cpBtn('<b>'+escapeHTML(c.label)+'</b>'+(cpHasStyle(c,cpStyle)?'':'<small>'+cpT('full chord','đủ nốt')+'</small>'),'cpSetStep('+i+')',i===cpStep)+'<div><button type="button" data-cp="left'+i+'" onclick="cpMove('+i+',-1)" '+(i?'':'disabled')+' aria-label="'+cpT('Move earlier','Chuyển lên trước')+'">‹</button><button type="button" data-cp="del'+i+'" onclick="cpRemove('+i+')" aria-label="'+cpT('Remove chord','Xóa hợp âm')+'">×</button><button type="button" data-cp="right'+i+'" onclick="cpMove('+i+',1)" '+(i<cpSeq.length-1?'':'disabled')+' aria-label="'+cpT('Move later','Chuyển ra sau')+'">›</button></div></div>';}).join('')+(cpSeq.length?'':'<p>'+cpT('Add a chord below to begin.','Thêm hợp âm bên dưới để bắt đầu.')+'</p>')+'</div>'+
 '<details class="cp-add" '+(cpSeq.length<2?'open':'')+' data-cp-details><summary data-cp="add">'+cpT('Add a chord','Thêm hợp âm')+' ('+cpSeq.length+'/12)</summary>'+cpRootPicker(cpRoot,'cpSetRoot')+cpQualityPicker(cpRoot,cpQuality,'cpSetQuality')+'<div class="cp-row cp-actions">'+cpAct('+ '+cpT('Add ','Thêm ')+escapeHTML(cpChord(cpRoot,cpQuality).label),'cpAdd()','',cpSeq.length>=12?'disabled':'')+'</div></details>'+
 '<div class="cp-label">'+cpT('Right-hand notes','Nốt tay phải')+'</div><div class="cp-row">'+styles.map(([v,n])=>cpBtn(n,"cpSetStyle('"+v+"')",cpStyle===v,usable(v)?'':'disabled')).join('')+'</div>'+
 (styles.some(([v])=>!usable(v))?'<p class="small">'+cpT('Shell needs a chord with a 3rd (or suspension) and a 7th or 6th. Rootless needs a 7th. Greyed options fit no chord in this sequence.','Thế khung cần hợp âm có quãng 3 (hoặc nốt treo) và quãng 7 hoặc 6. Thế không nốt gốc cần quãng 7. Lựa chọn bị mờ không hợp với hợp âm nào trong vòng.')+'</p>':'')+
 '<div class="cp-label">'+cpT('Examples','Ví dụ')+'</div><div class="cp-row">'+cpAct('ii–V–I (C)',"cpPreset('251')",'ghost')+cpAct('I–V–vi–IV (C)',"cpPreset('1564')",'ghost')+cpAct(cpT('Clear sequence','Xóa vòng'),"cpPreset('')",'ghost')+'</div></section>';
 if(!cpSeq.length)return h;
 const s=cpSeq[cpStep],c=cpChord(s.pc,s.q),notes=path[cpStep],prev=cpStep?path[cpStep-1]:null,diff=prev?cpCompare(prev,notes):null,pc=cpStep?cpChord(cpSeq[cpStep-1].pc,cpSeq[cpStep-1].q):null;
 const marks=cpMarks(c,{lh:[],rh:notes});
 if(diff){for(const m of notes){const k=marks.get(m);k.cls=diff.kept.includes(m)?'cp-kept':diff.added.includes(m)?'cp-new':'cp-moved';}
  for(const m of [...diff.released,...diff.moved.map(x=>x[0])])if(!marks.has(m))marks.set(m,{cls:'cp-released',name:songSpell(pc,m%12),sub:'×',aria:cpNote(pc,m)+', '+cpT('let go','nhả')});}
 const bass=36+c.pc;marks.set(bass,{cls:'cp-lh cp-rootkey',name:songSpell(c,c.pc),sub:'1',top:'5',aria:cpNote(c,bass)+', '+cpT('left hand root','nốt gốc tay trái')});
 const list=names=>names.length?names.join(', '):'—';
 h+='<section class="card section cp-panel"><h2>'+(cpStep+1)+'. '+escapeHTML(c.label)+'</h2><p>'+(cpStep?cpT('Moving from ','Chuyển từ ')+escapeHTML(pc.label)+cpT(': shared notes stay on the same keys and the others move a short way.',': các nốt chung giữ nguyên phím, các nốt còn lại di chuyển quãng ngắn.'):cpT('Starting shape. Select the next chord to see how each note moves.','Thế bắt đầu. Chọn hợp âm tiếp theo để xem từng nốt di chuyển.'))+' '+cpT('The left hand plays the root.','Tay trái chơi nốt gốc.')+'</p>'+(cpHasStyle(c,cpStyle)?'':'<p class="cp-fallback">'+escapeHTML(c.label)+cpT(' cannot form this shape, so the full chord is shown instead.',' không tạo được thế này nên hiển thị đủ nốt.')+'</p>')+cpOmitted(c,[36+c.pc,...notes])+
 
 cpKeyboard(marks,'cpKey')+
 (diff?'<ul class="cp-changes"><li class="cp-kept"><b>'+cpT('Retained','Giữ nguyên')+':</b> '+escapeHTML(list(diff.kept.map(m=>cpNote(c,m))))+'</li><li class="cp-moved"><b>'+cpT('Moving','Di chuyển')+':</b> '+escapeHTML(list(diff.moved.map(([a,b])=>cpNote(pc,a)+' → '+cpNote(c,b)+' ('+(b>a?'+':'−')+Math.abs(b-a)+')')))+'</li><li class="cp-released"><b>'+cpT('Released','Nhả ra')+':</b> '+escapeHTML(list(diff.released.map(m=>cpNote(pc,m))))+'</li><li class="cp-new"><b>'+cpT('New','Nốt mới')+':</b> '+escapeHTML(list(diff.added.map(m=>cpNote(c,m))))+'</li></ul>'+cpFingerAdvice(c,prev,notes,diff.kept)+'<p class="small">'+cpT('Numbers in brackets are semitones (one key = one semitone).','Số trong ngoặc là nửa cung (một phím = một nửa cung).')+'</p>':'')+
 cpHandList(c,{lh:[bass],rh:notes})+cpListen([bass,...notes])+'<div class="cp-row">'+cpAct(cpT('Play whole sequence','Phát cả vòng'),'cpPlaySeq()','secondary')+'</div>';
 const after=cpStep<path.length-1?path[cpStep+1]:null;
 const alternatives=cpCandidates(c).map(v=>({v,move:(prev?cpCompare(prev,v).cost:0)+(after?cpCompare(v,after).cost:0),kept:prev?cpCompare(prev,v).kept.length:0})).sort((a,b)=>a.move-b.move||cpRegister(a.v)-cpRegister(b.v)).slice(0,4);
 h+='<h3 class="cp-sub">'+cpT('Compare voicings','So sánh thế bấm')+'</h3><div class="cp-alts">'+alternatives.map(a=>cpBtn('<b>'+escapeHTML(a.v.map(m=>cpNote(c,m)).join(' '))+'</b><small>'+(path.length>1?cpT('movement score ','điểm di chuyển ')+a.move+' · ':'')+(prev?a.kept+cpT(' retained',' nốt giữ'):cpT('starting shape','thế bắt đầu'))+'</small>',"cpLock('"+a.v.join()+"')",a.v.join()===notes.join())).join('')+'</div><p class="small">'+cpT('A lower score means less hand movement. Choosing one pins it and the other chords adjust.','Điểm thấp hơn nghĩa là tay di chuyển ít hơn. Chọn một thế để cố định, các hợp âm khác sẽ điều chỉnh theo.')+'</p>'+(Object.keys(cpLocks).length?cpAct(cpT('Use suggested voicings','Dùng thế được gợi ý'),'cpUnlock()','ghost'):'')+'</section>';
 return h;
}
function cpHandsView(){
 const c=cpChord(cpRoot,cpQuality);if(!cpTwoHands(c,cpHand,cpHandOct))cpHand='basic';
 const hands=cpTwoHands(c,cpHand,cpHandOct),level=cpDifficulty(hands);
 const tips={root:['Left hand plays one low root while the right hand plays the chord.','Tay trái chơi một nốt gốc trầm, tay phải chơi hợp âm.'],rootfifth:['Root and 5th make a fuller, steady bass.','Nốt gốc và quãng 5 cho âm trầm đầy và vững hơn.'],octave:['The same root in two octaves gives a strong bass.','Cùng một nốt gốc ở hai quãng tám cho âm trầm mạnh.'],basic:['The easiest shape: one bass note, plus the notes that define the chord (such as the 3rd and 7th).','Thế dễ nhất: một nốt bass cùng các nốt xác định hợp âm (như quãng 3 và quãng 7).'],shell:['Left hand plays root and 7th (or 6th); right hand adds the 3rd and colour notes.','Tay trái chơi gốc và quãng 7 (hoặc 6); tay phải thêm quãng 3 và nốt màu.'],jazz:['Left hand keeps the root; right hand plays a rootless voicing.','Tay trái giữ nốt gốc; tay phải chơi thế không nốt gốc.'],open:['Wide spacing between the hands for a spacious sound.','Hai tay cách rộng để âm thanh thoáng.']};
 const easier=cpHand!=='basic'?'basic':null;
 return '<section class="card cp-panel">'+cpRootPicker(cpRoot,'cpSetRoot')+cpQualityPicker(cpRoot,cpQuality,'cpSetQuality')+
 '<div class="cp-label">'+cpT('Two-hand style','Kiểu hai tay')+'</div><div class="cp-row">'+Object.entries(cpHandStyles).map(([k,v])=>cpBtn(cpT(v[0],v[1]),"cpSetHand('"+k+"')",cpHand===k,cpTwoHands(c,k,cpHandOct)?'':'disabled')).join('')+'</div>'+
 '<div class="cp-label">'+cpT('Left-hand octave','Quãng tám tay trái')+'</div><div class="cp-row">'+[3,4].map(o=>cpBtn(String(o-1),'cpSetHandOct('+o+')',cpHandOct===o)).join('')+cpBtn(cpT('Show fingerings','Hiện số ngón'),'cpToggleFingers()',cpFingers)+'</div></section>'+
 '<section class="card section cp-panel"><h2>'+escapeHTML(c.label)+' · '+cpT(...cpHandStyles[cpHand])+'</h2><p>'+cpT(...tips[cpHand])+'</p><p class="cp-level cp-level-'+level+'">'+cpT('Difficulty: ','Độ khó: ')+[cpT('Easy','Dễ'),cpT('Medium','Vừa'),cpT('Harder','Khó hơn')][level]+'</p>'+
 cpOmitted(c,[...hands.lh,...hands.rh])+cpKeyboard(cpMarks(c,hands,cpFingers),'cpKey')+cpLegend()+cpHandList(c,hands,cpFingers)+cpListen([...hands.lh,...hands.rh])+
 (easier?'<div class="cp-row">'+cpAct(cpT('Try the easier Basic shape','Thử thế Cơ bản dễ hơn'),"cpSetHand('basic')",'ghost')+'</div>':'')+'</section>';
}
const cpIntervals=[['Unison / octave','Đồng âm / quãng tám'],['Minor 2nd','Quãng 2 thứ'],['Major 2nd','Quãng 2 trưởng'],['Minor 3rd','Quãng 3 thứ'],['Major 3rd','Quãng 3 trưởng'],['Perfect 4th','Quãng 4 đúng'],['Tritone','Quãng ba cung'],['Perfect 5th','Quãng 5 đúng'],['Minor 6th','Quãng 6 thứ'],['Major 6th','Quãng 6 trưởng'],['Minor 7th','Quãng 7 thứ'],['Major 7th','Quãng 7 trưởng']];
function cpFinderView(){
 const picked=[...cpPicked].sort((a,b)=>a-b),found=cpIdentify(picked),best=found[0],pcs=[...new Set(picked.map(m=>m%12))];
 const spell=m=>best?(best.c.pcs.includes(m%12)?songSpell(best.c,m%12):songNames[m%12]):songNames[m%12];
 const marks=new Map(picked.map(m=>[m,{cls:'cp-rh'+(best&&m%12===best.c.pc?' cp-rootkey':''),name:spell(m),sub:best?cpDegree(best.c,m)||cpT('bass','bass'):''}]));
 let result;
 if(!picked.length)result='<p>'+cpT('Tap two or more keys. The lowest one is treated as the bass.','Chạm hai phím trở lên. Phím thấp nhất được xem là nốt bass.')+'</p>';
 else if(pcs.length===1)result='<h2>'+songNames[pcs[0]]+'</h2><p>'+cpT('One note name so far (the same note in other octaves does not change it). Add a different note.','Mới có một tên nốt (cùng nốt ở quãng tám khác không làm đổi). Hãy thêm một nốt khác.')+'</p>';
 else{
  const interval=pcs.length===2?cpIntervals[cpMod(pcs.find(p=>p!==picked[0]%12)-picked[0]%12)]:null;
  result=(interval?'<p>'+cpT('Interval above the bass: ','Quãng tính từ bass: ')+'<b>'+cpT(...interval)+'</b></p>':'')+
  (found.length?found.map((r,i)=>{
   const inv=r.c.pcs.indexOf(r.bass),why=r.bass===r.c.pc?cpT('Root position: the root is the lowest note.','Thế gốc: nốt gốc là nốt thấp nhất.'):inv>=0?cpT('Inversion (slash chord): the '+r.c.labels[inv]+' is in the bass.','Hợp âm đảo (slash): quãng '+r.c.labels[inv]+' nằm ở bass.'):cpT('Slash chord: the bass note is not part of the upper chord.','Hợp âm slash: nốt bass không thuộc hợp âm phía trên.');
   return '<article class="cp-result'+(i?'':' best')+'"><span class="small">'+(i?cpT('Also possible','Cũng có thể là'):cpT('Most likely','Khả năng cao nhất'))+'</span><h3>'+escapeHTML(r.name)+'</h3><p>'+escapeHTML(cpQName(r.c.q))+' · '+cpT('intervals ','quãng ')+r.c.labels.join(' – ')+'</p><p>'+why+(r.noFifth?' '+cpT('The 5th is left out, which is common.','Đã bỏ quãng 5, điều này rất phổ biến.'):'')+'</p></article>';
  }).join(''):'<p>'+cpT('No chord name in this library fits these notes exactly. Try removing one.','Không có tên hợp âm nào trong thư viện khớp chính xác. Hãy thử bỏ một nốt.')+'</p>')+
  (picked.length>pcs.length?'<p class="small">'+cpT('Notes doubled in another octave count once.','Nốt trùng ở quãng tám khác chỉ tính một lần.')+'</p>':'')+
  (found.length>1?'<p class="small">'+cpT('The same keys can have several names; the song’s key and bass line decide which fits.','Cùng một nhóm phím có thể có nhiều tên; tông và đường bass của bài quyết định tên phù hợp.')+'</p>':'');
 }
 return '<section class="card cp-panel"><div class="cp-row">'+cpAct(cpT('Undo','Hoàn tác'),'cpUndo()','secondary',cpHistory.length?'':'disabled')+cpAct(cpT('Clear','Xóa nốt'),'cpClear()','ghost',cpPicked.length?'':'disabled')+cpAct(cpT('Reset','Đặt lại'),'cpResetFinder()','ghost')+cpAct(cpT('− Octave','− Quãng tám'),'cpFindShift(-1)','ghost',cpFindStart<=24?'disabled':'')+cpAct(cpT('+ Octave','+ Quãng tám'),'cpFindShift(1)','ghost',cpFindStart>=72?'disabled':'')+'</div>'+
 cpKeyboard(marks,'cpToggle',cpFindStart,cpFindStart+35)+
 '<p class="small cp-scroll-hint">'+cpT('Swipe the keyboard sideways for higher keys.','Vuốt ngang bàn phím để thấy các phím cao.')+'</p><p class="small">'+cpT('Selected: ','Đã chọn: ')+escapeHTML(picked.length?picked.map(m=>spell(m)+(Math.floor(m/12)-1)).join(' · '):'—')+'</p>'+(picked.length?cpListen(picked):'')+'</section><section class="card section cp-panel" role="status">'+result+'</section>';
}
function cpPage(){
 const tabs=[['voicing',cpT('Voicing Builder','Tạo thế bấm'),cpVoicingView],['leading',cpT('Voice Leading','Dẫn giọng'),cpLeadView],['hands',cpT('Two-Hand Guide','Hướng dẫn hai tay'),cpHandsView],['finder',cpT('Reverse Chord Finder','Tìm tên hợp âm'),cpFinderView]];
 return '<div class="cp-content">'+heading(cpT('CHORDS AT THE KEYBOARD','HỢP ÂM TRÊN PHÍM ĐÀN'),cpT('Piano Companion','Trợ lý Piano'),cpT('Understand chords, hand positions and how one chord leads to the next.','Hiểu hợp âm, vị trí tay và cách hợp âm này dẫn sang hợp âm kia.'))+
 '<div class="cp-tabs">'+tabs.map(([v,n])=>cpBtn(n,"cpSetTab('"+v+"')",cpTab===v)).join('')+'</div>'+tabs.find(t=>t[0]===cpTab)[2]()+'</div>';
}
// Re-render while keeping keyboard focus, keyboard scroll position and the open chord picker.
function cpRender(){
 if(page!=='companion')return;
 const view=$('#view'),key=document.activeElement?.dataset?.cp,scroll=$('.cp-content .piano-scroll')?.scrollLeft,open=$('[data-cp-details]')?.open;
 view.innerHTML=cpPage();
 const details=$('[data-cp-details]');if(details&&open!==undefined)details.open=open;
 const board=$('.cp-content .piano-scroll');if(board){if(scroll!==undefined&&cpTab==='finder')board.scrollLeft=scroll;else{const first=board.querySelector('.piano-shape-key');if(first&&board.scrollWidth>board.clientWidth)board.scrollLeft=Math.max(0,Math.min(...[...board.querySelectorAll('.piano-shape-key')].map(k=>k.offsetLeft))-20);}}
 if(key){const same=view.querySelector('[data-cp="'+CSS.escape(key)+'"]');(same&&!same.disabled?same:view.querySelector('.cp-slot.selected .cp-opt')||view.querySelector('[data-cp="cpUndo()"]:not(:disabled)')||view.querySelector('.cp-tabs .selected'))?.focus({preventScroll:true});}
}
function cpSet(change){pianoStop(false);change();cpSave();cpRender();}
function cpSetTab(v){cpSet(()=>cpTab=v)}
function cpSetRoot(v){cpSet(()=>{cpRoot=v;cpInv=0})}
function cpSetQuality(v){cpSet(()=>{cpQuality=v;cpInv=0})}
function cpSetType(v){cpSet(()=>{cpType=v;cpInv=0})}
function cpSetInv(v){cpSet(()=>cpInv=v)}
function cpSetOct(v){cpSet(()=>cpOct=v)}
function cpSetHand(v){cpSet(()=>cpHand=v)}
function cpSetHandOct(v){cpSet(()=>cpHandOct=v)}
function cpToggleFingers(){cpSet(()=>cpFingers=!cpFingers)}
function cpSetStep(v){cpSet(()=>cpStep=v)}
function cpSetStyle(v){cpSet(()=>{cpStyle=v;cpLocks={}})}
function cpLock(v){cpSet(()=>cpLocks[cpStep]=v)}
function cpUnlock(){cpSet(()=>cpLocks={})}
function cpAdd(){cpSet(()=>{if(cpSeq.length<12){cpSeq.push({pc:cpRoot,q:cpQuality});cpStep=cpSeq.length-1;}})}
function cpRemove(i){cpSet(()=>{cpSeq.splice(i,1);cpLocks={};if(cpStep>i||cpStep>=cpSeq.length)cpStep=Math.max(0,cpStep-1)})}
function cpMove(i,d){cpSet(()=>{const j=i+d;if(j<0||j>=cpSeq.length)return;[cpSeq[i],cpSeq[j]]=[cpSeq[j],cpSeq[i]];cpLocks={};if(cpStep===i)cpStep=j;else if(cpStep===j)cpStep=i;})}
function cpPreset(v){cpSet(()=>{cpSeq=(v==='251'?[[2,'m7'],[7,'7'],[0,'maj7']]:v==='1564'?[[0,''],[7,''],[9,'m'],[5,'']]:[]).map(([pc,q])=>({pc,q}));cpStep=0;cpLocks={};})}
function cpPick(next){pianoStop(false);cpHistory.push([...cpPicked]);if(cpHistory.length>50)cpHistory.shift();cpPicked=next;cpSave();cpRender();}
function cpToggle(m){const on=cpPicked.includes(m);if(!on&&cpPicked.length>=10){toast(cpT('Ten keys at most: one per finger.','Tối đa mười phím: mỗi ngón một phím.'));return;}cpPick(on?cpPicked.filter(x=>x!==m):[...cpPicked,m]);if(!on){pianoSound(m,.85);pianoFlash(m,400);}}
function cpClear(){if(cpPicked.length)cpPick([])}
function cpUndo(){cpSet(()=>{if(cpHistory.length)cpPicked=cpHistory.pop()})}
function cpResetFinder(){cpSet(()=>{cpPicked=[];cpHistory=[];cpFindStart=48})}
function cpFindShift(d){cpSet(()=>cpFindStart=Math.max(24,Math.min(72,cpFindStart+d*12)))}
function cpKey(m){pianoSound(m,.85);pianoFlash(m,400);}
function cpPlay(notes,arpeggio=false){
 pianoStop(false);
 notes.forEach((m,i)=>{const play=()=>{if(page!=='companion')return;pianoSound(m,arpeggio?.8:1.35,arpeggio?.14:.12/Math.sqrt(notes.length));pianoFlash(m,arpeggio?300:900)};if(!arpeggio||!i)play();else pianoTimers.push(setTimeout(play,i*300))});
}
function cpPlaySeq(){
 pianoStop(false);const path=cpPlan(cpSeq,cpLocks);
 path.forEach((notes,i)=>{const play=()=>{if(page!=='companion')return;cpStep=i;cpRender();for(const m of [36+cpSeq[i].pc,...notes]){pianoSound(m,1.4,.12/Math.sqrt(notes.length+1));pianoFlash(m,1100)}};if(!i)play();else pianoTimers.push(setTimeout(play,i*1600))});
}
// Left and right arrows step through the keys of a focused keyboard.
document.addEventListener('keydown',e=>{
 if(page!=='companion'||e.ctrlKey||e.metaKey||e.altKey||!['ArrowLeft','ArrowRight'].includes(e.key))return;
 const key=e.target.closest?.('.cp-content .piano-key');if(!key)return;
 e.preventDefault();key.closest('.piano-keyboard').querySelector('[data-piano-midi="'+(Number(key.dataset.pianoMidi)+(e.key==='ArrowLeft'?-1:1))+'"]')?.focus();
});
cpLoad();
