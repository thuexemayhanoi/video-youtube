import assert from 'node:assert/strict';
import * as THREE from 'three';
import {fitCamera} from '../engine/auto-frame.js';
import {applyCam} from '../engine/cams.js';
const box=new THREE.Box3(new THREE.Vector3(-1.6,0,-.2),new THREE.Vector3(1.6,2,.2));
const c={pos:new THREE.Vector3(0,1,3),aim:new THREE.Vector3(0,1,0),fov:40,roll:0,focusDist:3};
for(const aspect of [16/9,9/16]){
 const fit=fitCamera(c,[box],aspect,{padding:.1,maxRetreat:12,maxFov:75});
 const cam=new THREE.PerspectiveCamera(40,aspect,.05,100);applyCam(cam,fit);cam.updateMatrixWorld();
 for(let i=0;i<8;i++){const p=new THREE.Vector3(i&1?box.max.x:box.min.x,i&2?box.max.y:box.min.y,i&4?box.max.z:box.min.z).project(cam);assert(Math.abs(p.x)<=.8001&&Math.abs(p.y)<=.8001);}
 assert.deepEqual(fitCamera(c,[box],aspect,{padding:.1,maxRetreat:12,maxFov:75}),fit);
}
assert.throws(()=>fitCamera(c,[box],.2,{maxRetreat:0,maxFov:40}));
console.log('PASS deterministic head/body framing 16:9 and 9:16; collision/occlusion not certified');
