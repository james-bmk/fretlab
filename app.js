'use strict';
const $=s=>document.querySelector(s), app=$('#app');
const notes=['C','C♯','D','D♯','E','F','F♯','G','G♯','A','A♯','B'];
const tuning={guitar:[40,45,50,55,59,64],bass:[28,33,38,43]};
const names={guitar:['E','A','D','G','B','e'],bass:['E','A','D','G']};
const scales={'All notes':[0,1,2,3,4,5,6,7,8,9,10,11],'Major':[0,2,4,5,7,9,11],'Natural minor':[0,2,3,5,7,8,10],'Minor pentatonic':[0,3,5,7,10],'Major pentatonic':[0,2,4,7,9],'Blues':[0,3,5,6,7,10],'Dorian':[0,2,3,5,7,9,10],'Phrygian':[0,1,3,5,7,8,10],'Lydian':[0,2,4,6,7,9,11],'Locrian':[0,1,3,5,6,8,10],'Mixolydian':[0,2,4,5,7,9,10],'Major arpeggio':[0,4,7],'Minor arpeggio':[0,3,7]};
const degrees=['1','♭2','2','♭3','3','4','♯4','5','♭6','6','♭7','7'];
const defaultData={instrument:'guitar',done:{guitar:[],bass:[]},checks:{},sessions:[],ear:{correct:0,total:0},goal:15};
function sanitizeProgress(v){
 const base=structuredClone(defaultData);if(!v||typeof v!=='object'||Array.isArray(v))return base;
 const lessons=a=>Array.isArray(a)?[...new Set(a.filter(n=>Number.isInteger(n)&&n>=0&&n<12))]:[];
 base.instrument=['guitar','bass'].includes(v.instrument)?v.instrument:'guitar';
 base.done={guitar:lessons(v.done?.guitar),bass:lessons(v.done?.bass)};
 base.sessions=Array.isArray(v.sessions)?v.sessions.filter(x=>x&&['guitar','bass'].includes(x.instrument)&&typeof x.date==='string'&&Number.isFinite(x.minutes)&&x.minutes>=0).map(x=>({date:flString(x.date,40),time:flString(x.time,60),kind:flString(x.kind,100,'Practice'),instrument:x.instrument,minutes:x.minutes})):[];
 base.ear.total=flNumber(v.ear?.total,0,Number.MAX_SAFE_INTEGER,0,true);
 base.ear.correct=flNumber(v.ear?.correct,0,base.ear.total,0,true);
 base.goal=[5,10,15,20,30,45,60].includes(v.goal)?v.goal:15;
 if(v.checks&&typeof v.checks==='object'&&!Array.isArray(v.checks))for(const [k,val] of Object.entries(v.checks))if(/^[a-zA-Z0-9_-]{1,100}$/.test(k)&&typeof val==='boolean'&&!['__proto__','constructor','prototype'].includes(k))base.checks[k]=val;
 return base;
}
let data;try{data=sanitizeProgress(JSON.parse(localStorage.getItem('fretlab-data-v1')||'{}'))}catch{data=structuredClone(defaultData)}
let inst=data.instrument, page='today', lessonIndex=0, toastTimeout, root=9, scale='Minor pentatonic', display='notes', showAll=false, chord='Em', groove=0, lessonAnswers={}, practiceSeconds=0, practiceStart=0, practiceInterval=null, practiceKind='Technique', practiceGoal=data.goal, metroBpm=75, metroBeats=4, metroTimer=null, metroBeat=0, metroRunning=false, tapTimes=[], seqTimers=[], seqPlaying=false, tunerStream=null,tunerFrame=0,tunerActive=false, tunerAnalyser=null,tunerSmooth=0, audioCtx=null, earMode='interval', earQ=null, earSelected=null, earRun={correct:0,total:0}, practiceElapsed=0;
const navs=[['today','⌂','Home'],['fretboard','▦','Fretboard'],['piano','♮','Piano'],['companion','♪','Piano Companion'],['songs','♫','Songs'],['builder','♬','Progression builder'],['bassfill','♩','Bass Fill Builder'],['theory','◎','Theory'],['ear','◉','Ear training']];
const cap=s=>s.charAt(0).toUpperCase()+s.slice(1), title=p=>navs.find(x=>x[0]===p)?.[2]||'Home', pct=(a,b)=>Math.round(100*a/(b||1)), formatTime=s=>Math.floor(s/60).toString().padStart(2,'0')+':'+(Math.floor(s)%60).toString().padStart(2,'0'), noteName=m=>notes[(m+120)%12], fullNote=m=>noteName(m)+(Math.floor(m/12)-1);
const save=()=>{try{localStorage.setItem('fretlab-data-v1',JSON.stringify(data))}catch{toast('Progress could not be saved on this browser.')}};
const localDate=()=>new Date().toLocaleDateString('en-CA');
const sessionsToday=()=>data.sessions.filter(s=>s.date===localDate());
const todayMinutes=()=>Math.round(sessionsToday().reduce((n,s)=>n+s.minutes,0)*10)/10;
const totalMinutes=()=>Math.round(data.sessions.reduce((n,s)=>n+s.minutes,0)*10)/10;
const done=()=>data.done[inst]||[];
const nextLesson=()=>course[inst].findIndex((_,i)=>!done().includes(i));
const progress=()=>pct(done().length,course[inst].length);
const escapeHTML=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function toast(s){const t=$('#toast');t.textContent=s;t.classList.add('show');clearTimeout(toastTimeout);toastTimeout=setTimeout(()=>t.classList.remove('show'),2500)}
function button(label,fn,kind='',rest=''){return `<button class="btn ${kind}" onclick="${fn}" ${rest}>${label}</button>`}
function opts(items,selected){return items.map(it=>{const [v,l]=Array.isArray(it)?it:[it,it];return `<option value="${escapeHTML(v)}" ${String(v)===String(selected)?'selected':''}>${escapeHTML(l)}</option>`}).join('')}
function navMarkup(mobile=false){return navs.map(([p,i,n])=>`<button class="${page===p?'on':''}" onclick="go('${p}')" ${page===p?'aria-current="page"':''}><span class="ico" aria-hidden="true">${i}</span><span>${mobile&&p==='ear'?'Ear':mobile&&p==='builder'?'Builder':mobile&&p==='bassfill'?'Bass fill':mobile&&p==='companion'?'Companion':n}</span></button>`).join('')}
function render(){
 if(!navs.some(n=>n[0]===page))page='today';
 app.innerHTML=`<div class="app"><aside class="sidebar"><div class="brand"><div class="mark">F</div><div><b>FretLab</b><small>Music studio</small></div></div><div><div class="nav-title">Your studio</div><nav class="nav">${navMarkup()}</nav></div></aside><main class="main"><div class="topbar"><span class="crumb">Studio / <strong>${title(page)}</strong></span><div class="topbar-actions">${page==='fretboard'?'<span class="pill">'+(inst==='guitar'?'6 strings · E A D G B E':'4 strings · E A D G')+'</span>':page==='songs'&&songSelectedId&&!songEditing?'<span class="pill">'+cap(songInstrumentMode())+' · Song guide</span>':''}${languagePicker()}</div></div><div id="view">${({today:home,fretboard:fretPage,piano:pianoPage,companion:cpPage,songs:songsPage,builder:builderPage,bassfill:bfPage,theory:theoryPage,ear:earPage}[page]||home)()}</div></main><nav class="mobilebar" aria-label="Main navigation">${navMarkup(true)}</nav></div>`;
 if(page==='tools'){updateMetro();updatePractice();updateTunerUI(null)}
 if(page==='piano')pianoRevealRoot();
 if(page==='fretboard'&&window.innerWidth<=950&&fretView==='full')revealFretRoot();
}
function go(p){if(!navs.some(n=>n[0]===p))return;if(page!==p){if(page==='builder')builderStop(false);if(page==='bassfill')bfStop(false);if(page==='songs'){stopSong();cancelLocalSpotify(false);songImportRequest++;clearTimeout(songFormatTimer);}if(page==='companion')pianoStop(false);if(page==='piano'){pianoStop(false);if(p==='songs'){songInstrument='piano';songVoicing=songPianoVoicingMemory.get(songCurrentChord()?.label)||0;}}stopSequence();if(page==='fretboard'){guidedStep=-1;guideComplete=false;}if(page==='tools'&&p!=='tools'){stopTuner();if(metroRunning)toggleMetro();}page=p;render();window.scrollTo({top:0,behavior:'instant'})}}
function switchInst(i){if(!['guitar','bass'].includes(i))return;if(i===inst){if(page==='songs'&&songSelectedId&&!songEditing)setSongInstrument(i);return;}if(page==='piano')pianoReset();if(page==='songs'){stopSong();songVoicing=0;}if(currentPractice()>0){toast('Save or reset your practice session before switching instruments.');go('tools');return;}stopSequence();stopTuner();guidedStep=-1;guideComplete=false;inst=i;if(page==='songs')songInstrument=i;shapeString=Math.min(shapeString,tuning[inst].length-1);data.instrument=i;save();if(page==='lesson')page='course';earQ=null;earSelected=null;render();toast(cap(i)+' mode')}
function heading(k,h,p){return `<header class="header"><div><div class="eyebrow">${k}</div><h1>${h}</h1><p>${p}</p></div></header>`}
function stat(label,value,hint){return `<div class="card stat"><span class="small">${label}</span><b>${value}</b><span class="small">${hint}</span></div>`}
function toolcard(icon,h,desc,p){return `<button class="toolcard" onclick="go('${p}')"><div class="toolicon">${icon}</div><h3>${h}</h3><p>${desc}</p></button>`}
function home(){
 return `<header class="home-intro">
  <div class="eyebrow">GUITAR · BASS · PIANO</div>
  <h1>Understand what you play.</h1>
  <p class="home-lead">FretLab is an interactive music companion for guitar, bass and piano. It helps you connect music theory to your instrument by showing you where notes, scales and chords are, how to play them, and what they sound like.</p>
  <p class="home-use">Use FretLab when you are learning a new scale, stuck on a chord in a song, or working on your listening skills. Pick up your instrument and choose the tool that matches what you want to practise today.</p>
 </header>
 <section class="section home-tools"><div class="section-title"><h2>What do you want to work on?</h2></div><div class="grid two">${toolcard('▦','Interactive fretboard','Find notes on guitar or bass, locate the root of a scale and follow its highlighted shape in order.','fretboard')}${toolcard('♮','Interactive piano','See which keys make up a scale or chord, explore different chord positions and hear each note.','piano')}${toolcard('♪','Piano Companion','Build chord voicings, practise smooth chord changes with both hands and name the keys you play.','companion')}${toolcard('♫','Songbook','Add a chord sheet or import a supported song. Tap any chord for a guitar, bass or piano guide.','songs')}${toolcard('♬','Progression builder','Create chord loops in any key, hear them on piano, guitar or bass and save them for practice.','builder')}${toolcard('♩','Bass Fill Builder','Build bass fills that connect chords, with playable fretboard positions.','bassfill')}${toolcard('◎','Music theory','Understand modes, chord relationships and the interactive circle of fifths.','theory')}${toolcard('◉','Ear training','Improve your musical ear by identifying intervals and open strings in listening quizzes.','ear')}</div></section>`
}
function coursePage(){const ls=course[inst];return `${heading(cap(inst)+' learning path','Your lessons','Start with the fundamentals, then build confidence with music you can play.')}<div class="card" style="margin-bottom:20px"><div class="section-title"><h3>Course progress</h3><span class="accent" style="font-weight:800">${progress()}%</span></div><div class="progress"><span style="width:${progress()}%"></span></div><p class="small" style="margin-top:10px">${done().length} of ${ls.length} lessons completed. Work at your own pace.</p></div>${[...new Set(ls.map(l=>l.phase))].map(phase=>`<div class="card course-group"><h2>${phase}</h2>${ls.map((l,i)=>l.phase===phase?`<button class="lesson-row" onclick="openLesson(${i})"><span class="lesson-num ${done().includes(i)?'done':''}">${done().includes(i)?'✓':i+1}</span><span><h3>${l.title}</h3><p>${l.desc}</p></span><span class="endmark">${l.mins} min</span></button>`:'').join('')}</div>`).join('')}`}
function openLesson(i){stopSequence();lessonIndex=i;page='lesson';render();window.scrollTo(0,0)}
function makeTab(seq,ins=inst){return names[ins].map((n,s)=>n+'|'+seq.map(pair=>pair&&pair[0]===s?String(pair[1]).padEnd(3,'-'):'---').join('')+'|').reverse().join('\n')}
function lessonPage(){const l=course[inst][lessonIndex],key=inst+lessonIndex,answered=lessonAnswers[key],completed=done().includes(lessonIndex);
return `<div class="lesson-top">${button('All lessons',"go('course')",'ghost smallbtn')}<span class="tag ${completed?'green':''}">${completed?'✓ Completed':l.phase+' · Lesson '+(lessonIndex+1)+' of '+course[inst].length}</span></div><div class="reading"><h1>${l.title}</h1><p style="margin-top:12px">${l.desc} · ${l.mins} min</p><div class="card section"><h2 style="margin-top:0">Understand the idea</h2><p>${l.concept}</p><h2>Try it on your instrument</h2><ol>${l.steps.map(s=>'<li>'+s+'</li>').join('')}</ol><div class="exercise"><h3>Practice exercise</h3><p>${l.exercise}</p></div><h3 style="margin-bottom:9px">Play the tab</h3><p class="small" style="margin-bottom:10px">Numbers are frets; the top line is your highest-pitched string. Listen to the example, then play it yourself.</p><div class="tabwrap"><pre>${makeTab(l.seq)}</pre></div><div class="actions" style="margin-top:13px">${button('▶ Listen to example','playLesson()','secondary')}${button('Stop','stopSequence()','ghost')}${button('Fretboard',"go('fretboard')",'ghost')}</div><h2>Check your understanding</h2><p>${l.q}</p><div class="answergrid">${l.choices.map((a,i)=>`<button class="answer ${answered===i?(i===l.answer?'correct':'wrong'):''}" onclick="answerLesson(${i})">${escapeHTML(a)}</button>`).join('')}</div><p id="lessonFeedback" class="feedback ${answered===l.answer?'mint':answered!==undefined?'accent':''}">${answered===undefined?'Choose an answer.':answered===l.answer?'Correct! '+l.why:'Not quite. Try another answer.'}</p><div class="lessonfoot">${button(completed?'✓ Completed':'Mark lesson complete','completeLesson()','',completed||answered!==l.answer?'disabled':'')}${lessonIndex<course[inst].length-1?button('Next lesson','openLesson('+(lessonIndex+1)+')','secondary'):button('Course overview',"go('course')",'secondary')}</div><small>Complete the knowledge check and practice the exercise before marking the lesson complete.</small></div></div>`}
function answerLesson(i){lessonAnswers[inst+lessonIndex]=i;const y=window.scrollY;render();window.scrollTo(0,y)}
function completeLesson(){if(lessonAnswers[inst+lessonIndex]!==course[inst][lessonIndex].answer)return;if(!done().includes(lessonIndex)){data.done[inst].push(lessonIndex);save();toast('Lesson completed! Keep it up.');const y=window.scrollY;render();window.scrollTo(0,y)}}
function playLesson(){playSeq(course[inst][lessonIndex].seq,65,1,false)}
// Scale explorer: fixed, movable one-octave pathways on three adjacent strings.
const rootNames=['C','C♯','D','E♭','E','F','F♯','G','A♭','A','B♭','B'];
const naturalPitch={C:0,D:2,E:4,F:5,G:7,A:9,B:11};
const diatonicLetters=['C','D','E','F','G','A','B'];
const shapeInfo={
 'All notes':{route:[0,0,0,0,0,1,1,1,1,1,2,2,2],caption:'Chromatic scale',desc:'Every semitone. Useful for learning the neck and warming up.'},
 'Major':{route:[0,0,1,1,1,2,2,2],caption:'Ionian mode',desc:'The familiar major scale. Its major third and natural seventh create a bright, resolved sound.'},
 'Natural minor':{route:[0,0,0,1,1,1,2,2],caption:'Aeolian mode',desc:'The natural minor sound: a minor third, flat sixth and flat seventh.'},
 'Minor pentatonic':{route:[0,0,1,1,2,2],caption:'Five-note minor scale',desc:'Root, flat third, fourth, fifth and flat seventh. A reliable shape for bass fills and guitar solos.'},
 'Major pentatonic':{route:[0,0,1,1,2,2],caption:'Five-note major scale',desc:'Root, second, major third, fifth and sixth. A bright, versatile melodic shape.'},
 'Blues':{route:[0,0,1,1,1,2,2],caption:'Minor pentatonic + blue note',desc:'Adds the flat fifth (blue note) to the minor pentatonic. Use this tense note as a passing tone.'},
 'Dorian':{route:[0,0,0,1,1,2,2,2],caption:'Minor scale with a natural 6th',desc:'Dorian sounds like minor with a brighter, funkier sixth. Compared with natural minor, raise only the sixth by one fret.',feature:9},
 'Phrygian':{route:[0,0,0,1,1,1,2,2],caption:'Minor scale with a flat 2nd',desc:'The lowered second creates a dark, tense sound against the root.',feature:1},
 'Lydian':{route:[0,0,1,1,1,2,2,2],caption:'Major scale with a raised 4th',desc:'A dreamy major sound. The raised fourth distinguishes Lydian from the major scale.',feature:6},
 'Mixolydian':{route:[0,0,1,1,1,2,2,2],caption:'Major scale with a flat 7th',desc:'A bright, bluesy dominant sound. Lower the major scale’s seventh by one fret.',feature:10},
 'Locrian':{route:[0,0,0,1,1,1,2,2],caption:'Minor scale with a flat 2nd and 5th',desc:'An unstable, tense mode. Its flat fifth changes the quality of the tonic chord.',feature:6},
 'Major arpeggio':{route:[0,1,1,2],caption:'Major triad',desc:'Root, major third and fifth. Hear and outline a major chord one note at a time.'},
 'Minor arpeggio':{route:[0,0,1,2],caption:'Minor triad',desc:'Root, minor third and fifth. Hear and outline a minor chord one note at a time.'}
};
let fretView='full',shapeString=0,shapeVariant='compact',shapeStart=null,shapeBpm=60,guidedStep=-1,guideComplete=false,shapeDirection='up';
display='both';
function scaleDegree(interval){
 if(interval===12)return '8';
 if(interval===6&&(scale==='Blues'||scale==='Locrian'))return '♭5';
 return degrees[interval];
}
function spelledNote(interval){
 const pc=(root+interval)%12;
 if(scale==='All notes')return rootNames[pc];
 const deg=scaleDegree(interval);
 const letter=diatonicLetters[(diatonicLetters.indexOf(rootNames[root][0])+Number(deg.replace(/[^0-9]/g,''))-1)%7];
 let diff=(pc-naturalPitch[letter]+18)%12-6;
 return letter+(diff>0?'♯'.repeat(diff):diff<0?'♭'.repeat(-diff):'');
}
function getRoute(){
 const ints=scales[scale];
 if(shapeVariant==='3nps'&&ints.length===7)return [0,0,0,1,1,1,2,2];
 return shapeInfo[scale].route;
}
function rootFretChoices(t,s){const first=(root-t[s]+120)%12;return Array.from({length:2},(_,i)=>first+i*12).filter(f=>f<=20)}
function signedScale(direction){
 const asc=[...scales[scale],12];
 return direction===1?asc:[0,...scales[scale].slice(1).reverse().map(n=>n-12),-12];
}
function presetPath(t,s,f,direction){
 const route=getRoute(),offsets=signedScale(direction),maxRoute=route.at(-1);
 const path=offsets.map((offset,i)=>{
  const str=s+(direction===1?route[i]:-(maxRoute-route[route.length-1-i]));
  return {s:str,f:t[s]+f+offset-t[str],offset};
 });
 return path.every(p=>p.s>=0&&p.s<t.length&&p.f>=0&&p.f<=20)?path:null;
}
// Find a playable, nearby path when the standard fingering runs off an outer string or the fretboard.
function fitPath(t,s,f,direction,lo,hi){
 const offsets=signedScale(direction),start=t[s]+f;
 let states=[{path:[{s,f,offset:0}],cost:0,lastS:s,lastF:f,run:1}];
 for(let i=1;i<offsets.length;i++){
  let next=new Map();
  for(const state of states){
   for(let str=0;str<t.length;str++){
    if((str-state.lastS)*direction<0)continue;
    const fr=start+offsets[i]-t[str];
    if(fr<lo||fr>hi||fr<0||fr>20)continue;
    const run=str===state.lastS?state.run+1:1;
    const maxRun=shapeVariant==='3nps'?3:Math.max(2,Math.ceil(scales[scale].length/3));
    const cost=state.cost+Math.abs(fr-state.lastF)*.25+Math.abs(fr-f)*.12+Math.max(0,run-maxRun)*1.1+Math.max(0,Math.abs(str-state.lastS)-1)*2;
    const key=str+':'+run,existing=next.get(key);
    if(!existing||existing.cost>cost)next.set(key,{path:[...state.path,{s:str,f:fr,offset:offsets[i]}],cost,lastS:str,lastF:fr,run});
   }
  }
  states=[...next.values()];
  if(!states.length)return null;
 }
 return states.sort((a,b)=>a.cost-b.cost)[0];
}
function choosePath(t,s,f){
 const span=path=>Math.max(...path.map(p=>p.f))-Math.min(...path.map(p=>p.f));
 for(const direction of [1,-1]){
  const path=presetPath(t,s,f,direction);
  if(path&&span(path)<=5)return {path,direction,adapted:false};
 }
 for(let width=3;width<=12;width++){
  let best=null;
  for(const direction of [1,-1]){
   for(let lo=Math.max(0,f-width);lo<=Math.min(f,20-width);lo++){
    const fit=fitPath(t,s,f,direction,lo,lo+width);
    if(!fit)continue;
    const score=fit.cost+(direction===-1?.4:0);
    if(!best||score<best.score)best={path:fit.path,direction,score,adapted:true};
   }
  }
  if(best)return best;
 }
 // The available pitch range always contains an octave either above or below a selected root.
 const direction=t[s]+f+12<=t.at(-1)+20?1:-1;
 const fit=fitPath(t,s,f,direction,0,20);
 if(fit)return {...fit,direction,adapted:true};
 throw new Error('Unable to fit an octave at this position');
}
function getShape(){
 const t=tuning[inst],str=Math.min(shapeString,t.length-1),startChoices=rootFretChoices(t,str);
 const start=startChoices.includes(shapeStart)?shapeStart:startChoices[0];
 const {path,direction,adapted}=choosePath(t,str,start);
 const seq=path.map((p,i)=>{
  const interval=i===path.length-1?12:(p.offset+120)%12;
  return {...p,interval,n:spelledNote(interval),degree:scaleDegree(interval),order:i+1};
 });
 return {seq,start,startChoices,direction,adapted,min:Math.min(...seq.map(p=>p.f)),max:Math.max(...seq.map(p=>p.f)),intervals:[...scales[scale],12]};
}
function stringLabel(s){if(inst==='guitar'&&s===5)return 'high E string';if(s===0)return 'low E string';return names[inst][s]+' string'}
function setFret(k,v){
 stopSequence();guidedStep=-1;guideComplete=false;
 if(k==='root'){root=Number(v);shapeStart=null}
 if(k==='scale'){scale=v;if(scales[scale].length!==7)shapeVariant='compact'}
 if(k==='display')display=v;
 if(k==='view')fretView=v;
 if(k==='string'){shapeString=Number(v);shapeStart=null}
 if(k==='variant'){shapeVariant=v}
 if(k==='start')shapeStart=Number(v);
 render();
}
function setShapeBpm(v){shapeBpm=Number(v)}
function fretPage(){
 const sh=getShape(),info=shapeInfo[scale],first=sh.seq[0],last=sh.seq.at(-1);
 const patternText=sh.adapted?'Adapted to this position':shapeVariant==='3nps'?'Three-note-per-string pattern':'Compact movable pattern';
 return `${heading('SCALE EXPLORER','Interactive fretboard','Choose a scale, then tap any gold root note to move the shape to that position.')}
 <section class="card fret-panel shape-panel">
  <div class="fret-instrument-row"><div class="field"><label>Instrument</label><div class="segmented" aria-label="Fretboard instrument"><button type="button" class="${inst==='guitar'?'selected':''}" aria-pressed="${inst==='guitar'}" onclick="switchInst('guitar')">Guitar</button><button type="button" class="${inst==='bass'?'selected':''}" aria-pressed="${inst==='bass'}" onclick="switchInst('bass')">Bass</button></div></div></div>
  <div class="fret-settings">
   <div class="field"><label for="root">Key / root note</label><select id="root" onchange="setFret('root',this.value)">${opts(rootNames.map((n,i)=>[i,n]),root)}</select></div>
   <div class="field"><label for="scale">Scale / mode</label><select id="scale" onchange="setFret('scale',this.value)">${opts(Object.keys(scales),scale)}</select></div>
   <div class="field"><label for="shapeString">Start on</label><select id="shapeString" onchange="setFret('string',this.value)">${opts(tuning[inst].map((_,i)=>[i,cap(stringLabel(i))]),Math.min(shapeString,tuning[inst].length-1))}</select></div>
   <div class="field"><label for="shapeStart">Root fret</label><select id="shapeStart" onchange="setFret('start',this.value)">${opts(sh.startChoices.map(f=>[f,f===0?'0 · Open string':f+' · '+(f>=12?'Upper position':'Lower position')]),sh.start)}</select></div>
  </div>

  <div class="shape-toolbar"><div><h2>${rootNames[root]} ${scale==='All notes'?'chromatic':scale}</h2><p class="small">${info.caption} · One octave ${sh.direction===1?'ascending':'descending'} · ${patternText}</p></div><div class="segmented" aria-label="Fretboard view"><button class="${fretView==='shape'?'selected':''}" aria-pressed="${fretView==='shape'}" onclick="setFret('view','shape')">Shape view</button><button class="${fretView==='full'?'selected':''}" aria-pressed="${fretView==='full'}" onclick="setFret('view','full')">Full neck</button></div></div>
  <div class="shape-instructions"><div class="root-start"><span class="shape-flag">START HERE</span><div class="start-note">${first.n}</div><div><b>${cap(stringLabel(first.s))} · Fret ${first.f}</b><p>Root · Degree 1</p></div></div><div class="root-end"><span class="shape-flag">FINISH ON</span><div class="end-note">${last.n}</div><div><b>${cap(stringLabel(last.s))} · Fret ${last.f}</b><p>Same root, one octave ${sh.direction===1?'higher':'lower'}</p></div></div></div>
  <div class="root-click-tip"><span class="click-tip-icon">◎</span><div><strong>Tap any ${rootNames[root]} on the neck</strong><span>The numbered ${scale==='All notes'?'chromatic':scale} shape moves to your selected root.</span></div></div><div class="fret-board-top"><span>High strings on top</span>${fretView==='full'?'<button type="button" class="linkbtn fret-center" onclick="revealFretRoot()">Find root</button>':''}<span>${fretView==='shape'?'Fret '+sh.min+'–'+sh.max:'Frets 0–20'} · Tap a gold root to move shape</span></div>
  ${fretboardHTML(sh)}
  <div class="shape-legend"><span><i class="legend-root"></i> Root / octave</span><span><i class="legend-note"></i> Shape notes</span>${info.feature!==undefined?'<span><i class="legend-feature"></i> Mode-defining note</span>':''}${fretView==='full'?'<span><i class="legend-other"></i> Other scale notes</span>':''}<span><span class="legend-order">1</span> Play order</span></div>
  <div class="fret-feedback" id="lastNote" role="status">${guideComplete?'Great work! You played the complete shape.':guidedStep>=0?guideHint(sh):'Tap another gold root to move the shape, or play the numbered notes in order.'}</div>
  <div class="board-settings">
   <div class="field"><label for="variant">Pattern</label><select id="variant" onchange="setFret('variant',this.value)">${opts([['compact','Compact shape'],...(scales[scale].length===7?[['3nps','3 notes per string']]:[])],shapeVariant)}</select></div>
   <div class="field"><label for="display">Note labels</label><select id="display" onchange="setFret('display',this.value)">${opts([['both','Note + degree'],['notes','Note name'],['degrees','Scale degree'],['dots','Dots only']],display)}</select></div>
   <div class="field"><label for="shapeBpm">Playback tempo</label><select id="shapeBpm" onchange="setShapeBpm(this.value)">${opts([40,50,60,70,80,90,100,120].map(b=>[b,b+' BPM']),shapeBpm)}</select></div>
  </div>
  <div class="shape-actions">${button('Play shape','playScale()')}${button('Play round trip',"playScale(true)",'secondary')}${button('Stop','stopSequence();clearGuide()','ghost')}${button(guidedStep>=0?'Restart guided practice':'Guided practice','startGuide()','secondary')}</div>
  <div class="play-order"><h3>Play in this order</h3><p class="small">Each tile shows the note, string and actual fret. Tap it to listen.</p><div class="order-grid">${sh.seq.map((p,i)=>`<button id="step-${i}" class="order-tile ${p.interval===0||p.interval===12?'is-root':''} ${guidedStep===i?'guide-target':''} ${guidedStep>i?'guide-done':''}" onclick="fretPlay(${p.s},${p.f},false)"><span class="ord">${p.order}</span><strong>${p.n}</strong><small>${names[inst][p.s]} · Fret ${p.f}</small><span class="tiny-degree">${i===0?'Start':i===sh.seq.length-1?'Octave':'Degree '+p.degree}</span></button>`).join('')}</div></div>
  ${theoryModes.some(m=>m.scale===scale)?'<div class="actions" style="margin-top:16px">'+button('Understand this scale','theoryFromScale(root,scale)','secondary')+'</div>':''}<div class="scale-explainer">
   <div><h2>${rootNames[root]} ${scale==='All notes'?'chromatic':scale}</h2><span class="scale-caption">${info.caption}</span><p>${info.desc}</p></div>
   <div class="formula"><span class="small">Scale degrees</span><div class="formula-notes">${sh.intervals.slice(0,-1).map(interval=>({interval,n:spelledNote(interval),degree:scaleDegree(interval)})).map(p=>`<span class="formula-note ${p.interval===0?'tonic':''} ${p.interval===info.feature?'feature':''}"><b>${p.n}</b><small>${p.degree}</small></span>`).join('')}</div>${info.feature!==undefined?`<span class="feature-explainer"><i></i> Characteristic note: ${spelledNote(info.feature)} (${scaleDegree(info.feature)})</span>`:''}</div>
  </div>
 </section>
 <section class="grid two section"><div class="card"><h2>Tab for this shape</h2><p class="small" style="margin:8px 0 12px">The same notes, written as standard tablature.</p><div class="tabwrap"><pre>${makeTab(sh.seq.map(p=>[p.s,p.f]))}</pre></div></div><div class="card"><h2>How to memorize it</h2><ol class="shape-tips"><li>Find the starting root on your instrument. Play slowly from note 1 to the last note.</li><li>Repeat the same sequence backward. Keep your hand relaxed and shift when a fret is out of reach.</li><li>Change the key. The same relative fret pattern moves with the root as long as it fits the neck.</li>${info.feature!==undefined?`<li>Listen for ${spelledNote(info.feature)} (${scaleDegree(info.feature)}), the note that gives this mode its character.</li>`:''}</ol></div></section>`;
}
function revealFretRoot(){
 const scroller=$('.shape-scroll'),sh=getShape(),start=sh.seq[0];if(!scroller||!start)return;
 const cell=document.getElementById('f-'+start.s+'-'+start.f);if(cell&&scroller.scrollWidth>scroller.clientWidth){scroller.scrollLeft=Math.max(0,scroller.scrollLeft+cell.getBoundingClientRect().left-scroller.getBoundingClientRect().left-scroller.clientWidth*.38);}
}
function fretboardHTML(sh=getShape()){
 const t=tuning[inst],ints=scales[scale],isFull=fretView==='full';
 const min=isFull?0:sh.min,max=isFull?20:sh.max,cols=Array.from({length:max-min+1},(_,i)=>min+i);
 let h=`<div class="shape-scroll ${isFull?'full-scroll':''}"><div class="shape-board ${isFull?'full-board':''}" style="--columns:${cols.length};--strings:${t.length}"><div class="shape-fret-label string-title">Fret</div>${cols.map(f=>`<div class="shape-fret-label ${f===sh.start?'start-fret':''}">${f}${[3,5,7,9,12,15,17,19].includes(f)?'<span class="fret-marker"></span>':''}</div>`).join('')}`;
 for(let s=t.length-1;s>=0;s--){
  h+=`<div class="shape-string-label" title="${stringLabel(s)}">${names[inst][s]}<span>${s===0?'LOW':s===t.length-1?'HIGH':''}</span></div>`;
  for(const f of cols){
   const m=t[s]+f,interval=(m-root+120)%12,point=sh.seq.find(p=>p.s===s&&p.f===f),inScale=ints.includes(interval),active=!!point||(isFull&&inScale),isRoot=active&&interval===0,degree=point?.degree??scaleDegree(interval),label=point?.n??(inScale?spelledNote(interval):rootNames[m%12]);
   const noteText=display==='dots'?'':display==='degrees'?degree:label;
   h+=`<button aria-label="${stringLabel(s)}, fret ${f}, ${label}${point?', step '+point.order:''}${point?.order===1?', selected starting root':isRoot?', choose as starting root':''}" id="f-${s}-${f}" onclick="fretPlay(${s},${f},true)" ${isRoot?'aria-pressed="'+(point?.order===1)+'"':''} class="shape-cell ${f===0?'open-cell':''} ${active?'has-note':''} ${point?'shape-note':''} ${isRoot?'root-note':''} ${point&&point.interval===shapeInfo[scale].feature?'mode-feature':''} ${active&&!point?'other-note':''} ${point?.order===1?'starting-root':''} ${point?.interval===12?'ending-root':''} ${guidedStep===point?.order-1&&guidedStep>=0?'guide-target':''} ${guidedStep>=(point?.order??999)?'guide-done':''}" style="--string-weight:${1.2+(t.length-1-s)*.37}px"><span class="shape-dot"><strong>${noteText}</strong>${display==='both'?'<small>'+degree+'</small>':''}</span>${point?`<span class="order-badge">${point.order}</span>`:''}</button>`;
  }
 }
 return h+'</div></div>';
}
function guideHint(sh){let p=sh.seq[guidedStep];return p?'Next: note '+p.order+' · '+p.n+' · '+cap(stringLabel(p.s))+' · Fret '+p.f:'Great work! You played the complete shape.'}
function clearGuide(){guidedStep=-1;guideComplete=false;document.querySelectorAll('.guide-target,.guide-done').forEach(e=>e.classList.remove('guide-target','guide-done'));const el=$('#lastNote');if(el)el.textContent='Tap another gold root to move the shape, or play the numbered notes in order.'}
function startGuide(){stopSequence();guidedStep=0;guideComplete=false;const y=scrollY;render();window.scrollTo(0,y);$('#lastNote').textContent=guideHint(getShape())}
function updateGuide(sh){
 document.querySelectorAll('.guide-target,.guide-done').forEach(e=>e.classList.remove('guide-target','guide-done'));
 for(let i=0;i<sh.seq.length;i++){let p=sh.seq[i],els=[$('#f-'+p.s+'-'+p.f),$('#step-'+i)].filter(Boolean);els.forEach(el=>{if(guideComplete||i<guidedStep)el.classList.add('guide-done');else if(i===guidedStep)el.classList.add('guide-target')})}
 const status=$('#lastNote');if(status)status.textContent=guideComplete?'Great work! You played the complete shape. Repeat it in another key.':guideHint(sh);
}
function fretPlay(s,f,moveRoot=true){
 const m=tuning[inst][s]+f;
 if(guidedStep>=0){
  playNote(m,.65,inst);highlight(s,f);
  const sh=getShape(),p=sh.seq[guidedStep];if(p&&p.s===s&&p.f===f){guidedStep++;if(guidedStep>=sh.seq.length){guideComplete=true;guidedStep=-1}updateGuide(sh)}else if($('#lastNote'))$('#lastNote').textContent='Try the highlighted note. '+guideHint(sh);return;
 }
 if(moveRoot&&(m-root+120)%12===0){
  stopSequence();guideComplete=false;shapeString=s;shapeStart=f;
  const left=$('.shape-scroll')?.scrollLeft??0,y=window.scrollY;
  render();if($('.shape-scroll'))$('.shape-scroll').scrollLeft=left;window.scrollTo(0,y);
  const sh=getShape();playNote(m,.65,inst);highlight(s,f);
  if($('#lastNote'))$('#lastNote').textContent=rootNames[root]+' · '+cap(stringLabel(s))+' · Fret '+f+' selected. '+(sh.direction===1?'Ascending':'Descending')+' shape highlighted'+(sh.adapted?' (adapted to fit this position).':'.')+' Tap any other gold root to move it.';
  return;
 }
 playNote(m,.65,inst);highlight(s,f);
 if($('#lastNote'))$('#lastNote').textContent=fullNote(m)+' · '+cap(stringLabel(s))+' · Fret '+f+' · '+Math.round(freq(m))+' Hz';
}
function highlight(s,f){const el=$('#f-'+s+'-'+f);if(!el)return;el.classList.add('playing');setTimeout(()=>el.classList.remove('playing'),380);if(page==='fretboard'){let sh=getShape(),idx=sh.seq.findIndex(p=>p.s===s&&p.f===f);if(idx>=0){let tile=$('#step-'+idx);tile?.classList.add('playing');setTimeout(()=>tile?.classList.remove('playing'),380);if(seqPlaying&&$('#lastNote'))$('#lastNote').textContent='Playing '+sh.seq[idx].n+' · '+cap(stringLabel(s))+' · Fret '+f}}}
function playScale(upDown=false){clearGuide();let seq=getShape().seq.map(p=>[p.s,p.f]);if(upDown)seq=seq.concat(seq.slice(0,-1).reverse());playSeq(seq,shapeBpm,1,false)}
function libraryPage(){if(inst==='bass')return groovePage();let pos=chords[chord],min=Math.min(...pos.filter(f=>f>0)),start=Math.max(...pos)>5?min:1,rows=5;
let d='<div class="chord-labels">'+pos.map(f=>'<div>'+(f<0?'×':f===0?'○':'')+'</div>').join('')+'</div><div class="chord-grid">';
for(let f=start;f<start+rows;f++)for(let s=0;s<6;s++)d+='<div class="cell">'+(pos[s]===f?'<span class="finger">'+f+'</span>':'')+'</div>';
d+='</div><div class="chord-labels">'+names.guitar.map(n=>'<div>'+n+'</div>').join('')+'</div>';
return `${heading('HARMONY LIBRARY','Guitar chords','Explore familiar chords, see fret positions and hear how they sound.')}<div class="grid two"><div class="card"><div class="field"><label for="chord">Choose a chord</label><select id="chord" onchange="chord=this.value;render()">${opts(Object.keys(chords),chord)}</select></div><div class="bigread">${chord}</div><div class="chord-diagram">${d}</div><p class="center small">${start>1?'Diagram begins at fret '+start+'. ':''}Numbers on dots are fret numbers. ○ open · × muted.</p><div class="actions" style="justify-content:center;margin-top:20px">${button('▶ Strum','playChord()')}${button('Arpeggiate','playChord(true)','secondary')}</div><p class="center small" style="margin-top:15px">Low to high: ${pos.map(f=>f<0?'x':f).join(' – ')}</p></div><div class="card"><h2>Practice chord changes</h2><p style="margin:9px 0 15px">Choose a progression. Listen, then practice switching at a steady tempo.</p>${[['G – D – Em – C',['G','D','Em','C']],['Am – F – C – G',['Am','F','C','G']],['C – Am – Dm – G7',['C','Am','Dm','G7']],['A5 – G5 – A5 – G5',['A5','G5','A5','G5']]].map(([name,seq])=>`<button class="lesson-row" onclick='playProgression(${JSON.stringify(seq)})'><span class="lesson-num">♬</span><span><h3>${name}</h3><p>4 beats per chord · 75 BPM</p></span><span class="endmark">▶</span></button>`).join('')}<div class="actions" style="margin-top:15px">${button('Stop playback','stopSequence()','ghost')}</div><div class="notice">For clean chords, pick every intended string individually. Do not increase tempo until each chord rings clearly.</div></div></div>`}
function playChord(arp=false,c=chord){stopSequence();audio();const p=chords[c];p.forEach((f,s)=>{if(f>=0)seqTimers.push(setTimeout(()=>playNote(tuning.guitar[s]+f,arp?1.15:1.5,'guitar',.12),s*(arp?230:32)))})}
function playProgression(cs){stopSequence();audio();cs.forEach((c,i)=>{chords[c].forEach((f,s)=>{if(f>=0)seqTimers.push(setTimeout(()=>playNote(tuning.guitar[s]+f,2.2,'guitar',.1),i*3200+s*26))})})}
function groovePage(){const g=grooves[groove];return `${heading('GROOVE LIBRARY','Bass lines & fills','Original exercises for building timing, note choice and confidence.')}<div class="grid two"><div class="card"><h2>Choose an exercise</h2>${grooves.map((g,i)=>`<button class="lesson-row" onclick="setGroove(${i})"><span class="lesson-num ${i===groove?'done':''}">♬</span><span><h3>${g.title}</h3><p>${g.bpm} BPM</p></span><span class="endmark">${i===groove?'Selected':'Play'}</span></button>`).join('')}</div><div class="card"><span class="tag">${g.bpm} BPM · ${g.division===2?'Eighth notes':'Quarter notes'}</span><h2 style="margin:15px 0 10px">${g.title}</h2><p style="margin-bottom:20px">${g.description}</p><div class="tabwrap"><pre>${makeTab(g.seq,'bass')}</pre></div><p class="small" style="margin:10px 0">A blank subdivision on all strings is a rest.</p><div class="actions">${button('▶ Listen','playGroove(false)')}${button('Loop','playGroove(true)','secondary')}${button('Stop','stopSequence()','ghost')}</div><div class="notice">Try playing with the example. Then stop playback and play the same line with the metronome on the Practice page.</div></div></div>`}
function setGroove(i){stopSequence();groove=i;render()}
function playGroove(loop){let g=grooves[groove];playSeq(g.seq,g.bpm,g.division,loop)}
function audio(){if(!audioCtx)audioCtx=new (window.AudioContext||window.webkitAudioContext)();if(audioCtx.state==='suspended')audioCtx.resume().catch(()=>{});return audioCtx}
const freq=m=>440*Math.pow(2,(m-69)/12);
function playNote(m,duration=.7,ins=inst,volume=.20){try{let a=audio(),t=a.currentTime,f=freq(m),g=a.createGain(),mix=a.createGain(),filter=a.createBiquadFilter();filter.type='lowpass';filter.frequency.value=ins==='bass'?1800:4600;filter.Q.value=.6;g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(volume,t+.012);g.gain.exponentialRampToValueAtTime(.001,t+Math.max(.12,duration));mix.connect(filter);filter.connect(g);g.connect(a.destination);[1,2,3,4].forEach((harm,i)=>{const o=a.createOscillator(),v=a.createGain();o.type='sine';o.frequency.value=f*harm;v.gain.value=[1,.28,.13,.055][i];o.connect(v);v.connect(mix);o.start(t);o.stop(t+duration+.04);o.onended=()=>{o.disconnect();v.disconnect()}});setTimeout(()=>{g.disconnect();mix.disconnect();filter.disconnect()},(duration+.2)*1000)}catch(e){toast('Audio is not available in this browser.')}} 
function clickSound(accent){try{const a=audio(),o=a.createOscillator(),g=a.createGain(),t=a.currentTime;o.type='sine';o.frequency.value=accent?1250:850;g.gain.setValueAtTime(.12,t);g.gain.exponentialRampToValueAtTime(.001,t+.07);o.connect(g).connect(a.destination);o.start(t);o.stop(t+.08)}catch{}}
function playSeq(seq,bpm=75,division=1,loop=false){stopSequence();audio();seqPlaying=true;const ms=60000/bpm/division;let i=0;function tick(){if(!seqPlaying)return;let p=seq[i];if(p){playNote(tuning[inst][p[0]]+p[1],ms/1000*.83,inst);highlight(...p)}i++;if(i>=seq.length){if(loop)i=0;else{seqPlaying=false;return}}seqTimers.push(setTimeout(tick,ms))}tick()}
function stopSequence(){seqPlaying=false;seqTimers.forEach(clearTimeout);seqTimers=[]}
const intervals=[['Minor 2nd',1],['Major 2nd',2],['Minor 3rd',3],['Major 3rd',4],['Perfect 4th',5],['Perfect 5th',7],['Major 6th',9],['Minor 7th',10],['Major 7th',11],['Octave',12]];
function shuffled(a){const b=[...a];for(let i=b.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[b[i],b[j]]=[b[j],b[i]]}return b}
function newEar(){earSelected=null;if(earMode==='interval'){const choices=shuffled(intervals).slice(0,4),answer=Math.floor(Math.random()*4);earQ={choices:choices.map(x=>x[0]),answer,midi:48+Math.floor(Math.random()*9),step:choices[answer][1]}}else{let strings=tuning[inst],idx=Math.floor(Math.random()*strings.length);earQ={choices:strings.map((m,i)=>names[inst][i].toUpperCase()+' · '+fullNote(m)),answer:idx,midi:strings[idx],step:0}}}
function earPage(){if(!earQ)newEar();return `${heading('LISTEN & LEARN','Ear training','Listen carefully before answering. Repeat each sound as often as you need.')}<div class="grid two"><div class="card"><div class="controlrow"><div class="field"><label for="earmode">Exercise</label><select id="earmode" onchange="changeEar(this.value)"><option value="interval" ${earMode==='interval'?'selected':''}>Ascending intervals</option><option value="strings" ${earMode==='strings'?'selected':''}>Open string recognition</option></select></div><div class="field"><label for="earInstrument">Instrument sound</label><select id="earInstrument" onchange="switchInst(this.value)">${opts([['guitar','Guitar'],['bass','Bass']],inst)}</select></div></div><div class="center" style="margin:30px 0"><div style="font-size:46px;color:var(--accent)">◉</div><h2 style="margin:10px 0">${earMode==='interval'?'Identify the interval':'Which open string?'}</h2><p>${earMode==='interval'?'You’ll hear two notes played in order. How far apart are they?':'Listen to one open string and identify its note and octave.'}</p><div style="margin:20px 0">${button('▶ Play sound','playEar()')}</div></div><div class="answergrid">${earQ.choices.map((c,i)=>`<button class="answer ${earSelected!==null?(i===earQ.answer?'correct':i===earSelected?'wrong':''):''}" onclick="answerEar(${i})" ${earSelected!==null?'disabled':''}>${escapeHTML(c)}</button>`).join('')}</div><p class="feedback ${earSelected===earQ.answer?'mint':'accent'}">${earSelected===null?'Choose the best answer.':earSelected===earQ.answer?'Correct!':'The correct answer is '+earQ.choices[earQ.answer]+'.'}</p>${button('Next question','nextEar()','secondary',earSelected===null?'disabled':'')}</div><div class="card"><h2>Session score</h2><div class="bigread">${earRun.total?Math.round(100*earRun.correct/earRun.total)+'%':'—'}</div><div class="center muted">${earRun.correct} correct out of ${earRun.total} attempts</div><div class="progress" style="margin:20px 0"><span style="width:${pct(earRun.correct,earRun.total)}%"></span></div><h3 style="margin-bottom:10px">Training tips</h3><p>Sing the notes back to yourself. A perfect fifth spans seven semitones; an octave is twelve. Use the reference sounds below to learn their character.</p><div style="margin-top:16px" class="field"><label for="refInt">Hear a reference interval</label><select id="refInt">${opts(intervals.map(x=>[x[1],x[0]]),7)}</select></div><div style="margin-top:10px">${button('Play reference','playRef()','secondary')}</div></div></div>`}
function changeEar(v){earMode=v;newEar();render()}
function playEar(){stopSequence();audio();playNote(earQ.midi,.65,inst);if(earQ.step)seqTimers.push(setTimeout(()=>playNote(earQ.midi+earQ.step,.85,inst),700))}
function answerEar(i){if(earSelected!==null)return;earSelected=i;earRun.total++;data.ear.total++;if(i===earQ.answer){earRun.correct++;data.ear.correct++}save();let y=window.scrollY;render();window.scrollTo(0,y)}
function nextEar(){newEar();render();playEar()}
function playRef(){const step=Number($('#refInt').value);stopSequence();audio();playNote(48,.6,inst);seqTimers.push(setTimeout(()=>playNote(48+step,.8,inst),700))}
function toolsPage(){return `${heading('PRACTICE STUDIO','Your practice tools','Tune up, find a steady tempo and track focused practice sessions.')}<div class="tools-layout"><section class="card"><div class="section-title"><h2>Metronome</h2><span class="tag">LIVE TEMPO</span></div><div class="bigread" id="bpmRead">${metroBpm}<span class="bpmtext"> BPM</span></div><div class="metro-adjust">${button('−','setBpm(metroBpm-1)','secondary smallbtn')}<input aria-label="Metronome tempo" type="range" min="30" max="240" value="${metroBpm}" oninput="setBpm(this.value)" id="bpmRange">${button('+','setBpm(metroBpm+1)','secondary smallbtn')}</div><div class="click-dots" id="beatDots">${Array.from({length:metroBeats},()=>'<span class="beat"></span>').join('')}</div><div class="controlrow"><div class="field"><label for="beats">Beats per bar</label><select id="beats" onchange="setBeats(this.value)">${opts([2,3,4,5,6,7],metroBeats)}</select></div><div class="field"><label>Find your tempo</label>${button('Tap tempo','tapTempo()','secondary')}</div></div><div class="actions">${button(metroRunning?'■ Stop metronome':'▶ Start metronome','toggleMetro()','','id="metroButton"')}${button('60 BPM','setBpm(60)','ghost')}${button('80 BPM','setBpm(80)','ghost')}</div></section><section class="card"><div class="section-title"><h2>Chromatic tuner</h2><span class="tag">${inst==='guitar'?'6 strings':'4 strings'}</span></div><div id="tunerNote" class="bigread">—</div><p id="tunerStatus" class="center small">Start the microphone or play a reference tone.</p><div class="meter"><div class="needle" id="needle"></div></div><div class="meterlabels"><span>Flat</span><span>In tune</span><span>Sharp</span></div><div class="actions" style="margin:20px 0">${button(tunerActive?'Stop microphone':'Start microphone','toggleTuner()','','id="tunerBtn"')}</div><div class="small">Reference tones — tap your string</div><div class="actions" style="margin-top:9px">${tuning[inst].map((m,i)=>button(fullNote(m),'playNote('+m+',1.6,inst)','secondary smallbtn')).join('')}</div><p class="small" style="margin-top:12px">Microphone tuning needs permission and a quiet room. For a very quiet electric instrument, use an audio interface or reference tones.</p></section><section class="card"><h2>Practice timer</h2><p style="margin:8px 0">Log a focused session for your practice journal.</p><div class="field"><label for="kind">Focus area</label><select id="kind" onchange="practiceKind=this.value">${opts(['Technique','Lesson practice','Scales','Chords','Grooves','Ear training','Improvisation'],practiceKind)}</select></div><div class="timer" id="practiceRead">${formatTime(currentPractice())}</div><div class="center small" id="practiceStatus">${practiceInterval?'Session running':'Time your actual playing'}</div><div class="actions" style="justify-content:center;margin-top:15px">${button(practiceInterval?'Pause':'Start','togglePractice()','','id="practiceToggle"')}${button('Save session','logPractice()','secondary')}${button('Reset','resetPractice()','ghost')}</div></section><section class="card"><h2>Daily target</h2><p style="margin:8px 0 20px">Build a sustainable routine. Track your own actual practice time.</p><div class="bigread">${todayMinutes()} <span class="bpmtext">/ ${data.goal} min</span></div><div class="progress"><span style="width:${Math.min(100,pct(todayMinutes(),data.goal))}%"></span></div><div class="field" style="margin-top:20px"><label for="goal">Daily goal (minutes)</label><select id="goal" onchange="setGoal(this.value)">${opts([5,10,15,20,30,45,60],data.goal)}</select></div></section></div>`}
function setBpm(b){metroBpm=Math.max(30,Math.min(240,Number(b)||75));if(metroRunning){clearInterval(metroTimer);metroTimer=setInterval(metroTick,60000/metroBpm)}updateMetro()}
function setBeats(v){metroBeats=Number(v);metroBeat=0;updateMetro()}
function updateMetro(){if($('#bpmRead'))$('#bpmRead').innerHTML=metroBpm+'<span class="bpmtext"> BPM</span>';if($('#bpmRange'))$('#bpmRange').value=metroBpm;if($('#beatDots')){if($('#beatDots').children.length!==metroBeats)$('#beatDots').innerHTML=Array.from({length:metroBeats},()=>'<span class="beat"></span>').join('');[...$('#beatDots').children].forEach((el,i)=>el.classList.toggle('lit',metroRunning&&i===metroBeat))}if($('#metroButton'))$('#metroButton').textContent=metroRunning?'■ Stop metronome':'▶ Start metronome'}
function metroTick(){clickSound(metroBeat===0);updateMetro();metroBeat=(metroBeat+1)%metroBeats}
function toggleMetro(){if(metroRunning){clearInterval(metroTimer);metroRunning=false;metroBeat=0;updateMetro()}else{audio();metroRunning=true;metroBeat=0;metroTick();metroTimer=setInterval(metroTick,60000/metroBpm)}}
function tapTempo(){let now=performance.now();if(tapTimes.length&&now-tapTimes.at(-1)>2500)tapTimes=[];tapTimes.push(now);if(tapTimes.length>5)tapTimes.shift();if(tapTimes.length>=2){let avg=(tapTimes.at(-1)-tapTimes[0])/(tapTimes.length-1);setBpm(Math.round(60000/avg))}else toast('Tap again to set tempo')}
function currentPractice(){return practiceElapsed+(practiceInterval?Math.floor((Date.now()-practiceStart)/1000):0)}
function updatePractice(){if($('#practiceRead'))$('#practiceRead').textContent=formatTime(currentPractice());if($('#practiceToggle'))$('#practiceToggle').textContent=practiceInterval?'Pause':'Start';if($('#practiceStatus'))$('#practiceStatus').textContent=practiceInterval?'Session running':practiceElapsed?'Session paused':'Time your actual playing'}
function togglePractice(){if(practiceInterval){practiceElapsed=currentPractice();clearInterval(practiceInterval);practiceInterval=null}else{practiceStart=Date.now();practiceInterval=setInterval(updatePractice,250)}updatePractice()}
function resetPractice(){if(practiceInterval){clearInterval(practiceInterval);practiceInterval=null}practiceElapsed=0;updatePractice()}
function logPractice(){let seconds=currentPractice();if(seconds<1){toast('Start the timer and practice first.');return}data.sessions.push({date:localDate(),time:new Date().toISOString(),instrument:inst,kind:practiceKind,minutes:Math.round(seconds/60*10)/10||.1});save();resetPractice();render();toast('Practice session saved!')}
function setGoal(v){data.goal=Number(v);save();render();toast('Daily goal updated')}
async function toggleTuner(){if(tunerActive){stopTuner();return}try{if(!navigator.mediaDevices?.getUserMedia)throw new Error('Microphone unavailable');const a=audio();if($('#tunerStatus'))$('#tunerStatus').textContent='Requesting microphone permission…';let s=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:false,noiseSuppression:false,autoGainControl:false}});if(page!=='tools'){s.getTracks().forEach(t=>t.stop());return}tunerStream=s;const source=a.createMediaStreamSource(s);tunerAnalyser=a.createAnalyser();tunerAnalyser.fftSize=4096;source.connect(tunerAnalyser);tunerActive=true;tunerSmooth=0;if($('#tunerBtn'))$('#tunerBtn').textContent='Stop microphone';tunerLoop()}catch(e){toast('Microphone unavailable. Use reference tones.');if($('#tunerStatus'))$('#tunerStatus').textContent='Microphone permission denied or unavailable. Reference tones still work.'}}
function stopTuner(){tunerActive=false;cancelAnimationFrame(tunerFrame);if(tunerStream)tunerStream.getTracks().forEach(t=>t.stop());tunerStream=null;tunerAnalyser=null;if($('#tunerBtn'))$('#tunerBtn').textContent='Start microphone';updateTunerUI(null)}
function detectPitch(buf,sampleRate){let rms=Math.sqrt(buf.reduce((a,v)=>a+v*v,0)/buf.length);if(rms<.009)return 0;let length=Math.floor(buf.length/2),minLag=Math.floor(sampleRate/1200),maxLag=Math.min(length-2,Math.floor(sampleRate/35));let scores=[];let best=0,bestLag=0;for(let lag=minLag;lag<=maxLag;lag++){let sum=0,aa=0,bb=0;for(let i=0;i<length;i+=2){let x=buf[i],y=buf[i+lag];sum+=x*y;aa+=x*x;bb+=y*y}let score=sum/Math.sqrt(aa*bb||1);scores[lag]=score;if(score>best){best=score;bestLag=lag}}if(best<.65)return 0;for(let lag=minLag+1;lag<bestLag;lag++){if(scores[lag]>.92*best&&scores[lag]>scores[lag-1]&&scores[lag]>=scores[lag+1]){bestLag=lag;break}}return sampleRate/bestLag}
let tunerLast=0;
function tunerLoop(now=0){if(!tunerActive||!tunerAnalyser)return;if(now-tunerLast>130){tunerLast=now;const b=new Float32Array(tunerAnalyser.fftSize);tunerAnalyser.getFloatTimeDomainData(b);let hz=detectPitch(b,audioCtx.sampleRate);if(hz){tunerSmooth=tunerSmooth&&Math.abs(hz-tunerSmooth)/hz<.07?tunerSmooth*.65+hz*.35:hz;updateTunerUI(tunerSmooth)}else updateTunerUI(null)}tunerFrame=requestAnimationFrame(tunerLoop)}
function updateTunerUI(hz){let n=$('#tunerNote'),status=$('#tunerStatus'),needle=$('#needle');if(!n||!status||!needle)return;if(!hz){n.textContent='—';n.style.color='';needle.style.left='50%';status.textContent=tunerActive?'Listening… play one string.':'Start the microphone or play a reference tone.';return}let exact=69+12*Math.log2(hz/440),m=Math.round(exact),c=Math.round((exact-m)*100);n.textContent=fullNote(m);n.style.color=Math.abs(c)<=6?'var(--mint)':'var(--accent)';needle.style.left=Math.max(2,Math.min(98,50+c*.9))+'%';status.textContent=hz.toFixed(1)+' Hz · '+(Math.abs(c)<=6?'In tune':c<0?'Flat '+Math.abs(c)+'¢ — tighten gently':'Sharp '+c+'¢ — loosen gently')}
function progressPage(){let totalLessons=data.done.guitar.length+data.done.bass.length,days=new Set(data.sessions.map(s=>s.date)).size;let recent=[...data.sessions].reverse();return `${heading('YOUR LEARNING JOURNAL','Progress & milestones','See your completed lessons, practice sessions and listening accuracy.')}<div class="grid four">${stat('Lessons',totalLessons+'/24','Both instruments')}${stat('Practice',Math.round(totalMinutes()*10)/10+' min','All sessions')}${stat('Practice days',days,'Active days')}${stat('Ear accuracy',data.ear.total?pct(data.ear.correct,data.ear.total)+'%':'—',data.ear.total+' answers')}</div><div class="grid two section">${['guitar','bass'].map(i=>`<div class="card"><h2>${cap(i)}</h2><p style="margin:8px 0 15px">${data.done[i].length} / ${course[i].length} lessons complete</p><div class="progress"><span style="width:${pct(data.done[i].length,course[i].length)}%"></span></div><div style="margin-top:16px">${button('Open '+i+' course',"switchInst('"+i+"');go('course')",'secondary')}</div></div>`).join('')}</div><div class="card section"><div class="section-title"><h2>Practice history</h2>${button('New session',"go('tools')",'secondary smallbtn')}</div><div class="history">${recent.length?recent.map(s=>`<div class="historyrow"><div><strong>${escapeHTML(s.kind)}</strong><p class="small">${cap(s.instrument)} · ${new Date(s.time).toLocaleDateString()}</p></div><strong class="accent">${s.minutes} min</strong></div>`).join(''):'<div class="empty">No sessions yet. Start your practice timer to log your first session.</div>'}</div></div><div class="card section"><h2>Manage your progress</h2><p style="margin:10px 0 15px">Progress lives in this browser. Export a backup to keep a copy or transfer it to another device.</p><div class="actions">${button('Export backup','exportProgress()','secondary')}${button('Import backup','document.getElementById(\'importFile\').click()','secondary')}<input type="file" id="importFile" accept="application/json,.json" hidden onchange="importProgress(this)">${button('Reset progress','resetProgress()','danger')}</div></div>`}
function exportProgress(){let blob=new Blob([JSON.stringify(data,null,2)],{type:'application/json'});let u=URL.createObjectURL(blob),a=document.createElement('a');a.href=u;a.download='fretlab-progress.json';a.click();setTimeout(()=>URL.revokeObjectURL(u),1000);toast('Backup downloaded')}
async function importProgress(input){try{const file=input.files?.[0];if(!file||file.size>2000000)throw new Error('Invalid backup');let x=JSON.parse(await file.text());if(!x.done||!['guitar','bass'].every(i=>Array.isArray(x.done[i])&&x.done[i].every(n=>Number.isInteger(n)&&n>=0&&n<12))||!Array.isArray(x.sessions)||!x.ear||!Number.isFinite(x.ear.correct)||!Number.isFinite(x.ear.total)||!x.sessions.every(s=>['guitar','bass'].includes(s.instrument)&&typeof s.kind==='string'&&typeof s.date==='string'&&Number.isFinite(s.minutes)&&s.minutes>=0))throw new Error('Invalid backup');if(!confirm('Replace the current progress with this backup?'))return;data=sanitizeProgress({...x,instrument:inst});save();render();toast('Progress imported')}catch{toast('Invalid or unreadable backup file.')}}
function resetProgress(){if(!confirm('Are you sure? This removes your saved lessons, practice sessions and ear training scores on this browser.'))return;data=structuredClone(defaultData);data.instrument=inst;earRun={correct:0,total:0};earQ=null;earSelected=null;lessonAnswers={};save();render();toast('Progress reset')}
render();
initUiLanguage();
