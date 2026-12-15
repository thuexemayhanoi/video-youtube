// Explicit opt-in measured face curves. Old films never read this file.
import {clamp} from './util.js';
export function validateMouth(data,duration,cast={}){
 if(!data||typeof data!=='object'||Array.isArray(data))throw Error('invalid mouth.json');
 if(!Number.isFinite(duration)||duration<=0||duration>3600)throw Error('invalid film duration');
 const out=Object.create(null);
 for(const [id,m] of Object.entries(data)){
  if(!Object.hasOwn(cast,id)||!m||!Number.isInteger(m.fps)||m.fps<12||m.fps>120)throw Error('invalid mouth character/fps '+id);
  const n=Math.floor(duration*m.fps)+1;
  for(const k of ['open','wide','blink'])if(!Array.isArray(m[k])||m[k].length!==n||!m[k].every(v=>Number.isFinite(v)&&v>=(k==='wide'?-1:0)&&v<=1))throw Error('invalid curve '+id+'/'+k);
  out[id]=m;
 }
 return out;
}
export function mouthAt(data,id,T){
 const m=data?.[id];if(!m)return null;
 const p=clamp(T*m.fps,0,m.open.length-1),i=Math.floor(p),j=Math.min(i+1,m.open.length-1),u=p-i;
 return Object.fromEntries(['open','wide','blink'].map(k=>[k,m[k][i]*(1-u)+m[k][j]*u]));
}
