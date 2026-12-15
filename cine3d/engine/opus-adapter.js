// Opt-in Opus3D adapter; old kid/bot/horse paths are retained.
import * as THREE from 'three';
import {makeAdult,ROLES,ADULT_FACES,AP} from './opus-adult.js';
import {makeGeo} from './opus-geo.js';
import {makeSet} from './opus-court.js';
import {makeMat,addOutline} from './looks.js';
import {clamp} from './util.js';
const contexts=new WeakMap();
function context(look,scene){
 const shading=({celshaded:'toon',lowpoly:'flat',claymation:'clay'})[look.id]||'smooth';
 const P={shading,detail:Math.max(.5,Math.min(1,look.seg??1)),light:{env:look.env??0}};
 const aliases={ceramic:'plastic',gold:'metal',thatch:'cloth',bark:'wood',leaf:'foliage',mud:'ground',beak:'dark'};
 const materials=new Map();
 function M(kind,color,o={}){
  const key=JSON.stringify([kind,color,o]);
  if(materials.has(key))return materials.get(key);
  const m=makeMat(look,aliases[kind]||kind,color,o);
  if(kind==='gold'&&m.isMeshStandardMaterial){m.metalness=.65;m.roughness=.4;}
  if(o.emissive&&m.emissive){m.emissive.set(color);m.emissiveIntensity=Number(o.emissive);}
  if(o.fog===false)m.fog=false;
  materials.set(key,m);return m;
 }
 if(shading==='toon')M.grad=M('cloth','#ffffff').gradientMap;
 const apply=(g,o)=>{if(o.p)g.position.set(...o.p);if(o.r)g.rotation.set(...o.r);if(o.s!=null)Array.isArray(o.s)?g.scale.set(...o.s):g.scale.setScalar(o.s);if(o.name)g.name=o.name;if(o.parent)o.parent.add(g);return g;};
 const group=(o={})=>apply(new THREE.Group(),o);
 const mk=(geometry,material,o={})=>{const mesh=apply(new THREE.Mesh(geometry,material),o);mesh.castShadow=o.cast!==false;mesh.receiveShadow=o.recv!==false;if(look.outline&&o.outline!==false)addOutline(mesh,look.outline*(o.ow??.65));return mesh;};
 return {P,G:makeGeo(P),M,group,mk,scene};
}
export function makeAdultCharacter(look,spec){
 const role=spec.role||'quynh',scale=Number(spec.scale??1);
 if(!Object.hasOwn(ROLES,role)||!Number.isFinite(scale)||scale<.25||scale>4)throw Error('invalid adult role/scale');
 let S=contexts.get(look);if(!S){S=context(look,new THREE.Group());contexts.set(look,S);}
 const a=makeAdult(S,{...spec,role,name:spec.id});
 const root=new THREE.Group();root.name=spec.id||role;root.scale.setScalar(scale);root.add(a.root);
 const height=new THREE.Box3().setFromObject(root).max.y;
 root.userData={kind:'adult',J:a.J,S:{...spec,scale},height,adult:a};return root;
}
const facial={neutral:'neutral',happy:'savor',joy:'savor',sad:'sheepish',angry:'impatient',surprised:'stunned',scared:'stunned',determined:'neutral',curious:'curious'};
export function poseAdultCharacter(ch,st){
 const a=ch.userData.adult,T=st.T??0,action=st.action||'idle';
 let p=AP.stand(T);
 if(action==='walk'||action==='run')p=AP.walk((st.dist??T)/.68,action==='run'?1.18:.9);
 if(action==='clasp'||action==='bow')p=AP.merge(p,AP.clasp);
 if(action==='offer'||action==='talk')p=AP.merge(p,AP.offerR);
 if(action==='sit'||ch.userData.S.seated)p=AP.merge(p,AP.seatRest);
 if(action==='bow')p=AP.merge(p,{head:[.22,0,0],spine:[.17,0,0]});
 if(st.look)p.head=[(p.head?.[0]??0)+clamp(st.look.pitch,-.35,.35),(p.head?.[1]??0)+clamp(st.look.yaw,-.6,.6),p.head?.[2]??0];
 a.pose(p);
 const seed=st.seed??1,period=3.3+(seed%5)*.37,ph=(T+seed*.71)%period,blink=ph<.14?Math.sin(ph/.14*Math.PI):0;
 const F={...ADULT_FACES[facial[st.exprName]||'neutral'],blink:Math.max(blink,st.mouth?.blink??0),talk:st.mouth?clamp(st.mouth.open):st.talk?(.2+.6*Math.abs(Math.sin(T*13+seed))):0};
 if(st.mouth)F.open=0;
 if(st.look){F.lookX=clamp(st.look.yaw*2,-1,1);F.lookY=clamp(-st.look.pitch*2,-1,1);}
 a.face(F);a.F.mouth.g.scale.x=1+(st.mouth?.wide??0)*.24;
}
export function makeCourtSet(look,options={}){
 const container=new THREE.Group(),S=context(look,container),set=makeSet(S,{railGap:options.railGap!==false,skyCol:options.skyCol});
 const props={};for(const k of ['mam','riceBowl','handBowl','chopsTray','chopsticks','jar'])if(set[k]?.isObject3D)props[k]={group:set[k]};
 return {group:container,props,anchors:{},bg:'#b7bec0',fog:{color:'#b7bec0',near:14,far:60},light:{sky:'#e6dbbd',ground:'#594638',fill:.92,sun:'#ffdfa9',sunI:2.4,sunDir:[5,8,3],rim:'#b4d9df',rimI:.7,shadowExtent:9},update(T){set.smoke(T);for(const l of set.lanterns)l.light.intensity=.24+.035*Math.sin(T*2.1);}};
}
