import fs from 'node:fs/promises';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import {World,Body,Box,Sphere,Plane,Vec3,SAPBroadphase} from 'cannon-es';
// Baked CPU rigid-body transforms; fixed 120Hz substeps for chunk independence.
function number(v,a,b){if(typeof v!=='number'||!Number.isFinite(v)||v<a||v>b)throw Error('invalid numeric field');return v;}
function vec(a){if(!Array.isArray(a)||a.length!==3)throw Error('invalid vector');return new Vec3(...a.map(x=>number(x,-1000,1000)));}
export function bake(spec){
 const fps=spec.fps??30,duration=number(spec.duration,.1,120),n=Math.round(duration*fps);
 if(![24,30,60].includes(fps)||Math.abs(n-duration*fps)>1e-7)throw Error('invalid fps or duration');
 if(!Array.isArray(spec.bodies)||!spec.bodies.length||spec.bodies.length>32)throw Error('1..32 bodies required');
 const world=new World({gravity:vec(spec.gravity??[0,-9.81,0])});world.broadphase=new SAPBroadphase(world);world.solver.iterations=12;
 world.defaultContactMaterial.friction=.45;world.defaultContactMaterial.restitution=.2;
 const ground=new Body({mass:0,shape:new Plane()});ground.quaternion.setFromEuler(-Math.PI/2,0,0);world.addBody(ground);
 const ids=new Set(),rows=[];
 for(const s of spec.bodies){
  if(typeof s.id!=='string'||!/^[a-z0-9_-]{1,64}$/.test(s.id)||ids.has(s.id))throw Error('duplicate/invalid id');ids.add(s.id);
  let shape;if(s.shape==='sphere')shape=new Sphere(number(s.radius,.01,25));else if(s.shape==='box')shape=new Box(vec(s.halfExtents.map(x=>number(x,.01,25))));else throw Error('unsupported shape');
  const b=new Body({mass:number(s.mass??1,0,2000),shape,position:vec(s.position),velocity:vec(s.velocity??[0,0,0])});
  b.angularVelocity.copy(vec(s.angularVelocity??[0,0,0]));b.linearDamping=.02;b.angularDamping=.05;world.addBody(b);rows.push({id:s.id,b,path:[],quaternions:[]});
 }
 const r=x=>{if(!Number.isFinite(x))throw Error('nonfinite simulation');return Math.round(x*1e6)/1e6;};
 for(let i=0;i<=n;i++){for(const q of rows){const b=q.b,t=i/fps;q.path.push([r(t),r(b.position.x),r(b.position.y),r(b.position.z)]);q.quaternions.push([r(t),r(b.quaternion.x),r(b.quaternion.y),r(b.quaternion.z),r(b.quaternion.w)]);}
 if(i<n)for(let k=0;k<120/fps;k++)world.step(1/120);}
 return {schema:1,fps,duration,stepHz:120,bodies:Object.fromEntries(rows.map(q=>[q.id,{path:q.path,quaternions:q.quaternions}]))};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(path.resolve(process.argv[1])).href){
 const [input,out]=process.argv.slice(2);if(!input||!out)throw Error('physics.mjs SPEC.json NEW_OUTPUT.json');
 await fs.writeFile(out,JSON.stringify(bake(JSON.parse(await fs.readFile(input,'utf8'))),null,2),{flag:'wx'});
}
