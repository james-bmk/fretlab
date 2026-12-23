'use strict';
// A degree-based progression editor: scale chords transpose with the key; custom chord symbols stay fixed.
const builderModes={
 major:{steps:[0,2,4,5,7,9,11],roman:['I','ii','iii','IV','V','vi','vii°'],tri:['','m','m','','','m','dim'],seven:['maj7','m7','m7','maj7','7','m7','m7b5'],presets:[['pop','I – V – vi – IV',[0,4,5,3]],['jazz','ii – V – I',[1,4,0]],['classic','I – IV – V – I',[0,3,4,0]],['soul','vi – IV – I – V',[5,3,0,4]]]},
 minor:{steps:[0,2,3,5,7,8,10],roman:['i','ii°','III','iv','v','VI','VII'],tri:['m','dim','','m','m','',''],seven:['m7','m7b5','maj7','m7','m7','maj7','7'],presets:[['minorPop','i – VI – III – VII',[0,5,2,6]],['minorLoop','i – iv – v – i',[0,3,4,0]],['minorSoul','i – VII – VI – VII',[0,6,5,6]]]}
};
Object.assign(builderModes,{
 dorian:{steps:[0,2,3,5,7,9,10],roman:['i','ii','♭III','IV','v','vi°','♭VII'],tri:['m','m','','','m','dim',''],seven:['m7','m7','maj7','7','m7','m7b5','maj7'],presets:[['modal','i – IV – i – IV',[0,3,0,3]]]},
 phrygian:{steps:[0,1,3,5,7,8,10],roman:['i','♭II','♭III','iv','v°','♭VI','♭vii'],tri:['m','','','m','dim','','m'],seven:['m7','maj7','7','m7','m7b5','maj7','m7'],presets:[['modal','i – ♭II – i – ♭II',[0,1,0,1]]]},
 lydian:{steps:[0,2,4,6,7,9,11],roman:['I','II','iii','♯iv°','V','vi','vii'],tri:['','','m','dim','','m','m'],seven:['maj7','7','m7','m7b5','maj7','m7','m7'],presets:[['modal','I – II – I – II',[0,1,0,1]]]},
 mixolydian:{steps:[0,2,4,5,7,9,10],roman:['I','ii','iii°','IV','v','vi','♭VII'],tri:['','m','dim','','m','m',''],seven:['7','m7','m7b5','maj7','m7','m7','maj7'],presets:[['modal','I – ♭VII – IV – I',[0,6,3,0]]]},
 locrian:{steps:[0,1,3,5,6,8,10],roman:['i°','♭II','♭iii','iv','♭V','♭VI','♭vii'],tri:['dim','','m','m','','','m'],seven:['m7b5','maj7','m7','m7','maj7','7','m7'],presets:[['modal','i° – ♭II – i° – ♭II',[0,1,0,1]]]}
});
const builderDefault={key:0,mode:'major',voicing:'tri',bpm:90,beats:4,instrument:'piano',loop:true,metronome:false,title:'',items:[0,4,5,3].map(degree=>({degree}))};
let builder=structuredClone(builderDefault),builderActive=-1,builderPlaying=false,builderTimer=null,builderVoices=new Set(),builderMessage='';
try{
 const saved=JSON.parse(localStorage.getItem('fretlab-builder-v1')||'null');
 if(saved&&Array.isArray(saved.items)){
  builder={...builderDefault,...saved,key:Number.isInteger(saved.key)&&saved.key>=0&&saved.key<12?saved.key:0,mode:flOwn(builderModes,saved.mode)?saved.mode:'major',voicing:saved.voicing==='seven'?'seven':'tri',bpm:flNumber(saved.bpm,40,220,90),beats:[2,3,4,6,8].includes(saved.beats)?saved.beats:4,instrument:['piano','guitar','bass'].includes(saved.instrument)?saved.instrument:'piano',loop:flBool(saved.loop,true),metronome:flBool(saved.metronome,false),title:typeof saved.title==='string'?saved.title.slice(0,100):'',items:saved.items.filter(x=>x&&(Number.isInteger(x.degree)&&x.degree>=0&&x.degree<7||typeof x.chord==='string'&&parseSongChord(x.chord))).slice(0,32).map(x=>Number.isInteger(x.degree)&&x.degree>=0&&x.degree<7?{degree:x.degree}:{chord:x.chord})};
 }
}catch{}
function builderPersist(){try{localStorage.setItem('fretlab-builder-v1',JSON.stringify(builder))}catch{}}
function builderChordAt(degree){
 const mode=builderModes[builder.mode],key=rootNames[builder.key],letter=diatonicLetters[(diatonicLetters.indexOf(key[0])+degree)%7],pc=(builder.key+mode.steps[degree])%12,diff=(pc-naturalPitch[letter]+18)%12-6;
 const spelling=letter+(diff>0?'#'.repeat(diff):'b'.repeat(-diff)),fallback=rootNames[pc].replace('♯','#').replace('♭','b'),raw=(Math.abs(diff)<=1?spelling:fallback)+mode[builder.voicing][degree];
 return {raw,roman:mode.roman[degree],quality:parseSongChord(raw)};
}
function builderEntry(item){if(Number.isInteger(item.degree))return builderChordAt(item.degree);const quality=parseSongChord(item.chord);return {raw:item.chord,roman:'Custom chord',quality};}
function builderKeyLabel(){return rootNames[builder.key]+(builder.mode==='minor'?'m':builder.mode==='major'?'':' '+cap(builder.mode))}
function builderRender(){
 if(page!=='builder')return;
 const el=$('#view');if(el)el.innerHTML=builderPage();
}
function builderChanged(){builderPersist();builderRender()}
function builderSet(k,v){
 builderStop(false);builderMessage='';
 if(k==='key')builder.key=flNumber(v,0,11,builder.key,true);
 else if(k==='mode'&&flOwn(builderModes,v))builder.mode=v;
 else if(k==='voicing'&&['tri','seven'].includes(v))builder.voicing=v;
 else if(k==='instrument'&&['piano','guitar','bass'].includes(v))builder.instrument=v;
 else if(k==='bpm')builder.bpm=Math.min(220,Math.max(40,Number(v)||90));
 else if(k==='beats'&&[2,3,4,6,8].includes(Number(v)))builder.beats=Number(v);
 builderChanged();
}
function builderToggle(k,v){builder[k]=!!v;builderPersist()}
function builderTitle(v){builder.title=String(v).slice(0,100);builderPersist()}
function builderPreset(){
 const id=$('#builderPreset')?.value,p=builderModes[builder.mode].presets.find(x=>x[0]===id);if(!p)return;
 builderStop(false);builder.items=p[2].map(degree=>({degree}));builderMessage='Preset loaded.';builderChanged();
}
function builderAdd(degree){
 if(builder.items.length>=32){toast('Maximum 32 chords.');return;}
 builderStop(false);builder.items.push({degree});builderMessage='';builderChanged();
}
function builderAddCustom(){
 const field=$('#builderCustom');const raw=formatChord(field?.value||'');
 if(!raw){builderMessage='Enter a supported chord, for example Fmaj7, Dm7 or G/B.';const n=$('#builderMessage');if(n)n.textContent=builderMessage;return;}
 if(builder.items.length>=32){toast('Maximum 32 chords.');return;}
 builderStop(false);builder.items.push({chord:raw});builderMessage='';builderChanged();$('#builderCustom')?.focus();
}
function builderMove(i,delta){
 const j=i+delta;if(j<0||j>=builder.items.length)return;
 builderStop(false);[builder.items[i],builder.items[j]]=[builder.items[j],builder.items[i]];builderChanged();
}
function builderRemove(i){builderStop(false);builder.items.splice(i,1);builderMessage='';builderChanged()}
function builderClear(){if(builder.items.length&&!uiConfirm('Clear this progression?'))return;builderStop(false);builder.items=[];builderMessage='';builderChanged()}
function builderPage(){
 const mode=builderModes[builder.mode],entries=builder.items.map(builderEntry),palette=mode.roman.map((_,i)=>builderChordAt(i));
 const selected=entries[builderActive],seconds=entries.length*builder.beats*60/builder.bpm;
 return `${heading('CHORD WORKSHOP','Progression builder','Build a chord loop in any key, listen to it, then save it to your songbook.')}
 <section class="card builder-settings"><div class="builder-controls">
 <div class="field"><label for="builderKey">Key / root note</label><select id="builderKey" onchange="builderSet('key',this.value)">${opts(rootNames.map((n,i)=>[i,n]),builder.key)}</select></div>
 <div class="field"><label for="builderMode">Scale / mode</label><select id="builderMode" onchange="builderSet('mode',this.value)">${opts([['major','Major'],['minor','Natural minor'],...['dorian','phrygian','lydian','mixolydian','locrian'].map(m=>[m,cap(m)])],builder.mode)}</select></div>
 <div class="field"><label for="builderVoicing">Chord type</label><select id="builderVoicing" onchange="builderSet('voicing',this.value)">${opts([['tri','Triads (3 notes)'],['seven','Seventh chords (4 notes)']],builder.voicing)}</select></div>
 <div class="field"><label for="builderInstrument">Instrument sound</label><select id="builderInstrument" onchange="builderSet('instrument',this.value)">${opts([['piano','Piano'],['guitar','Guitar'],['bass','Bass (root notes)']],builder.instrument)}</select></div></div><div class="actions" style="margin-top:12px">${button('Explore key relationships','theoryFromBuilder()','secondary')}<button class="btn secondary" onclick="bfFromBuilder()" ${entries.length<2?'disabled':''}>Build bass fills</button></div></section>
 <div class="builder-layout section">
 <section class="card builder-palette"><div class="section-title"><h2>Chords in this key</h2><span class="tag">${escapeHTML(builderKeyLabel())}</span></div><p>Tap a chord to add it to your progression. Roman numerals show its place in the scale.</p>
 <div class="builder-chord-grid">${palette.map((p,i)=>`<button class="builder-chord" type="button" onclick="builderAdd(${i})" aria-label="Add ${escapeHTML(p.quality.label)}"><span class="builder-roman">${p.roman}</span><strong>${escapeHTML(p.quality.label)}</strong><span class="builder-plus">+</span><small>${escapeHTML(p.quality.pcs.map(pc=>songSpell(p.quality,pc)).join(' · '))}</small></button>`).join('')}</div>
 <div class="builder-inline field"><label for="builderCustom">Add a custom chord</label><div class="builder-input-row"><input type="text" id="builderCustom" maxlength="30" placeholder="e.g. Bbmaj7, Am7, G/B" onkeydown="if(event.key==='Enter'){event.preventDefault();builderAddCustom()}"><button type="button" class="btn secondary" onclick="builderAddCustom()">Add chord</button></div></div>
 <p class="small">Scale chords follow changes to key and mode. Custom chords stay as written.</p>
 <div class="builder-inline field"><label for="builderPreset">Start from a preset</label><div class="builder-input-row"><select id="builderPreset">${opts(mode.presets.map(p=>[p[0],p[1]]),mode.presets[0][0])}</select><button type="button" class="btn secondary" onclick="builderPreset()">Load preset</button></div></div>
 <p class="small">Loading a preset replaces the current loop.</p></section>
 <section class="card builder-arrange"><div class="section-title"><h2>Your progression</h2><button type="button" class="linkbtn" onclick="builderClear()" ${entries.length?'':'disabled'}>Clear</button></div>
 <div class="builder-count">${entries.length} / 32 <span>chords</span> · ${Math.round(seconds)} <span>sec</span></div>
 <div class="builder-sequence">${entries.length?entries.map((e,i)=>`<div class="builder-slot ${builderActive===i?'active':''}" data-builder-index="${i}"><button type="button" class="builder-slot-note" onclick="builderPreview(${i})" aria-label="Hear ${escapeHTML(e.quality.label)}"><small>${i+1} · ${escapeHTML(e.roman)}</small><strong>${escapeHTML(e.quality.label)}</strong><span>${escapeHTML(e.quality.pcs.map(pc=>songSpell(e.quality,pc)).join(' · '))}</span></button><div class="builder-slot-tools"><button type="button" onclick="builderMove(${i},-1)" aria-label="Move chord earlier" ${i===0?'disabled':''}>‹</button><button type="button" onclick="builderMove(${i},1)" aria-label="Move chord later" ${i===entries.length-1?'disabled':''}>›</button><button type="button" onclick="builderRemove(${i})" aria-label="Remove chord">×</button></div></div>`).join(''):'<div class="builder-empty">Choose chords from the palette to build your loop.</div>'}</div>
 <p class="small">Tap a chord to hear it. Use the controls to reorder or remove chords.</p>
 <div class="builder-transport"><div class="builder-transport-settings"><div class="field"><label for="builderBpm">Tempo (BPM)</label><input type="number" min="40" max="220" id="builderBpm" value="${builder.bpm}" onchange="builderSet('bpm',this.value)"></div><div class="field"><label for="builderBeats">Beats per chord</label><select id="builderBeats" onchange="builderSet('beats',this.value)">${opts([2,3,4,6,8],builder.beats)}</select></div></div>
 <div class="builder-checks"><label><input type="checkbox" ${builder.loop?'checked':''} onchange="builderToggle('loop',this.checked)"> Loop</label><label><input type="checkbox" ${builder.metronome?'checked':''} onchange="builderToggle('metronome',this.checked)"> Beat click</label></div>
 <div class="builder-play-actions"><button type="button" class="btn" id="builderPlay" onclick="builderPlay()" ${entries.length?'':'disabled'}>${builderPlaying?'Stop playback':'Play progression'}</button><button type="button" id="builderStop" class="btn secondary" onclick="builderStop()" ${builderPlaying||builderActive>=0?'':'disabled'}>Stop</button></div>
 <div class="builder-now" id="builderNow" role="status">${selected?escapeHTML(selected.quality.label)+' · '+escapeHTML(selected.quality.pcs.map(pc=>songSpell(selected.quality,pc)).join(' · ')):'Ready to play'}</div></div>
 <div class="builder-save"><div class="field"><label for="builderTitle">Progression name</label><input maxlength="100" id="builderTitle" value="${escapeHTML(builder.title)}" oninput="builderTitle(this.value)" placeholder="e.g. My first jazz loop"></div><button type="button" class="btn secondary" onclick="builderSaveSong()" ${entries.length?'':'disabled'}>Save to Songs</button><p class="small">Open the saved song to practise the chord shapes on guitar, bass or piano.</p></div>
 <p id="builderMessage" class="feedback" role="status">${escapeHTML(builderMessage)}</p></section></div>`;
}
function builderStopAudio(){for(const voice of builderVoices){try{voice()}catch{}}builderVoices.clear()}
function builderStop(update=true){
 if(builderTimer!==null){clearTimeout(builderTimer);builderTimer=null;}
 builderPlaying=false;builderActive=-1;builderStopAudio();
 if(update&&page==='builder')builderRender();
}
function builderPitchList(c){
 if(builder.instrument==='bass')return [36+(c.bass+12-0)%12];
 if(builder.instrument==='guitar'){
  const shape=songGuitarVoicings(c)[0];
  if(shape)return shape.positions.map((f,s)=>f<0?null:tuning.guitar[s]+f).filter(m=>m!==null);
 }
 const r=48+c.pc,tones=c.ints.map(i=>r+i);
 if(c.bass!==c.pc){let note=36+c.bass;while(note>=tones[0])note-=12;tones.unshift(note)}
 return tones;
}
function builderSound(c,dur){
 const pitches=builderPitchList(c);
 try{
  const a=audio(),t=a.currentTime;
  pitches.forEach((m,index)=>{
   const delay=builder.instrument==='guitar'?index*.018:0,start=t+delay,g=a.createGain();g.connect(a.destination);
   const volume=(builder.instrument==='bass'?.21:.15)/Math.sqrt(pitches.length);
   const length=Math.max(.17,dur-delay);g.gain.setValueAtTime(.0001,start);g.gain.exponentialRampToValueAtTime(volume,start+.018);g.gain.exponentialRampToValueAtTime(volume*.3,start+Math.min(.2,length*.5));g.gain.exponentialRampToValueAtTime(.0001,start+length);
   const oscillators=[];let remaining=3;
   for(let h=1;h<=3;h++){const o=a.createOscillator(),harm=a.createGain();o.type='sine';o.frequency.value=440*2**((m-69)/12)*h;harm.gain.value=[1,.26,.09][h-1];o.connect(harm).connect(g);o.start(start);o.stop(start+length+.04);oscillators.push(o);o.onended=()=>{o.disconnect();harm.disconnect();if(--remaining===0){g.disconnect();builderVoices.delete(stop)}};}
   const stop=()=>{const now=a.currentTime;g.gain.cancelScheduledValues(now);g.gain.setTargetAtTime(.0001,now,.015);oscillators.forEach(o=>{try{o.stop(now+.05)}catch{}})};
   builderVoices.add(stop);
  });
 }catch{toast('Audio is not available in this browser.')}
}
function builderPaint(beat){
 document.querySelectorAll('[data-builder-index]').forEach(el=>el.classList.toggle('active',Number(el.dataset.builderIndex)===builderActive));
 const play=$('#builderPlay'),stop=$('#builderStop'),now=$('#builderNow');
 if(play)play.textContent=builderPlaying?'Stop playback':'Play progression';
 if(stop)stop.disabled=builderActive<0&&!builderPlaying;
 const e=builder.items[builderActive]&&builderEntry(builder.items[builderActive]);
 if(now)now.textContent=e?(e.quality.label+' · '+(beat?'Beat '+beat+'/'+builder.beats+' · ':'')+e.quality.pcs.map(pc=>songSpell(e.quality,pc)).join(' · ')):'Ready to play';
}
function builderPreview(i){
 const item=builder.items[i];if(!item)return;builderStop(false);builderActive=i;builderSound(builderEntry(item).quality,1.3);builderPaint(0);
}
function builderPlay(){
 if(builderPlaying){builderStop();return;}if(!builder.items.length)return;
 builderStopAudio();
 // Warm the cached guitar voicings before starting a timed loop.
 if(builder.instrument==='guitar')builder.items.forEach(x=>builderPitchList(builderEntry(x).quality));
 builderPlaying=true;builderActive=0;
 let beat=1;const tick=()=>{
  if(!builderPlaying||page!=='builder'){builderStop(false);return;}
  if(beat===1){builderStopAudio();builderSound(builderEntry(builder.items[builderActive]).quality,Math.min(8,builder.beats*60/builder.bpm*.98));}
  if(builder.metronome)clickSound(beat===1);builderPaint(beat);
  builderTimer=setTimeout(()=>{
   if(beat>=builder.beats){beat=1;if(builderActive>=builder.items.length-1){if(!builder.loop){builderStop();return;}builderActive=0}else builderActive++}
   else beat++;
   tick();
  },60000/builder.bpm);
 };tick();
}
function builderSaveSong(){
 if(!builder.items.length)return;
 const name=builder.title.trim()||builderKeyLabel()+' progression',chords=builder.items.map(x=>builderEntry(x).raw);
 const rows=[];for(let i=0;i<chords.length;i+=4)rows.push('| '+chords.slice(i,i+4).join(' | ')+' |');
 const id='progression-'+Date.now().toString(36),song={id,title:name,artist:'FretLab progression',key:(rootNames[builder.key]+(['minor','dorian','phrygian','locrian'].includes(builder.mode)?'m':'')).replace('♯','#').replace('♭','b'),bpm:builder.bpm,beats:builder.beats,level:'Custom',style:'My song',description:'Created in Progression builder. Each chord lasts one bar.',chart:'# Progression\n'+rows.join('\n')};
 userSongs.push(song);if(!songPersist()){userSongs.pop();return;}
 builderStop(false);songInstrument=builder.instrument;go('songs');openSong(id);toast('Progression saved to Songs.');
}
