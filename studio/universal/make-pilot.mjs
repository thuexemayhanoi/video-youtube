import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {bake} from './physics.mjs';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../../cine3d');
const f=JSON.parse(await fs.readFile(path.join(root,'bench/stylized.json'),'utf8'));
f.id='universal-v4-pilot';f.title='V4 camera and physics fixture';f.dur=3;f.fps=24;
for(const v of Object.values(f.blocking)){v.path=v.path.map((p,i)=>[i?3:0,...p.slice(1)]);v.acts=v.acts.map(a=>[0,3,...a.slice(2)]);}
const autoFrame={targets:['juno','pip'],region:'body',padding:.08,maxFov:65,maxRetreat:8};
f.shots=[{t0:0,t1:1.5,type:'static',from:[0,1.3,2.9],aim:[0,1,-.6],fov:38,autoFrame},{t0:1.5,t1:3,type:'move',from:[1.4,1.2,2.7],to:[1.1,1.2,2.7],aim:[0,1,-.6],fov:38,autoFrame}];
const body={id:'ball',shape:'sphere',radius:.22,position:[-.05,2,.1],velocity:[.15,0,0],color:'#ba6829'};
const sim=bake({fps:24,duration:3,bodies:[body]});
f.physicsProps=[{...body,fps:24,...sim.bodies.ball}];f.lines=[];f.sfx=[{t:0,name:'wind',dur:3,gain:.35}];f.titles=[];
const out=path.join(root,'universal-v4-pilot');await fs.mkdir(out,{recursive:true});
await fs.writeFile(path.join(out,'film.json'),JSON.stringify(f,null,2)+'\n');
