'use strict';
// Stream the user's local CSV; never upload it or load the whole file into memory.
self.onmessage=async ({data:{file,id}})=>{
 try{
  const reader=file.stream().getReader(),decoder=new TextDecoder();
  let field='',row=[],quoted=false,pending=false,skipLF=false,columns=null,idIndex=-1,chordIndex=-1,read=0,count=0,last=0,matches=[];
  let rowChars=0;
  const bound=()=>{if(field.length>2000000||rowChars+field.length>4000000)throw Error('CSV row or field is unexpectedly large.');};
  const cell=()=>{bound();if(row.length>=256)throw Error('CSV has too many columns.');rowChars+=field.length;row.push(field);field='';};
  const finish=()=>{
   cell();
   if(!columns){
    columns=row.map(x=>x.trim().replace(/^\uFEFF/,'').toLowerCase());
    idIndex=columns.indexOf('spotify_song_id');chordIndex=columns.indexOf('chords');
    if(idIndex<0||chordIndex<0)throw Error('CSV must include spotify_song_id and chords columns.');
   }else if(row.length>1){
    count++;
    if((row[idIndex]||'').trim()===id&&typeof row[chordIndex]==='string'&&row[chordIndex].length<=25000&&matches.length<100)
     matches.push({row:{spotify_song_id:id,chords:row[chordIndex]}});
   }
   row=[];rowChars=0;
  };
  function consume(str){
   for(let i=0;i<str.length;i++){
    const ch=str[i];
    if(skipLF){skipLF=false;if(ch==='\n')continue;}
    if(quoted){
     if(pending){if(ch==='"'){field+='"';bound();pending=false;continue;}quoted=false;pending=false;}
     else{if(ch==='"')pending=true;else{field+=ch;bound();}continue;}
    }
    if(ch==='"'&&!field){quoted=true;continue;}
    if(ch===','){cell();continue;}
    if(ch==='\r'||ch==='\n'){finish();skipLF=ch==='\r';continue;}
    field+=ch;
    bound();
   }
  }
  while(true){
   const {done,value}=await reader.read();if(done)break;
   read+=value.byteLength;consume(decoder.decode(value,{stream:true}));
   if(Date.now()-last>220){self.postMessage({type:'progress',percent:Math.min(99,Math.floor(read/file.size*100)),count});last=Date.now();}
  }
  consume(decoder.decode());
  if(quoted&&!pending)throw Error('CSV ends inside a quoted field. Check the download.');
  if(field||row.length||pending)finish();
  if(!columns)throw Error('The CSV is empty.');
  self.postMessage({type:'done',rows:matches,count});
 }catch(error){self.postMessage({type:'error',message:error.message||'Could not read the CSV.'});}
};
