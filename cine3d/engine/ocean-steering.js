// Independent fixed-step steering for documentary shots. No external AI library.
// Bake paths before rendering; seeking any frame or distributing chunks is deterministic.
import {rng,clamp,keys} from './util.js';
const sub=(a,b)=>a.map((v,i)=>v-b[i]), add=(a,b)=>a.map((v,i)=>v+b[i]);
const scale=(a,s)=>a.map(v=>v*s), norm=a=>Math.hypot(...a);
const unit=a=>scale(a,1/Math.max(1e-9,norm(a)));
const cap=(a,m)=>scale(a,Math.min(1,m/Math.max(1e-9,norm(a))));
const vec=a=>Array.isArray(a)&&a.length===3&&a.every(Number.isFinite);
const pathAt=(p,t)=>keys(p,t,x=>x);
export function bakeSchool(o={}){
  const {count=16,seed=1,duration=30,origin=[0,3,0],bounds=[8,2.2,8],prefix='shoal',speed=1.25,
    radius=2.4,spacing=.62,scale:fishScale=.28,goal=[4,3,-4],predatorPath=null,obstacles=[],species='silver_schoolfish'}=o;
  if(!Number.isInteger(count)||count<1||count>40||!Number.isFinite(duration)||duration<=0||duration>120||
     !vec(origin)||!vec(bounds)||!vec(goal)||bounds.some(x=>x<1)||origin[1]-bounds[1]<.65||
     !Number.isFinite(speed)||speed<=0||speed>4||!Number.isFinite(radius)||radius<=0||radius>10||
     !Number.isFinite(spacing)||spacing<=0||spacing>2||!Number.isFinite(fishScale)||fishScale<=0||fishScale>2||
     !/^[A-Za-z][A-Za-z0-9_-]{0,31}$/.test(prefix))throw Error('invalid school settings');
  if(!Array.isArray(obstacles)||obstacles.length>24||obstacles.some(x=>!vec(x.center)||!Number.isFinite(x.radius)||x.radius<=0))throw Error('invalid obstacle spheres');
  if(predatorPath&&(!Array.isArray(predatorPath)||!predatorPath.length||predatorPath.some((p,i)=>p.length!==4||!p.every(Number.isFinite)||(i&&p[0]<=predatorPath[i-1][0]))))throw Error('invalid predator path');
  const predator=predatorPath?.map(p=>[p[0],p.slice(1)]);
  const r=rng(seed>>>0),cast={},blocking={},positions=[],velocities=[],paths=[],ids=[];
  const round=(x)=>+x.toFixed(4);
  function constrain(p){return p.map((x,i)=>clamp(x,origin[i]-bounds[i],origin[i]+bounds[i]));}
  for(let i=0;i<count;i++){
    const a=i*2.3999632297,rad=Math.sqrt((i+.5)/count)*Math.min(radius,bounds[0]*.8,bounds[2]*.8);
    const p=constrain(add(origin,[Math.sin(a)*rad,(r()-.5)*Math.min(1.4,bounds[1]),Math.cos(a)*rad]));
    const id=prefix+'_'+i;ids.push(id);positions.push(p);velocities.push(scale(unit([.7+(r()-.5)*.6,(r()-.5)*.24,-.6+(r()-.5)*.6]),speed*.7));
    paths.push([[0,...p.map(round)]]);
    cast[id]={kind:'fish',species,scale:fishScale*(.82+.36*r()),seed:seed+i,color:['#88aab2','#a6b7a5','#718f9f'][i%3]};
  }
  const n=Math.ceil(duration/.2),dt=duration/n;
  let minSeparation=Infinity;
  for(let k=1;k<=n;k++){
    const t=k*dt, predatorPos=predator?pathAt(predator,t):null;
    // Sample all old states before advancing any fish: no iteration-order integration dependency.
    const vNext=positions.map((p,i)=>{
      let sep=[0,0,0],align=[0,0,0],center=[0,0,0],neighbors=0;
      for(let j=0;j<count;j++){
        if(i===j)continue;
        const d=sub(p,positions[j]),l=norm(d);
        minSeparation=Math.min(minSeparation,l);
        if(l<radius){neighbors++;align=add(align,velocities[j]);center=add(center,positions[j]);}
        if(l<spacing*1.7&&l>1e-6)sep=add(sep,scale(unit(d),(spacing*1.7-l)/spacing));
      }
      const movingGoal=add(goal,[2.2*Math.sin(t*.16),.35*Math.sin(t*.39),2*Math.cos(t*.13)]);
      let steer=add(scale(unit(sub(movingGoal,p)),.7),scale(sep,2.3));
      if(neighbors){steer=add(steer,scale(sub(scale(align,1/neighbors),velocities[i]),.55));steer=add(steer,scale(sub(scale(center,1/neighbors),p),.36));}
      if(predatorPos){const d=sub(p,predatorPos),l=norm(d);if(l<5)steer=add(steer,scale(unit(d),(5-l)*1.35));}
      for(const ob of obstacles){const d=sub(p,ob.center),l=norm(d);if(l<ob.radius+1.4)steer=add(steer,scale(unit(d),(ob.radius+1.4-l)*2.8));}
      for(let j=0;j<3;j++){
        const lim=bounds[j],q=(p[j]-origin[j])/lim;
        if(Math.abs(q)>.65)steer[j]-=Math.sign(q)*(Math.abs(q)-.65)*5;
      }
      steer[1]+=.1*Math.sin(t*.7+i);
      let v=add(velocities[i],scale(cap(steer,3.2),dt));
      v=cap(v,predatorPos&&norm(sub(p,predatorPos))<3?speed*1.7:speed);
      if(norm(v)<.25)v=scale(unit(sub(movingGoal,p)),.25);
      return v;
    });
    for(let i=0;i<count;i++){
      velocities[i]=vNext[i];
      positions[i]=constrain(add(positions[i],scale(velocities[i],dt)));
      if(k%3===0||k===n)paths[i].push([k===n?duration:round(t),...positions[i].map(round)]);
    }
  }
  for(let i=0;i<count;i++)blocking[ids[i]]={path:paths[i],ease:'linear',idle:'idle_swim',acts:[[0,duration,'cruise']]};
  return {cast,blocking,metrics:{minSeparation:count===1?null:round(minSeparation),simulationSteps:n,count}};
}
export function applyOceanSchool(film){
  if(!film.oceanSchool)return film;
  const specs=Array.isArray(film.oceanSchool)?film.oceanSchool:[film.oceanSchool];
  if(specs.length>2)throw Error('at most two baked schools per scene');
  film.cast={...film.cast};film.blocking={...film.blocking};
  for(const spec of specs){
    const result=bakeSchool({...spec,duration:film.dur});
    for(const id of Object.keys(result.cast)){
      if(film.cast[id]||film.blocking[id])throw Error('duplicate school id '+id);
      film.cast[id]=result.cast[id];film.blocking[id]=result.blocking[id];
    }
  }
  return film;
}
