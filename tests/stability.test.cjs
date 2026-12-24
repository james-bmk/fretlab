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
 const seed={'fretlab-data-v1':JSON.stringify({instrument:'bad',done:null,sessions:[null],ear:{correct:999,total:1},goal:{}}),'fretlab-builder-v1':JSON.stringify({items:[{degree:100,chord:'Am7'},{degree:2},{chord:'Cconstructor'}],mode:'__proto__',bpm:'NaN'}),'fretlab-bass-fill-v1':JSON.stringify({chart:'Am7 | D7',mode:'constructor',style:'__proto__',position:2.5,variation:1.2,key:0.5})};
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
 run('cpResetFinder()');assert.equal(run('cpPicked.length+cpHistory.length'),0);assert.equal(storage.size,0);
});
