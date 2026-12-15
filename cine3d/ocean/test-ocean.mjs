import assert from 'node:assert/strict';
import * as THREE from 'three';
import { OCEAN_SETS } from '../engine/ocean-sets.js';
import { MARINE_KINDS } from '../engine/marine-rigs.js';
import { school, orbitPath } from '../engine/marine-motion.js';
import { OCEAN_CAMERAS, expandOceanShot } from '../engine/ocean-cams.js';
import { SETS } from '../engine/sets.js';
import { makeCharacter, pose } from '../engine/rig.js';
import { LOOKS } from '../engine/looks.js';
import fs from 'node:fs';
const snap=g=>{g.updateMatrixWorld(true);const a=[];g.traverse(o=>a.push(...o.matrixWorld.elements));return a;};
const valid=a=>a.every(Number.isFinite);
const look=LOOKS.photoreal;
for(const k of Object.keys(OCEAN_SETS))for(const mode of ['off','basic','full']){
  const a=OCEAN_SETS[k](look,{seed:11,waterFX:mode});
  a.update(4);const first=snap(a.group);a.update(9);a.update(4);
  assert(valid(first));assert.deepEqual(snap(a.group),first);
}
const acts=['idle_swim','cruise','turn_left','turn_right','dive','rise','attack_surge','pulse','tentacle_drift','grab','glide','coil','sway'];
for(const k of MARINE_KINDS){
  const a=makeCharacter(look,{kind:k,seed:7,scale:1.2});
  assert.equal(a.userData.kind,k);assert(a.userData.J.head);
  for(const action of acts){
    const st={T:1.25,u:.5,action};pose(a,st);const first=snap(a);
    pose(a,{...st,T:9});pose(a,st);assert.deepEqual(snap(a),first);assert(valid(first));
  }
  const box=new THREE.Box3().setFromObject(a);assert(!box.isEmpty());assert(valid([...box.min.toArray(),...box.max.toArray()]));
}
assert.deepEqual(school({seed:2}),school({seed:2}));assert.equal(Object.keys(school({count:12}).cast).length,12);
assert.equal(orbitPath({duration:10}).at(-1)[0],10);assert.throws(()=>school({count:1000}));
for(const k of Object.keys(OCEAN_CAMERAS))assert(expandOceanShot({oceanCamera:k,who:'fish'}).type);
const legacy={type:'static',from:[1,2,3],aim:[0,0,0]};assert.equal(expandOceanShot(legacy),legacy);
for(const k of ['meadow','island','rooftops','kitchen','desk','forest','bamboo'])assert.equal(typeof SETS[k],'function');
for(const id of ['ocean-demo-001','ocean-demo-002','ocean-demo-003','bench-reef','bench-wreck','bench-abyss','bench-surface','bench-species']){
  const f=JSON.parse(fs.readFileSync(new URL(id+'/film.json',import.meta.url)));
  assert(SETS[f.set]);assert.equal(f.shots[0].t0,0);assert.equal(f.shots.at(-1).t1,f.dur);
  f.shots.forEach((s,i)=>{if(i)assert.equal(f.shots[i-1].t1,s.t0);const q=expandOceanShot(s);if(q.type==='follow')assert(f.cast[q.who]);});
  for(const [k,b] of Object.entries(f.blocking)){
    assert(f.cast[k]);assert(b.path.every((p,i)=>p.length===4&&valid(p)&&p[2]>=.8&&(!i||p[0]>b.path[i-1][0])));
    assert.equal(b.path[0][0],0);assert.equal(b.path.at(-1)[0],f.dur);
  }
}
console.log('PASS: all environment/FX configurations, all registered rigs, deterministic pose, school, camera and eight manifests; not visual QA.');
