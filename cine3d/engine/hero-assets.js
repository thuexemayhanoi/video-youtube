// Local, hash-checked original GLB assets only. No URL supplied by film manifests.
// Embedded glTF data and deterministic morph sampling support out-of-order V2 chunks.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
const base='/ocean/assets/';
export async function loadHeroAsset(spec){
 if(spec.asset!=='hero_shark_v3'||spec.kind!=='shark')throw Error('unapproved marine asset');
 const index=await fetch(base+'hero-assets.json');if(!index.ok)throw Error('run tools/build_hero_shark.py first');
 const reg=(await index.json()).assets[spec.asset];
 if(!reg||reg.file!=='hero-shark-v3.glb'||!/^[a-f0-9]{64}$/.test(reg.sha256)||reg.kind!==spec.kind)throw Error('invalid hero asset registry');
 const r=await fetch(base+reg.file);if(!r.ok)throw Error('missing local GLB');
 const bytes=await r.arrayBuffer();if(bytes.byteLength!==reg.bytes||bytes.byteLength>4*1024*1024)throw Error('GLB size mismatch');
 const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),n=>n.toString(16).padStart(2,'0')).join('');
 if(hash!==reg.sha256)throw Error('hero GLB hash mismatch');
 const v=new DataView(bytes);
 if(v.getUint32(0,true)!==0x46546c67||v.getUint32(4,true)!==2||v.getUint32(8,true)!==bytes.byteLength||v.getUint32(16,true)!==0x4e4f534a)throw Error('invalid GLB');
 const j=JSON.parse(new TextDecoder().decode(bytes.slice(20,20+v.getUint32(12,true))));
 if([...j.buffers||[],...j.images||[]].some(x=>x.uri!==undefined)||j.extensionsRequired?.length)throw Error('external resources/extensions rejected');
 const g=await new GLTFLoader().parseAsync(bytes,base),root=new THREE.Group(),model=g.scene;
 const s=Number(spec.scale??1);if(!Number.isFinite(s)||s<=0||s>20)throw Error('invalid hero scale');
 root.scale.setScalar(s);root.add(model);
 const morphs=[];model.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;if(o.morphTargetInfluences?.length===2)morphs.push(o);}});
 const head=model.getObjectByName(reg.head);
 if(!head||!morphs.length)throw Error('missing head or swim morphs');
 root.userData={kind:'shark',marine:true,heroAsset:true,J:{head,body:model},height:.15*s,S:spec,morphs};
 return root;
}
export function poseHeroAsset(ch,st){
 const {J,S,morphs}=ch.userData,T=Number(st.T)||0,a=st.action||'cruise';
 const hz=a==='attack_surge'?1.35:a==='idle_swim'?.48:.69;
 const phi=2*Math.PI*hz*T+(Number(S.seed??0)%997)*.037;
 const gain=a==='attack_surge'?1:a==='idle_swim'?.46:.71;
 for(const mesh of morphs){mesh.morphTargetInfluences[0]=Math.sin(phi)*gain;mesh.morphTargetInfluences[1]=Math.cos(phi)*gain;}
 J.body.rotation.set((a==='dive'?.15:a==='rise'?-.15:0)+.012*Math.sin(phi),.023*Math.sin(phi),.024*Math.cos(phi*.5));
 J.body.position.y=.035*Math.sin(phi*.65);
}
