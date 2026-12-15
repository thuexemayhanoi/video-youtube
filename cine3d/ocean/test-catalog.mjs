import assert from 'node:assert/strict';
import * as THREE from 'three';
import {MARINE_CATALOG,resolveMarine} from '../engine/marine-catalog.js';
import {makeMarine,poseMarine} from '../engine/marine-rigs.js';
assert(Object.keys(MARINE_CATALOG).length>=30);
for(const [species,v] of Object.entries(MARINE_CATALOG)){
 const m=makeMarine(null,{species,kind:v.kind,scale:1,seed:12});
 poseMarine(m,{T:2.1,action:'cruise'});m.updateMatrixWorld(true);
 let meshes=0;m.traverse(o=>{if(o.isMesh){meshes++;assert(o.geometry.attributes.position.count>0);assert(o.matrixWorld.elements.every(Number.isFinite));}});
 assert(meshes>1);assert(!new THREE.Box3().setFromObject(m).isEmpty());
}
assert.throws(()=>resolveMarine({kind:'shark',species:'moon_jelly'}));
console.log('PASS catalog: '+Object.keys(MARINE_CATALOG).length+' procedural variants; not scientific anatomy or render acceptance.');
