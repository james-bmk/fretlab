'use strict';
// Public user-facing Harmony DB search; no undocumented internal API calls.
const harmonySearchBase='https://p.harmonydb.com/en/Home/SongsByHeader';
const chordDataSet='ailsntua/Chordonomicon';
const chordDataPage='https://huggingface.co/datasets/'+chordDataSet;
const chordDataPaper='https://arxiv.org/abs/2410.22046';
const chordDataExample='https://open.spotify.com/track/10nyNJ6zNy2YVYLrcwLccB';
let discoveryQuery='', discoveryDraft=null, discoveryRequest=0;
function harmonySearchURL(q){
 const u=new URL(harmonySearchBase);
 if(String(q||'').trim())u.search=new URLSearchParams({Query:String(q).trim().slice(0,160),MinRating:'70',ItemsPerPage:'30',IncludeTrace:'false'}).toString();
 return u.href;
}
function setDiscoveryQuery(q){
 discoveryQuery=q;const a=$('#harmonySearchLink');if(a)a.href=harmonySearchURL(q);
}
function discoveryPanel(){
 return `<section class="card discover-card" aria-label="Online song discovery">
  <div class="discover-heading"><div><h2>Find a song online</h2><p>Search Harmony DB, import a chord-sheet file, or check the Spotify-linked research dataset.</p></div></div>
  <div class="discover-grid"><div class="discover-option"><div class="discover-label"><span class="discover-symbol">⌕</span><div><strong>Harmony DB</strong><p>Search by title or artist · free lookup</p></div></div>
   <label for="discoverQuery" class="small">Song or artist</label><input id="discoverQuery" type="search" placeholder="e.g. Radiohead, No Surprises" value="${escapeHTML(discoveryQuery)}" maxlength="160" oninput="setDiscoveryQuery(this.value)">
   <a class="btn" id="harmonySearchLink" target="_blank" rel="noopener noreferrer" href="${escapeHTML(harmonySearchURL(discoveryQuery))}">Search Harmony DB</a>
   <p class="discover-note">Opens the official results in a new tab. API partner access is not configured; use a permitted chord chart to create your guide.</p>
   <button class="btn secondary" type="button" onclick="openHarmonyDraft()">Add found song</button>
  </div><div class="discover-option"><div class="discover-label"><span class="discover-symbol">♫</span><div><strong>Chordonomicon</strong><p>Open research dataset · Spotify track lookup</p></div></div>
   <p>Check chord symbols by exact Spotify track ID. Download the official CSV once, then look up tracks privately on this device.</p>
   <button class="btn" type="button" onclick="openChordDataImport()">Import Spotify link</button>
   <p class="discover-note"><a href="${chordDataPage}" target="_blank" rel="noopener noreferrer">CC BY-NC 4.0 dataset</a> · For non-commercial practice. Timing is not supplied by the dataset.</p>
  </div><div class="discover-option"><div class="discover-label"><span class="discover-symbol">↥</span><div><strong>Import a file</strong><p>ChordPro, MusicXML and plain text</p></div></div><p>Use your own chart or a permitted export from another practice app. Files stay in this browser.</p><button class="btn" type="button" onclick="openChordFileImport()">Import chord file</button><p class="discover-note">Supports uncompressed MusicXML with chord symbols, including exported chord charts. No subscription or API key.</p></div></div>
 </section>`;
}
function safeHarmonySongLink(input){
 try{const u=new URL(String(input||'').trim());if(u.protocol!=='https:'||u.hostname!=='p.harmonydb.com'||u.username||u.password||u.port||!/^\/(?:en|ru)\/Home\/Song\/?$/i.test(u.pathname))return null;u.hash='';return u.href;}catch{return null;}
}
function validSpotifyTrack(input){
 const t=String(input||'').trim();if(/^[a-zA-Z0-9]{22}$/.test(t))return t;
 const uri=t.match(/^spotify:track:([a-zA-Z0-9]{22})$/);if(uri)return uri[1];
 try{const u=new URL(t);if(u.protocol!=='https:'||u.hostname!=='open.spotify.com'||u.username||u.password||u.port)return null;
 const m=u.pathname.match(/^\/(?:intl-[a-z-]+\/)?track\/([A-Za-z0-9]{22})\/?$/);return m?.[1]||null;}catch{return null;}
}
function spotifyTrackURL(id){return 'https://open.spotify.com/track/'+id;}
function safeAnySongSource(input){
 const track=validSpotifyTrack(input);
 return safeSongURL(input)||safeHarmonySongLink(input)||(track?spotifyTrackURL(track):null);
}
function sourceNameForURL(url){return safeHarmonySongLink(url)?'Harmony DB':validSpotifyTrack(url)?'Spotify track / Chordonomicon':'Hợp Âm Chuẩn';}
function openHarmonyDraft(){
 discoveryDraft={type:'harmony',query:discoveryQuery};editSong(null,true);
}
function openChordDataImport(){
 discoveryDraft={type:'chorddata'};editSong(null,true);
}
function discoveryImportPanel(s){
 const provider=discoveryDraft?.type||(safeHarmonySongLink(s.sourceUrl)?'harmony':validSpotifyTrack(s.sourceUrl)?'chorddata':'');
 if(provider==='file')return chordFilePanel();
 if(provider==='harmony'){
 const saved=safeHarmonySongLink(s.sourceUrl)||'';
 return `<div class="song-url-panel"><div class="song-url-head"><div><h2>Harmony DB — add a found song</h2><p>Find a chart in the official song search; then paste chords you are permitted to use below.</p></div></div>
 <div class="song-url-actions"><a href="${escapeHTML(harmonySearchURL(discoveryDraft?.query||''))}" target="_blank" rel="noopener noreferrer">Open search results</a></div>
 <div class="field"><label for="harmonySourceInput">Harmony DB song link (optional)</label><input id="harmonySourceInput" type="url" value="${escapeHTML(saved)}" placeholder="https://p.harmonydb.com/en/Home/Song?…" onchange="saveHarmonySource(this.value)"></div>
 <div class="song-url-status" id="harmonySourceStatus" role="status">Paste your own permitted chords, title and artist. Auto Format will prepare them for the interactive guides.</div></div>`;
 }
 if(provider==='chorddata'){
 const saved=validSpotifyTrack(s.sourceUrl)?spotifyTrackURL(validSpotifyTrack(s.sourceUrl)):'';
 return `<div class="song-url-panel"><div class="song-url-head"><div><h2>Import from Chordonomicon</h2><p>Find chord symbols using a locally downloaded research dataset.</p></div></div>
 ${localSpotifyPanel()}
 <div class="field"><label for="chordDataInput">Spotify track URL or ID</label><div class="song-url-input-row"><input id="chordDataInput" type="text" value="${escapeHTML(saved)}" spellcheck="false" placeholder="https://open.spotify.com/track/…"><button class="btn" type="button" id="chordDataButton" onclick="lookupChordData()">Find chords</button><button class="btn secondary" type="button" id="localSpotifyCancel" onclick="cancelLocalSpotify()" hidden>Cancel</button></div></div>
 <div class="song-url-actions"><button class="linkbtn" type="button" onclick="fillChordDataExample()">Try No Surprises link</button><a target="_blank" rel="noopener noreferrer" href="${chordDataPage}">Dataset</a></div>
 <div class="song-url-status" id="chordDataStatus" role="status">Select a CSV, then paste the Spotify track link. A match is not guaranteed.</div>
 <details class="chorddata-fallback"><summary>Import a downloaded JSON response</summary><p>If you already have an authorized Dataset Viewer JSON response, paste it here. Only chord symbols and section names will be used.</p><textarea id="chordDataJSON" rows="4" maxlength="200000" placeholder="Paste response JSON"></textarea><button class="btn secondary" type="button" onclick="importChordDataJSON()">Read JSON</button></details>
 <p class="small">Source: Kantarelis et al. (2024), <a href="${chordDataPaper}" target="_blank" rel="noopener noreferrer">Chordonomicon</a> (CC BY-NC 4.0). Chord order only; check rhythm, section lengths, key and tempo before practice.</p></div>`;
 }
 return songURLPanel(s);
}
function saveHarmonySource(v){
 const s=$('#harmonySourceStatus');const url=safeHarmonySongLink(v);
 if(!v.trim()){songImportSource='';songImportKind='';if(s)s.textContent='Source link cleared.';return;}
 if(!url){if(s)s.textContent='Enter the exact Harmony DB song page URL, not a search results URL.';return;}
 songImportSource=url;songImportKind='harmony';if(s)s.textContent='Source linked. Enter the title and chord chart below.';
}
function rootChordDataset(token){
 let t=String(token).trim().replace(/♯/g,'#').replace(/♭/g,'b');
 if(/^(?:N|N\.C\.?|NC|X)$/i.test(t))return {noChord:true};
 // Both shorthand and Harte root:quality are present in music datasets.
 t=t.replace(/^([A-G])s(?=$|maj|min|m|dim|aug|sus|add|[0-9:/+(-])/,'$1#').replace(/\/([A-G])s$/,'/$1#').replace(/^([A-G][#b]?):/,'$1').replace(/^(\w[#b]?)(?:maj|major)$/i,'$1').replace(/^(\w[#b]?)(?:minor|min)$/i,'$1m').replace(/^(\w[#b]?)min(?=\d)/i,'$1m').replace(/\/$/,'');
 const normalized=formatChord(t);
 return {symbol:normalized||t,valid:!!normalized};
}
function chordDataToSheet(str){
 if(typeof str!=='string'||str.length>25000)return null;
 const tokens=str.match(/<[^>]{1,60}>|[^\s,|]+/g)||[],lines=[],pending=[],unknown=[];let total=0,noChord=0;
 function flush(){if(pending.length){for(let i=0;i<pending.length;i+=4)lines.push('| '+pending.slice(i,i+4).join(' | ')+' |');pending.length=0;}}
 for(const t0 of tokens){
  let t=t0.trim();if(!t)continue;
  if(/^<[^>]+>$/.test(t)){
   const name=t.slice(1,-1).replace(/[_-]/g,' ').trim();
   if(/^(intro|verse|chorus|pre chorus|bridge|outro|solo|interlude|instrumental|refrain|hook|break)(?:\s+\d+)?$/i.test(name)){flush();lines.push('# '+name[0].toUpperCase()+name.slice(1));}
   continue;
  }
  // Chord tokens only. Never carry lyrics or arbitrary text into a chart.
  if(!/^(?:[A-G][#b♯♭]?[^<>\[\]{}|\s]{0,30}|N(?:\.C\.?)?|NC|X)$/.test(t))continue;
  const c=rootChordDataset(t);
  if(c.noChord){flush();lines.push('N.C. — no chord (timing not known)');noChord++;continue;}
  if(c.valid){pending.push(c.symbol);total++;}
  else{flush();lines.push('| '+c.symbol+' |');unknown.push(c.symbol);}
  if(total+unknown.length>500)return null;
 }
 flush();return total?{chart:lines.join('\n'),total,unknown,noChord}:null;
}
function chordDataAPIURL(id){
 return 'https://datasets-server.huggingface.co/filter?'+new URLSearchParams({dataset:chordDataSet,config:'default',split:'train',where:'"spotify_song_id"=\''+id+'\'',length:'10'}).toString();
}
function chordDataStatus(text,kind=''){const node=$('#chordDataStatus');if(node){node.textContent=text;node.className='song-url-status '+kind;}}
function fillChordDataExample(){
 const input=$('#chordDataInput');if(!input)return;input.value=chordDataExample;if(!$('#songTitle').value.trim())$('#songTitle').value='No Surprises';if(!$('#songArtist').value.trim())$('#songArtist').value='Radiohead';
 chordDataStatus('Example track link ready. Select your CSV, then Find chords to check the local dataset. A match is not guaranteed.');
}
function getChordDataMatch(data,id){
 if(!data||!Array.isArray(data.rows)||data.rows.length>1000)throw new Error('This is not a Dataset Viewer response.');
 const matches=data.rows.map(v=>v?.row).filter(row=>row&&row.spotify_song_id===id&&typeof row.chords==='string'&&row.chords.length<=25000);
 if(!matches.length)return null;
 const variants=matches.map(row=>({...row,result:chordDataToSheet(row.chords)})).filter(v=>v.result);
 return variants.sort((a,b)=>a.result.unknown.length-b.result.unknown.length||b.result.total-a.result.total)[0]||null;
}
function applyChordData(data,id,original){
 const v=getChordDataMatch(data,id);
 if(!v){chordDataStatus('No usable matching chord chart found for this exact track ID. Try a different release, or paste your permitted chart.','warn');return false;}
 const chart=$('#songChart');if(!chart||chart.value!==original){chordDataStatus('Your chord sheet was edited during the request. Nothing was replaced.','warn');return false;}
 if(chart.value.trim()&&!confirm('Replace your current chart with the matched dataset chord sequence?'))return false;
 chart.value=v.result.chart;songImportSource=spotifyTrackURL(id);songImportKind='chorddata';
 if(!$('#songTitle').value.trim())$('#songTitle').value='Spotify track '+id.slice(0,7);
 resetSongFormat();previewSongFormat();
 chordDataStatus('Imported '+v.result.total+' recognized chord symbols'+(v.result.unknown.length?' and '+v.result.unknown.length+' to review':'')+'. These are symbolic chord changes, not verified bar lengths or the original recording. Enter the song title, artist, key and tempo.','ok');return true;
}
function importChordDataJSON(){
 const id=validSpotifyTrack($('#chordDataInput')?.value);if(!id){chordDataStatus('Enter a valid Spotify track link first.','warn');return;}
 try{const val=$('#chordDataJSON').value;if(val.length>200000)throw new Error('Too large');applyChordData(JSON.parse(val),id,$('#songChart').value);}catch{chordDataStatus('Invalid JSON or no supported dataset response. Copy the complete JSON returned by the documented API.','warn');}
}

// Supported file formats are processed locally; no data is uploaded.
function openChordFileImport(){discoveryDraft={type:'file'};editSong(null,true);}
function chordFilePanel(){
 return `<div class="song-url-panel"><div class="song-url-head"><div><h2>Import your chord file</h2><p>Use a permitted ChordPro, MusicXML or plain text chord sheet. Your files stay on this device.</p></div></div>
 <div class="field"><label for="chordFileInput">Choose a chord sheet file</label><input type="file" id="chordFileInput" accept=".chordpro,.cho,.chopro,.pro,.crd,.txt,.musicxml,.xml" onchange="readChordFile(this.files?.[0])"></div>
 <div class="song-url-status" role="status" id="chordFileStatus">Choose a file or paste its contents below. Compressed MusicXML (.mxl) is not supported.</div>
 <details class="chorddata-fallback"><summary>Paste file contents</summary><textarea id="chordFileText" rows="5" maxlength="200000" placeholder="Paste ChordPro, MusicXML or plain text"></textarea><button class="btn secondary" type="button" onclick="readChordFileText()">Import contents</button></details></div>`;
}
function chordFileStatus(message,kind=''){const s=$('#chordFileStatus');if(s){s.textContent=message;s.className='song-url-status '+kind;}}
function importChordProText(raw){
 const meta={},chart=[];
 const sections={start_of_verse:'Verse',sov:'Verse',start_of_chorus:'Chorus',soc:'Chorus',start_of_bridge:'Bridge',sob:'Bridge',start_of_tab:'Tab',start_of_grid:'Grid',start_of_section:'Section',sos:'Section'};
 for(const line of raw.replace(/^\uFEFF/,'').replace(/\r\n?/g,'\n').split('\n')){
  const match=line.trim().match(/^\{([^}:]+)(?::\s*(.*))?\}$/);
  if(match){const tag=match[1].trim().toLowerCase(),val=(match[2]||'').trim();
   if(['title','t'].includes(tag))meta.title=val.slice(0,100);
   if(['artist','composer','subtitle','st'].includes(tag)&&!meta.artist)meta.artist=val.slice(0,100);
   if(tag==='key')meta.key=val.slice(0,12);
   if(['tempo','bpm'].includes(tag)&&Number(val)>=30&&Number(val)<=240)meta.bpm=Number(val);
   if(['time','time_signature'].includes(tag)&&/^[2-8]\//.test(val))meta.beats=Number(val[0]);
   if(flOwn(sections,tag))chart.push('# '+sections[tag]);
   if(['comment','c'].includes(tag)&&sheetSection(val))chart.push('# '+val);
   continue;
  }
  chart.push(line);
 }
 return {meta,chart:autoFormatSongSheet(chart.join('\n')).text};
}
function musicXMLText(parent,selector){return parent?.querySelector(selector)?.textContent?.trim()||'';}
function xmlPitch(parent,stepTag,alterTag){
 const step=musicXMLText(parent,stepTag);if(!/^[A-G]$/.test(step))return '';
 const alt=Number(musicXMLText(parent,alterTag)||0);return step+(alt===1?'#':alt===-1?'b':alt===0?'':'?');
}
function musicXMLHarmony(h){
 const root=xmlPitch(h,'root > root-step','root > root-alter'),kind=musicXMLText(h,'kind'),bass=xmlPitch(h,'bass > bass-step','bass > bass-alter');
 if(kind==='none')return {none:true};
 if(!root)return null;
 const qualities={'major':'','minor':'m','augmented':'aug','diminished':'dim','dominant':'7','major-seventh':'maj7','minor-seventh':'m7','diminished-seventh':'dim7','half-diminished':'m7b5','major-minor':'mmaj7','major-sixth':'6','minor-sixth':'m6','dominant-ninth':'9','major-ninth':'maj9','minor-ninth':'m9','suspended-second':'sus2','suspended-fourth':'sus4','power':'5'};
 const degree=h.querySelector('degree');
 let suffix=qualities[kind];
 if(degree&&kind==='major'&&musicXMLText(degree,'degree-value')==='9'&&musicXMLText(degree,'degree-type')==='add'&&Number(musicXMLText(degree,'degree-alter')||0)===0&&h.querySelectorAll('degree').length===1)suffix='add9';
 else if(degree){
  // Do not silently drop altered/added tones. Use the explicit printed chord if supported.
  const printed=h.querySelector('kind')?.getAttribute('text')||'';
  const candidate=root+printed+(bass?'/'+bass:'');
  return {symbol:printed&&formatChord(candidate)?formatChord(candidate):root+'(review-degree)'+(bass?'/'+bass:''),valid:!!(printed&&formatChord(candidate))};
 }
 if(suffix===undefined){const printed=h.querySelector('kind')?.getAttribute('text')||'';suffix=printed||'(review-kind)';}
 const token=root+suffix+(bass?'/'+bass:'');
 return {symbol:formatChord(token)||token,valid:!!formatChord(token)};
}
function importMusicXML(raw){
 if(/<!DOCTYPE|<!ENTITY/i.test(raw)){
  // Remove ordinary MusicXML document-type declarations, reject entity definitions.
  if(/<!ENTITY|<!DOCTYPE[^>]*\[/i.test(raw))throw new Error('Unsupported XML entity declarations.');
  raw=raw.replace(/<!DOCTYPE[^>]*>/gi,'');
 }
 const doc=new DOMParser().parseFromString(raw,'application/xml');
 if(doc.querySelector('parsererror')||doc.documentElement.localName!=='score-partwise')throw new Error('Use an uncompressed MusicXML score-partwise file.');
 const parts=[...doc.querySelectorAll('part')];const part=parts.find(p=>p.querySelector('measure > harmony'));
 if(!part)throw new Error('No chord symbols were found in the file. This tool imports harmony labels, not individual melody notes.');
 const meta={title:musicXMLText(doc,'work > work-title')||musicXMLText(doc,'movement-title'),artist:musicXMLText(doc,'identification > creator[type="composer"]')||musicXMLText(doc,'identification > creator')};
 const mode=musicXMLText(part,'attributes key mode'),fifthsStr=musicXMLText(part,'attributes key fifths'),f=Number(fifthsStr);
 const major=['Cb','Gb','Db','Ab','Eb','Bb','F','C','G','D','A','E','B','F#','C#'],minor=['Abm','Ebm','Bbm','Fm','Cm','Gm','Dm','Am','Em','Bm','F#m','C#m','G#m','D#m','A#m'];
 if(fifthsStr&&Number.isInteger(f)&&f>=-7&&f<=7)meta.key=(mode==='minor'?minor:major)[f+7];
 const beats=Number(musicXMLText(part,'attributes time beats'));if(Number.isInteger(beats)&&beats>=2&&beats<=8)meta.beats=beats;
 const tempo=Number(part.querySelector('sound[tempo]')?.getAttribute('tempo'));if(tempo>=30&&tempo<=240)meta.bpm=tempo;
 const lines=[],group=[];let prev=null;
 function flush(){if(group.length){lines.push('| '+group.join(' | ')+' |');group.length=0;}}
 for(const measure of [...part.querySelectorAll('measure')].slice(0,500)){
  const hs=[...measure.querySelectorAll('harmony')].map(musicXMLHarmony).filter(Boolean);
  if(hs.some(x=>x.none)){flush();lines.push('N.C. — verify this measure');prev=null;if(hs.every(x=>x.none))continue;}
  const tokens=hs.filter(x=>x.symbol).map(x=>x.symbol);
  if(tokens.length){group.push(tokens.join(' '));prev=tokens[tokens.length-1];}
  else if(prev)group.push(prev);
  if(group.length===4)flush();
 }
 flush();if(!lines.length)throw new Error('No usable chord chart was found.');
 return {meta,chart:'# Imported MusicXML\n'+lines.join('\n'),xml:true};
}
function applyChordFileText(raw,filename=''){
 if(typeof raw!=='string'||!raw.trim()||raw.length>200000)throw new Error('Use a non-empty file under 200 KB.');
 const chart=$('#songChart');if(!chart)return;
 const result=/^\s*(?:<\?xml|<!DOCTYPE|<score-partwise)/i.test(raw)?importMusicXML(raw):importChordProText(raw);
 if(result.chart.length>30000)throw new Error('The imported chart is too long.');
 const report=inspectSongSheet(result.chart);
 if(!report.count&&!report.issues.length)throw new Error('No supported chord symbols were found.');
 if(chart.value.trim()&&!confirm('Replace the current chord sheet with this imported file?'))return;
 chart.value=result.chart;songImportKind=result.xml?'musicxml':'file';songImportSource='';
 const fields={title:'songTitle',artist:'songArtist',key:'songKey',bpm:'editBpm',beats:'editBeats'};
 for(const [k,id] of Object.entries(fields)){if(result.meta[k]!==undefined&&String(result.meta[k]).trim())$('#'+id).value=String(result.meta[k]).slice(0,k==='title'||k==='artist'?100:20);}
 if(!$('#songTitle').value.trim()&&filename)$('#songTitle').value=filename.replace(/\.[^.]+$/,'').slice(0,100);
 resetSongFormat();previewSongFormat();
 chordFileStatus('Imported '+report.count+' recognized chord symbols'+(report.issues.length?' · '+report.issues.length+' to review':'')+'. '+(result.xml?'Measures are preserved but within-bar chord durations are approximated. Verify rests, key and tempo.':'Check the chart and song details, then save.'),'ok');
}
async function readChordFile(file){
 if(!file)return;const req=songImportRequest;
 try{if(file.size>200000)throw new Error('Select a file under 200 KB.');if(/\.mxl$/i.test(file.name))throw new Error('Export uncompressed MusicXML (.musicxml or .xml) instead.');const contents=await file.text();if(req!==songImportRequest||!$('#chordFileInput'))return;applyChordFileText(contents,file.name);}catch(e){chordFileStatus(e.message||'File import failed.','warn');}
}
function readChordFileText(){
 try{applyChordFileText($('#chordFileText').value);}catch(e){chordFileStatus(e.message||'File import failed.','warn');}
}
