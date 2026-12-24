'use strict';
// Dependency-free regression checks for the static FretLab application.
// Run from the repository root: node --test tests/stability.test.cjs
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict'),{test}=require('node:test');
const root=path.resolve(__dirname,'..');
function boot(seed={}){
 const storage=new Map(Object.entries(seed));const app={innerHTML:''},toast={textContent:'',classList:{add(){},remove(){}}};
 const ctx=vm.createContext({console,structuredClone,TextDecoder,TextEncoder,URL,Blob,setTimeout,clearTimeout,queueMicrotask,window:{innerWidth:390,scrollTo(){},scrollY:0},document:{querySelector:s=>s==='#app'?app:s==='#toast'?toast:null,querySelectorAll:()=>[],addEventListener(){},getElementById(){return null}},localStorage:{getItem:k=>storage.get(k)??null,setItem:(k,v)=>storage.set(k,String(v))}});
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

test('Short guide exercises reuse the planner and land on the real bass across all twelve roots',()=>{
 const {run}=boot();
 const count=run(`(()=>{let count=0;for(let root=0;root<12;root++)for(const q of ['', 'm', '7', 'maj7','m7b5','sus4','aug']){
  const c=parseSongChord(songNames[root]+q+'/'+songNames[(root+2)%12]),next=parseSongChord(songNames[(root+5)%12]+'7/'+songNames[(root+9)%12]);
  for(const genre of Object.keys(bfgGenres))for(const beats of [3,4]){
   const base={...bfDefault,key:root,beats,position:root%2?0:12,division:2,loop:true,late:true,click:true},before=JSON.stringify(base);
   const e=bfgExample({c,next},{genre},base,false),n=e.notes;
   if(n.length!==beats+1||n[0].pc!==c.bass||n.at(-1).pc!==next.bass||n.at(-1).label!==next.bassName)throw Error('wrong duration or slash bass '+c.label);
   if(n.slice(0,-1).some(p=>!c.pcs.includes(p.pc)&&p.pc!==c.bass))throw Error('outside chord');
   if(n.some(p=>p.f<0||p.f>20||p.s<0||p.s>3||tuning.bass[p.s]+p.f!==p.midi||bfMod(p.midi)!==p.pc||songPC(p.label)!==p.pc))throw Error('bad fret');
   if(e.settings.division!==1||e.settings.loop||e.settings.click||before!==JSON.stringify(base))throw Error('changed classic settings');
   const original=bfPlan(c,next,bfAnchor(c.bass,base.position),bfAnchor(next.bass,base.position),e.settings);
   if(JSON.stringify(n)!==JSON.stringify(original))throw Error('not using existing planner');count++;
  }
 }return count})()`);
 assert.equal(count,1680);
 assert.ok(run(`(()=>{const e={c:parseSongChord('Dm7'),next:parseSongChord('G7')};return new Set(Object.keys(bfgGenres).map(genre=>bfgExample(e,{genre}).notes.map(p=>p.pc).join())).size})()`)>=4);
});

test('Beginner guide places numbered, audible frets ahead of closed controls and explanations in both languages',()=>{
 const {run}=boot();
 for(const lang of ['en','vi']){
  run('uiLang='+JSON.stringify(lang));const html=run('bfgPage()');
  assert.ok(html.indexOf('id="bfgTransition"')<html.indexOf('id="bfgSampleNeck"'));
  assert.ok(html.indexOf('id="bfgGenre"')<html.indexOf('id="bfgSampleNeck"'));
  assert.ok(html.indexOf('id="bfgSampleNeck"')<html.indexOf('id="bfgMore"'));
  assert.match(html,/id="bfgMore" hidden/);assert.match(html,/id="bfgTheory" hidden/);
  assert.match(html,/bfg-sample-target/);assert.match(html,/data-bf-step="4"/);
  assert.match(html,/data-bf-cell="\d-\d+" onclick="bfHear\(\d+,-1,\d+,\d+\)"/);
  assert.match(html,lang==='vi'?/Bắt đầu ở đây/:/Start here/);
  assert.match(html,lang==='vi'?/Đích: bấm khi đổi hợp âm/:/Target: play when the chord changes/);
  assert.match(html,lang==='vi'?/Trầm<\/small>/:/Low<\/small>/);
  assert.match(html,lang==='vi'?/Cao<\/small>/:/High<\/small>/);
  assert.match(html,lang==='vi'?/có thể trùng mẫu/:/some share a pattern/);
 }
 run("bfgToggleSection('more')");assert.doesNotMatch(run('bfgPage()'),/id="bfgMore" hidden/);
 run("bfgSet('level','advanced')");assert.doesNotMatch(run('bfgPage()'),/id="bfgTheory" hidden/);
 run("bfgSet('level','beginner')");assert.match(run('bfgPage()'),/id="bfgTheory" hidden/);
});

test('Slow preference persists on a separate key and keeps all prior settings intact',()=>{
 const oldFill=JSON.stringify({chart:'Dm7 | G/B',bpm:40,beats:3,position:5}),oldGenre=JSON.stringify({genre:'jazz',level:'beginner',density:'busy',tonic:'auto'});
 const {run,storage}=boot({'fretlab-bass-fill-v1':oldFill,'fretlab-bass-genre-v1':oldGenre});
 const initial=run('JSON.stringify(bfgExample().notes)');run('bfgSetSlow(true)');
 assert.equal(run('bfgExample().settings.bpm'),26);assert.equal(run('JSON.stringify(bfgExample().notes)'),initial);
 assert.equal(storage.get('fretlab-bass-fill-v1'),oldFill);assert.equal(storage.get('fretlab-bass-genre-v1'),oldGenre);
 const re=boot(Object.fromEntries(storage));assert.equal(re.run('bfgSlow'),true);assert.equal(re.run('bfg.genre'),'jazz');
 re.run('bfgSetSlow(false)');assert.equal(re.run('bfgExample().settings.bpm'),40);
 assert.equal(boot({'fretlab-bass-guide-slow-v1':'<img>'}).run('bfgSlow'),false);
});

test('Guide playback follows the visible drill, stops on chord/genre/navigation changes, and hears tapped frets',()=>{
 const {run}=boot();
 run(`page='bassfill';bfApply('Dm7 | G/B | C');bf.bpm=80;bf.click=true;bf.loop=true;bf.division=2;
  var sounds=[],delays=[],timers=new Map(),timerId=0,stops=0;
  setTimeout=(fn,ms)=>{delays.push(ms);timers.set(++timerId,fn);return timerId};
  clearTimeout=id=>timers.delete(id);
  audio=()=>({});stopSequence=()=>{};clickSound=()=>{throw Error('guide should not click')};
  bfSound=(m,d)=>{sounds.push(m);bfVoiceStops.add(()=>stops++)};bfRender=()=>{};render=()=>{};
  var drain=()=>{for(let i=0;i<20&&timers.size;i++){const [id,fn]=timers.entries().next().value;timers.delete(id);fn()}}
 `);
 const expected=run('bfgExample().notes.map(p=>p.midi)');
 run('bfPlay(false);drain()');assert.deepEqual([...run('sounds')],[...expected]);assert.equal(run('bfPlaying'),false);assert.equal(run('timers.size'),0);
 assert.ok([...run('delays')].every(d=>d===750));
 run('sounds=[];delays=[];bfgSetSlow(true);bfPlay(false)');assert.equal(run('sounds.length'),1);assert.ok(run('delays[0]')>750);
 run('bfSelect(1);drain()');assert.equal(run('sounds.length'),1);assert.equal(run('timers.size'),0);assert.equal(run('bfPlaying'),false);assert.ok(run('stops')>0);
 run("bfPlay(false);bfgSet('genre','rock');drain()");assert.equal(run('timers.size'),0);
 run("bfPlay(false);go('today');drain()");assert.equal(run('bfPlaying'),false);assert.equal(run('timers.size'),0);
 run("page='bassfill';sounds=[];bfHear(tuning.bass[2]+7,-1,2,7)");assert.equal(run('sounds[0]'),run('tuning.bass[2]+7'));
 run('bfgSelect(bfgEntry().c.bass)');assert.equal(run('bfMod(sounds.at(-1))'),run('bfgEntry().c.bass'));
 run('bfStop(false)');assert.equal(run('bfVoiceStops.size'),0);
});

test('Guide explains numbered chord-tone steps, meter and target; controls precede the board',()=>{
 const {run}=boot();
 for(const lang of ['en','vi'])for(const beats of [3,4]){
  run('uiLang='+JSON.stringify(lang)+';bf.beats='+beats);
  const html=run('bfgPage()'),sample=html.slice(html.indexOf('class="card bfg-example"'),html.indexOf('class="card bfg-settings bfg-edit"'));
  assert.ok(html.indexOf('id="bfgSampleTransport"')<html.indexOf('id="bfgSampleNeck"'));
  assert.ok(html.indexOf('id="bfgSampleNeck"')<html.indexOf('id="bfgPickerToggle"'));
  assert.match(sample,lang==='vi'?/Tiếp theo/:/Next note/);
  assert.doesNotMatch(sample,/Lướt qua|Passing note|>Pass</i);
  assert.match(sample,new RegExp('1–'+beats));
  assert.match(sample,lang==='vi'?/phách 1 của ô nhịp sau/:/beat 1 of the next bar/);
  assert.match(html,lang==='vi'?/Nốt lặp là các phách riêng/:/Repeated notes are separate beats/);
 }
 run("bfgSet('level','advanced')");assert.doesNotMatch(run('bfgPage()'),/id="bfgMore" hidden/);
 run("bfgSet('level','intermediate')");assert.doesNotMatch(run('bfgPage()'),/id="bfgMore" hidden/);
 run("bfgSet('level','beginner')");assert.match(run('bfgPage()'),/id="bfgMore" hidden/);
 assert.doesNotMatch(boot({'fretlab-bass-genre-v1':'{"level":"advanced"}'}).run('bfgPage()'),/id="bfgMore" hidden/);
});

test('Guide metronome is opt-in and marks both downbeats without mutating classic settings',()=>{
 const {run,storage}=boot();
 run(`page='bassfill';bf.beats=3;bf.click=false;bf.bpm=80;
  var ticks=[],sounds=[],timers=new Map(),timerId=0;
  setTimeout=(fn,ms)=>{timers.set(++timerId,fn);return timerId};clearTimeout=id=>timers.delete(id);
  audio=()=>({});stopSequence=()=>{};bfRender=()=>{};
  clickSound=accent=>ticks.push(accent);bfSound=m=>sounds.push(m);
  var drain=()=>{for(let i=0;i<20&&timers.size;i++){const [id,fn]=timers.entries().next().value;timers.delete(id);fn()}}
 `);
 run('bfPlay(false);drain()');assert.equal(run('ticks.length'),0);
 run('sounds=[];bfgSetGuideClick(true);bfPlay(false);drain()');
 assert.deepEqual([...run('ticks')],[true,false,false,true]);assert.equal(run('sounds.length'),4);
 assert.equal(run('bf.click'),false);assert.equal(storage.has('fretlab-bass-fill-v1'),false);
 run('ticks=[];bfPlay(false);bfgSetGuideClick(false);drain()');
 assert.deepEqual([...run('ticks')],[true]);assert.equal(run('bfPlaying'),false);assert.equal(run('timers.size'),0);
});

test('Reference navigation is bilingual, placed immediately before the fretboard, and theory is collapsed at all levels',()=>{
 const {run}=boot();
 run("bfApply('Am7 | Gm7 | C7/G')");
 for(const lang of ['en','vi'])for(const level of ['beginner','intermediate','advanced']){
  run('uiLang='+JSON.stringify(lang)+';bfgSet("level",'+JSON.stringify(level)+')');
  const html=run('bfgPage()'),ref=html.slice(html.indexOf('id="bfgResult"'));
  assert.match(ref,/id="bfgPrev"[^>]*onclick="bfgMoveTransition\(-1\)"/);
  assert.match(ref,/id="bfgNext"[^>]*onclick="bfgMoveTransition\(1\)"/);
  assert.match(ref,/aria-describedby="bfgReferenceCurrent"/);
  assert.match(ref,/Am7 → Gm7/);
  assert.match(ref,/<ol class="bfg-reference-steps"><li>.*?<\/li><li>.*?<\/li><li>.*?<\/li><\/ol>/);
  assert.match(ref,lang==='vi'?/‹ Trước.*Sau ›/:/‹ Previous.*Next ›/);
  assert.match(ref,lang==='vi'?/Đi qua 2–3 nốt tô sáng/:/Choose 2–3 highlighted notes/);
  assert.match(ref,/id="bfgMusicTheory" class="bfg-music-theory"\s*>/);
  assert.ok(ref.indexOf('id="bfgPrev"')<ref.indexOf('id="bfgNeck"'));
  const theory=ref.slice(ref.indexOf('id="bfgMusicTheory"'));
  assert.match(theory,lang==='vi'?/Xem thêm nhạc lý/:/More music theory/);
  assert.match(theory,lang==='vi'?/Tông và âm giai đã chọn/:/Selected key and scale/);
  assert.match(theory,lang==='vi'?/Mode trên nốt gốc/:/Chord-root modes/);
  assert.doesNotMatch(ref.slice(0,ref.indexOf('id="bfgMusicTheory"')),/Selected key and scale:|Tông và âm giai đã chọn:/);
 }
 run('document.querySelector=s=>s==="#bfgMusicTheory"?{open:true}:null');
 assert.match(run('bfgPage()'),/id="bfgMusicTheory" class="bfg-music-theory" open/);
});

test('Previous and next wrap, synchronize the selected transition, stop sound and preserve saved settings',()=>{
 const {run,storage}=boot();
 run("page='bassfill';bfApply('Am7 | Gm7 | C7/G');bfRender=()=>{};bfgSelectedPc=9;bfgSelectedFret={s:0,f:5}");
 const before=[...storage];
 run(`var stopped=0,cancelled=0;bfPlaying=true;bfTimer=17;clearTimeout=id=>{if(id===17)cancelled++};bfVoiceStops.add(()=>stopped++);
 bfgMoveTransition(1)`);
 assert.equal(run('bfSelected'),1);assert.equal(run('bfgEntry().next.bassName'),'G');
 assert.equal(run('bfPlaying'),false);assert.equal(run('bfTimer'),null);assert.equal(run('stopped'),1);assert.equal(run('cancelled'),1);
 assert.equal(run('bfgSelectedPc'),null);assert.equal(run('bfgSelectedFret'),null);
 assert.match(run('bfgPage()'),/value="1" selected>2\. Gm7 → C7\/G/);
 run('bfgMoveTransition(-1);bfgMoveTransition(-1)');assert.equal(run('bfSelected'),2);
 run('bfgMoveTransition(1);bfgMoveTransition(999)');assert.equal(run('bfSelected'),0);
 run("page='today';bfgMoveTransition(1)");assert.equal(run('bfSelected'),0);
 run("page='bassfill';bfgOpenClassic();bfgMoveTransition(1)");assert.equal(run('bfSelected'),0);
 assert.deepEqual([...storage],before);
});

test('Reference rerender restores focus without scrolling, preserves horizontal offset and compensates upstream layout changes',()=>{
 const {run}=boot();
 run(`page='bassfill';bfApply('Am7 | Gm7 | C');
 var newRender=false,oldNeck={scrollLeft:91},newNeck={scrollLeft:0},focused='',focusOpts=null,scrollOpts=null;
 window.scrollY=600;window.scrollX=0;window.scrollTo=o=>{scrollOpts=o;window.scrollY=o.top};
 document.querySelector=s=>s==='#bfgResult'?{getBoundingClientRect:()=>({top:newRender?-180:-200})}:s==='#bfgNeck'?(newRender?newNeck:oldNeck):s==='#bfgNext'||s==='#bfgPrev'?{focus:o=>{focused=s;focusOpts=o}}:null;
 bfRender=()=>{newRender=true};bfgMoveTransition(1)`);
 assert.equal(run('focused'),'#bfgNext');assert.equal(run('focusOpts.preventScroll'),true);
 assert.equal(run('scrollOpts.behavior'),'instant');assert.equal(run('scrollOpts.top'),620);
 assert.equal(run('newNeck.scrollLeft'),91);
});

test('At the page bottom a shorter reference card retains enough height to prevent scroll clamping',()=>{
 const {run}=boot();
 run(`page='bassfill';bfApply('C/E | E5 | Bbm7b5 | G#sus4 | Dm9');bfgSet('level','intermediate');
 var sectionTop=800,naturalHeight=1050,style={},maxScroll=1600,focused='',scrollLeft=32;
 window.scrollY=1600;window.scrollX=0;
 var card={style,getBoundingClientRect:()=>({top:sectionTop-window.scrollY,height:Math.max(naturalHeight,parseFloat(style.minHeight)||0)})};
 document.querySelector=s=>s==='#bfgResult'?card:s==='#bfgNeck'?{get scrollLeft(){return scrollLeft},set scrollLeft(v){scrollLeft=v}}:s==='#bfgNext'?{focus:()=>{focused=s}}:null;
 var shrinkTo=922;
 bfRender=()=>{naturalHeight=shrinkTo;style={};card.style=style;window.scrollY=Math.min(window.scrollY,maxScroll-(1050-naturalHeight))};
 window.scrollTo=o=>{window.scrollY=Math.min(o.top,maxScroll-(1050-card.getBoundingClientRect().height))};
 bfgMoveTransition(1)`);
 assert.equal(run('style.minHeight'),'1050px');assert.equal(run('window.scrollY'),1600);
 assert.equal(run('card.getBoundingClientRect().top'),-800);assert.equal(run('focused'),'#bfgNext');
 run('shrinkTo=890;bfgMoveTransition(1)');
 assert.equal(run('style.minHeight'),'1050px');assert.equal(run('window.scrollY'),1600);
 run('shrinkTo=1100;bfgMoveTransition(1)');
 assert.equal(run('style.minHeight'),undefined);assert.equal(run('window.scrollY'),1600);
 assert.match(fs.readFileSync(path.join(root,'bass-genre.css'),'utf8'),/#bfgResult\{align-content:start\}/);
});

test('The sample provides its own navigation with distinct IDs and keeps focus and horizontal scroll',()=>{
 const {run,storage}=boot();
 run("page='bassfill';bfApply('Am7 | Gm7 | C7/G');bfgSet('level','beginner')");
 for(const lang of ['en','vi']){
  run('uiLang='+JSON.stringify(lang));const html=run('bfgPage()');
  assert.match(html,/id="bfgSamplePrev"[^>]*onclick="bfgMoveTransition\(-1,true\)"/);
  assert.match(html,/id="bfgSampleNext"[^>]*onclick="bfgMoveTransition\(1,true\)"/);
  assert.match(html,/id="bfgSampleReferenceCurrent"/);
  assert.ok(html.indexOf('id="bfgSampleNeck"')<html.indexOf('id="bfgSampleNext"'));
  assert.ok(html.indexOf('id="bfgSampleNext"')<html.indexOf('id="bfgTheory"'));
  assert.match(html,/id="bfgTheory" hidden/);
 }
 const before=[...storage];
 run(`var selectedFocus='',sampleNeck={scrollLeft:50},cancelled=0;window.scrollY=600;
 document.querySelector=s=>s==='.bfg-example'?{getBoundingClientRect:()=>({top:120,height:500})}:s==='#bfgSampleNeck'?sampleNeck:s==='#bfgSampleNext'?{focus:o=>{selectedFocus=s; if(!o.preventScroll)throw Error('focus scrolled')}}:null;
 bfPlaying=true;bfVoiceStops.add(()=>cancelled++);bfRender=()=>{sampleNeck={scrollLeft:0}};
 bfgMoveTransition(1,true)`);
 assert.equal(run('bfSelected'),1);assert.equal(run('selectedFocus'),'#bfgSampleNext');
 assert.equal(run('sampleNeck.scrollLeft'),50);assert.equal(run('cancelled'),1);assert.equal(run('bfPlaying'),false);
 assert.deepEqual([...storage],before);
});

test('Scale mismatch warning remains visible outside collapsed music theory in both languages',()=>{
 const {run}=boot();
 run("bfApply('C7 | F');bf.key=0;bf.mode='major';bfgSet('level','intermediate')");
 for(const lang of ['en','vi']){
  run('uiLang='+JSON.stringify(lang));const html=run('bfgPage()'),ref=html.slice(html.indexOf('id="bfgResult"')),i=ref.indexOf('id="bfgMusicTheory"');
  const warning=lang==='vi'?/Âm giai đã chọn thiếu nốt hợp âm:/:/The selected scale misses chord tones:/;
  assert.match(ref.slice(0,i),warning);assert.doesNotMatch(ref.slice(i),warning);
  assert.match(ref,/id="bfgMusicTheory" class="bfg-music-theory"\s*>/);
 }
});
