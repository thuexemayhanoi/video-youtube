import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import {Document,NodeIO} from '@gltf-transform/core';
import {inspectAsset,optimizeAsset} from '../asset.mjs';
import {bake} from '../physics.mjs';
test('GLB validation, license and checksum gates, optimize original triangle',async()=>{
 const d=new Document(),buf=d.createBuffer(),p=d.createAccessor().setType('VEC3').setArray(new Float32Array([0,0,0,1,0,0,0,1,0])).setBuffer(buf);
 d.createScene().addChild(d.createNode().setMesh(d.createMesh().addPrimitive(d.createPrimitive().setAttribute('POSITION',p))));
 const bytes=await new NodeIO().writeBinary(d),m={id:'triangle',license:'ORIGINAL',source:'generated fixture',credit:'Original',rightsReviewed:true,sha256:crypto.createHash('sha256').update(bytes).digest('hex')};
 assert.notEqual((await inspectAsset(bytes,m)).status,'FAIL');
 assert.notEqual((await optimizeAsset(bytes,m)).after.status,'FAIL');
 await assert.rejects(inspectAsset(bytes,{...m,license:'CC-BY-NC-4.0'}));
 await assert.rejects(inspectAsset(bytes,{...m,sha256:'0'.repeat(64)}));
});
test('deterministic physics/contact',()=>{
 const s={fps:30,duration:3,bodies:[{id:'ball',shape:'sphere',radius:.3,position:[0,2,0]}]};
 const a=bake(s);assert.deepEqual(a,bake(s));const p=a.bodies.ball.path;assert.equal(p.length,91);assert(p[8][2]<2);assert(p[90][2]>.24&&p[90][2]<.5);
});
