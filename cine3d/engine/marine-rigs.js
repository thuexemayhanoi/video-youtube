// Deterministic articulated marine rigs; procedural approximations, not species-certified models.
// Body points toward +Z, matching Cine3D's path heading. All deformation is in joint transforms.
import * as THREE from 'three';
import { rng, clamp } from './util.js';

export const MARINE_KINDS=Object.freeze(['fish','shark','jellyfish','squid','whale','eel']);
export const isMarineKind=k=>MARINE_KINDS.includes(k);
const TAU=Math.PI*2;
const group=(p,x=0,y=0,z=0)=>{const g=new THREE.Group();g.position.set(x,y,z);p.add(g);return g;};
const material=(color,other={})=>new THREE.MeshStandardMaterial({color,roughness:.48,...other});
function obj(p,geo,mat,pos=[0,0,0],scale=[1,1,1]){
  const o=new THREE.Mesh(geo,mat);o.position.set(...pos);o.scale.set(...scale);o.castShadow=true;o.receiveShadow=true;p.add(o);return o;
}
const ball=(p,mat,pos,scale)=>obj(p,new THREE.SphereGeometry(1,20,12),mat,pos,scale);
function fin(p,mat,points,thick=.045){
  const shape=new THREE.Shape();shape.moveTo(...points[0]);for(const q of points.slice(1))shape.lineTo(...q);shape.closePath();
  const g=new THREE.ExtrudeGeometry(shape,{depth:thick,bevelEnabled:false});
  return obj(p,g,mat,[0,0,-thick/2]);
}
function taper(p,mat,from,to,r1,r2){
  const a=new THREE.Vector3(...from),b=new THREE.Vector3(...to),d=b.clone().sub(a);
  const o=obj(p,new THREE.CylinderGeometry(r2,r1,d.length(),9),mat,a.clone().add(b).multiplyScalar(.5).toArray());
  o.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),d.normalize());return o;
}
function chain(p,mat,count,len,radius,dir='z'){
  const links=[];let g=p;
  for(let i=0;i<count;i++){
    const rad=radius*(1-i/(count+1)),next=radius*(1-(i+1)/(count+1));
    const q=dir==='z'?[0,0,-len]:[0,-len,0];
    taper(g,mat,[0,0,0],q,rad,next);
    ball(g,mat,[0,0,0],[rad,rad,rad]);
    links.push(g);g=group(g,...q);
  }
  return {links,end:g};
}
function eyes(head,y,z,x,r){
  const m=material('#101721',{roughness:.18}),h=material('#b0d4c9',{roughness:.2});
  for(const sign of [-1,1]){
    ball(head,h,[sign*x,y,z],[r*.9,r,r]);
    ball(head,m,[sign*(x+r*.55),y,z+.02],[r*.58,r*.75,r*.75]);
  }
}
export function makeMarine(look,spec){
  if(!isMarineKind(spec.kind))throw new Error('unknown marine kind');
  const k=spec.kind, s=Number(spec.scale??1);
  if(!Number.isFinite(s)||s<=0||s>100)throw new Error('marine scale must be >0 and <=100');
  const seed=Number(spec.seed??1)>>>0,r=rng(seed);
  const base={fish:'#6caaa7',shark:'#60788b',whale:'#506c80',eel:'#70845f',jellyfish:'#65c6e3',squid:'#a46873'}[k];
  const color=spec.color??spec.colour??base, skin=material(color), pale=material('#c3d0cb');
  const root=new THREE.Group();root.scale.setScalar(s);
  const body=group(root),head=group(body),J={body,head,tail:[],fins:[],tentacles:[]};
  const isGlow=k==='jellyfish'||spec.glow===true;
  const glow=material(spec.glowColor??'#7ee9ff',{emissive:spec.glowColor??'#7ee9ff',emissiveIntensity:isGlow?.7:0,roughness:.45});
  let height=.7;
  if(k==='jellyfish'){
    height=1.25;
    const bellGeo=new THREE.SphereGeometry(1,28,14,0,TAU,0,Math.PI/2);
    J.bell=obj(head,bellGeo,material(color,{transparent:true,opacity:.58,side:THREE.DoubleSide,depthWrite:false,emissive:color,emissiveIntensity:.22}),[0,.35,0],[.65,.46,.65]);
    // Opaque small oral disc keeps a valid V2 focus box without counting transparent glow.
    ball(head,glow,[0,.31,0],[.35,.11,.35]);
    const rim=obj(body,new THREE.TorusGeometry(.55,.024,7,28),glow,[0,.35,0]);rim.rotation.x=Math.PI/2;J.rim=rim;
    for(let i=0;i<8;i++){
      const a=i*TAU/8,p=group(body,.41*Math.cos(a),.28,.41*Math.sin(a));p.rotation.y=a;
      J.tentacles.push(chain(p,glow,6,.19+r()*.04,.027,'y').links);
    }
  }else if(k==='squid'){
    height=.8;
    ball(body,skin,[0,0,-.45],[.37,.38,.92]);
    ball(head,skin,[0,0,.38],[.34,.32,.39]);eyes(head,.08,.45,.29,.09);
    for(const sign of [-1,1]){
      const f=group(body,sign*.23,0,-.78);
      fin(f,skin,[[0,0],[sign*.48,.03],[sign*.17,-.66],[0,-.55]],.06).rotation.x=Math.PI/2;
      J.fins.push(f);
    }
    for(let i=0;i<10;i++){
      const a=i*TAU/10,p=group(head,.21*Math.cos(a),.21*Math.sin(a),.58);
      p.rotation.set(-Math.PI/2,0,a);
      J.tentacles.push(chain(p,skin,i<2?8:5,i<2?.22:.16,.062,'y').links);
    }
  }else if(k==='eel'){
    height=.45;
    ball(head,skin,[0,0,.17],[.18,.20,.35]);eyes(head,.06,.32,.15,.045);
    const t=group(body,0,0,-.05),c=chain(t,skin,12,.19,.19,'z');J.tail=c.links;
    fin(c.end,skin,[[0,0],[-.02,.13],[.02,-.13]],.06);
  }else{
    const whale=k==='whale',shark=k==='shark',L=whale?1.8:shark?1.34:.7,rad=whale?.57:shark?.38:.27;
    height=rad*2+.55;
    ball(body,skin,[0,0,-.15],[rad,rad*.9,L]);
    ball(body,pale,[0,-rad*.45,-.04],[rad*.79,rad*.47,L*.85]);
    ball(head,skin,[0,-.02,L*.69],[rad*.83,rad*.72,L*.47]);
    eyes(head,rad*.12,L*.8,rad*.71,Math.max(.035,rad*.13));
    if(shark){
      const mouth=ball(head,material('#18282c'),[0,-rad*.42,L*.93],[rad*.55,.045,.14]);
      J.jaw=group(head,0,-rad*.4,L*.78);
      ball(J.jaw,pale,[0,-.08,.15],[rad*.64,.08,.28]);
      mouth.scale.y=.035;
    }
    const dorsal=group(body,0,rad*.76,-.10);
    fin(dorsal,skin,[[0,0],[-.12,.05],[-.3,whale?.28:shark?.61:.33],[.3,0]],.05).rotation.y=Math.PI/2;
    for(const sign of [-1,1]){
      const f=group(body,sign*rad*.76,-rad*.3,.1);
      fin(f,skin,[[0,0],[sign*(whale?.95:shark?.64:.37),-.38],[sign*.08,-.58]],.045).rotation.x=Math.PI/2;
      J.fins.push(f);
    }
    const t=group(body,0,0,-L*.83),c=chain(t,skin,3,L*.32,rad*.62);J.tail=c.links;
    // Tail plane: fish and sharks swing laterally; cetacean flukes sweep vertically.
    const tail=fin(c.end,skin,[[0,0],[-.35,.48],[-.52,.14],[-.16,0],[-.52,-.13],[-.35,-.43]],.05);
    tail.rotation.y=-Math.PI/2;
    if(whale){tail.geometry.dispose(); const fluke=new THREE.Shape();fluke.moveTo(0,0);fluke.lineTo(-.74,.16);fluke.lineTo(-.38,-.35);fluke.lineTo(0,-.18);fluke.lineTo(.38,-.35);fluke.lineTo(.74,.16);fluke.closePath();tail.geometry=new THREE.ExtrudeGeometry(fluke,{depth:.045,bevelEnabled:false});tail.rotation.set(Math.PI/2,0,0);}
  }
  root.userData={kind:k,J,S:{...spec,scale:s,seed},height:height*s,marine:true};
  return root;
}
export function poseMarine(ch,st){
  const {kind:k,J,S}=ch.userData,T=Number(st.T)||0,a=st.action||'idle_swim';
  const phase=T*TAU*(a==='attack_surge'?1.6:a==='glide'?.38:k==='whale'?.55:1.0)+(S.seed%997)*.061;
  const amp=a==='attack_surge'?.36:a==='coil'&&k==='eel'?.48:a==='sway'&&k==='eel'?.31:a==='glide'?.09:a==='idle_swim'||a==='idle'?.15:.24;
  const turn=a==='turn_left'?-.19:a==='turn_right'?.19:0;
  const pitch=a==='dive'?.25:a==='rise'?-.25:0;
  J.body.rotation.set(pitch+.045*Math.sin(phase*.6),turn,.045*Math.cos(phase));
  J.body.position.y=.045*Math.sin(phase*.66);
  J.head.rotation.set(clamp(st.look?.pitch??0,-.22,.22),clamp(st.look?.yaw??0,-.3,.3),0);
  for(let i=0;i<J.tail.length;i++){
    const j=J.tail[i],wave=Math.sin(phase-i*.65)*amp*(.65+.4*i/Math.max(1,J.tail.length-1));
    j.rotation.set(k==='whale'?wave:0,k==='whale'?0:wave+turn*.35,0);
  }
  J.fins.forEach((f,i)=>{f.rotation.x=.15*Math.sin(phase+i*Math.PI);f.rotation.z=.09*Math.cos(phase+i*Math.PI);});
  if(J.jaw)J.jaw.rotation.x=a==='attack_surge'?-.25*Math.sin(Math.PI*clamp(st.u??.5)):0;
  if(J.bell){
    const p=1+.11*Math.sin(phase);J.bell.scale.set(.65*p,.46/p,.65*p);J.rim.scale.set(p,p,1);
  }
  J.tentacles.forEach((ls,i)=>ls.forEach((l,j)=>{
    const w=Math.sin(phase*.72-i*.47-j*.62),curl=a==='grab'?.25:a==='coil'?.18:.06;
    // root orientation establishes the arm direction, so do not overwrite it.
    if(j>0)l.rotation.set(w*.11+curl,0,Math.cos(phase*.61+i-j*.4)*.13);
  }));
}
