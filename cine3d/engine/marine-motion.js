// Generate deterministic 3D paths compatible with main.js blocking tables.
import { rng } from './util.js';
export function school({count=12,seed=1,duration=30,origin=[0,2,0],radius=6,scale=.38,prefix='fish'}={}){
  if(!Number.isInteger(count)||count<1||count>60||!Number.isFinite(duration)||duration<=0||duration>900)throw new Error('invalid school size/duration');
  const r=rng(seed),cast={},blocking={};
  for(let i=0;i<count;i++){
    const id=prefix+'_'+i,phase=2*Math.PI*i/count,spread=.5+r()*1.5,dy=(r()-.5)*1.4;
    cast[id]={kind:'fish',scale:scale*(.8+.4*r()),seed:seed+i,color:['#719eac','#9aaea5','#b4c9c3'][i%3]};
    const path=[],n=Math.max(4,Math.ceil(duration/2));
    for(let j=0;j<=n;j++){
      const t=duration*j/n,a=phase+t*.14;
      path.push([t,origin[0]+Math.sin(a)*(radius+spread),Math.max(.8,origin[1]+dy+.25*Math.sin(a*2)),origin[2]+Math.cos(a)*(radius+spread)]);
    }
    blocking[id]={path,ease:'linear',idle:'idle_swim',acts:[[0,duration,'cruise']]};
  }
  return {cast,blocking};
}
export function orbitPath({duration=30,radius=5,center=[0,2,0],turns=.75,phase=0,vertical=.4}={}){
  const n=Math.max(6,Math.ceil(duration/2));
  return Array.from({length:n+1},(_,i)=>{const t=duration*i/n,a=phase+2*Math.PI*turns*i/n;return [t,center[0]+Math.sin(a)*radius,Math.max(.8,center[1]+vertical*Math.sin(2*a)),center[2]+Math.cos(a)*radius];});
}

// Author-time target/evade path utility; not real-time collision avoidance.
export function directedPath({start=[0,2,0],target=[0,2,5],duration=10,distance=3,evade=false}={}){
  if(!Number.isFinite(duration)||duration<=0||!Number.isFinite(distance)||distance<0)throw new Error('invalid directed path');
  const delta=start.map((x,i)=>target[i]-x),n=Math.hypot(...delta),sign=evade?-1:1;
  const travel=evade?distance:Math.min(distance,n);
  const end=start.map((x,i)=>x+sign*travel*delta[i]/Math.max(n,1e-6));end[1]=Math.max(.8,end[1]);
  return [[0,...start],[duration,...end]];
}
