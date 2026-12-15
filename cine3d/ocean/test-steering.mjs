import assert from 'node:assert/strict';
import {bakeSchool,applyOceanSchool} from '../engine/ocean-steering.js';
const opts={count:18,duration:12,seed:8,origin:[0,3,0],bounds:[7,2,7],goal:[3,3,-3],predatorPath:[[0,-4,3,0],[12,4,3,0]],obstacles:[{center:[0,1.5,0],radius:1}]};
const a=bakeSchool(opts);assert.deepEqual(a,bakeSchool(opts));assert.notDeepEqual(a,bakeSchool({...opts,seed:9}));
assert.equal(Object.keys(a.cast).length,18);
assert(Number.isFinite(a.metrics.minSeparation));
for(const b of Object.values(a.blocking)){
 assert.equal(b.path[0][0],0);assert.equal(b.path.at(-1)[0],12);
 for(let i=0;i<b.path.length;i++){let p=b.path[i];assert(p.every(Number.isFinite));assert(p[1]>=-7&&p[1]<=7&&p[2]>=1&&p[2]<=5&&p[3]>=-7&&p[3]<=7);if(i)assert(p[0]>b.path[i-1][0]);}
}
assert.throws(()=>bakeSchool({...opts,count:41}));
assert.throws(()=>applyOceanSchool({dur:12,cast:{shoal_0:{}},oceanSchool:opts}));
const f={dur:12,cast:{},blocking:{},oceanSchool:opts};assert.equal(Object.keys(applyOceanSchool(f).cast).length,18);
console.log('PASS steering determinism, finite bounded paths, duplicate-id guard; no claim of mesh collision clearance.');
