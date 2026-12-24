'use strict';
// Dependency-free regression checks for the static FretLab application.
// Run from the repository root: node --test tests/stability.test.cjs
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict'),{test}=require('node:test');
const root=path.resolve(__dirname,'..');
function boot(seed={},sharedStorage=null,locks=null){
 const storage=sharedStorage||new Map(Object.entries(seed));const app={innerHTML:''},toast={textContent:'',classList:{add(){},remove(){}}};
 const ctx=vm.createContext({navigator:locks?{locks}:undefined,console,structuredClone,TextDecoder,TextEncoder,URL,Blob,setTimeout,clearTimeout,queueMicrotask,window:{innerWidth:390,scrollTo(){},scrollY:0},document:{querySelector:s=>s==='#app'?app:s==='#toast'?toast:null,querySelectorAll:()=>[],addEventListener(){},getElementById(){return null}},localStorage:{getItem:k=>storage.get(k)??null,setItem:(k,v)=>storage.set(k,String(v))}});
 const index=fs.readFileSync(path.join(root,'index.html'),'utf8');
 for(const m of index.matchAll(/<script src="([^"?]+)(?:\?[^"]*)?"><\/script>/g)){
  let code=fs.readFileSync(path.join(root,m[1]),'utf8');
  if(m[1]==='app.js')code=code.replace(/render\(\);\s*initUiLanguage\(\);\s*$/,'');
  vm.runInContext(code,ctx,{filename:m[1]});
 }
 return {run:code=>vm.runInContext(code,ctx),storage,app};
}
test('all nine pages render in English and Vietnamese with damaged local state',()=>{
 const seed={'fretlab-data-v1':JSON.stringify({instrument:'bad',done:null,sessions:[null],ear:{correct:999,total:1},goal:{}}),'fretlab-builder-v1':JSON.stringify({items:[{degree:100,chord:'Am7'},{degree:2},{chord:'Cconstructor'}],mode:'__proto__',bpm:'NaN'}),'fretlab-companion-v1':JSON.stringify({tab:'x',root:99,quality:'__proto__',type:'constructor',seq:[null,{pc:-1,q:'m'}],locks:7,picked:'no'}),'fretlab-bass-fill-v1':JSON.stringify({chart:'Am7 | D7',mode:'constructor',style:'__proto__',position:2.5,variation:1.2,key:0.5})};
 const {run}=boot(seed);assert.equal(run('inst'),'guitar');assert.equal(run('data.ear.correct'),1);
 for(const lang of ['en','vi'])for(const fn of ['home','fretPage','pianoPage','cpPage','songsPage','builderPage','bfPage','theoryPage','earPage']){
  run('uiLang='+JSON.stringify(lang));const html=run(fn+'()');assert.equal(typeof html,'string');assert.ok(html.length>100,fn+' returned empty content');
 }
});
test('all supported chords, modes, keys and fretboard transitions',()=>{
 const {run}=boot();
 const n=run("(()=>{let count=0;for(const root of songNames)for(const q of Object.keys(songQualities)){const c=parseSongChord(root+q);if(!c||!c.pcs.length)throw Error(root+q);count++;}for(const bad of ['Cconstructor','C__proto__','C<script>','C/','Cmaj999','C'+ 'x'.repeat(1000)])if(parseSongChord(bad))throw Error('Accepted '+bad);for(const k of Object.keys(builderModes)){builder.mode=k;for(let pc=0;pc<12;pc++){builder.key=pc;for(let i=0;i<7;i++){if(!builderChordAt(i).quality)throw Error(k+' '+pc+' '+i);count++;}}}for(let pc=0;pc<12;pc++)for(const mode of theoryModes){const c=thChords(songNames[pc],mode,true);if(c.length!==7)throw Error('Theory chord failure');count++;}for(const style of Object.keys(bfModes))for(const mode of Object.keys(bfScaleModes))for(const position of [0,5,12])for(const division of [1,2]){const settings={...bfDefault,style,mode,position,division};const c=parseSongChord('G/B'),next=parseSongChord('Cmaj7');const seq=bfPlan(c,next,bfAnchor(c.bass,position),bfAnchor(next.bass,position),settings);if(seq[0].pc!==11||seq.at(-1).pc!==0||seq.length!==4*division+1||seq.some(p=>tuning.bass[p.s]+p.f!==p.midi))throw Error('Invalid bass path');count++;}return count})()");
 assert.ok(n>1000,n+' cases');
});
test('songbook escapes hostile IDs and repairs invalid values without overwriting the original',()=>{
 const id="x');alert(1);//";
 const raw=JSON.stringify([{id,title:'<img src=x onerror=alert(1)>',chart:'| C | G |',bpm:'\"><img src=x onerror=alert(1)>',beats:0},null]);
 const {run,storage}=boot({'fretlab-songbook-v1':raw});
 assert.equal(run('userSongs.length'),1);assert.equal(run('userSongs[0].bpm'),80);assert.equal(run('userSongs[0].beats'),4);
 assert.equal(storage.get('fretlab-songbook-v1'),raw);assert.equal(run('songbookRecoveryRaw'),raw);
 const html=run('songCards()');assert.match(html,/onclick="openSong\(this.dataset.songId\)"/);assert.doesNotMatch(html,/onclick="openSong\('x/);assert.doesNotMatch(html,/<img/);
 assert.equal(run('songPersist()'),true);assert.ok([...storage.keys()].some(k=>k.startsWith('fretlab-songbook-recovery-')));
});
test('song chart upload boundaries and supported source allowlists',()=>{
 const {run}=boot();
 assert.equal(run("safeSongURL('https://evil.example/song/12')"),null);
 assert.equal(run("safeSongURL('https://hopamchuan.com@evil.example/song/12')"),null);
 assert.equal(run("safeSongURL('https://hopamchuan.com/song/12')"),'https://hopamchuan.com/song/12');
 assert.equal(run("validSpotifyTrack('https://evil.example/track/1234567890123456789012')"),null);
 assert.throws(()=>run("importMusicXML('<!DOCTYPE x [<!ENTITY x \"test\">]><score-partwise/>')"),/Unsupported XML entity/);
});
test('bounded streaming network response is rejected before accumulating oversized input',async()=>{
 const {run}=boot();const fn=run('flReadResponse');
 const ok={headers:{get:()=>null},body:new Blob(['abc']).stream()};assert.equal(await fn(ok,4),'abc');
 const bad={headers:{get:()=>null},body:new Blob(['abcde']).stream()};await assert.rejects(fn(bad,4),/too large/i);
});
test('CSV rejects oversized quoted fields and preserves legitimate matching rows',async()=>{
 const code=fs.readFileSync(path.join(root,'chord-csv-worker.js'),'utf8');
 const id='1234567890123456789012',messages=[];
 const ctx=vm.createContext({TextDecoder,self:{postMessage:x=>messages.push(x)}});
 vm.runInContext(code,ctx);
 await ctx.self.onmessage({data:{id,file:new Blob(['spotify_song_id,chords\n'+id+',"C,G"\n'])}});
 assert.equal(messages.at(-1).type,'done');assert.equal(messages.at(-1).rows[0].row.chords,'C,G');
 await ctx.self.onmessage({data:{id,file:new Blob(['spotify_song_id,chords\n'+id+',"'+ 'x'.repeat(2000001)+'"\n'])}});
 assert.equal(messages.at(-1).type,'error');
});
test('Piano Companion voicings are correct, playable and fingered for all roots and qualities',()=>{
 const {run}=boot();
 const n=run(`(()=>{let count=0;for(let pc=0;pc<12;pc++)for(const q of Object.keys(cpQualities)){const c=cpChord(pc,q),fail=w=>{throw Error(c.label+' '+w)};
  for(const type of Object.keys(cpVoicingTypes))for(const oct of [2,5]){cpOct=oct;for(const v of cpInversions(c,type)){if(v.notes.some((m,i)=>!c.pcs.includes(m%12)||i&&m<=v.notes[i-1]))fail(type+' notes');if(type==='rootless'&&v.notes.some(m=>m%12===pc))fail('root in rootless');const h=v.hands||cpSplit(v.notes);if(h.lh.length+h.rh.length!==v.notes.length)fail('lost note');for(const hand of ['lh','rh']){const a=h[hand];if(a.length>5||a.length&&a[a.length-1]-a[0]>12)fail(type+' stretch '+a);const f=cpFingering(a,hand);if(!f||f.length!==a.length)fail('fingering');}count++;}}
  if(!cpInversions(c,'close').length)fail('no close voicing');
  for(const style of Object.keys(cpHandStyles))for(const oct of [3,4]){const h=cpTwoHands(c,style,oct);if(!h)continue;const all=[...h.lh,...h.rh];if(all.some(m=>!c.pcs.includes(m%12))||Math.max(...h.lh)>=Math.min(...h.rh))fail(style+' hands '+all);for(const a of [h.lh,h.rh])if(!a.length||a.length>5||Math.max(...a)-Math.min(...a)>12)fail(style+' stretch');count++;}
  if(!cpTwoHands(c,'basic',3))fail('basic');
 }return count})()`);
 assert.ok(n>5000,n+' cases');
 run('cpOct=4');assert.equal(run("cpInversions(cpChord(0,''),'close')[1].notes.map(m=>cpNote(cpChord(0,''),m)).join()"),'E4,G4,C5');
 assert.equal(run("[cpFingering([64,67,72],'rh'),cpFingering([67,72,76],'rh'),cpFingering([55,60,64],'lh')].join(';')"),'1,2,5;1,3,5;5,2,1');
});
test('Piano Companion voice leading keeps common tones and moves by step',()=>{
 const {run}=boot();
 for(let key=0;key<12;key++){
  const result=run(`(()=>{const seq=[[2,'m7'],[7,'7'],[0,'maj7']].map(([pc,q])=>({pc:(pc+${key})%12,q})),path=cpPlan(seq);return path.map((v,i)=>i?cpCompare(path[i-1],v).cost:v[v.length-1]-v[0])})()`);
  assert.ok(result[0]<=12,'span');assert.ok(result[1]<=6&&result[2]<=6,'key '+key+': '+result);
 }
 assert.equal(run("JSON.stringify(cpCompare([60,64,67],[60,65,69]))"),'{"kept":[60],"cost":3,"moved":[[64,65],[67,69]],"released":[],"added":[]}');
 assert.equal(run("cpPlan([]).length"),0);
});
test('Piano Companion reverse finder names inversions, slash chords and ambiguities',()=>{
 const {run}=boot();const names=m=>run('cpIdentify('+JSON.stringify(m)+').map(r=>r.name)');
 assert.equal(names([60,64,67])[0],'C');assert.equal(names([64,67,72,76])[0],'C/E');assert.equal(names([62,60+12,76,79])[0],'C/D');
 assert.equal(names([60,64,70])[0],'C7');assert.deepEqual([...names([57,60,64,67])].slice(0,2),['Am7','C6/A']);assert.equal(names([60,64,67,69])[0],'C6');
 assert.equal(names([60]).length,0);assert.equal(names([]).length,0);
 for(let pc=0;pc<12;pc++)for(const q of Object.keys(run('cpQualities'))){
  const found=run(`cpIdentify(cpChord(${pc},'${q}').ints.map(i=>48+${pc}+i)).map(r=>r.c.pc+':'+r.c.q)`);assert.ok(found.includes(pc+':'+q),pc+' '+q+' '+found);
 }
});
test('Piano Companion sequence editing, undo and saved data stay safe',()=>{
 const {run,storage}=boot();run("page='companion';cpRender=()=>{}");
 run("cpPreset('251');cpMove(0,1);cpRemove(2);cpAdd()");assert.equal(run("cpSeq.map(s=>s.q).join()"),'7,m7,');
 run("cpToggle(60);cpToggle(64);cpClear();cpUndo()");assert.equal(run('cpPicked.join()'),'60,64');
 run('cpResetFinder()');assert.equal(run('cpPicked.length+cpHistory.length'),0);assert.deepEqual([...storage.keys()],['fretlab-companion-v1']);
});
test('Piano Companion basic voicings keep defining tones and name what they leave out',()=>{
 const {run}=boot();
 run(`for(let pc=0;pc<12;pc++)for(const q of Object.keys(cpQualities)){const c=cpChord(pc,q),h=cpTwoHands(c,'basic',3),played=[...h.lh,...h.rh].map(m=>m%12),text=cpOmitted(c,[...h.lh,...h.rh]);
  c.labels.forEach((l,i)=>{const defining=/^(1|3|♭3|2|4|♭5|♯5|7|♭7|𝄫7|6)$/.test(l)||/add/.test(q)&&/^(9|11)$/.test(l)||q==='11'&&l==='11';if(defining&&!played.includes(c.pcs[i]))throw Error(c.label+' basic lost '+l);if(!played.includes(c.pcs[i])&&!text.includes('('+l+')'))throw Error(c.label+' unexplained '+l);});}`);
 assert.match(run("cpOmitted(cpChord(0,'m9'),[36,63,67,70])"),/D \(9\)/);
 assert.equal(run("cpOmitted(cpChord(0,'maj7'),[36,64,67,71])"),'');
});
test('Piano Companion voice leading labels chords that cannot form the chosen style',()=>{
 const {run}=boot();run("cpSeq=[{pc:0,q:''},{pc:7,q:'7'}];cpStep=0;cpStyle='shell'");
 let html=run('cpLeadView()');assert.match(html,/full chord/);assert.match(html,/C cannot form this shape/);
 run('cpStep=1');assert.doesNotMatch(run('cpLeadView()'),/cannot form this shape/);
 run("cpSeq=[{pc:0,q:''},{pc:5,q:''}];cpStyle='rootless'");html=run('cpLeadView()');
 assert.equal(run('cpStyle'),'full');assert.match(html,/cpSetStyle\('rootless'\)[^>]*disabled/);assert.match(html,/cpSetStyle\('shell'\)[^>]*disabled/);
});
test('Piano Companion reports finger changes on retained notes',()=>{
 const {run}=boot();
 // C major (1-3-5) to A minor first inversion (1-2-5): E keeps a key but changes finger.
 assert.equal(run("JSON.stringify(cpRetainedFingers([60,64,67],[60,64,69]))"),'[{"m":60,"from":1,"to":1},{"m":64,"from":3,"to":2}]');
 assert.match(run("cpFingerAdvice(cpChord(9,'m'),[60,64,67],[60,64,69],[60,64])"),/E4 changes from finger 3 to 2/);
 run("cpSeq=[{pc:0,q:''},{pc:9,q:'m'}];cpStep=1");assert.doesNotMatch(run('cpLeadView()'),/same fingers/);
});
test('Piano Companion selections persist and hostile stored values are rejected',()=>{
 const first=boot({'fretlab-data-v1':'{"goal":30}'});
 first.run("page='companion';cpRender=()=>{};cpSetRoot(3);cpSetQuality('m9');cpSetType('spread');cpSetOct(3);cpPreset('1564');cpSetStep(2);cpSetStyle('shell');cpLock('60,64,69');cpSetHand('jazz');cpToggleFingers();cpFindShift(1);cpToggle(64);cpSetTab('leading')");
 assert.equal(first.storage.get('fretlab-data-v1'),'{"goal":30}');
 const state="JSON.stringify([cpTab,cpRoot,cpQuality,cpType,cpOct,cpSeq,cpStep,cpStyle,cpLocks,cpHand,cpFingers,cpPicked,cpFindStart])";
 assert.equal(boot(Object.fromEntries(first.storage)).run(state),first.run(state));
 const defaults=boot().run(state);
 for(const raw of ['{bad','null','[]','{"root":"3","oct":99,"seq":"x","picked":[1e9,"60"],"quality":"<img>","hand":"toString"}']){
  const {run,storage}=boot({'fretlab-companion-v1':raw});assert.equal(run(state),defaults,raw);assert.equal(storage.get('fretlab-companion-v1'),raw);
 }
 const partial=boot({'fretlab-companion-v1':JSON.stringify({seq:Array(40).fill({pc:1,q:'m7',x:'<img>'}),locks:{0:'"><img>'},extra:1})});
 assert.equal(partial.run('cpSeq.length'),12);assert.equal(partial.run('JSON.stringify([cpSeq[0],cpLocks])'),'[{"pc":1,"q":"m7"},{}]');
});


test('Bass genre guide preserves actual chord and slash bass, next target, and key constraints for every root',()=>{
 const {run}=boot();
 const n=run(`(()=>{let count=0;for(const root of songNames)for(const q of Object.keys(songQualities)){
  const c=parseSongChord(root+q+'/D'),next=parseSongChord('G/B');
  for(const genre of Object.keys(bfgGenres))for(const level of Object.keys(bfgOptions.level)){
   const a=bfgAnalyze(c,next,0,'major',{genre,level});
   const notes=a.candidates;
   if(![...c.pcs,c.bass,next.bass].every(pc=>notes.some(n=>n.pc===pc)))throw Error('missing chord or bass');
   if(notes.filter(n=>n.target).length!==1||!notes.find(n=>n.target&&n.pc===11))throw Error('target');
   if(notes.find(n=>n.pc===c.bass).role!=='bass')throw Error('slash bass');
   if(new Set(notes.map(n=>n.pc)).size!==notes.length)throw Error('duplicate');
   if(notes.some(n=>n.role==='scale'&&!a.scale.includes(n.pc)))throw Error('outside scale');
   if((level==='beginner'||a.mismatch.length)&&notes.some(n=>n.role==='scale'))throw Error('unexpected scale colour');
   count++;
  }
 }return count})()`);
 assert.ok(n>7000,n+' cases');
});
test('Bass genre guide differentiates note pools and makes chromatic tensions opt-in',()=>{
 const {run}=boot();
 assert.equal(run(`(()=>{const c=parseSongChord('Dm7'),next=parseSongChord('G7');return bfgAnalyze(c,next,0,'major',{genre:'pop',level:'intermediate'}).candidates.length>bfgAnalyze(c,next,0,'major',{genre:'rock',level:'intermediate'}).candidates.length})()`),true);
 assert.equal(run(`bfgAnalyze(parseSongChord('Dm7'),parseSongChord('G7'),0,'major',{approach:'chromatic',level:'intermediate'}).candidates.some(n=>n.role==='tension')`),false);
 assert.equal(run(`bfgAnalyze(parseSongChord('Dm7'),parseSongChord('G7'),0,'major',{approach:'chromatic',level:'advanced'}).candidates.some(n=>n.approach&&n.role==='tension')`),true);
});
test('Bass genre settings survive reload without mutating existing bass or user data',()=>{
 const old=JSON.stringify({chart:'Dm7 | G/B',position:5});
 const {run,storage}=boot({'fretlab-bass-fill-v1':old,'fretlab-bass-genre-v1':'{"genre":"__proto__","level":"bad","density":4,"view":"constructor"}'});
 assert.equal(run('bfg.genre'),'indie');assert.equal(run('bfg.view'),'guide');
 run("bfgSet('genre','funk');bfgSet('level','advanced');bfgSet('density','sparse');bfgSet('view','classic');bfgSet('bad','x');bfgSet('genre','<img>')");
 assert.equal(storage.get('fretlab-bass-fill-v1'),old);
 const re=boot(Object.fromEntries(storage));assert.equal(re.run('bfg.genre'),'funk');assert.equal(re.run('bfg.level'),'advanced');assert.equal(re.run('bfg.view'),'classic');
 assert.match(re.run('bfPage()'),/Play this fill/);
 re.run("bfgSet('view','guide');uiLang='vi'");assert.match(re.run('bfPage()'),/Thể loại và cách xử lý/);
 assert.doesNotMatch(re.run('bfPage()'),/Play this fill/);
});

test('Bass links from the songbook and progression builder open the classic builder with source tempo',()=>{
 const {run}=boot();
 // Stub only navigation, not the import or rendering logic.
 run("go=p=>{page=p};builder.items=[{chord:'Dm7'},{chord:'G7'}];builder.bpm=112;builder.beats=3;bfg.view='guide';bfFromBuilder()");
 assert.equal(run('bfg.view'),'classic');assert.equal(run('page'),'bassfill');assert.equal(run('bf.bpm'),112);assert.equal(run('bf.beats'),3);
 assert.match(run('bfPage()'),/Play this fill/);
 run("bfg.view='guide';songCurrent=()=>({title:'Test',chart:'| Dm7 | G7 |',key:'C'});songBpm=96;songBeat=4;bfFromSong()");
 assert.equal(run('bfg.view'),'classic');assert.equal(run('bf.bpm'),96);assert.equal(run('bf.beats'),4);
 for(const lang of ['en','vi']){run('uiLang='+JSON.stringify(lang));assert.match(run('bfPage()'),lang==='en'?/Play this fill/:/Nghe câu fill này/)}
});
test('Genre focus is distinct from essential harmony at all levels',()=>{
 const {run}=boot();
 for(const level of ['beginner','intermediate','advanced']){
  const count=run(`(()=>{const c=parseSongChord('Dm7'),next=parseSongChord('G7');return new Set(Object.keys(bfgGenres).map(genre=>bfgAnalyze(c,next,0,'major',{genre,level:'${level}'}).candidates.filter(n=>n.focus).map(n=>n.pc).join(','))).size})()`);
  assert.ok(count>=4,'genre focus diversity '+level+': '+count);
 }
 assert.equal(run(`(()=>{for(const genre of Object.keys(bfgGenres))for(const label of ['C7','Csus4','Am/G','Cdim','Caug','Cmaj9']){
 const c=parseSongChord(label),a=bfgAnalyze(c,parseSongChord('F7'),0,'major',{genre});
 if(!a.candidates.find(n=>n.pc===c.bass&&n.essential)||!a.candidates.find(n=>n.pc===c.pc&&n.essential))return false;
 if(c.labels.some((d,i)=>d!=='5'&&!a.candidates.some(n=>n.pc===c.pcs[i]&&n.essential)))return false;
 }return true})()`),true);
});
test('Advanced dominant blues exposes correctly named flat third and flat fifth tensions in every root and key',()=>{
 const {run}=boot();
 assert.equal(run(`(()=>{for(const root of songNames){const c=parseSongChord(root+'7'),next=parseSongChord('F7');for(const mode of ['major','mixolydian']){
 const a=bfgAnalyze(c,next,c.pc,mode,{genre:'blues',level:'advanced'});
 for(const [relative,degree] of [[3,'♭3'],[6,'♭5']]){const n=a.candidates.find(n=>n.pc===bfMod(c.pc+relative));if(!n||n.role!=='tension'||n.blueDegree!==degree||songPC(bfgName(c,next,n))!==n.pc)return false;}
 if(a.candidates.some(n=>n.role==='scale'&&[2,9].includes(bfMod(n.pc-c.pc))))return false;
 }}return true})()`),true);
 assert.equal(run(`bfgName(parseSongChord('C7'),parseSongChord('F7'),bfgAnalyze(parseSongChord('C7'),parseSongChord('F7'),0,'major',{genre:'blues',level:'advanced'}).candidates.find(n=>n.blueDegree==='♭5'))`),'G♭');
});
test('Guide spells diatonic note letters by the selected key and locks unavailable approaches',()=>{
 const {run}=boot();
 for(const [chord,key,pc,expected] of [['E',4,3,'D♯'],['A',9,8,'G♯']]){
  assert.equal(run(`(()=>{const c=parseSongChord('${chord}'),next=parseSongChord('C');return bfgName(c,next,bfgAnalyze(c,next,${key},'major',{level:'intermediate',approach:'scale'}).candidates.find(n=>n.pc===${pc}))})()`),expected);
 }
 assert.equal(run("bfgSanitize({level:'intermediate',approach:'chromatic'}).approach"),'auto');
 assert.equal(run("bfgSanitize({level:'beginner',approach:'scale'}).approach"),'auto');
 run("bfgSet('level','advanced');bfgSet('approach','chromatic');bfgSet('level','beginner')");
 assert.equal(run('bfg.approach'),'auto');assert.match(run('bfgPage()'),/disabled onclick="bfgSet\('approach','chromatic'\)"/);
 run("uiLang='vi';bfgPickerOpen=true");assert.match(run('bfPage()'),/Áp dụng hợp âm/);
 assert.doesNotMatch(run('bfPage()'),/>Tạo fill<\/button>/);
});

test('Genre guide uses conventional major and minor spellings in all twelve pitch classes',()=>{
 const {run}=boot();
 const major=['C D E F G A B','D♭ E♭ F G♭ A♭ B♭ C','D E F♯ G A B C♯','E♭ F G A♭ B♭ C D','E F♯ G♯ A B C♯ D♯','F G A B♭ C D E','F♯ G♯ A♯ B C♯ D♯ E♯','G A B C D E F♯','A♭ B♭ C D♭ E♭ F G','A B C♯ D E F♯ G♯','B♭ C D E♭ F G A','B C♯ D♯ E F♯ G♯ A♯'];
 const minor=['C D E♭ F G A♭ B♭','C♯ D♯ E F♯ G♯ A B','D E F G A B♭ C','E♭ F G♭ A♭ B♭ C♭ D♭','E F♯ G A B C D','F G A♭ B♭ C D♭ E♭','F♯ G♯ A B C♯ D E','G A B♭ C D E♭ F','G♯ A♯ B C♯ D♯ E F♯','A B C D E F G','B♭ C D♭ E♭ F G♭ A♭','B C♯ D E F♯ G A'];
 for(const [mode,expected] of [['major',major],['minor',minor]])for(let pc=0;pc<12;pc++){
  assert.equal(run(`bfgScaleInfo(${pc},'${mode}').names.join(' ')`),expected[pc],mode+' '+pc);
 }
 assert.equal(run(`bfgScaleInfo(1,'major','C♯').names.join(' ')`),'C♯ D♯ E♯ F♯ G♯ A♯ B♯');
 assert.equal(run(`bfgScaleInfo(8,'minor','A♭').names.join(' ')`),'A♭ B♭ C♭ D♭ E♭ F♭ G♭');
 assert.equal(run(`bfgScaleInfo(1,'major','G♯').tonic`),'D♭');
 assert.equal(run(`(()=>{for(let pc=0;pc<12;pc++)for(const mode of Object.keys(bfScaleModes))for(const tonic of ['auto',...bfgTonicAliases[pc]]){
 const a=bfgScaleInfo(pc,mode,tonic);if(new Set(a.names.map(n=>n[0])).size!==7||a.names.some((n,i)=>songPC(n)!==a.scale[i]))return false;
 }return true})()`),true);
});
test('Enharmonic override persists, applies to unhighlighted scale frets, and rejects unrelated spellings',()=>{
 const {run,storage}=boot();
 run("bfApply('E | B');bfSet('key',4);bfgSet('level','beginner')");
 const html=run('bfgPage()');
 assert.match(html,/class="bf-ghost">D♯<\/span>/);
 assert.doesNotMatch(html,/class="bf-ghost">E♭<\/span>/);
 run("bfSet('key',1);bfgSet('tonic','C♯');bfgSet('tonic','G♯')");
 assert.equal(run('bfg.tonic'),'C♯');
 assert.match(run('bfgPage()'),/C♯ D♯ E♯|C♯ · D♯ · E♯/);
 assert.equal(boot(Object.fromEntries(storage)).run('bfg.tonic'),'C♯');
 assert.equal(run("bfgSanitize({tonic:'<img>'}).tonic"),'auto');
 run("bfSet('key',8);bfSet('mode','minor')");
 assert.match(run('bfgPage()'),/G♯ · A♯ · B · C♯ · D♯ · E · F♯/);
});
test('Guide labels actual chord-only or colour-note scope and exposes a focusable fretboard jump target',()=>{
 const {run}=boot();
 run("bfApply('C7 | F7');bfgSet('genre','blues');bfgSet('level','beginner')");
 assert.match(run('bfgPage()'),/Blues · Chord \/ reference focus/);
 assert.doesNotMatch(run('bfgPage()'),/Blues · Blues colour tensions/);
 assert.match(run('bfgPage()'),/id="bfgNeck" class="bf-neck-scroll" tabindex="0"/);
 run("bfgSet('level','advanced')");
 assert.match(run('bfgPage()'),/Blues · Blues colour tensions/);
});

test('Custom editor starts blank, edits only the selected fret and supports rest, move, duplicate, undo and redo',()=>{
 const {run}=boot();run("bfgSet('view','editor');bfeInit()");
 assert.match(run('bfPage()'),/Custom Fill Editor/);
 assert.equal(run('bfeState.draft.slots.every(v=>v===null)'),true);
 run('bfeSelect(1);bfePut(1,5);bfeSelect(2);bfeSetCell("rest");bfeSelect(1);bfeMove(-1);bfeDuplicate()');
 assert.equal(run('JSON.stringify(bfeState.draft.slots.slice(0,3))'),'[{"kind":"note","s":1,"f":5},{"kind":"note","s":1,"f":5},{"kind":"rest"}]');
 run('bfeUndo()');assert.equal(run('bfeState.draft.slots[1]'),null);
 run('bfeUndo(true)');assert.equal(run('bfeState.draft.slots[1].f'),5);
 run('bfeSelect(1);bfeSetCell("empty")');assert.equal(run('bfeState.draft.slots[1]'),null);
 run('bfePut(9,90);bfeSelect(-1);bfeSelect(99)');assert.equal(run('bfeState.draft.slots[1]'),null);
 run('bfeClear();bfeUndo()');assert.equal(run('bfeState.draft.slots[0].f'),5);
});
test('Custom editor grid changes preserve exact beat positions and reject lossy conversions',()=>{
 const {run}=boot();run('bfeInit();bfeSetting("division",4);bfeSelect(2);bfePut(0,8);bfeSelect(16);bfePut(1,3)');
 assert.equal(run('bfeState.draft.slots.length'),17);
 run('bfeSetting("division",1)');assert.equal(run('bfeState.draft.division'),4);
 assert.match(run('bfeMessage'),/move or remove/);
 run('bfeSetting("division",2)');assert.equal(run('bfeState.draft.slots[1].f'),8);assert.equal(run('bfeState.draft.slots[8].f'),3);
 run('bfeSelect(7);bfeSetCell("rest");bfeSetting("beats",3)');assert.equal(run('bfeState.draft.beats'),4);
 run('bfeSetCell("empty");bfeSetting("beats",3)');assert.equal(run('bfeState.draft.slots.length'),7);assert.equal(run('bfeState.draft.slots[6].f'),3);
});
test('Custom editor saves separate drafts and library entries, renames, loads and deletes without touching legacy storage',()=>{
 const old=JSON.stringify({chart:'Dm7 | G/B',position:5});
 const {run,storage}=boot({'fretlab-bass-fill-v1':old});
 run("confirm=()=>true;prompt=()=> 'Renamed';bfeInit();bfePut(0,8);bfeDraftName('My fill');bfeSave()");
 assert.equal(run('bfeState.saved.length'),1);
 run('bfePut(0,9)');assert.equal(run('bfeState.saved[0].draft.slots[0].f'),8);
 run('bfeSave(true);bfeRename(1);bfeLoad(1)');assert.equal(run('bfeState.draft.name'),'Renamed');assert.equal(run('bfeState.draft.slots[0].f'),8);
 run('bfeDelete(1)');assert.equal(run('bfeState.saved.length'),1);assert.equal(run('bfeState.draft.name'),'Renamed');assert.equal(run('bfeState.activeId'),null);
 assert.equal(storage.get('fretlab-bass-fill-v1'),old);
 const fresh=boot(Object.fromEntries(storage));fresh.run('bfeInit()');assert.equal(fresh.run('bfeState.saved.length'),1);assert.equal(fresh.run('bfeState.draft.name'),'Renamed');
 run("localStorage.setItem=()=>{throw Error('quota')};bfeDraftName('No write');bfeSave(true)");
 assert.equal(run('bfeState.saved.length'),1);assert.equal(run('bfeStorageError'),true);
});
test('Custom editor validates hostile storage and escapes user-entered names without auto-generating content',()=>{
 const bad={draft:{name:'<img src=x onerror=alert(1)>',current:'<script>',next:'G/B',key:99,mode:'constructor',genre:'__proto__',beats:999,division:10,bpm:Infinity,position:80,slots:[{kind:'note',s:99,f:999},{kind:'rest'},{kind:'note',s:1,f:0},{kind:'note',s:'1',f:4}]},saved:[{id:1,draft:{name:'<img>',current:'C',next:'G',slots:[{kind:'note',s:0,f:1}]}},{id:1,draft:{name:'duplicate',current:'C',next:'G'}},{id:'"><img>',draft:{}}]};
 const {run,storage}=boot({'fretlab-bass-editor-v1':JSON.stringify(bad)});
 run('bfeInit();bfg.view="editor"');assert.equal(run('bfeState.draft.slots.length'),5);assert.equal(run('bfeState.draft.slots[0]'),null);assert.equal(run('bfeState.draft.slots[3]'),null);assert.equal(run('bfeState.saved.length'),1);
 assert.equal(storage.get('fretlab-bass-editor-v1'),JSON.stringify(bad));
 for(const lang of ['en','vi']){run('uiLang='+JSON.stringify(lang));const html=run('bfPage()');assert.doesNotMatch(html,/<img/);assert.match(html,/&lt;img/);assert.match(html,/data-bfe-step=/)}
});
test('Custom editor analyses every root, slash bass, target and actual next downbeat correctly',()=>{
 const {run}=boot();
 const n=run(`(()=>{let count=0;for(const root of songNames)for(const genre of Object.keys(bfgGenres)){
 const d=bfeSanitize({...bfeDefault(),current:root+'m7/D',next:'G/B',key:0,mode:'major',genre});
 for(let s=0;s<4;s++)for(let f=0;f<=20;f++){const v={kind:'note',s,f},a=bfeAnalyze(v,d,0),b=bfeAnalyze(v,d,d.slots.length-1);
 if(a.pc!==bfMod(tuning.bass[s]+f)||a.midi!==tuning.bass[s]+f||a.role==='bass'!==(a.pc===2)||b.target!==(b.pc===11)||b.role==='bass'!==(b.pc===11))throw Error(root+' '+s+' '+f);
 count++;}
 }return count})()`);
 assert.ok(n>=10000);
 run("bfApply('Dm7 | G/B');bfSelected=0;bfeInit();bfePut(0,3);bfeUseTransition(1)");
 assert.equal(run('bfeState.draft.current'),'G/B');assert.equal(run('bfeState.draft.slots[0].f'),3);
});
test('Custom editor playback invokes existing bass sound only for entered notes, preserves silence and stops on exit',()=>{
 const {run}=boot();
 run("bfeInit();bfg.view='editor';page='bassfill';bfePut(0,3);bfeSelect(1);bfeSetCell('rest');bfeSelect(3);bfePut(1,5);var played=[];var pending=[];bfSound=(m,d)=>played.push(m);setTimeout=fn=>{pending.push(fn);return 1};clearTimeout=()=>{pending=[]};bfePlay();while(pending.length)pending.shift()()");
 assert.equal(run('JSON.stringify(played)'),'[31,38]');assert.equal(run('bfPlaying'),false);
 run('played=[];bfePlay();bfStop(false);while(pending.length)pending.shift()()');assert.equal(run('played.length'),1);assert.equal(run('bfPlaying'),false);
});

test('Custom editor stale tab autosaves preserve other saved fills and reject stale overwrites',()=>{
 const shared=new Map(),a=boot({},shared),b=boot({},shared);
 a.run('bfeInit();confirm=()=>true');b.run('bfeInit();confirm=()=>true');
 a.run("bfePut(0,8);bfeDraftName('A');bfeSave()");
 b.run("bfePut(0,9);bfeDraftName('B');bfeSave()");
 assert.equal(JSON.parse(shared.get('fretlab-bass-editor-v1')).saved.length,2);
 assert.equal(a.run('bfeState.draft.slots[0].f'),8);
 a.run("bfePut(0,10)");assert.equal(JSON.parse(shared.get('fretlab-bass-editor-v1')).saved.length,2);
 b.run('bfeLoad(1);bfePut(0,11);bfeSave()');
 a.run('bfeSave()');assert.match(a.run('bfeMessage'),/changed in another tab/);
 assert.equal(JSON.parse(shared.get('fretlab-bass-editor-v1')).saved[0].draft.slots[0].f,11);
 a.run('bfeSave(true)');assert.equal(JSON.parse(shared.get('fretlab-bass-editor-v1')).saved.length,3);
 b.run('bfeDelete(1)');a.run('bfePut(0,12)');
 assert.equal(JSON.parse(shared.get('fretlab-bass-editor-v1')).saved.some(x=>x.id===1),false);
});
test('Custom editor serializes overlapping writes from two tabs using Web Locks',async()=>{
 const shared=new Map();let tail=Promise.resolve(),inLock=false,count=0;
 const locks={request(name,fn){assert.equal(name,'fretlab-bass-editor-v1');const job=tail.then(()=>{assert.equal(inLock,false);inLock=true;count++;try{return fn()}finally{inLock=false}});tail=job.catch(()=>{});return job}};
 const a=boot({},shared,locks),b=boot({},shared,locks);
 a.run("bfeInit();bfePut(0,8);bfeDraftName('A');bfeSave()");
 b.run("bfeInit();bfePut(0,9);bfeDraftName('B');bfeSave()");
 await tail;
 const saved=JSON.parse(shared.get('fretlab-bass-editor-v1')).saved;
 assert.deepEqual(saved.map(x=>x.draft.name),['A','B']);assert.ok(count>=6);
 assert.equal(a.run('bfeState.draft.name'),'A');assert.equal(b.run('bfeState.draft.name'),'B');
});
test('Custom editor backs up invalid JSON and partially unreadable library before replacement, blocks unsafe repair',()=>{
 const key='fretlab-bass-editor-v1',raw='{"draft":';
 const a=boot({[key]:raw});a.run('bfeInit();bfePut(0,8)');
 assert.ok([...a.storage].some(([k,v])=>k.startsWith('fretlab-bass-editor-recovery-')&&v===raw));
 assert.equal(a.run('bfeRecoveryNotice'),true);
 const b=boot({[key]:raw});b.run("localStorage.setItem=()=>{throw Error('quota')};bfeInit();bfePut(0,8)");
 assert.equal(b.storage.get(key),raw);assert.equal(b.run('bfeStorageError'),true);
 const c=boot();c.run("bfeInit();bfePut(0,8);bfeDraftName('Keep');bfeSave()");
 const valid=JSON.parse(c.storage.get(key));valid.saved.push({id:2,draft:{...valid.saved[0].draft,name:'Unsupported',current:'invalid'}});
 const partial=JSON.stringify(valid),d=boot({[key]:partial});d.run('bfeInit();bfePut(0,9)');
 assert.equal(JSON.parse(d.storage.get(key)).saved.length,1);
 assert.ok([...d.storage].some(([k,v])=>k.startsWith('fretlab-bass-editor-recovery-')&&v===partial));
});
test('Custom editor Undo and Redo preserve name, rename keeps history and grid conversions retain duration',()=>{
 const {run,storage}=boot();
 run("bfeInit();bfePut(0,8);bfeDraftName('My name');bfeUndo()");
 assert.equal(run('bfeState.draft.name'),'My name');assert.equal(run('bfeState.draft.slots[0]'),null);
 run("bfeUndo(true);bfeSave();prompt=()=> 'New name';bfeRename(1);bfeUndo()");
 assert.equal(run('bfeState.draft.name'),'New name');assert.equal(run('bfeState.draft.slots[0]'),null);
 run('bfeUndo(true);bfeSetting("division",4)');
 assert.equal(run('bfeDurationTicks(bfeState.draft,0)'),4);assert.equal(run('bfeHeld(bfeState.draft,1)'),true);
 const re=boot(Object.fromEntries(storage));re.run('bfeInit()');assert.equal(re.run('bfeDurationTicks(bfeState.draft,0)'),4);
 run('bfeSelect(2);bfeSetCell("rest")');assert.equal(run('bfeDurationTicks(bfeState.draft,0)'),2);
 run('bfeSetCell("empty");bfeSetting("division",1)');assert.equal(run('bfeDurationTicks(bfeState.draft,0)'),4);
 run('bfeSetting("division",4);bfeSelect(0);bfePut(0,8);bfeSetting("division",1)');assert.equal(run('bfeDurationTicks(bfeState.draft,0)'),1);
});
test('Custom editor uses corrected downbeat labels and moves focus to an enabled target',()=>{
 const {run}=boot();
 run("bfeInit();page='bassfill';bfg.view='editor';bfRender=()=>{};var focused='';document.querySelector=s=>({disabled:s==='#bfeUndo',focus(){focused=s}});bfePut(0,8);bfeUndo()");
 assert.equal(run('focused'),'#bfeRedo');
 run("bfeUndo(true);bfeDraftName('Test');bfeSave()");assert.equal(run('focused'),'#bfe-save');
 for(const lang of ['en','vi']){
  run('uiLang='+JSON.stringify(lang));const html=run('bfePage()');
  assert.match(html,lang==='en'?/Next bar · beat 1/:/Ô sau · phách 1/);
  assert.doesNotMatch(html,/Beat Next|Phách Phách/);
 }
 run("bfeSetting('key',4);bfeSetting('mode','minor')");assert.equal(run('bfeState.draft.key'),4);assert.equal(run('bfeState.draft.mode'),'minor');
});

test('Custom editor actually plays the same note duration after refining the grid and never sounds a held slot twice',()=>{
 const {run}=boot();
 run(`bfeInit();page='bassfill';bfg.view='editor';bfeSetting('bpm',80);bfePut(0,8);
 var sounded=[],pending=[];bfSound=(m,d)=>sounded.push([m,d]);setTimeout=fn=>{pending.push(fn);return 1};clearTimeout=()=>{pending=[]};
 var drain=()=>{while(pending.length)pending.shift()()};
 bfePlay();drain();var original=sounded[0][1];sounded=[];bfeSetting('division',4);bfePlay();drain()`);
 assert.equal(run('sounded.length'),1);assert.equal(run('sounded[0][1]'),run('original'));
});
