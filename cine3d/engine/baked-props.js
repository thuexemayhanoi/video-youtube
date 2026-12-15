// Deterministic playback of pre-baked rigid-body transforms.
import * as THREE from 'three';
import {makeMat} from './looks.js';
const valid=(x,min,max)=>typeof x==='number'&&Number.isFinite(x)&&x>=min&&x<=max;
const vec=(a,n,min,max)=>Array.isArray(a)&&a.length===n&&a.every(v=>valid(v,min,max));
export function createBakedProps(spec,scene,look,duration){
 if(spec==null)return ()=>{};
 if(!Array.isArray(spec)||spec.length>32)throw Error('invalid physicsProps count');
 const ids=new Set(),props=spec.map(s=>{
  if(typeof s.id!=='string'||!/^[a-z0-9_-]{1,64}$/.test(s.id)||ids.has(s.id))throw Error('invalid physics prop id');ids.add(s.id);
  const f=s.fps,n=Math.round(duration*f)+1;
  if(![24,30,60].includes(f)||duration>120||Math.abs(duration*f-Math.round(duration*f))>1e-7||!Array.isArray(s.path)||!Array.isArray(s.quaternions)||s.path.length!==n||s.quaternions.length!==n)throw Error('invalid bake length/fps');
  for(let i=0;i<n;i++){const p=s.path[i],q=s.quaternions[i],t=i/f;
   if(!vec(p,4,-1000,1000)||!vec(q,5,-121,121)||Math.abs(p[0]-t)>1e-5||Math.abs(q[0]-t)>1e-5||Math.abs(Math.hypot(...q.slice(1))-1)>1e-4)throw Error('invalid bake sample '+s.id);
  }
  let g;
  if(s.shape==='sphere'&&valid(s.radius,.01,25))g=new THREE.SphereGeometry(s.radius,24,16);
  else if(s.shape==='box'&&vec(s.halfExtents,3,.01,25))g=new THREE.BoxGeometry(...s.halfExtents.map(x=>x*2));
  else throw Error('unsupported prop shape');
  if(s.color!==undefined&&(typeof s.color!=='string'||!/^#[0-9a-f]{6}$/i.test(s.color)))throw Error('invalid color');
  const mesh=new THREE.Mesh(g,makeMat(look,'plastic',s.color??'#b86a29'));mesh.name='baked:'+s.id;mesh.castShadow=true;mesh.receiveShadow=true;scene.add(mesh);return {mesh,s};
 });
 const a=new THREE.Quaternion(),b=new THREE.Quaternion();
 return T=>{for(const {mesh,s} of props){const z=Math.max(0,Math.min(s.path.length-1,T*s.fps)),i=Math.floor(z),j=Math.min(i+1,s.path.length-1),u=z-i,p=s.path[i],q=s.path[j];
  mesh.position.set(p[1]+(q[1]-p[1])*u,p[2]+(q[2]-p[2])*u,p[3]+(q[3]-p[3])*u);
  a.set(...s.quaternions[i].slice(1)).normalize();b.set(...s.quaternions[j].slice(1)).normalize();mesh.quaternion.copy(a).slerp(b,u);
 }};
}
