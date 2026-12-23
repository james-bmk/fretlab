'use strict';
// The songbook contains independent teaching arrangements and original exercises.
const songCatalogue=[
 {id:'dreamy',title:'Dreamy City',artist:'FretLab original exercise',key:'F',bpm:82,beats:4,level:'Intermediate',style:'Neo-soul',description:'Smooth major seventh voicings, inspired by the chord qualities in your example.',chart:'# Main loop\n| Bbmaj7 | Am7 | Gm7 | Fmaj7 |\n# Variation\n| Bbmaj7 | Am7 | Dm7 | Gm7 |\n| Bbmaj7 | C7 | Fmaj7 | Fmaj7 |'},
 {id:'house',title:'House of the Rising Sun',artist:'Traditional folk song',key:'Am',bpm:68,beats:6,level:'Beginner',style:'Folk rock',description:'A simplified 6/8 chord-only practice arrangement. Try slow arpeggios.',chart:'# Verse\n| Am | C | D | F |\n| Am | C | E | E |\n| Am | C | D | F |\n| Am | E | Am | E |'},
 {id:'grace',title:'Amazing Grace',artist:'Traditional hymn',key:'G',bpm:76,beats:3,level:'Beginner',style:'Folk',description:'A simplified three-beat accompaniment practice.',chart:'# Verse\n[G]Amazing grace, how sweet the sound\n[C]That saved a wretch like [G]me.\n[G]I once was lost, but now am [C]found;\n[G]Was blind, but [D]now I [G]see.'},
 {id:'twinkle',title:'Twinkle, Twinkle, Little Star',artist:'Traditional nursery song',key:'C',bpm:80,beats:4,level:'Beginner',style:'Traditional',description:'An easy C-major teaching accompaniment.',chart:'# Verse\n[C]Twinkle, twinkle, little [F]star\n[C]How I wonder [G7]what you [C]are.\n# Middle\n[C]Up above the [F]world so [C]high,\n[C]Like a diamond [G7]in the [C]sky.\n# Return\n[C]Twinkle, twinkle, little [F]star\n[C]How I wonder [G7]what you [C]are.'},
 {id:'auld',title:'Auld Lang Syne',artist:'Traditional Scottish song',key:'C',bpm:75,beats:4,level:'Beginner',style:'Folk',description:'Simplified chord practice for a familiar folk melody.',chart:'# Verse\n| C | G | C | F |\n| C | G | F | C |\n# Refrain\n| C | G | C | F |\n| C | G | F | C |'},
 {id:'greensleeves',title:'Greensleeves',artist:'Traditional English melody',key:'Am',bpm:74,beats:3,level:'Intermediate',style:'Folk',description:'A basic minor-key accompaniment for practice; not a particular recording.',chart:'# Theme A\n| Am | G | F | E7 |\n| Am | G | F | E7 |\n# Theme B\n| C | G | Am | E7 |\n| C | G | Am | Am |'},
 {id:'alt',title:'Late Night Drive',artist:'FretLab original exercise',key:'Em',bpm:94,beats:4,level:'Beginner',style:'Alternative rock',description:'An easy four-chord loop for clean-tone rhythm and bass root-to-fifth movement.',chart:'# Verse\n| Em | C | G | D |\n| Em | C | G | D |\n# Chorus\n| C | G | D | Em |\n| C | G | D | Em |'},
 {id:'clouds',title:'After the Rain',artist:'FretLab original exercise',key:'C',bpm:72,beats:4,level:'Intermediate',style:'Ambient',description:'Let extended chords ring and build simple bass motifs.',chart:'# Intro\n| Cmaj7 | Em7 | Am7 | Fmaj7 |\n# Main\n| Cmaj7 | G/B | Am7 | Fmaj7 |\n| Dm7 | G7 | Cmaj7 | Cmaj7 |'},
 {id:'city',title:'City Lights',artist:'FretLab original exercise',key:'C',bpm:104,beats:4,level:'Beginner',style:'Pop',description:'Practise common pop chord transitions and steady bass notes.',chart:'# Verse\n| C | G | Am | F |\n# Chorus\n| F | C | G | Am |\n| F | C | G | G |'},
 {id:'jazz',title:'Coffee Shop Changes',artist:'FretLab original exercise',key:'C',bpm:88,beats:4,level:'Intermediate',style:'Jazz',description:'Learn ii–V–I, seventh chords and arpeggios.',chart:'# A section\n| Dm7 | G7 | Cmaj7 | Cmaj7 |\n| Dm7 | G7 | Cmaj7 | A7 |\n# B section\n| Fmaj7 | Fm7 | Em7 | A7 |\n| Dm7 | G7 | Cmaj7 | Cmaj7 |'}
];
const songQualities={
 '':{name:'Major',ints:[0,4,7],labels:['1','3','5']},m:{name:'Minor',ints:[0,3,7],labels:['1','♭3','5']},
 '5':{name:'Power chord',ints:[0,7],labels:['1','5']},'6':{name:'Major sixth',ints:[0,4,7,9],labels:['1','3','5','6']},m6:{name:'Minor sixth',ints:[0,3,7,9],labels:['1','♭3','5','6']},
 '7':{name:'Dominant seventh',ints:[0,4,7,10],labels:['1','3','5','♭7']},maj7:{name:'Major seventh',ints:[0,4,7,11],labels:['1','3','5','7']},m7:{name:'Minor seventh',ints:[0,3,7,10],labels:['1','♭3','5','♭7']},mmaj7:{name:'Minor major seventh',ints:[0,3,7,11],labels:['1','♭3','5','7']},
 sus2:{name:'Suspended second',ints:[0,2,7],labels:['1','2','5']},sus4:{name:'Suspended fourth',ints:[0,5,7],labels:['1','4','5']},'7sus4':{name:'Dominant suspended fourth',ints:[0,5,7,10],labels:['1','4','5','♭7']},
 dim:{name:'Diminished',ints:[0,3,6],labels:['1','♭3','♭5']},dim7:{name:'Diminished seventh',ints:[0,3,6,9],labels:['1','♭3','♭5','𝄫7']},m7b5:{name:'Half-diminished seventh',ints:[0,3,6,10],labels:['1','♭3','♭5','♭7']},aug:{name:'Augmented',ints:[0,4,8],labels:['1','3','♯5']},
 add9:{name:'Added ninth',ints:[0,4,7,14],labels:['1','3','5','9']},madd9:{name:'Minor add ninth',ints:[0,3,7,14],labels:['1','♭3','5','9']},'9':{name:'Dominant ninth',ints:[0,4,7,10,14],labels:['1','3','5','♭7','9']},maj9:{name:'Major ninth',ints:[0,4,7,11,14],labels:['1','3','5','7','9']},m9:{name:'Minor ninth',ints:[0,3,7,10,14],labels:['1','♭3','5','♭7','9']}
};
const songNatural={C:0,D:2,E:4,F:5,G:7,A:9,B:11};
const songNames=['C','C♯','D','E♭','E','F','F♯','G','A♭','A','B♭','B'];
const songLetters=['C','D','E','F','G','A','B'];
const songPC=n=>(songNatural[n[0]]+(n.slice(1).replace(/♯/g,'#').replace(/♭/g,'b').split('').reduce((a,v)=>a+(v==='#'?1:v==='b'?-1:0),0))+24)%12;
function parseSongChord(value){
 if(typeof value!=='string'||value.length>80)return null;
 const raw=value.trim().replace(/♯/g,'#').replace(/♭/g,'b').replace(/Δ/g,'maj').replace(/°/g,'dim').replace(/ø7?/g,'m7b5').replace(/\s+/g,'');
 const m=raw.match(/^([A-G](?:#|b)?)([^/]*)(?:\/([A-G](?:#|b)?))?$/);
 if(!m)return null;
 let q=m[2];if(q==='M')q='';else if(q==='M7')q='maj7';else if(q==='M9')q='maj9';else q=q.toLowerCase();
 q=({'maj':'','major':'','min':'m','minor':'m','-':'m','min7':'m7','-7':'m7','+':'aug','sus':'sus4','m(maj7)':'mmaj7','m7(b5)':'m7b5','add2':'add9'}[q]??q);
 if(!flOwn(songQualities,q))return null;
 const quality=songQualities[q];
 const pc=songPC(m[1]),bass=m[3]?songPC(m[3]):pc;
 const pretty=s=>s.replace(/#/g,'♯').replace(/b/g,'♭');
 return {raw,rootName:pretty(m[1]),pc,q,bass,bassName:m[3]?pretty(m[3]):pretty(m[1]),label:pretty(m[1])+q.replace(/b/g,'♭')+(m[3]?'/'+pretty(m[3]):''),...quality,pcs:quality.ints.map(i=>(pc+i)%12)};
}
function songSpell(chord,pc){
 let i=chord.pcs.indexOf(pc);if(i<0)return pc===chord.bass?chord.bassName:songNames[pc];
 const degree=Number(chord.labels[i].replace(/[^0-9]/g,'')),letter=songLetters[(songLetters.indexOf(chord.rootName[0])+degree-1)%7];
 const d=(pc-songNatural[letter]+18)%12-6;
 return letter+(d>0?'♯'.repeat(d):'♭'.repeat(-d));
}
function transposeSongChord(raw,shift){
 const c=parseSongChord(raw);if(!c)return raw;if(!shift)return c.label;
 const n=pc=>songNames[(pc+shift+120)%12];
 return n(c.pc)+c.q.replace(/b/g,'♭')+(c.raw.includes('/')?'/'+n(c.bass):'');
}
function parseSongChart(chart){
 const sections=[];let current={name:'Song',lines:[]};let count=0,warnings=[];
 const pushSection=name=>{if(current.lines.length)sections.push(current);current={name:name.trim()||'Section',lines:[]}};
 const chordToken=raw=>{let c=parseSongChord(raw);if(!c){warnings.push(raw);return {type:'text',text:'['+raw+']'}}return {type:'chord',raw:c.raw,index:count++}};
 for(const line of String(chart||'').split(/\r?\n/)){
  const l=line.trim();if(!l)continue;
  if(l.startsWith('#')){pushSection(l.replace(/^#+\s*/,''));continue;}
  const section=l.match(/^\[([^\]]+)\]$/);if(section&&!resemblesChord(section[1])){pushSection(section[1]);continue;}
  const bracket=[...line.matchAll(/\[([^\]]+)\]/g)];
  if(bracket.length){
   let tokens=[],at=0;
   for(const match of bracket){if(match.index>at)tokens.push({type:'text',text:line.slice(at,match.index)});tokens.push(chordToken(match[1]));at=match.index+match[0].length}
   if(at<line.length)tokens.push({type:'text',text:line.slice(at)});
   current.lines.push({kind:'inline',tokens});continue;
  }
  const bars=l.split('|').map(x=>x.trim()).filter(Boolean);
  const all=bars.flatMap(x=>x.split(/\s+/)).filter(Boolean);
  if(all.length&&all.every(x=>parseSongChord(x))){
   const grouped=l.includes('|')?bars.map(b=>b.split(/\s+/)) : all.map(c=>[c]);
   current.lines.push({kind:'bars',bars:grouped.map(b=>b.map(raw=>({...chordToken(raw),factor:1/b.length})))});
  }else if(l.includes('|')){warnings.push('Check this chord line: '+l);current.lines.push({kind:'inline',tokens:[{type:'text',text:line}]})}
  else current.lines.push({kind:'inline',tokens:[{type:'text',text:line}]});
 }
 if(current.lines.length)sections.push(current);
 return {sections,count,warnings};
}
function songTokens(parsed){return parsed.sections.flatMap(s=>s.lines.flatMap(l=>l.kind==='bars'?l.bars.flat():l.tokens.filter(t=>t.type==='chord')))}
function sanitizeSongbook(raw){
 const ids=new Set(songCatalogue.map(s=>s.id)),songs=[];let rejected=0;
 if(!Array.isArray(raw))return {songs,rejected:1};
 for(const s of raw){
  if(!s||typeof s!=='object'||typeof s.id!=='string'||!s.id||s.id.length>128||ids.has(s.id)||typeof s.title!=='string'||!s.title.trim()||typeof s.chart!=='string'||!s.chart.trim()||s.chart.length>30000){rejected++;continue;}
  ids.add(s.id);
  songs.push({id:s.id,title:flString(s.title,100),artist:flString(s.artist,100),key:flString(s.key,12,'C')||'C',bpm:flNumber(s.bpm,30,240,80),beats:[2,3,4,5,6,7,8].includes(Number(s.beats))?Number(s.beats):4,chart:s.chart,sourceUrl:flString(s.sourceUrl,2048)||undefined,importKind:flString(s.importKind,32)||undefined,level:flString(s.level,30,'Custom'),style:flString(s.style,80,'My song'),description:flString(s.description,400,'Your own chord chart.')});
 }
 return {songs,rejected};
}
let userSongs=[],songbookRecoveryRaw=null;
try{
 const raw=localStorage.getItem('fretlab-songbook-v1');
 if(raw!==null){try{const result=sanitizeSongbook(JSON.parse(raw));userSongs=result.songs;if(result.rejected)songbookRecoveryRaw=raw;}catch{songbookRecoveryRaw=raw;}}
}catch{}
let songSelectedId=null,songQuery='',songFilter='all',songEditing=false,songEditId=null,songTranspose=0,songActive=0,songVoicing=0,songBpm=80,songBeat=4,songPlaying=false,songTimer=null,songLoop=false,songInspectorVisible=false;
function songAll(){return [...songCatalogue,...userSongs]}
function songCurrent(){return songAll().find(s=>s.id===songSelectedId)}
function songPersist(){
 try{
  // Preserve the original before replacing a damaged songbook.
  if(songbookRecoveryRaw!==null){localStorage.setItem('fretlab-songbook-recovery-'+Date.now(),songbookRecoveryRaw);songbookRecoveryRaw=null;}
  localStorage.setItem('fretlab-songbook-v1',JSON.stringify(userSongs));return true;
 }catch{toast('Song could not be saved on this device. Your previous saved data was kept.');return false;}
}
function downloadSongbook(){
 const raw=songbookRecoveryRaw??JSON.stringify(userSongs,null,2);
 const url=URL.createObjectURL(new Blob([raw],{type:'application/json'})),a=document.createElement('a');
 a.href=url;a.download='fretlab-songbook-backup.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
 toast('Songbook backup downloaded.');
}
function stopSong(){pianoStop(false);if(songTimer){clearTimeout(songTimer);songTimer=null}songPlaying=false;stopSequence();const b=$('#songPlayBtn');if(b)b.textContent='Start practice';}
function songHome(){stopSong();songSelectedId=null;songEditing=false;songQuery='';render();window.scrollTo(0,0)}
function openSong(id){stopSong();songPianoVoicingMemory.clear();songSelectedId=id;songEditing=false;songTranspose=0;songActive=0;songVoicing=0;songInspectorVisible=false;const song=songCurrent();if(!song)return;songBpm=song.bpm;songBeat=song.beats;render();window.scrollTo(0,0)}
function songFiltered(){const q=songQuery.toLowerCase().trim();return songAll().filter(s=>(songFilter==='all'||(songFilter==='mine'?userSongs.some(u=>u.id===s.id):s.level===songFilter))&&[s.title,s.artist,s.style,s.key].join(' ').toLowerCase().includes(q))}
function songCards(){let found=songFiltered();return found.length?found.map(s=>`<button class="song-card" data-song-id="${escapeHTML(s.id)}" onclick="openSong(this.dataset.songId)"><div class="song-card-art"><span>♫</span><div class="song-mini-bars"><i></i><i></i><i></i><i></i></div></div><div class="song-card-body"><span class="song-kind">${escapeHTML(s.style||'Custom')}</span><h3>${escapeHTML(s.title)}</h3><p>${escapeHTML(s.artist||'My songbook')}</p><div class="song-card-meta"><span>Key ${escapeHTML(s.key||'—')}</span><span>${s.bpm} BPM</span><span>${escapeHTML(s.level||'Custom')}</span></div></div></button>`).join(''):'<div class="song-empty"><h3>No matching songs</h3><p>Try a different title, or add your own chord sheet.</p><button class="btn" onclick="editSong()">Add a song</button></div>'}
function setSongQuery(v){songQuery=v;const g=$('#songResults');if(g)g.innerHTML=songCards();const c=$('#songCount');if(c)c.textContent=songFiltered().length+' '+(songFiltered().length===1?'song':'songs')}
function setSongFilter(v){songFilter=v;render()}
function songsPage(){
 if(songEditing)return songEditorPage();if(songSelectedId&&songCurrent())return songDetailPage();
 return `${heading('SONGBOOK','Play a song','Choose a song or add your own chord sheet. Tap chords for guitar, bass or piano guides.')}
 <section class="card song-library-header"><div><h2>Your songbook</h2><p>Start with simplified traditional tunes and original practice arrangements, or import a chart for your favourite song.</p></div><div class="actions"><button class="btn secondary" onclick="openSongUrlImport()">Import URL</button><button class="btn" onclick="editSong()">+ Add my song</button><button class="btn secondary" onclick="downloadSongbook()">Backup songs</button></div></section>
 ${songbookRecoveryRaw!==null?'<p class="small" role="status">Some saved songs could not be read. Download a backup before making changes.</p>':''}${discoveryPanel()}<div class="song-searchrow"><div class="field"><label for="songSearch">Search saved songs</label><input id="songSearch" type="search" value="${escapeHTML(songQuery)}" placeholder="e.g. Dreamy City, folk, jazz..." oninput="setSongQuery(this.value)"></div><div class="field song-filter"><label for="songFilter">Level / collection</label><select id="songFilter" onchange="setSongFilter(this.value)">${opts([['all','All songs'],['Beginner','Beginner'],['Intermediate','Intermediate'],['mine','My songs']],songFilter)}</select></div></div><p class="small" id="songCount" style="margin:12px 0">${songFiltered().length} ${songFiltered().length===1?'song':'songs'}</p><div class="song-grid" id="songResults">${songCards()}</div>
 <section class="card song-add-callout"><h2>Learn the songs you love</h2><p>Paste your own chord chart or a chord-only progression. Songs you add are stored in this browser; FretLab does not fetch licensed lyrics or recordings.</p><button class="btn secondary" onclick="editSong()">Create a chord sheet</button></section>`;
}
/* Normalize imported chord charts without rewriting lyrics. */
function formatChord(raw){
 let s=String(raw).trim().replace(/♯/g,'#').replace(/♭/g,'b').replace(/△/g,'Δ').replace(/−/g,'-').replace(/\s+/g,'');
 s=s.replace(/^([a-g])/i,x=>x.toUpperCase()).replace(/\/([a-g])/gi,(_,x)=>'/'+x.toUpperCase()).replace(/^([A-G][#b]?)major(?=\d)/i,'$1maj').replace(/^([A-G][#b]?)minor(?=\d)/i,'$1m');
 const c=parseSongChord(s);
 return c?c.label.replace(/♯/g,'#').replace(/♭/g,'b'):null;
}
function missingChordQuality(raw){
 const s=String(raw).trim();
 if(!s||!(/^(?:maj(?:or)?|min(?:or)?|m|M|dim|aug|sus|add|Δ|△|°|ø|[-+]|[5679]|11|13)/.test(s)))return null;
 const c=formatChord('C'+s);
 return c?parseSongChord(c).q:null;
}
function resemblesChord(raw){
 const s=String(raw).trim();
 return !!formatChord(s)||missingChordQuality(s)!==null||/^[A-Ga-g][#b♯♭]?(?:maj|min|m|M|dim|aug|sus|add|[0-9+°øΔ△-]|\/)[a-zA-Z0-9#b♯♭+°øΔ△()\/-]*$/.test(s);
}
function sheetSection(s){
 const match=s.match(/^(?:\[([^\]]+)\]|([^:]+):?)$/);
 if(!match)return null;
 const title=(match[1]||match[2]).trim().replace(/:$/,'');
 return /^(?:intro|verse|chorus|pre[- ]?chorus|bridge|outro|solo|interlude|instrumental|refrain|hook|break|điệp khúc|đoạn|dạo đầu|kết)(?:\s+.*)?$/i.test(title)?title:null;
}
function sheetChordRow(line){
 const tokens=[...line.matchAll(/[^\s|]+/g)];
 if(!tokens.length||!tokens.every(m=>resemblesChord(m[0])))return null;
 return tokens.map(m=>({raw:m[0],chord:formatChord(m[0]),index:m.index}));
}
function sheetOccurrences(text){
 const found=[];let offset=0;
 text.split('\n').forEach((line,index)=>{
  const row=line.trim();
  if(!row.startsWith('#')){
   const matches=[...line.matchAll(/\[([^\]]+)\]/g)];
   if(matches.length){
    for(const m of matches){
     if(row===m[0]&&!resemblesChord(m[1])&&!sheetSection(row))continue;
     if(sheetSection(m[0])&&!resemblesChord(m[1]))continue;
     found.push({raw:m[1],chord:formatChord(m[1]),line:index+1,start:offset+m.index,end:offset+m.index+m[0].length,bracket:true});
    }
   }else if(line.includes('|')||sheetChordRow(line)){
    for(const m of line.matchAll(/[^\s|]+/g))found.push({raw:m[0],chord:formatChord(m[0]),line:index+1,start:offset+m.index,end:offset+m.index+m[0].length,bracket:false});
   }
  }
  offset+=line.length+1;
 });
 return found;
}
function autoFormatSongSheet(raw){
 let source=String(raw||'').replace(/\r\n?/g,'\n'),lines=source.split('\n'),out=[],repairs=[];
 const norm=x=>formatChord(x)||x.trim();
 const hasLyrics=line=>line&&line.trim()&&!line.trim().startsWith('#')&&!sheetSection(line.trim())&&!sheetChordRow(line)&&!line.includes('|')&&!/\[[^\]]+\]/.test(line)&&!/^\s*\S+\s*(?:\.{3}|…)/.test(line);
 for(let i=0;i<lines.length;i++){
  let line=lines[i],trim=line.trim(),section=sheetSection(trim);
  if(!trim||trim.startsWith('#')){out.push(line);continue;}
  if(section){out.push('# '+section);continue;}
  line=line.replace(/\[([^\]]+)\]/g,(_,token)=>'['+norm(token)+']').replace(/\(([^()]+)\)/g,(all,token)=>formatChord(token)?'['+norm(token)+']':all);
  if(/\[[^\]]+\]/.test(line)){
   // A single chord pasted above lyrics is attached to that lyric line.
   if(/^\s*\[[^\]]+\]\s*$/.test(line)&&resemblesChord(line.trim().slice(1,-1))&&hasLyrics(lines[i+1]))line=line.trim()+' '+lines[++i];
   out.push(line);continue;
  }
  const row=sheetChordRow(line);
  if(row&&!line.includes('|')&&hasLyrics(lines[i+1])&&(row.length===1||/\s{2,}/.test(line.trim()))){
   const lyric=lines[++i];let joined='',at=0;
   for(const m of row){let pos=Math.min(lyric.length,Math.max(at,m.index));joined+=lyric.slice(at,pos)+'['+norm(m.raw)+']'+(row.length===1?' ':'');at=pos;}
   out.push(joined+lyric.slice(at));continue;
  }
  if(row){out.push(line.includes('|')?'| '+line.split('|').filter(x=>x.trim()).map(x=>x.trim().split(/\s+/).map(norm).join(' ')).join(' | ')+' |':'| '+row.map(m=>norm(m.raw)).join(' | ')+' |');continue;}
  const prefix=line.match(/^(\s*)(\S+?)(\s+)(.+)$/);
  if(prefix&&resemblesChord(prefix[2])&&((/^[A-G]/.test(prefix[2])&&!/^[A-G]$/.test(prefix[2]))||missingChordQuality(prefix[2])!==null||prefix[3].length>1||/^(?:\.{3}|…)/.test(prefix[4]))){out.push(prefix[1]+'['+norm(prefix[2])+']'+prefix[3]+prefix[4]);continue;}
  const immediate=line.match(/^(\s*)([^\s.]+?)(\.{3}|…)(.*)$/);
  if(immediate&&resemblesChord(immediate[2])){out.push(immediate[1]+'['+norm(immediate[2])+'] '+immediate[3]+immediate[4]);continue;}
  out.push(line);
 }
 let text=out.join('\n'),tokens=sheetOccurrences(text),changes=[],candidates=new Map();
 tokens.forEach((t,i)=>{if(t.chord){const q=parseSongChord(t.chord).q;if(!candidates.has(q))candidates.set(q,[]);candidates.get(q).push(i);}});
 // An omitted root is repaired only if the same quality has a uniquely
 // matching repeated progression (three neighboring chords, or both sides).
 for(let i=0;i<tokens.length;i++){
  const t=tokens[i],q=missingChordQuality(t.raw);
  if(t.chord||q===null)continue;
  const votes=new Map();
  // Bound the candidate scan for very large pasted sheets.
  const sameQuality=candidates.get(q)||[];
  if(sameQuality.length>500)continue; // Skip ambiguous repairs on oversized repeated patterns.
  for(const j of sameQuality){
   const candidate=tokens[j];
   let before=0,after=0;
   for(const direction of [-1,1]){
    for(let d=1;d<=3;d++){
     const a=tokens[i+direction*d],b=tokens[j+direction*d];
     if(!a?.chord||!b?.chord||a.chord!==b.chord)break;
     direction===1?after++:before++;
    }
   }
   const score=before+after;
   if(score>=3||(before>=1&&after>=1))votes.set(candidate.chord,Math.max(votes.get(candidate.chord)||0,score));
  }
  if(votes.size===1){
   const replacement=[...votes.keys()][0];
   changes.push({...t,replacement});repairs.push({from:t.raw,to:replacement,line:t.line});
  }
 }
 for(const c of changes.sort((a,b)=>b.start-a.start))text=text.slice(0,c.start)+(c.bracket?'['+c.replacement+']':c.replacement)+text.slice(c.end);
 return {text,repairs,changed:text!==source};
}
function inspectSongSheet(text){
 const tokens=sheetOccurrences(text);
 return {count:tokens.filter(t=>t.chord).length,issues:tokens.filter(t=>!t.chord).map(t=>({...t,reason:missingChordQuality(t.raw)!==null?'Missing root note':'Unrecognized chord symbol'}))};
}
let songFormatUndo=null,songFormatRepairs=[],songFormatIssues=[],songFormatTimer=null;
function resetSongFormat(){songFormatUndo=null;songFormatRepairs=[];songFormatIssues=[];clearTimeout(songFormatTimer);}
function scheduleSongFormat(){clearTimeout(songFormatTimer);songFormatTimer=setTimeout(()=>{if($('#songAutoPaste')?.checked)formatSongEditor();else previewSongFormat()},0)}
function previewSongFormat(){
 const box=$('#songChart'),status=$('#songFormatStatus'),undo=$('#songUndoFormat');if(!box||!status)return;if(box.value.length>30000){songFormatIssues=[{reason:'Chart too long'}];status.textContent='Chart exceeds 30,000 characters. Shorten it before formatting or saving.';return;}
 const report=inspectSongSheet(box.value);songFormatIssues=report.issues;
 if(undo)undo.disabled=songFormatUndo===null;
 const repairs=songFormatRepairs.map(r=>'<li>Line '+r.line+': <code>'+escapeHTML(r.from)+'</code> → <code>'+escapeHTML(r.to)+'</code> — inferred from a repeated progression. Please verify.</li>').join('');
 const issues=report.issues.slice(0,50).map((t,i)=>'<div class="song-format-issue"><div><strong>Line '+t.line+': <code>'+escapeHTML(t.raw)+'</code></strong><p>'+t.reason+'</p></div><input id="songRepair'+i+'" aria-label="Correct chord on line '+t.line+'" placeholder="e.g. Bbmaj7" maxlength="24"><button class="btn secondary smallbtn" type="button" onclick="fixSongFormatIssue('+i+')">Fix</button></div>').join('');
 status.innerHTML='<div class="song-format-summary '+(report.issues.length?'has-issues':'')+'"><strong>'+report.count+' chord'+(report.count===1?'':'s')+' recognized</strong><span>'+(report.issues.length?report.issues.length+' to review':report.count?'Ready to play':'Add a chord sheet')+'</span></div>'+(repairs?'<ul class="song-format-repairs">'+repairs+'</ul>':'')+issues+(report.issues.length>50?'<p>More issues below; fix these first.</p>':'');
}
function formatSongEditor(){
 const box=$('#songChart');if(!box)return;
 if(box.value.length>30000){previewSongFormat();return;}
 const result=autoFormatSongSheet(box.value);if(result.text.length>30000){songFormatIssues=[{reason:'Chart too long'}];const status=$('#songFormatStatus');if(status)status.textContent='Formatted chart exceeds 30,000 characters. Shorten it before saving.';return;}
 if(result.changed){songFormatUndo=box.value;box.value=result.text;songFormatRepairs=result.repairs;}
 previewSongFormat();
 return result;
}
function onSongChartInput(){songFormatRepairs=[];previewSongFormat();}
function undoSongFormat(){
 const box=$('#songChart');if(!box||songFormatUndo===null)return;box.value=songFormatUndo;songFormatUndo=null;songFormatRepairs=[];previewSongFormat();box.focus();
}
function fixSongFormatIssue(i){
 const box=$('#songChart'),input=$('#songRepair'+i),issue=songFormatIssues[i];if(!box||!input||!issue)return;
 const replacement=formatChord(input.value);
 if(!replacement){input.setCustomValidity('Enter a supported chord such as Bbmaj7, Am7 or G/B.');input.reportValidity();input.setCustomValidity('');return;}
 songFormatUndo=box.value;
 box.value=box.value.slice(0,issue.start)+(issue.bracket?'['+replacement+']':replacement)+box.value.slice(issue.end);
 songFormatRepairs=[];previewSongFormat();
}

// URL import is an on-demand, browser-local experiment, not a bulk data scraper.
let songImportNew=false,songImportRequest=0,songImportSource='',songImportKind='';
const songImportDemoUrl='https://hopamchuan.com/song/1305/happybirthday';
function safeSongURL(input){
 try{
  let v=String(input||'').trim();if(v.length>2048)return null;if(!/^[a-z]+:\/\//i.test(v))v='https://'+v;
  const u=new URL(v);if(!['https:','http:'].includes(u.protocol)||!['hopamchuan.com','www.hopamchuan.com'].includes(u.hostname)||u.port||u.username||u.password||!/^\/song\/\d+(?:\/[^/]+){0,2}\/?$/.test(u.pathname))return null;
  u.protocol='https:';u.search='';u.hash='';return u.href;
 }catch{return null}
}
function songTitleFromLink(url){
 try {const p=new URL(url).pathname.split('/').filter(Boolean)[2];return p?(p.toLowerCase()==='happybirthday'?'Happy Birthday':decodeURIComponent(p).replace(/[-_]+/g,' ').replace(/\b\w/g,x=>x.toUpperCase()).slice(0,100)):''}catch{return ''}
}
function songURLPanel(s){
 const url=safeSongURL(s.sourceUrl)||'';
 return '<div class="song-url-panel"><div class="song-url-head"><div><h2>Import from URL</h2><p>Try a Hợp Âm Chuẩn song link. Direct access depends on the source.</p></div><span class="tag">Beta</span></div><div class="field"><label for="songSourceInput">Song URL</label><div class="song-url-input-row"><input type="url" id="songSourceInput" value="'+escapeHTML(url)+'" placeholder="https://hopamchuan.com/song/…" spellcheck="false"><button class="btn smallbtn" type="button" id="songUrlImportBtn" onclick="importSongUrl()">Import URL</button></div></div><div class="song-url-actions"><button type="button" class="linkbtn" onclick="loadSongImportDemo()">Try demo link</button><a id="songOpenSource" '+(url?'href="'+escapeHTML(url)+'"':'hidden')+' target="_blank" rel="noopener noreferrer">Open original song</a></div><div id="songImportStatus" class="song-url-status" role="status">'+(url?'Saved source link.':'Paste a song URL or try the sample.')+'</div></div>';
}
function setSongImportStatus(message,kind=''){
 const box=$('#songImportStatus');if(box){box.textContent=message;box.className='song-url-status '+kind;}
}
function setSongImportLink(url,kind=''){
 songImportSource=url;songImportKind=kind;const a=$('#songOpenSource');if(a){a.href=url;a.hidden=false;}
}
function openSongUrlImport(){discoveryDraft=null;editSong(null,true);}
function loadSongImportDemo(){
 const chart=$('#songChart');if(!chart)return;
 if(chart.value.trim()&& !confirm('Replace the current chord sheet with the clearly labeled demo chart?'))return;
 songImportRequest++;const btn=$('#songUrlImportBtn');if(btn){btn.disabled=false;btn.textContent='Import URL';}
 $('#songSourceInput').value=songImportDemoUrl;setSongImportLink(songImportDemoUrl,'demo');
 $('#songTitle').value='Happy Birthday (demo)';$('#songArtist').value='Traditional · FretLab exercise';$('#songKey').value='C';$('#editBpm').value=80;$('#editBeats').value=3;
 chart.value='# Practice arrangement\n| C | G | G | C |\n| C | F | C G | C |';
 resetSongFormat();previewSongFormat();setSongImportStatus('Demo loaded: this is a preloaded, simplified practice arrangement linked to a public song page, not a live download. Adjust it or save to try all three instruments.','ok');
}
function extractPublicSongMetadata(html,url){
 const doc=new DOMParser().parseFromString(html,'text/html');
 const title=(doc.querySelector('h1')?.textContent||doc.querySelector('meta[property="og:title"]')?.content||doc.title||'').trim().replace(/^Hợp âm\s+/i,'').replace(/\s*[-–]\s*Hợp Âm Chuẩn.*$/i,'').slice(0,100);
 // Only read the chord symbols from a clearly marked chart, never copy lyrics.
 let region=doc.querySelector('#song-lyric,#song-lyrics,#song_lyric,.song-lyric,.song-lyrics,.chord-sheet,[itemprop="lyrics"]');
 const text=region?.textContent||'',chords=[...text.matchAll(/\[([^\]]+)\]/g)].map(m=>formatChord(m[1])).filter(Boolean);
 // Do not infer a bar-by-bar transcription from ambiguous formatting; this is a reference sequence.
 const chart=chords.length>=3&&chords.length<=256?'# Imported chord reference (verify timing)\n'+Array.from({length:Math.ceil(chords.length/4)},(_,i)=>'| '+chords.slice(i*4,i*4+4).join(' | ')+' |').join('\n'):'';
 return {title:title||songTitleFromLink(url),chart,count:chords.length};
}
async function importSongUrl(){
 const input=$('#songSourceInput'),btn=$('#songUrlImportBtn'),chart=$('#songChart');if(!input||!btn||!chart)return;
 const url=safeSongURL(input.value);
 if(!url){setSongImportStatus('Enter a valid Hợp Âm Chuẩn song link (hopamchuan.com/song/…).','warn');return;}
 const request=++songImportRequest,original=chart.value;input.value=url;setSongImportLink(url,'source');
 if(!$('#songTitle').value.trim())$('#songTitle').value=songTitleFromLink(url);
 btn.disabled=true;btn.textContent='Checking…';setSongImportStatus('Checking whether the source allows direct browser access…');
 const controller=new AbortController(),timeout=setTimeout(()=>controller.abort(),6500);
 try{
  const response=await fetch(url,{mode:'cors',credentials:'omit',referrerPolicy:'no-referrer',signal:controller.signal,headers:{Accept:'text/html'}});
  if(!response.ok||!safeSongURL(response.url)||!(response.headers.get('content-type')||'').includes('text/html'))throw new Error('Source unavailable');
  const html=await flReadResponse(response,2000000);
  if(request!==songImportRequest||!songEditing||!$('#songSourceInput'))return;
  const result=extractPublicSongMetadata(html,url);
  if(result.title)$('#songTitle').value=result.title;
  if(result.chart&&chart.value===original&&(!original.trim()||confirm('Replace the current chart with the extracted chord-only reference?'))){
   chart.value=result.chart;setSongImportLink(url,'reference');resetSongFormat();previewSongFormat();
   setSongImportStatus('Imported '+result.count+' chord symbols. Verify the progression, key and timing before saving; lyrics were not copied.','ok');
  }else setSongImportStatus('Source opened. Paste or enter your permitted chord chart below and check the title, key and tempo before saving.','warn');
 }catch{
  if(request===songImportRequest&&songEditing)setSongImportStatus('Direct import is unavailable (the source may restrict cross-origin access or the connection failed). The source link and draft title are ready. Open the original and paste your permitted chord sheet below, or use Try demo link.','warn');
 }finally{clearTimeout(timeout);if(request===songImportRequest&&$('#songUrlImportBtn')){$('#songUrlImportBtn').disabled=false;$('#songUrlImportBtn').textContent='Import URL';}}
}

function editSong(id=null,importUrl=false){cancelLocalSpotify(false);stopSong();resetSongFormat();songImportRequest++;songImportNew=importUrl;const existing=userSongs.find(x=>x.id===id);if(id||!importUrl)discoveryDraft=null;songImportSource=safeAnySongSource(existing?.sourceUrl)||'';songImportKind=existing?.importKind||'';songEditId=id;songEditing=true;render();previewSongFormat();window.scrollTo(0,0)}
function cancelSongEdit(){cancelLocalSpotify(false);discoveryDraft=null;songImportRequest++;resetSongFormat();songEditing=false;songEditId=null;render();window.scrollTo(0,0)}
function songEditorPage(){
 const s=userSongs.find(x=>x.id===songEditId)||{title:'',artist:'',key:'C',bpm:80,beats:4,chart:songImportNew?'':'# Verse\n| C | G | Am | F |\n\n# Chorus\n| F | G | C | C |'};
 return `<div class="song-back"><button class="btn ghost smallbtn" onclick="cancelSongEdit()">Back</button></div>${heading('YOUR CHORD SHEET',songEditId?'Edit song':'Add a song','Paste chords you already have, or write your own arrangement.')}
 <form class="card song-editor" onsubmit="saveSongForm(event)">${discoveryImportPanel(s)}<div class="song-form-grid"><div class="field"><label for="songTitle">Song title</label><input id="songTitle" required maxlength="100" value="${escapeHTML(s.title)}" placeholder="Song name"></div><div class="field"><label for="songArtist">Artist (optional)</label><input id="songArtist" maxlength="100" value="${escapeHTML(s.artist)}" placeholder="Artist"></div><div class="field"><label for="songKey">Key</label><input id="songKey" maxlength="12" value="${escapeHTML(s.key)}"></div><div class="field"><label for="editBpm">Tempo (BPM)</label><input id="editBpm" type="number" min="30" max="240" required value="${s.bpm}"></div><div class="field"><label for="editBeats">Beats per bar</label><select id="editBeats">${opts([2,3,4,5,6,7,8],s.beats)}</select></div></div>
 <div class="field" style="margin-top:20px"><div class="song-format-toolbar"><label for="songChart">Chord sheet</label><div class="song-format-buttons"><button class="btn smallbtn" type="button" onclick="formatSongEditor()">✦ Auto Format</button><button class="btn ghost smallbtn" id="songUndoFormat" type="button" onclick="undoSongFormat()" disabled>Undo format</button></div></div><label class="song-auto-paste"><input id="songAutoPaste" type="checkbox" checked> Auto-format on paste</label><textarea id="songChart" rows="13" maxlength="30000" spellcheck="false" onpaste="scheduleSongFormat()" oninput="onSongChartInput()" required>${escapeHTML(s.chart)}</textarea><div id="songFormatStatus" class="song-format-status" aria-live="polite"></div></div>
 <div class="song-format-help"><strong>Supported formats</strong><div><code># Verse</code><span>Start a section.</span></div><div><code>| Bbmaj7 | Am7 | Gm7 | Fmaj7 |</code><span>Separate chords into bars.</span></div><div><code>[C]Your own words [G]next phrase</code><span>Place a chord above text. Only paste text you are permitted to use.</span></div><div><code>Am7 D7 Gmaj7</code><span>Or just type a line of chords.</span></div></div>
 <p id="songFormError" class="song-form-error" role="alert"></p><div class="actions"><button class="btn" type="submit">Save song</button><button class="btn ghost" type="button" onclick="cancelSongEdit()">Cancel</button></div></form>`;
}
function saveSongForm(e){e.preventDefault();const formatted=formatSongEditor();if(formatted?.repairs.length){$('#songFormError').textContent='Please verify the inferred chord(s) above, then save again.';return}if(songFormatIssues.length){$('#songFormError').textContent='Review the flagged chords above before saving.';return}if($('#harmonySourceInput')){const value=$('#harmonySourceInput').value.trim();if(value&&!safeHarmonySongLink(value)){$('#songFormError').textContent='Check your Harmony DB song URL or leave it empty.';return}saveHarmonySource(value)}const title=$('#songTitle').value.trim(),chart=$('#songChart').value.trim(),parsed=parseSongChart(chart);if(!title||!parsed.count){$('#songFormError').textContent='Add a title and at least one supported chord, such as | C | G | Am | F |.';return}if(parsed.warnings.length){$('#songFormError').textContent='Please check these unsupported chords or lines: '+parsed.warnings.slice(0,4).join(', ')+'. Use common chord symbols such as Bbmaj7, Am7 or G/B.';return}const id=songEditId||'my-'+(globalThis.crypto?.randomUUID?.()||Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,10)),v={id,title,artist:$('#songArtist').value.trim(),key:$('#songKey').value.trim()||'C',bpm:Math.max(30,Math.min(240,Number($('#editBpm').value)||80)),beats:flNumber($('#editBeats').value,2,8,4,true),chart,sourceUrl:songImportSource||undefined,importKind:songImportKind||undefined,level:'Custom',style:'My song',description:songImportKind==='musicxml'?'Imported MusicXML chord chart; within-bar durations are approximated.':songImportKind==='file'?'Imported user-provided chord file.':songImportKind==='chorddata'?'Chordonomicon — chord order only, verify timings, key and tempo.':songImportKind==='harmony'?'User-provided chord chart linked to Harmony DB.':songImportKind==='demo'?'FretLab sample practice arrangement, not a live download.':songImportKind==='reference'?'Chord-only reference; verify the timing and arrangement.':'Your own chord chart.'};const previous=userSongs.slice(),i=userSongs.findIndex(x=>x.id===id);if(i>=0)userSongs[i]=v;else userSongs.push(v);if(!songPersist()){userSongs=previous;return;}discoveryDraft=null;openSong(id);toast('Song saved') }
function deleteSong(){if(!userSongs.some(s=>s.id===songSelectedId)||!uiConfirm('Remove this song from your local songbook?'))return;const previous=userSongs;userSongs=userSongs.filter(s=>s.id!==songSelectedId);if(!songPersist()){userSongs=previous;return;}songHome()}
// Guitar voicings: validate every sounded pitch and include every chord tone.
const songOpenVoicings={Cmaj7:[-1,3,2,0,0,0],Am7:[-1,0,2,0,1,0],Em7:[0,2,2,0,3,0],Dm7:[-1,-1,0,2,1,1],Fmaj7:[-1,-1,3,2,1,0],Gmaj7:[3,2,0,0,0,2],Amaj7:[-1,0,2,1,2,0],Dmaj7:[-1,-1,0,2,2,2],Bm7:[-1,2,4,2,3,2],'G/B':[-1,2,0,0,0,3],'Cadd9':[-1,3,2,0,3,3]};
const songEShapes={'':[0,2,2,1,0,0],m:[0,2,2,0,0,0],'5':[0,2,2,-1,-1,-1],'7':[0,2,0,1,0,0],maj7:[0,-1,1,1,0,-1],m7:[0,-1,0,0,0,-1],mmaj7:[0,-1,1,0,0,-1],sus4:[0,2,2,2,0,0],sus2:[0,2,2,-1,0,2],m7b5:[0,-1,0,0,-1,2],dim7:[0,-1,-1,0,2,3],'6':[0,-1,2,1,2,-1],m6:[0,-1,2,0,2,-1]};
const songAShapes={'':[-1,0,2,2,2,0],m:[-1,0,2,2,1,0],'5':[-1,0,2,2,-1,-1],'7':[-1,0,2,0,2,0],maj7:[-1,0,2,1,2,0],m7:[-1,0,2,0,1,0],mmaj7:[-1,0,2,1,1,0],sus2:[-1,0,2,2,0,0],sus4:[-1,0,2,2,3,0],m7b5:[-1,0,1,0,1,-1],dim7:[-1,0,1,2,1,-1],aug:[-1,0,3,2,2,-1],'6':[-1,0,2,2,2,2],m6:[-1,0,2,2,1,2],add9:[-1,0,2,4,2,0]};
const songGuitarCache=new Map(),songBassCache=new Map();
function validSongVoicing(c,positions){
 let played=positions.map((f,s)=>f>=0?tuning.guitar[s]+f:null).filter(m=>m!==null);
 if(played.length<Math.max(2,c.pcs.length)||Math.min(...positions)<-1||Math.max(...positions)>20)return false;
 const pcs=played.map(m=>m%12),tones=c.pcs;
 // The true lowest pitch matters, including inversions.
 if(Math.min(...played)%12!==c.bass||!tones.every(p=>pcs.includes(p))||!pcs.every(p=>tones.includes(p)||p===c.bass))return false;
 const f=positions.filter(x=>x>0);return !f.length||Math.max(...f)-Math.min(...f)<=4;
}
function songGuitarVoicings(c){
 const cacheKey=c.pc+'|'+c.q+'|'+c.bass;if(songGuitarCache.has(cacheKey))return songGuitarCache.get(cacheKey);
 const list=[],seen=new Set();
 function add(pos,priority=4){if(!validSongVoicing(c,pos))return;let key=pos.join(',');if(seen.has(key))return;seen.add(key);
  let active=pos.filter(f=>f>=0),fretted=pos.filter(f=>f>0),min=fretted.length?Math.min(...fretted):0,max=fretted.length?Math.max(...fretted):0,hasOpen=pos.includes(0);
  const first=pos.findIndex(f=>f>=0),last=pos.findLastIndex(f=>f>=0),gaps=pos.slice(first,last+1).filter(f=>f<0).length;
  const score=priority*10+(max-min)*1.3+min*.16+gaps*1.7+(6-active.length)*.45+(hasOpen&&max>5?6:0);
  list.push({positions:pos,min,max,score,hasOpen});
 }
 for(const [label,pos] of Object.entries({...chords,...songOpenVoicings})){let p=parseSongChord(label);if(p&&p.pc===c.pc&&p.q===c.q&&p.bass===c.bass)add(pos,0)}
 if(c.pc===c.bass){for(const [str,templates] of [[0,songEShapes],[1,songAShapes]]){
  let shape=templates[c.q];if(!shape)continue;
  for(let f=(c.pc-tuning.guitar[str]+120)%12;f<=16;f+=12)add(shape.map(x=>x<0?-1:x+f),1);
 }}
 // Search compact playable shapes for slash chords, extended chords and additional positions.
 const allowed=new Set([...c.pcs,c.bass]);
 for(let low=0;low<=16;low++){
  const hi=Math.min(20,low+4),options=tuning.guitar.map(m=>[-1,...Array.from({length:hi-low+1},(_,i)=>low+i).filter(f=>allowed.has((m+f)%12))]);
  function visit(i,pos,firstMidi){
   if(i===6){add(pos,3);return;}
   for(let f of options[i]){
    if(f>=0&&firstMidi===null&&(tuning.guitar[i]+f)%12!==c.bass)continue;
    visit(i+1,[...pos,f],f>=0&&firstMidi===null?tuning.guitar[i]+f:firstMidi);
   }
  }
  visit(0,[],null);
 }
 list.sort((a,b)=>a.score-b.score);const chosen=[],positions=new Set();
 for(const shape of list){
  let position=shape.hasOpen&&shape.max<=4?'open':Math.round(shape.min/2);
  if(!positions.has(position)||chosen.length===0){positions.add(position);chosen.push(shape);if(chosen.length===4)break}
 }
 if(chosen.length<2)for(let shape of list){if(!chosen.includes(shape)){chosen.push(shape);if(chosen.length===3)break}}
 songGuitarCache.set(cacheKey,chosen);return chosen;
}
function songBassVoicings(c){
 const cacheKey=c.pc+'|'+c.q+'|'+c.bass;if(songBassCache.has(cacheKey))return songBassCache.get(cacheKey);
 let t=tuning.bass,offsets=[...new Set([0,...c.pcs.map(p=>(p-c.bass+12)%12),12])].sort((a,b)=>a-b),out=[];
 for(let s=0;s<2;s++)for(let f=(c.bass-t[s]+120)%12;f<=16;f+=12){
  let start=t[s]+f,best=null;
  function search(i,lastS,seq){if(i>=offsets.length){const fs=seq.map(x=>x.f),span=Math.max(...fs)-Math.min(...fs),cost=span*3+fs.reduce((n,fr)=>n+Math.abs(fr-f)*.2,0);if(!best||cost<best.cost)best={seq,cost,min:Math.min(...fs),max:Math.max(...fs)};return;}
   for(let str=lastS;str<t.length;str++){const fr=start+offsets[i]-t[str];if(fr>=0&&fr<=20)search(i+1,str,[...seq,{s:str,f:fr}])}
  }
  search(1,s,[{s,f}]);if(best)out.push(best);
 }
 out.sort((a,b)=>a.seq[0].f-b.seq[0].f||a.cost-b.cost);songBassCache.set(cacheKey,out.slice(0,4));return out.slice(0,4)
}
// Songbook can use any of the three instruments independently of the course.
let songInstrument=null;const songPianoVoicingMemory=new Map();
function songInstrumentMode(){return songInstrument||inst}
function setSongInstrument(value){
 if(!['guitar','bass','piano'].includes(value)||value===songInstrumentMode())return;
 stopSong();songInstrument=value;songVoicing=value==='piano'?(songPianoVoicingMemory.get(songCurrentChord()?.label)||0):0;
 const y=window.scrollY;render();window.scrollTo(0,y);
}
function songInstrumentPicker(){
 const mode=songInstrumentMode();
 return '<div class="song-instrument-picker"><div><strong>Play on</strong><p>Choose a guide and sound for this song.</p></div><div class="segmented song-instrument-segment" aria-label="Song instrument">'+[['guitar','Guitar'],['bass','Bass'],['piano','Piano']].map(([v,label])=>'<button type="button" class="'+(mode===v?'selected':'')+'" aria-pressed="'+(mode===v)+'" onclick="setSongInstrument(\''+v+'\')">'+label+'</button>').join('')+'</div></div>';
}
// Keep all chord tones, including extensions. Slash chords retain their stated bass.
function songPianoVoicings(c){
 const root=(c.pc>=7?48:60)+c.pc,original=c.ints.map(i=>root+i),out=[];
 const labelFor=i=>['Root position','1st inversion','2nd inversion','3rd inversion','4th inversion'][i]||'Inversion '+i;
 const rotate=i=>{const p=[...original];for(let j=0;j<i;j++){let n=p.shift()+12;while(n<=p[p.length-1])n+=12;p.push(n);}return p;};
 if(c.raw.includes('/')){
  const i=c.pcs.indexOf(c.bass);
  const p=i>=0?rotate(i):[root-((c.pc-c.bass+12)%12),...original];
  out.push({notes:p,label:'Slash bass · '+c.bassName});
 }else for(let i=0;i<original.length;i++)out.push({notes:rotate(i),label:labelFor(i)});
 return out;
}
function songPianoFullName(c,m){
 const n=songSpell(c,m%12),natural=songNatural[n[0]];
 const acc=[...n.slice(1)].reduce((a,ch)=>a+(ch==='♯'?1:ch==='♭'?-1:0),0);
 return n+(Math.floor((m-natural-acc)/12)-1);
}
function songPianoShape(c){
 const shapes=songPianoVoicings(c);songVoicing=Math.min(songVoicing,shapes.length-1);return {shapes,shape:shapes[songVoicing]};
}
function songPianoDiagram(c,shape){
 const pitches=shape.notes,min=pitches[0],max=pitches[pitches.length-1];
 // A focused range starts and ends on white keys; extra neighbors show the real keyboard geometry.
 let start=min-2,end=max+2;
 while(pianoBlack.has(start%12))start--;
 while(pianoBlack.has(end%12))end++;
 while(end-start<12){if(!pianoBlack.has((end+1)%12))end++;else end+=2;}
 const mids=Array.from({length:end-start+1},(_,i)=>start+i),whites=mids.filter(m=>!pianoBlack.has(m%12)),count=whites.length;
 const key=(m,black,style)=>{
  const on=pitches.includes(m),pc=m%12,isRoot=on&&pc===c.pc,low=on&&m===min,spelling=songPianoFullName(c,m),name=on?songSpell(c,pc):songNames[pc];
  const bassRole=low&&c.bass!==c.pc?'Bass':isRoot?'Root':on&&low?'Low':'';
  return '<button type="button" class="piano-key '+(black?'piano-black':'piano-white')+(on?' piano-shape-key':'')+(isRoot?' piano-root-key':'')+(low&&!isRoot&&c.bass!==c.pc?' song-piano-bass-key':'')+'" data-song-piano-midi="'+m+'" style="'+style+'" aria-label="'+escapeHTML(spelling+(on?', chord tone':'')+(bassRole?', '+bassRole:''))+'" onclick="songPianoNote('+m+')"><span class="song-piano-key-label">'+(on?'<strong>'+escapeHTML(name)+'</strong>':'')+(bassRole?'<small>'+bassRole+'</small>':'')+(pc===0?'<span class="song-piano-middle">C'+(Math.floor(m/12)-1)+'</span>':'')+'</span></button>';
 };
 let w=0,whiteHtml=[],blackHtml=[];
 for(const m of mids){if(pianoBlack.has(m%12))blackHtml.push(key(m,true,'left:'+((w-.31)*100/count)+'%;width:'+(100/count*.62)+'%'));else{whiteHtml.push(key(m,false,'width:'+(100/count)+'%'));w++;}}
 return '<div class="song-piano-scroll" tabindex="0" aria-label="Piano chord keyboard"><div class="piano-keyboard song-piano-keyboard" style="--white-count:'+count+'"><div class="piano-white-row">'+whiteHtml.join('')+'</div>'+blackHtml.join('')+'</div></div>';
}
function songPianoInspector(c,notesHtml,noteHelp){
 const {shapes,shape}=songPianoShape(c),pitches=shape.notes;
 return '<div class="song-inspect-head"><div><span class="small">SELECTED CHORD</span><h2>'+escapeHTML(c.label)+'</h2><p>'+escapeHTML(c.name)+'</p></div><div class="song-instrument-label">Piano</div></div>'+
 '<div class="song-tones">'+notesHtml+'</div>'+noteHelp+
 '<div class="field song-voicing-field"><label for="songVoicing">Piano voicing</label><select id="songVoicing" onchange="setSongVoicing(this.value)">'+opts(shapes.map((sh,i)=>[i,sh.label+' · '+songPianoFullName(c,sh.notes[0])+' lowest']),songVoicing)+'</select></div>'+
 '<div class="song-piano-instruction"><strong>Play these '+pitches.length+' keys together</strong><span>C4 = middle C · Tap any key to listen</span></div>'+
 songPianoDiagram(c,shape)+
 '<div class="song-diagram-legend"><span><i></i> Root</span><span><i></i> Chord tones</span>'+(c.bass!==c.pc?'<span><i class="song-piano-bass-legend"></i> Slash bass</span>':'')+'</div>'+
 '<div class="song-piano-pitches">'+pitches.map((m,i)=>'<button onclick="songPianoNote('+m+')" class="'+(m%12===c.pc?'song-piano-root-chip':'')+'"><strong>'+escapeHTML(songPianoFullName(c,m))+'</strong><small>'+(i===0?'Lowest':m%12===c.pc?'Root':escapeHTML(c.labels[c.pcs.indexOf(m%12)]||'Bass'))+'</small></button>').join('')+'</div>'+
 '<p class="small">'+(c.bass!==c.pc?'Play the indicated bass note with your left hand if needed. ':'Choose a comfortable inversion and keep the chord tones together. ')+'Use the arpeggio button to hear the notes one by one.</p>'+
 '<div class="song-inspect-actions"><button class="btn" onclick="playSongGuide(false)">Hear chord</button><button class="btn secondary" onclick="playSongGuide(true)">Play arpeggio</button></div>'+
 '<button class="btn ghost song-mobile-back" onclick="document.getElementById(\'song-chart-panel\').scrollIntoView({behavior:\'smooth\',block:\'start\'})">Back to chord sheet</button>';
}
function songPianoFlash(m,ms=400){
 const k=document.querySelector('[data-song-piano-midi="'+m+'"]');if(!k)return;k.classList.add('piano-sounding');
 seqTimers.push(setTimeout(()=>k.classList.remove('piano-sounding'),ms));
}
function songPianoNote(m){pianoSound(m,.85,.17);songPianoFlash(m);}
function songPianoPlay(c,arpeggio){
 const {shape}=songPianoShape(c),pitches=shape.notes,spacing=arpeggio?300:0;
 pitches.forEach((m,i)=>{
  const play=()=>{pianoSound(m,arpeggio?.8:1.35,arpeggio?.14:.12/Math.sqrt(pitches.length));songPianoFlash(m,arpeggio?300:900)};
  if(i===0||!arpeggio)play();else seqTimers.push(setTimeout(play,i*spacing));
 });
}

function songCurrentChord(){const s=songCurrent();if(!s)return null;const tokens=songTokens(parseSongChart(s.chart));const active=tokens[Math.min(songActive,tokens.length-1)];return active?parseSongChord(transposeSongChord(active.raw,songTranspose)):null}
function songShape(c){let shapes=songInstrumentMode()==='guitar'?songGuitarVoicings(c):songBassVoicings(c);songVoicing=Math.min(songVoicing,Math.max(0,shapes.length-1));return {shapes,shape:shapes[songVoicing]}}
function songDiagram(c,shape){
 const instrument=songInstrumentMode(),t=tuning[instrument],n=t.length,pts=instrument==='guitar'?shape.positions.map((f,s)=>({s,f})).filter(p=>p.f>=0):shape.seq;
 let min=shape.min,max=shape.max;
 if(instrument==='guitar'&&shape.hasOpen&&max<=5)min=0;
 // Show the open-string column separately if a high voicing contains an open string.
 let cols=Array.from({length:max-min+1},(_,i)=>min+i);
 if(pts.some(p=>p.f===0)&&min>0)cols.unshift(0);
 if(cols.length===1)cols.push(cols[0]+1);
 let h=`<div class="song-fret-scroll"><div class="song-fret" style="--song-cols:${cols.length}"><div class="song-fret-head">Fret</div>${cols.map(f=>`<div class="song-fret-head">${f}${f===0?'<small>open</small>':''}</div>`).join('')}`;
 for(let s=n-1;s>=0;s--){
  const muted=instrument==='guitar'&&shape.positions[s]<0;
  h+=`<div class="song-string-name ${muted?'muted-string':''}">${names[instrument][s]}<small>${muted?'×':s===0?'low':''}</small></div>`;
  for(let f of cols){let p=pts.find(x=>x.s===s&&x.f===f),m=t[s]+f,pc=m%12,i=c.pcs.indexOf(pc);let label=songSpell(c,pc),degree=i<0?'Bass':c.labels[i],isRoot=pc===c.pc,isBass=pc===c.bass;
   h+=`<button class="song-fret-cell ${f===0?'song-open':''} ${p?'song-occupied':''} ${p&&(isRoot||isBass)?'song-root':''} ${muted?'song-muted':''}" ${p?'':'tabindex="-1"'} aria-label="${names[instrument][s]} string fret ${f}, ${escapeHTML(label)}${p?', chord tone':''}" onclick="songNote(${s},${f},this)">${p?`<span class="song-dot"><strong>${escapeHTML(label)}</strong><small>${instrument==='bass'?pts.indexOf(p)+1:degree}</small></span>`:''}</button>`;
  }
 }return h+'</div></div>';
}
function songNote(s,f,el){const instrument=songInstrumentMode();playNote(tuning[instrument][s]+f,.75,instrument,.2);el.classList.add('song-note-played');setTimeout(()=>el.classList.remove('song-note-played'),400)}
function songInspector(){
 const c=songCurrentChord();if(!c)return '<p>No chord selected.</p>';const instrument=songInstrumentMode();
 const notesHtml=c.pcs.map((p,i)=>`<div class="song-tone ${p===c.pc?'root-tone':''}"><strong>${escapeHTML(songSpell(c,p))}</strong><small>${escapeHTML(c.labels[i])}</small></div>`).join('');
 const noteHelp=c.bass!==c.pc?`<p class="song-bass-hint">Slash chord: use ${escapeHTML(c.bassName)} as the lowest note. The chord root is ${escapeHTML(c.rootName)}.</p>`:'';
 if(instrument==='piano')return songPianoInspector(c,notesHtml,noteHelp);
 const {shapes,shape}=songShape(c);
 if(!shape)return `<div class="song-inspect-head"><span class="small">SELECTED CHORD</span><h2>${escapeHTML(c.label)}</h2><p>${c.name}</p></div><div class="song-tones">${notesHtml}</div>${noteHelp}<p class="notice">No compact fingering found for this voicing. Use the displayed chord tones and try a different position.</p>`;
 const positionText=shapes.map((sh,i)=>[i,instrument==='guitar'?(sh.hasOpen&&sh.max<=4?'Open-position shape':'Frets '+sh.min+'–'+sh.max):names.bass[sh.seq[0].s]+' string · fret '+sh.seq[0].f]);
 return `<div class="song-inspect-head"><div><span class="small">SELECTED CHORD</span><h2>${escapeHTML(c.label)}</h2><p>${escapeHTML(c.name)}</p></div><div class="song-instrument-label">${instrument==='guitar'?'Guitar':'Bass'}</div></div>
 <div class="song-tones">${notesHtml}</div>${noteHelp}
 <div class="field song-voicing-field"><label for="songVoicing">${instrument==='guitar'?'Fretboard fingering':'Arpeggio starting position'}</label><select id="songVoicing" onchange="setSongVoicing(this.value)">${opts(positionText,songVoicing)}</select></div>
 ${songDiagram(c,shape)}
 <div class="song-diagram-legend"><span><i></i> Root / bass</span><span><i></i> Chord tone</span></div>
 ${instrument==='guitar'?`<div class="song-fingering-line"><span>Low E to high E</span><strong>${shape.positions.map(f=>f<0?'×':f).join(' · ')}</strong></div><p class="small">× = mute. 0 = open string. Press only the highlighted frets. Try each position and choose a comfortable fingering.</p>`:
 `<div class="song-bass-path">${shape.seq.map((p,i)=>`<button onclick="songNote(${p.s},${p.f},this)"><span>${i+1}</span><b>${escapeHTML(songSpell(c,(tuning.bass[p.s]+p.f)%12))}</b><small>${names.bass[p.s]} · ${p.f}</small></button>`).join('')}</div><p class="small">Start with ${escapeHTML(c.bassName)} on the downbeat. Follow the numbered chord tones to practise an arpeggio.</p>`}
 <div class="song-inspect-actions"><button class="btn" onclick="playSongGuide(false)">${instrument==='guitar'?'Hear chord':'Hear bass note'}</button><button class="btn secondary" onclick="playSongGuide(true)">${instrument==='guitar'?'Arpeggiate':'Play arpeggio'}</button></div>
 <button class="btn ghost song-mobile-back" onclick="document.getElementById('song-chart-panel').scrollIntoView({behavior:'smooth',block:'start'})">Back to chord sheet</button>`;
}
function setSongVoicing(i){stopSong();songVoicing=Number(i);if(songInstrumentMode()==='piano'){const c=songCurrentChord();if(c)songPianoVoicingMemory.set(c.label,songVoicing);}const p=$('#songChordInspector');if(p)p.innerHTML=songInspector()}
function playSongGuide(arpeggio=false){
 const c=songCurrentChord();if(!c)return;const instrument=songInstrumentMode();audio();stopSequence();pianoStop(false);if(instrument==='piano'){songPianoPlay(c,arpeggio);return;}const {shape}=songShape(c);if(!shape)return;
 if(instrument==='guitar'){const played=shape.positions.map((f,s)=>f>=0?tuning.guitar[s]+f:null).filter(m=>m!==null);
  played.forEach((m,i)=>seqTimers.push(setTimeout(()=>playNote(m,arpeggio?1.1:1.5,'guitar',.13),i*(arpeggio?260:24))));
 }else{const played=arpeggio?shape.seq:[shape.seq[0]];played.forEach((p,i)=>seqTimers.push(setTimeout(()=>playNote(tuning.bass[p.s]+p.f,.7,'bass',.24),i*360)))}
}
function songChordChip(t){return `<button class="song-chord-chip ${t.index===songActive?'active':''}" data-song-chord="${t.index}" onclick="chooseSongChord(${t.index})" aria-pressed="${t.index===songActive}">${escapeHTML(transposeSongChord(t.raw,songTranspose))}</button>`}
function renderSongSections(parsed){
 return parsed.sections.map((section,i)=>`<section class="song-section"><h3>${escapeHTML(section.name)}</h3>${section.lines.map(line=>{
  if(line.kind==='bars')return `<div class="song-bar-line">${line.bars.map(bar=>`<div class="song-bar">${bar.map(songChordChip).join('')}</div>`).join('')}</div>`;
  let html='',a=0;
  while(a<line.tokens.length){const t=line.tokens[a];if(t.type==='chord'){let words='';if(line.tokens[a+1]?.type==='text'){words=line.tokens[a+1].text;a++;}html+=`<span class="song-lyric-pair">${songChordChip(t)}<span>${escapeHTML(words)}</span></span>`;}else html+=`<span class="song-plain-text">${escapeHTML(t.text)}</span>`;a++}
  return '<div class="song-lyric-row">'+html+'</div>';
 }).join('')}</section>`).join('');
}
function songDetailPage(){
 const s=songCurrent(),parsed=parseSongChart(s.chart);songActive=Math.max(0,Math.min(songActive,parsed.count-1));let own=userSongs.some(u=>u.id===s.id),key=transposeSongChord(s.key,songTranspose);
 return `<div class="song-back"><button class="btn ghost smallbtn" onclick="songHome()">All songs</button>${own?`<div class="actions"><button class="btn ghost smallbtn" data-song-id="${escapeHTML(s.id)}" onclick="editSong(this.dataset.songId)">Edit song</button><button class="btn danger smallbtn" onclick="deleteSong()">Delete</button></div>`:''}</div>
 <header class="song-title-row"><div><div class="eyebrow">SONGBOOK</div><h1>${escapeHTML(s.title)}</h1><p>${s.artist?escapeHTML(s.artist)+' · ':''}${escapeHTML(s.style||'Custom song')}</p>${safeAnySongSource(s.sourceUrl)?'<a class="song-source-link" target="_blank" rel="noopener noreferrer" href="'+escapeHTML(safeAnySongSource(s.sourceUrl))+'">Source: '+escapeHTML(sourceNameForURL(s.sourceUrl))+'</a>':''}${s.importKind==='chorddata'?'<p class="small">Chordonomicon (Kantarelis et al., 2024 · CC BY-NC 4.0) — <a href="https://arxiv.org/abs/2410.22046" target="_blank" rel="noopener noreferrer">paper</a>. Chord sequence, not verified timing.</p>':''}</div><span class="tag">${escapeHTML(s.level||'Custom')}</span></header>
 <section class="card song-transport"><div class="song-transport-grid"><div class="field"><label>Key / transpose</label><div class="song-transpose"><button class="btn ghost smallbtn" onclick="transposeSong(-1)" aria-label="Transpose down">−</button><strong id="songKeyDisplay">${escapeHTML(key)}<small>${songTranspose>0?'+':''}${songTranspose} st</small></strong><button class="btn ghost smallbtn" onclick="transposeSong(1)" aria-label="Transpose up">+</button></div></div><div class="field"><label for="songBpm">Practice BPM</label><input id="songBpm" type="number" min="30" max="240" value="${songBpm}" onchange="updateSongBpm(this.value)"></div><div class="field"><label for="songBeat">Beats per bar</label><select id="songBeat" onchange="songBeat=Number(this.value)">${opts([2,3,4,5,6,7,8],songBeat)}</select></div><div class="field"><label>Playback</label><button class="btn" id="songPlayBtn" onclick="toggleSongPractice()">${songPlaying?'Pause':'Start practice'}</button></div></div><div class="song-transport-bottom"><p class="small">Simple chord-reference audio, not the original recording. Follow highlighted chords in time.</p><label class="song-loop-label"><input type="checkbox" ${songLoop?'checked':''} onchange="songLoop=this.checked"> Loop</label></div>${songInstrumentPicker()}<div class="actions" style="margin-top:12px"><button class="btn secondary" onclick="bfFromSong()" ${parsed.count<2?'disabled':''}>Build bass fills</button></div></section>
 <div class="song-workspace"><section class="card song-chart" id="song-chart-panel"><div class="song-chart-top"><div><h2>Chord sheet</h2><p>Tap a chord to see how to play it on your chosen instrument.</p></div><span class="song-position" id="songPosition">${songActive+1}/${parsed.count}</span></div><div class="song-chart-body">${renderSongSections(parsed)}</div><div class="song-chart-footer"><button class="btn secondary" onclick="stepSong(-1)">Previous chord</button><button class="btn secondary" onclick="stepSong(1)">Next chord</button></div><p class="small" style="margin-top:12px">${escapeHTML(s.description||'Your own chord chart.')}</p></section>
 <aside class="card song-inspector" id="songChordInspector">${songInspector()}</aside></div>`;
}
function updateSongBpm(v){songBpm=Math.max(30,Math.min(240,Number(v)||80));$('#songBpm').value=songBpm}
function transposeSong(delta){stopSong();songTranspose=Math.max(-11,Math.min(11,songTranspose+delta));songVoicing=0;const y=scrollY;render();window.scrollTo(0,y)}
function chooseSongChord(i,fromPlayback=false){
 if(!fromPlayback)stopSong();songActive=i;songVoicing=songInstrumentMode()==='piano'?(songPianoVoicingMemory.get(songCurrentChord()?.label)||0):0;
 document.querySelectorAll('[data-song-chord]').forEach(el=>{const on=Number(el.dataset.songChord)===i;el.classList.toggle('active',on);el.setAttribute('aria-pressed',String(on))});
 let p=$('#songChordInspector');if(p)p.innerHTML=songInspector();const pos=$('#songPosition');if(pos&&songCurrent())pos.textContent=(i+1)+'/'+parseSongChart(songCurrent().chart).count;
 if(fromPlayback)document.querySelector('[data-song-chord="'+i+'"]')?.scrollIntoView({behavior:'smooth',block:'nearest',inline:'nearest'});
 if(!fromPlayback&&window.innerWidth<=950)p?.scrollIntoView({behavior:'smooth',block:'start'});
}
function stepSong(delta){const s=songCurrent();if(!s)return;const count=parseSongChart(s.chart).count;chooseSongChord(Math.min(count-1,Math.max(0,songActive+delta)))}
function toggleSongPractice(){
 if(songPlaying){stopSong();return}const s=songCurrent();if(!s)return;const parsed=parseSongChart(s.chart),tokens=songTokens(parsed);if(!tokens.length)return;audio();songPlaying=true;const b=$('#songPlayBtn');if(b)b.textContent='Pause';
 function tick(){
  if(!songPlaying||page!=='songs')return;chooseSongChord(songActive,true);playSongGuide(false);
  const beats=songBeat*(tokens[songActive]?.factor||1),millis=60000/songBpm*beats;
  songTimer=setTimeout(()=>{if(songActive+1>=tokens.length){if(!songLoop){stopSong();toast('Practice complete');return}songActive=0}else songActive++;tick()},millis);
 }tick();
}
