// Deterministic articulated marine rigs; procedural approximations, not species-certified models.
// Body points toward +Z, matching Cine3D's path heading. All deformation is in joint transforms.
import * as THREE from 'three';
import { rng, clamp } from './util.js';
import {resolveMarine} from './marine-catalog.js';
import {smoothMarineBody} from './marine-body.js';

export const MARINE_KINDS=Object.freeze(['fish','shark','jellyfish','squid','whale','eel','ray','octopus','turtle','mosasaur','rov']);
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
  spec=resolveMarine(spec);
  if(!isMarineKind(spec.kind))throw new Error('unknown marine kind');
  const k=spec.kind, s=Number(spec.scale??1);
  if(!Number.isFinite(s)||s<=0||s>100)throw new Error('marine scale must be >0 and <=100');
  const seed=Number(spec.seed??1)>>>0,r=rng(seed);
  const base={fish:'#6caaa7',shark:'#60788b',whale:'#506c80',eel:'#70845f',jellyfish:'#65c6e3',squid:'#a46873',ray:'#536c7b',octopus:'#ad7768',turtle:'#6c805c',mosasaur:'#5d7d77',rov:'#e3b542'}[k];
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
  }else if(k==='rov'){
    height=.9;
    const metal=material('#343e46',{metalness:.5,roughness:.46}),lampMat=material('#ebf8ff',{emissive:'#c6ecff',emissiveIntensity:1.5});
    obj(body,new THREE.BoxGeometry(.84,.45,1.05),skin,[0,.1,0]);
    for(const x of [-.52,.52])for(const y of [-.17,.42])obj(body,new THREE.BoxGeometry(.055,.055,1.25),metal,[x,y,0]);
    for(const x of [-.49,.49]){
      obj(body,new THREE.CylinderGeometry(.16,.16,.4,16),metal,[x,.12,-.41]).rotation.x=Math.PI/2;
      const motor=group(body,x,.12,-.63);obj(motor,new THREE.BoxGeometry(.23,.034,.04),skin);obj(motor,new THREE.BoxGeometry(.034,.23,.04),skin);(J.motors??=[]).push(motor);
      ball(head,lampMat,[x*.72,.19,.57],[.08,.08,.055]);
    }
    ball(head,metal,[0,.13,.59],[.18,.16,.1]);
    ball(head,material('#37596b',{roughness:.12,metalness:.28}),[0,.13,.67],[.11,.11,.045]);
    const light=new THREE.SpotLight('#ccefff',16,14,Math.PI*.19,.7,2);
    light.position.set(0,.18,.6);light.target.position.set(0,-.55,5);body.add(light,light.target);J.lamp=light;
    obj(body,new THREE.BoxGeometry(.07,.34,.07),metal,[0,.57,-.28]);
  }else if(k==='ray'){
    height=.65;
    ball(head,skin,[0,.04,.28],[.42,.18,.65]);eyes(head,.12,.48,.27,.052);
    ball(body,skin,[0,0,-.08],[.52,.12,.8]);ball(body,pale,[0,-.095,-.08],[.39,.045,.66]);
    for(const sign of [-1,1]){
      const f=group(body,sign*.29,0,.05);
      fin(f,skin,[[0,.52],[sign*.65,.35],[sign*1.55,-.14],[sign*.63,-.6],[0,-.66]],.055).rotation.x=-Math.PI/2;
      J.fins.push(f);
    }
    J.tail=chain(group(body,0,0,-.63),skin,7,.24,.062,'z').links;
  }else if(k==='octopus'){
    height=.9;
    ball(head,skin,[0,.44,-.18],[.42,.63,.46]);ball(head,skin,[0,.03,.19],[.36,.28,.32]);eyes(head,.14,.27,.29,.075);
    if(spec.ears)for(const sign of [-1,1]){const f=group(head,sign*.32,.59,-.06);ball(f,skin,[sign*.18,0,0],[.25,.14,.12]);J.fins.push(f);}
    for(let i=0;i<8;i++){const a=i*TAU/8,p=group(body,.23*Math.cos(a),-.08,.23*Math.sin(a));p.rotation.y=a;
      const c=chain(p,skin,7,.19,.075,'y');J.tentacles.push(c.links);}
  }else if(k==='turtle'){
    height=.72;
    const shell=material('#556b4a',{roughness:.76});
    ball(body,shell,[0,.13,-.07],[.65,.35,.84]);ball(body,pale,[0,-.1,-.07],[.57,.14,.7]);
    for(let i=0;i<7;i++){const a=i*TAU/7;ball(body,skin,[.33*Math.cos(a),.36,-.06+.47*Math.sin(a)],[.16,.047,.19]);}
    ball(head,skin,[0,.025,.73],[.2,.19,.32]);eyes(head,.08,.83,.17,.044);
    for(const sign of [-1,1])for(const z of [.38,-.6]){const f=group(body,sign*.46,-.02,z);ball(f,skin,[sign*.26,0,-.13],[.39,.08,z>0?.29:.19]);J.fins.push(f);}
  }else if(k==='mosasaur'){
    height=.9;
    J.smooth=smoothMarineBody({length:1.5,radius:.39,kind:'shark',color,seed,shape:spec.shape});body.add(J.smooth);
    ball(head,skin,[0,.03,1.12],[.24,.21,.68]);eyes(head,.11,1.12,.21,.06);
    J.jaw=group(head,0,-.16,1);ball(J.jaw,pale,[0,-.035,.3],[.19,.07,.55]);
    for(const sign of [-1,1])for(const z of [.56,-.65]){const f=group(body,sign*.29,-.12,z);ball(f,skin,[sign*.34,0,-.14],[.43,.07,.21]);J.fins.push(f);}
    const c=chain(group(body,0,0,-1.15),skin,5,.27,.21,'z');J.tail=c.links;
    fin(c.end,skin,[[0,0],[-.28,.35],[-.48,.05],[-.2,-.4]],.045).rotation.y=-Math.PI/2;
  }else if(k==='eel'){
    height=.45;
    ball(head,skin,[0,0,.17],[.18,.20,.35]);eyes(head,.06,.32,.15,.045);
    const t=group(body,0,0,-.05),c=chain(t,skin,12,.19,.19,'z');J.tail=c.links;
    fin(c.end,skin,[[0,0],[-.02,.13],[.02,-.13]],.06);
  }else{
    const whale=k==='whale',shark=k==='shark',L=whale?1.8:shark?1.34:.7,rad=whale?.57:shark?.38:.27;
    height=rad*2+.55;
    J.smooth=smoothMarineBody({length:L,radius:rad,kind:k,color,pattern:spec.pattern,seed,shape:[spec.shape[0],spec.shape[1],1],squareHead:spec.squareHead});body.add(J.smooth);
    // Small overlapping snout at the front supports eye positioning and head-box QA.
    ball(head,skin,[0,-.02,L*.79],[rad*.52,rad*.48,L*.26]);
    eyes(head,rad*.12,L*.79,rad*.46,Math.max(.025,rad*.10));
    if(spec.hammer){ball(head,skin,[0,.03,L*.84],[rad*1.7,rad*.28,L*.18]);eyes(head,.04,L*.84,rad*1.53,rad*.12);}
    if(spec.lure){taper(head,skin,[0,rad*.3,L*.76],[0,rad*1.3,L*.98],.025,.013);ball(head,material('#d5f8b7',{emissive:'#a8ed8b',emissiveIntensity:1.7}),[0,rad*1.3,L*.98],[.048,.048,.048]);}
    if(spec.lights)for(let j=0;j<6;j++)for(const side of [-1,1])ball(body,material('#8ad3f3',{emissive:'#9bdcfa',emissiveIntensity:.85}),[side*rad*.75,-rad*.27,(j-2.5)*L*.24],[.024,.024,.024]);
    if(spec.spines)for(let j=0;j<7;j++)taper(body,skin,[0,rad*.5,L*(.55-j*.15)],[0,rad*(1.5-j*.06),L*(.42-j*.17)],.019,.004);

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
  if(k!=='fish'&&k!=='shark'&&k!=='whale'&&k!=='mosasaur')body.scale.set(...spec.shape);
  else body.scale.z=spec.shape[2];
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
  if(k==='rov'){J.body.rotation.set(.025*Math.sin(T*.8),0,.02*Math.sin(T*.65));J.motors.forEach((m,i)=>m.rotation.z=(i?1:-1)*T*16);}
  J.head.rotation.set(clamp(st.look?.pitch??0,-.22,.22),clamp(st.look?.yaw??0,-.3,.3),0);
  for(let i=0;i<J.tail.length;i++){
    const j=J.tail[i],wave=Math.sin(phase-i*.65)*amp*(.65+.4*i/Math.max(1,J.tail.length-1));
    j.rotation.set(k==='whale'?wave:0,k==='whale'?0:wave+turn*.35,0);
  }
  if(J.smooth){J.smooth.morphTargetInfluences[0]=Math.sin(phase)*amp*2;J.smooth.morphTargetInfluences[1]=Math.cos(phase)*amp*2;}
  J.fins.forEach((f,i)=>{f.rotation.x=.15*Math.sin(phase+i*Math.PI);f.rotation.z=(k==='ray'?.32:k==='turtle'?.24:.09)*Math.cos(phase+i*Math.PI);});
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
