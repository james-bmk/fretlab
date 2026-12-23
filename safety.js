'use strict';
// Shared defensive helpers. All inputs, including browser-local storage, are untrusted.
function flOwn(o,k){return typeof k==='string'&&Object.prototype.hasOwnProperty.call(o,k);}
function flNumber(value,min,max,fallback,integer=false){
 if(typeof value!=='number'&&typeof value!=='string')return fallback;
 if(typeof value==='string'&&!value.trim())return fallback;
 const n=Number(value);return Number.isFinite(n)?Math.max(min,Math.min(max,integer?Math.round(n):n)):fallback;
}
function flString(value,max,fallback=''){return typeof value==='string'?value.slice(0,max):fallback;}
function flBool(value,fallback=false){return typeof value==='boolean'?value:fallback;}
async function flReadResponse(response,maxBytes){
 const size=Number(response.headers.get('content-length'));
 if(Number.isFinite(size)&&size>maxBytes)throw Error('Response too large.');
 if(!response.body?.getReader){const text=await response.text();if(text.length>maxBytes)throw Error('Response too large.');return text;}
 const reader=response.body.getReader(),decoder=new TextDecoder();let count=0,text='';
 try{while(true){const {done,value}=await reader.read();if(done)break;count+=value.byteLength;if(count>maxBytes)throw Error('Response too large.');text+=decoder.decode(value,{stream:true});}return text+decoder.decode();}
 catch(error){try{await reader.cancel()}catch{}throw error;}
 finally{try{reader.releaseLock()}catch{}}
}
