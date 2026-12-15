// Local GLB intake. No remote resources; never overwrite originals.
import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import {pathToFileURL} from 'node:url';
import validator from 'gltf-validator';
import {NodeIO} from '@gltf-transform/core';
import {dedup,prune} from '@gltf-transform/functions';
const digest=b=>crypto.createHash('sha256').update(b).digest('hex');
const allowed=new Set(['CC0-1.0','CC-BY-4.0','MIT','Apache-2.0','BSD-3-Clause','ORIGINAL']);
export async function inspectAsset(bytes,m){
 const b=Buffer.from(bytes);
 if(!m||typeof m.id!=='string'||!/^[a-z0-9_-]{1,80}$/.test(m.id)||!allowed.has(m.license)||!m.source?.trim()||!m.credit?.trim()||m.rightsReviewed!==true||m.sha256!==digest(b))throw Error('asset rights, source or checksum invalid');
 if(b.length<28||b.length>64*1024*1024||b.readUInt32LE(0)!==0x46546c67||b.readUInt32LE(4)!==2||b.readUInt32LE(8)!==b.length||b.readUInt32LE(16)!==0x4e4f534a)throw Error('invalid GLB');
 const n=b.readUInt32LE(12);if(n<2||20+n>b.length)throw Error('invalid JSON length');
 const j=JSON.parse(b.subarray(20,20+n));
 if([...(j.buffers||[]),...(j.images||[])].some(x=>Object.hasOwn(x,'uri')))throw Error('external/data URI resources rejected');
 const validation=await validator.validateBytes(new Uint8Array(b),{uri:m.id+'.glb',format:'glb',writeTimestamp:false,maxIssues:0});
 return {id:m.id,sha256:digest(b),bytes:b.length,license:m.license,source:m.source,credit:m.credit,status:validation.issues.numErrors?'FAIL':validation.issues.numWarnings?'WARN':'PASS',stats:{meshes:j.meshes?.length??0,animations:j.animations?.length??0,skins:j.skins?.length??0,textures:j.textures?.length??0,extensions:j.extensionsUsed||[]},validation};
}
export async function optimizeAsset(bytes,m){
 const before=await inspectAsset(bytes,m);
 if(before.status==='FAIL'||before.stats.extensions.length)throw Error('invalid or extension-bearing asset; separate review required');
 const io=new NodeIO(),doc=await io.readBinary(new Uint8Array(bytes));
 await doc.transform(dedup(),prune({keepAttributes:true,keepLeaves:true,keepSolidTextures:true}));
 const result=Buffer.from(await io.writeBinary(doc)),meta={...m,sha256:digest(result)},after=await inspectAsset(result,meta);
 if(after.status==='FAIL'||before.stats.animations!==after.stats.animations||before.stats.skins!==after.stats.skins)throw Error('optimization changed animation/skin count or failed validation');
 return {bytes:result,meta,before,after,review:'PENDING_VISUAL_COMPARISON'};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(path.resolve(process.argv[1])).href){
 const [cmd,input,rights,out]=process.argv.slice(2);
 if(!['inspect','optimize'].includes(cmd)||!input||!rights||!out)throw Error('asset.mjs inspect|optimize INPUT.glb RIGHTS.json NEW_OUTPUT_DIR');
 const bytes=await fs.readFile(input),m=JSON.parse(await fs.readFile(rights,'utf8'));
 const r=cmd==='inspect'?await inspectAsset(bytes,m):await optimizeAsset(bytes,m);
 await fs.mkdir(out);
 if(cmd==='optimize'){
  await fs.writeFile(path.join(out,'optimized.glb'),r.bytes,{flag:'wx'});
  await fs.writeFile(path.join(out,'rights.json'),JSON.stringify(r.meta,null,2),{flag:'wx'});
 }
 await fs.writeFile(path.join(out,'report.json'),JSON.stringify(cmd==='inspect'?r:{before:r.before,after:r.after,review:r.review},null,2),{flag:'wx'});
 if(r.status==='FAIL')process.exitCode=1;
}
