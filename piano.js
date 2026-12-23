'use strict';
// Standalone keyboard explorer; guitar and bass courses remain independent.
let pianoMode='scale',pianoRoot=60,pianoScale='Major',pianoQuality='',pianoInversion=0,pianoBpm=70,pianoOctaves=(window.innerWidth<=760?2:3),pianoStart=48,pianoLabels='both',pianoPickRoot=false,pianoGuided=-1,pianoGuideDone=false,pianoStatus='',pianoTimers=[],pianoVoices=new Set(),pianoFlashTimers=new Map();
const pianoBlack=new Set([1,3,6,8,10]);
const pianoKeyMap={'a':0,'w':1,'s':2,'e':3,'d':4,'f':5,'t':6,'g':7,'y':8,'h':9,'u':10,'j':11,'k':12};
const pianoKeyLetters=['a','w','s','e','d','f','t','g','y','h','u','j','k'];
const pianoPC=m=>(m%12+12)%12;
const pianoOctave=m=>Math.floor(m/12)-1;
const pianoRootName=()=>rootNames[pianoPC(pianoRoot)];
function pianoChord(){return parseSongChord(pianoRootName()+pianoQuality)}
function pianoDef(){
 if(pianoMode==='free')return {ints:[],name:'Free play',caption:'Explore every key',desc:'Play any key with your mouse, touch, or computer keyboard.'};
 if(pianoMode==='scale'){const name=pianoScale;return {ints:scales[name],name:pianoRootName()+' '+name,caption:shapeInfo[name].caption,desc:shapeInfo[name].desc.replace(/fret/g,'semitone').replace(/neck/g,'keyboard').replace(/bass fills and guitar solos/g,'melodies and improvisation')};}
 const c=pianoChord();return {ints:c.ints,name:c.label,caption:c.name,desc:'Play the highlighted notes together to hear the chord, or one at a time as an arpeggio.',chord:c};
}
function pianoIntervalLabel(i){
 if(pianoMode==='chord'){const c=pianoChord(),index=c.ints.findIndex(n=>n%12===pianoPC(i));return index>=0?c.labels[index]:'';}
 if(i===12)return '8';
 if(i===6&&(pianoScale==='Blues'||pianoScale==='Locrian'))return '♭5';
 return degrees[pianoPC(i)];
}
function pianoSpelling(m){
 const i=pianoPC(m-pianoRoot),pc=pianoPC(m);
 if(pianoMode==='free')return rootNames[pc];
 if(pianoMode==='chord'){const c=pianoChord();return c.pcs.includes(pc)?songSpell(c,pc):rootNames[pc];}
 if(pianoScale==='All notes'||!scales[pianoScale].includes(i))return rootNames[pc];
 if(i===0)return pianoRootName();
 const d=Number(pianoIntervalLabel(i).replace(/[^0-9]/g,'')),letter=diatonicLetters[(diatonicLetters.indexOf(pianoRootName()[0])+d-1)%7];
 const diff=(pc-naturalPitch[letter]+18)%12-6;
 return letter+(diff>0?'♯'.repeat(diff):'♭'.repeat(-diff));
}
function pianoFullName(m){
 const name=pianoSpelling(m),nat=naturalPitch[name[0]],offset=[...name.slice(1)].reduce((v,c)=>v+(c==='♯'?1:c==='♭'?-1:0),0);
 return name+(Math.floor((m-nat-offset)/12)-1);
}
function pianoPath(){
 if(pianoMode==='free')return [];
 let pitches=pianoDef().ints.map(v=>pianoRoot+v);
 if(pianoMode==='scale')return [...pitches,pianoRoot+12];
 for(let i=0;i<Math.min(pianoInversion,pitches.length-1);i++){let p=pitches.shift();while(p<pitches[pitches.length-1])p+=12;pitches.push(p);}
 return pitches;
}
function pianoKeepRange(){
 let notes=pianoPath(),end=Math.max(pianoRoot,...notes);
 while(end>108){pianoRoot-=12;notes=pianoPath();end=Math.max(pianoRoot,...notes);pianoStatus='Moved down one octave so the complete pattern fits on the keyboard.';}
 if(pianoRoot<pianoStart||end>pianoStart+pianoOctaves*12){
  pianoStart=Math.floor(pianoRoot/12)*12-(pianoOctaves>2?12:0);
  if(end>pianoStart+pianoOctaves*12)pianoStart=Math.ceil((end-pianoOctaves*12)/12)*12;
 }
 pianoStart=Math.max(24,Math.min(pianoStart,108-pianoOctaves*12));
}
function pianoKeys(){
 const end=pianoStart+pianoOctaves*12,mids=Array.from({length:end-pianoStart+1},(_,i)=>pianoStart+i),whites=mids.filter(m=>!pianoBlack.has(pianoPC(m))),count=whites.length,path=pianoPath(),def=pianoDef(),pcs=new Set(def.ints.map(pianoPC)),keyboardBase=Math.floor(pianoRoot/12)*12;
 const key=(m,black,style)=>{
  const pc=pianoPC(m),relative=pianoPC(m-pianoRoot),step=path.indexOf(m),isRoot=relative===0&&pianoMode!=='free',inScale=pcs.has(relative),isStep=step>=0,keyLabel=pianoFullName(m),label=pianoLabels==='none'?'':pianoLabels==='degree'?(inScale?pianoIntervalLabel(m===pianoRoot+12?12:relative):''):pianoSpelling(m),degree=pianoMode!=='free'&&inScale&&pianoLabels==='both'?pianoIntervalLabel(m===pianoRoot+12?12:relative):'',shortcut=m>=keyboardBase&&m<=keyboardBase+12?pianoKeyLetters[m-keyboardBase]:'';
  return '<button type="button" class="piano-key '+(black?'piano-black':'piano-white')+(isRoot?' piano-root-key':'')+(isStep?' piano-shape-key':'')+(inScale&&!isStep&&!isRoot?' piano-other-key':'')+(m===pianoRoot&&pianoMode!=='free'?' piano-anchor':'')+(pianoGuided>=0&&pianoPath()[pianoGuided]===m?' piano-target':'')+'" style="'+style+'" data-piano-midi="'+m+'" onclick="pianoPress('+m+')" aria-label="'+escapeHTML(keyLabel+(isRoot?', root note':'')+(isStep?', step '+(step+1):''))+'" '+(m===pianoRoot&&pianoMode!=='free'?'aria-pressed="true"':'')+'><span class="piano-key-top">'+(isStep?'<b class="piano-order">'+(step+1)+'</b>':'')+'</span><span class="piano-key-text">'+(label?'<strong>'+escapeHTML(label)+'</strong>':'')+(degree?'<small>'+escapeHTML(degree)+'</small>':'')+(pc===0?'<span class="piano-octave">C'+pianoOctave(m)+'</span>':'')+'</span>'+(shortcut?'<span class="piano-shortcut">'+shortcut.toUpperCase()+'</span>':'')+'</button>';
 };
 let w=0;const whiteHtml=[],blackHtml=[];
 for(const m of mids){if(pianoBlack.has(pianoPC(m)))blackHtml.push(key(m,true,'left:'+((w-.31)*100/count)+'%;width:'+(100/count*.62)+'%'));else{whiteHtml.push(key(m,false,'width:'+(100/count)+'%'));w++;}}
 return '<div class="piano-keyboard" style="--white-count:'+count+'"><div class="piano-white-row">'+whiteHtml.join('')+'</div>'+blackHtml.join('')+'</div>';
}
function pianoPage(){
 pianoKeepRange();const def=pianoDef(),path=pianoPath(),isScale=pianoMode==='scale',isChord=pianoMode==='chord',notFree=pianoMode!=='free',invs=isChord?pianoChord().ints.length:0;
 const explanation=pianoMode==='free'?'Explore the keyboard without highlighted notes.':isScale?'Play the numbered keys from '+pianoFullName(path[0])+' to '+pianoFullName(path[path.length-1])+'.':'Play the '+path.length+' numbered keys at the same time, or follow their numbers one at a time.';
 return heading('KEYBOARD EXPLORER','Interactive piano','Explore notes, scales and chords on a playable keyboard.')+
 '<section class="card piano-panel"><div class="piano-top"><div class="segmented piano-modes" aria-label="Piano mode">'+[['scale','Scales'],['chord','Chords'],['free','Free play']].map(([v,n])=>'<button type="button" aria-pressed="'+(pianoMode===v)+'" class="'+(pianoMode===v?'selected':'')+'" onclick="pianoSetMode(\''+v+'\')">'+n+'</button>').join('')+'</div><div class="piano-top-hint">Piano keyboard · C4 = middle C</div></div>'+
 '<div class="piano-controls">'+(notFree?'<div class="field"><label for="pianoRoot">Key / root note</label><select id="pianoRoot" onchange="pianoSetRoot(Number(this.value))">'+opts(rootNames.map((n,i)=>[i,n]),pianoPC(pianoRoot))+'</select></div>':'')+
 (isScale?'<div class="field"><label for="pianoShape">Scale / mode</label><select id="pianoShape" onchange="pianoSetScale(this.value)">'+opts(Object.keys(scales),pianoScale)+'</select></div>':isChord?'<div class="field"><label for="pianoChord">Chord quality</label><select id="pianoChord" onchange="pianoSetQuality(this.value)">'+opts(Object.entries(songQualities).map(([q,c])=>[q,c.name]),pianoQuality)+'</select></div>':'')+
 '<div class="field"><label for="pianoOctave">Root octave</label><select id="pianoOctave" onchange="pianoSetOctave(Number(this.value))">'+opts([1,2,3,4,5,6,7].map(o=>[o,'Octave '+o+(o===4?' · Middle C':'')]),pianoOctave(pianoRoot))+'</select></div>'+
 (isChord?'<div class="field"><label for="pianoInversion">Inversion</label><select id="pianoInversion" onchange="pianoSetInversion(Number(this.value))">'+opts(Array.from({length:invs},(_,i)=>[i,['Root position','1st inversion','2nd inversion','3rd inversion','4th inversion'][i]]),pianoInversion)+'</select></div>':'')+'</div>'+
 '<div class="piano-readout"><div><p class="eyebrow">'+escapeHTML(def.caption)+'</p><h2>'+escapeHTML(def.name)+'</h2><p>'+escapeHTML(def.desc)+'</p></div>'+(notFree?'<div class="piano-start"><span>START HERE</span><strong>'+escapeHTML(pianoFullName(path[0]))+'</strong><small>'+(isChord?'Lowest chord tone':'Root · Degree 1')+'</small></div>':'')+'</div>'+
 (notFree?'<div class="piano-hint"><strong>'+ (pianoGuided>=0?'Guided practice':pianoGuideDone?'Nice work!':'Tap any '+escapeHTML(pianoRootName())+' on the keyboard')+'</strong><span>'+(pianoGuided>=0?'Play the numbered target key.':pianoGuideDone?'You completed the pattern.':'The highlighted '+(isScale?'scale':'chord')+' moves to that octave. Other keys play a note.')+'</span><label><input type="checkbox" '+(pianoPickRoot?'checked':'')+' onchange="pianoSetPick(this.checked)"> Set any clicked note as root</label></div>':'')+
 '<div class="piano-board-head"><span>Low notes</span><div><button type="button" class="btn ghost smallbtn" onclick="pianoShift(-1)" aria-label="Show lower octave" '+(pianoStart<=24?'disabled':'')+'>− Octave</button><button type="button" class="btn ghost smallbtn" onclick="pianoShift(1)" aria-label="Show higher octave" '+(pianoStart>=108-pianoOctaves*12?'disabled':'')+'>+ Octave</button></div><span>High notes</span></div>'+
 '<div class="piano-scroll" id="pianoScroll" tabindex="0" aria-label="Scrollable piano keyboard">'+pianoKeys()+'</div>'+
 '<div class="piano-footer"><div class="legend piano-legend">'+(notFree?'<span><i class="root"></i>Root / octave</span><span><i></i>Selected '+(isScale?'scale':'chord')+'</span><span><i class="piano-dim-legend"></i>Other '+(isScale?'scale':'chord')+' notes</span>':'<span>Tap any key to play</span>')+'</div><span class="small">Drag or scroll horizontally on smaller screens.</span></div>'+
 '<div class="piano-current" id="pianoCurrent" role="status">'+escapeHTML(pianoStatus|| (pianoGuided>=0?'Next: '+pianoFullName(path[pianoGuided]):notFree?explanation:'Play any key to hear its pitch.'))+'</div>'+
 '<div class="piano-controls piano-lower"><div class="field"><label for="pianoLabel">Key labels</label><select id="pianoLabel" onchange="pianoSetLabel(this.value)">'+opts([['both','Note + degree'],['name','Note name'],['degree','Scale degree'],['none','Hide note labels']],pianoLabels)+'</select></div><div class="field"><label for="pianoRange">Keyboard span</label><select id="pianoRange" onchange="pianoSetRange(Number(this.value))">'+opts([[2,'2 octaves'],[3,'3 octaves'],[4,'4 octaves']],pianoOctaves)+'</select></div><div class="field"><label for="pianoTempo">Playback tempo</label><select id="pianoTempo" onchange="pianoBpm=Number(this.value)">'+opts([40,50,60,70,80,90,100,120].map(n=>[n,n+' BPM']),pianoBpm)+'</select></div></div>'+
 (notFree?'<div class="piano-actions">'+button(isScale?'Play scale':'Play chord',"pianoPlay('"+(isScale?'asc':'chord')+"')",'')+button(isScale?'Play round trip':'Play arpeggio',"pianoPlay('"+(isScale?'round':'asc')+"')",'secondary')+button('Stop','pianoStop()','ghost')+button(pianoGuided>=0?'Restart guided practice':'Guided practice','pianoGuide()','secondary')+'</div>':'')+'</section>'+
 (notFree?'<section class="card section piano-order-section"><h2>'+(isScale?'Play in this order':'Chord tones')+'</h2><p>'+explanation+' Select a tile to hear it.</p><div class="piano-order-grid">'+path.map((m,i)=>'<button class="piano-order-tile '+(pianoGuided===i?'target':'')+'" onclick="pianoPress('+m+')"><span>'+ (i+1)+'</span><strong>'+escapeHTML(pianoFullName(m))+'</strong><small>'+(m===path[0]?'Start':(isScale&&i===path.length-1?'Octave':'Degree '+escapeHTML(pianoIntervalLabel(m-pianoRoot))))+'</small></button>').join('')+'</div></section>':'')+
 (isScale&&theoryModes.some(m=>m.scale===pianoScale)?'<div class="actions section">'+button('Understand this scale','theoryFromScale(pianoPC(pianoRoot),pianoScale)','secondary')+'</div>':'')+'<section class="card section piano-keyboard-help"><h3>Play with your computer keyboard</h3><p>The white keys use A S D F G H J K and black keys use W E T Y U, starting from C'+pianoOctave(pianoRoot)+'. The shortcut letters are shown on the keys.</p><p class="small">Sound is synthesized locally in your browser. Use the mouse or touch on any visible key.</p></section>';
}
function pianoRevealRoot(){const now=$('#pianoScroll');if(!now)return;const k=now.querySelector('[data-piano-midi="'+pianoRoot+'"]');if(k&&now.scrollWidth>now.clientWidth)now.scrollLeft=Math.max(0,k.offsetLeft-now.clientWidth*.18);}
function pianoRender(keepScroll=true){
 if(page!=='piano')return;
 const old=$('#pianoScroll'),scroll=old&&keepScroll?old.scrollLeft:0;$('#view').innerHTML=pianoPage();
 const now=$('#pianoScroll');if(now){now.scrollLeft=scroll;if(!keepScroll)pianoRevealRoot();}
}
function pianoStop(clear=true){
 pianoTimers.forEach(clearTimeout);pianoTimers=[];
 for(const voice of pianoVoices){try{voice.stop()}catch{}}pianoVoices.clear();
 for(const t of pianoFlashTimers.values())clearTimeout(t);pianoFlashTimers.clear();
 if(typeof document!=='undefined')document.querySelectorAll('.piano-key.piano-sounding').forEach(k=>k.classList.remove('piano-sounding'));
 if(clear&&page==='piano'){pianoStatus='Playback stopped.';const status=$('#pianoCurrent');if(status)status.textContent=pianoStatus}
}
function pianoReset(){pianoStop(false);pianoGuided=-1;pianoGuideDone=false;pianoStatus='';}
function pianoSetMode(v){pianoReset();pianoMode=v;pianoInversion=0;pianoKeepRange();pianoRender(false)}
function pianoSetRoot(pc){pianoReset();pianoRoot=Math.floor(pianoRoot/12)*12+pc;pianoKeepRange();pianoRender(false)}
function pianoSetScale(v){pianoReset();pianoScale=v;pianoKeepRange();pianoRender(false)}
function pianoSetQuality(v){pianoReset();pianoQuality=v;pianoInversion=0;pianoKeepRange();pianoRender(false)}
function pianoSetInversion(v){pianoReset();pianoInversion=v;pianoKeepRange();pianoRender(false)}
function pianoSetOctave(v){pianoReset();pianoRoot=(v+1)*12+pianoPC(pianoRoot);pianoKeepRange();pianoRender(false)}
function pianoSetLabel(v){pianoLabels=v;pianoRender()}
function pianoSetRange(v){pianoOctaves=v;pianoStart=Math.floor(pianoRoot/12)*12-(v>2?12:0);pianoKeepRange();pianoRender(false)}
function pianoSetPick(v){pianoPickRoot=v;pianoGuided=-1;pianoGuideDone=false;pianoStatus='';pianoRender()}
function pianoShift(v){pianoReset();const next=pianoStart+v*12;if(next<24||next>108-pianoOctaves*12)return;pianoStart=next;pianoRoot=Math.max(pianoStart,Math.min(pianoStart+(pianoOctaves-1)*12+11,pianoRoot+v*12));pianoKeepRange();pianoRender(false)}
// Percussive additive synthesis with a decaying harmonic envelope.
function pianoSound(m,dur=.9,volume=.15){
 try{const a=audio(),t=a.currentTime,master=a.createGain(),f=440*2**((m-69)/12);master.gain.setValueAtTime(.0001,t);master.gain.exponentialRampToValueAtTime(volume,t+.012);master.gain.exponentialRampToValueAtTime(Math.max(.004,volume*.18),t+Math.min(.18,dur*.4));master.gain.exponentialRampToValueAtTime(.0001,t+dur);master.connect(a.destination);
 const playing=[];const voice={stop:()=>{const now=a.currentTime;try{master.gain.cancelScheduledValues(now);master.gain.setTargetAtTime(.0001,now,.018);playing.forEach(o=>{try{o.stop(now+.06)}catch{}})}catch{}}};pianoVoices.add(voice);
 [1,2,3,4,5,6].forEach((harm,i)=>{const o=a.createOscillator(),g=a.createGain();o.type='sine';o.frequency.value=f*harm*Math.sqrt(1+.00009*harm*harm);g.gain.setValueAtTime([1,.42,.22,.12,.07,.025][i],t);g.gain.exponentialRampToValueAtTime(.001,t+dur*(1-i*.10));o.connect(g);g.connect(master);o.start(t);o.stop(t+dur+.03);playing.push(o);o.onended=()=>{o.disconnect();g.disconnect();if(i===0){pianoVoices.delete(voice);try{master.disconnect()}catch{}}}});return true;
 }catch{toast('Audio is not available in this browser.');return false}
}
function pianoFlash(m,duration=300){const k=document.querySelector('[data-piano-midi="'+m+'"]');if(!k)return;k.classList.add('piano-sounding');clearTimeout(pianoFlashTimers.get(m));pianoFlashTimers.set(m,setTimeout(()=>{document.querySelector('[data-piano-midi="'+m+'"]')?.classList.remove('piano-sounding');pianoFlashTimers.delete(m);},duration))}
function pianoRead(m,msg=''){pianoStatus=msg||pianoFullName(m)+' · '+Math.round(440*2**((m-69)/12))+' Hz';const status=$('#pianoCurrent');if(status)status.textContent=pianoStatus;}
function pianoPress(m){
 if(page!=='piano')return;
 if(pianoGuided>=0){const path=pianoPath(),next=path[pianoGuided];pianoSound(m,.65);if(m===next){pianoGuided++;if(pianoGuided>=path.length){pianoGuided=-1;pianoGuideDone=true;pianoStatus='Pattern complete! Try another octave or tempo.';}else pianoStatus='Correct! Next: '+pianoFullName(path[pianoGuided])+' · '+(pianoGuided+1)+' of '+path.length;pianoRender();pianoFlash(m,450)}else{pianoRead(m,'Try again: '+pianoFullName(next)+' is the next key.');pianoFlash(m,300)}return;}
 if(pianoMode!=='free'&&(pianoPickRoot||pianoPC(m)===pianoPC(pianoRoot))&&pianoRoot!==m){
 const prev=pianoRoot;pianoRoot=m;const tooHigh=Math.max(...pianoPath())>108;pianoRoot=prev;
 if(tooHigh){pianoSound(m,.75);pianoFlash(m,400);pianoRead(m,'Choose a lower root to fit the complete pattern on the piano.');return;}
 pianoReset();pianoRoot=m;pianoKeepRange();pianoRender(false);
 }
 pianoSound(m,.85);pianoFlash(m,400);pianoRead(m);
}
function pianoGuide(){pianoStop(false);pianoGuideDone=false;pianoGuided=0;pianoStatus='Next: '+pianoFullName(pianoPath()[0])+' · 1 of '+pianoPath().length;pianoRender()}
function pianoPlay(kind){
 pianoStop(false);pianoGuided=-1;pianoGuideDone=false;pianoStatus='';pianoRender();
 const path=pianoPath();if(!path.length)return;
 if(kind==='chord'){for(const m of path){pianoSound(m,1.4,.12/path.length**.35);pianoFlash(m,1000)}pianoRead(path[0],pianoDef().name+' · '+path.map(pianoFullName).join(' – '));return}
 const seq=kind==='round'?[...path,...path.slice(0,-1).reverse()]:path,ms=60000/pianoBpm;
 seq.forEach((m,i)=>{const play=()=>{if(page!=='piano')return;pianoSound(m,Math.min(1.25,ms/1000*.93),.17);pianoFlash(m,Math.max(180,ms*.85));pianoRead(m,'Playing '+pianoFullName(m)+' · '+(i+1)+' of '+seq.length)};if(i===0)play();else pianoTimers.push(setTimeout(play,i*ms))});pianoTimers.push(setTimeout(()=>{if(page==='piano'){pianoStatus='Playback complete.';const status=$('#pianoCurrent');if(status)status.textContent=pianoStatus}},seq.length*ms));
}
document.addEventListener('keydown',e=>{if(page!=='piano'||e.repeat||e.ctrlKey||e.metaKey||e.altKey||/INPUT|SELECT|TEXTAREA/.test(e.target.tagName))return;const n=pianoKeyMap[e.key.toLowerCase()];if(n===undefined)return;e.preventDefault();pianoPress(Math.floor(pianoRoot/12)*12+n)});
