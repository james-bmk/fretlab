'use strict';
const localSpotifyCSVURL='https://huggingface.co/datasets/ailsntua/Chordonomicon/blob/main/chordonomicon_v2.csv';
let localSpotifyFile=null,localSpotifySaved=false,localSpotifyWorker=null,localSpotifyDB=null,localSpotifyRestored=false,localSpotifyRevision=0,localSpotifyNote='';
function localSpotifyPanel(){
 queueMicrotask(()=>{refreshLocalSpotify();restoreLocalSpotify();});
 return `<div class="local-spotify">
 <div class="local-spotify-step"><strong>1. Set up your chord library</strong><p>Download the official Chordonomicon v2 CSV (about 264 MB), then choose the downloaded file here. Only needed once if you remember it.</p>
 <div class="song-url-actions"><a class="btn secondary" target="_blank" rel="noopener noreferrer" href="${localSpotifyCSVURL}">Open official CSV download ↗</a></div>
 <div class="field"><label for="localSpotifyFile">Chordonomicon CSV file</label><input id="localSpotifyFile" type="file" accept=".csv,text/csv" onchange="selectLocalSpotify(this.files?.[0])"></div>
 <div id="localSpotifyFileStatus" role="status" class="song-url-status">No CSV selected.</div>
 <div class="local-spotify-options"><label><input type="checkbox" id="localSpotifyRemember" onchange="rememberLocalSpotify(this.checked)"> Remember CSV on this device</label><button class="linkbtn" id="localSpotifyForget" type="button" onclick="forgetLocalSpotify()" hidden>Remove saved CSV</button></div>
 <p class="small">Your file is read on this device only. Storage availability depends on your browser. Use for non-commercial practice.</p></div>
 <strong>2. Paste the Spotify track link</strong></div>`;
}
function refreshLocalSpotify(){
 const status=document.getElementById('localSpotifyFileStatus');if(!status)return;
 status.textContent=localSpotifyNote||(localSpotifyFile?((localSpotifyFile.name||'Chordonomicon CSV')+' · '+(localSpotifyFile.size/1000000).toFixed(1)+' MB · Ready for lookup.'):'No CSV selected. Download and select it before searching.');
 status.className='song-url-status '+(localSpotifyFile?'ok':'');
 const remember=document.getElementById('localSpotifyRemember'),forget=document.getElementById('localSpotifyForget');
 if(remember){remember.checked=localSpotifySaved;remember.disabled=!localSpotifyFile;}if(forget)forget.hidden=!localSpotifySaved&&!localSpotifyFile;
}
function spotifyDB(){
 if(!localSpotifyDB)localSpotifyDB=new Promise((resolve,reject)=>{
  if(!window.indexedDB){reject(Error('Local storage unavailable'));return;}
  const r=indexedDB.open('fretlab-chordonomicon-v1',1);
  r.onupgradeneeded=()=>r.result.createObjectStore('files');
  r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);r.onblocked=()=>reject(Error('Storage blocked'));
 }).catch(e=>{localSpotifyDB=null;throw e;});
 return localSpotifyDB;
}
async function spotifyStore(mode,action){
 const db=await spotifyDB();return new Promise((resolve,reject)=>{
  const t=db.transaction('files',mode),r=action(t.objectStore('files'));
  t.oncomplete=()=>resolve(r.result);t.onerror=()=>reject(t.error);t.onabort=()=>reject(t.error||Error('Storage aborted'));
 });
}
async function restoreLocalSpotify(){
 if(localSpotifyRestored)return;localSpotifyRestored=true;const rev=localSpotifyRevision;
 try{const saved=await spotifyStore('readonly',s=>s.get('dataset'));if(rev!==localSpotifyRevision)return;
  if(saved?.blob instanceof Blob){localSpotifyFile=new File([saved.blob],saved.name||'chordonomicon_v2.csv',{type:'text/csv'});localSpotifySaved=true;refreshLocalSpotify();}
 }catch{}
}
async function selectLocalSpotify(file){
 if(!file)return;const rev=++localSpotifyRevision;
 cancelLocalSpotify(false);
 try{
  if(!file.size||file.size>600000000)throw Error('Choose a non-empty CSV no larger than 600 MB.');
  const sample=await file.slice(0,65536).text(),head=sample.split(/\r?\n/,1)[0].replace(/^\uFEFF/,'').toLowerCase();
  if(!head.split(',').map(s=>s.trim().replace(/^"|"$/g,'')).includes('spotify_song_id')||!head.split(',').map(s=>s.trim().replace(/^"|"$/g,'')).includes('chords'))throw Error('Wrong file: expected CSV columns spotify_song_id and chords.');
  if(rev!==localSpotifyRevision)return;
  localSpotifyFile=file;localSpotifyNote='';
  if(localSpotifySaved){localSpotifySaved=false;try{await spotifyStore('readwrite',s=>s.delete('dataset'));}catch{}}
  refreshLocalSpotify();chordDataStatus('CSV ready. Paste a Spotify link and select Find chords.');
 }catch(e){if(rev===localSpotifyRevision){localSpotifyNote=e.message+(localSpotifyFile?' Previous file remains selected.':'');refreshLocalSpotify();}}
}
async function rememberLocalSpotify(checked){
 if(!localSpotifyFile)return;
 const rev=++localSpotifyRevision,file=localSpotifyFile;
 localSpotifyNote=checked?'Saving CSV on this device…':'Removing saved copy…';refreshLocalSpotify();
 const checkbox=document.getElementById('localSpotifyRemember');if(checkbox)checkbox.disabled=true;
 try{
  await spotifyStore('readwrite',s=>checked?s.put({blob:file,name:file.name},'dataset'):s.delete('dataset'));
  if(rev!==localSpotifyRevision)return;
  localSpotifySaved=checked;localSpotifyNote=checked?'CSV saved on this device. Ready for future lookups.':'Saved copy removed. CSV is ready for this session.';
 }catch{if(rev===localSpotifyRevision)localSpotifyNote='Browser storage could not be updated. CSV remains available for this session.';}
 if(rev===localSpotifyRevision)refreshLocalSpotify();
}
async function forgetLocalSpotify(){
 ++localSpotifyRevision;cancelLocalSpotify(false);localSpotifyFile=null;localSpotifyNote='';localSpotifySaved=false;
 try{await spotifyStore('readwrite',s=>s.delete('dataset'));}catch{localSpotifyNote='Could not remove the saved copy. Try clearing site storage in your browser.';}
 const field=document.getElementById('localSpotifyFile');if(field)field.value='';
 refreshLocalSpotify();chordDataStatus('Select a CSV before searching for chords.');
}
function cancelLocalSpotify(show=true){
 if(localSpotifyWorker){localSpotifyWorker.terminate();localSpotifyWorker=null;}
 const b=document.getElementById('chordDataButton'),c=document.getElementById('localSpotifyCancel');
 if(b){b.disabled=false;b.textContent='Find chords';}if(c)c.hidden=true;
 if(show)chordDataStatus('Lookup cancelled. Your chord sheet has not changed.');
}
function lookupChordData(){
 const id=validSpotifyTrack(document.getElementById('chordDataInput')?.value);
 if(!id){chordDataStatus('Paste a valid Spotify track link or track ID.','warn');return;}
 if(!localSpotifyFile){chordDataStatus('Select the official CSV file above first.','warn');return;}
 cancelLocalSpotify(false);
 const chart=document.getElementById('songChart'),original=chart.value,editorReq=songImportRequest,req=++discoveryRequest;
 const b=document.getElementById('chordDataButton'),c=document.getElementById('localSpotifyCancel');
 b.disabled=true;b.textContent='Searching…';c.hidden=false;
 chordDataStatus('Searching your local CSV for this exact Spotify ID… 0%');
 try{
  const w=new Worker('chord-csv-worker.js?v=20261223-stability1');localSpotifyWorker=w;
  const current=()=>localSpotifyWorker===w&&req===discoveryRequest&&editorReq===songImportRequest&&!!document.getElementById('chordDataInput');
  w.onmessage=({data})=>{
   if(!current()){w.terminate();if(localSpotifyWorker===w)localSpotifyWorker=null;return;}
   if(data.type==='progress'){chordDataStatus('Searching local CSV… '+data.percent+'% · '+data.count.toLocaleString()+' rows checked');return;}
   cancelLocalSpotify(false);
   if(validSpotifyTrack(document.getElementById('chordDataInput').value)!==id){chordDataStatus('Track link changed. Search again for the new track.','warn');return;}
   if(data.type==='error'){chordDataStatus(data.message,'warn');return;}
   if(data.type==='done'){if(!data.rows.length){chordDataStatus('No exact Spotify track ID in this CSV ('+data.count.toLocaleString()+' rows checked). Try another release or import your own chord chart.','warn');return;}applyChordData(data,id,original);}
  };
  w.onerror=()=>{if(current()){cancelLocalSpotify(false);chordDataStatus('Local CSV reader failed. Try reselecting your file.','warn');}};
  w.postMessage({file:localSpotifyFile,id});
 }catch{cancelLocalSpotify(false);chordDataStatus('This browser could not start the local CSV reader.','warn');}
}
