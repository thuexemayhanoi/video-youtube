// Lightweight, deterministic ocean environments for Cine3D V2. Original procedural geometry.
import * as THREE from 'three';
import { rng } from './util.js';
import { oceanMaterial, surfaceLayer } from './ocean-optics.js';
import {buildCinematicWreck,sedimentMaterial} from './ocean-wreck-v3.js';
import {buildDetailedReef} from './ocean-reef-v3.js';

const CONFIG = {
  reef_shallows: ['#146d87', '#719b8e', 4, 34, 2.6, true],
  kelp_forest: ['#18555b', '#445d45', 3, 28, 1.9, true],
  open_ocean: ['#17476d', '#32465d', 5, 48, 1.5, true],
  twilight_zone: ['#102e4b', '#293949', 3, 30, 1.15, false],
  abyss_plain: ['#071725', '#344253', 2, 25, .85, false],
  hydrothermal_vents: ['#0c2029', '#41484b', 2, 25, 1.25, false],
  shipwreck_site: ['#123b48', '#59645d', 3, 32, 1.65, false],
  ocean_trench: ['#081824', '#35444c', 2, 29, .95, false],
  sunken_city: ['#17414d', '#666e63', 3, 35, 1.7, false],
  surface_weather: ['#536e84', '#36576b', 9, 75, 2.0, true],
};
const mat = (color, roughness=.82) => new THREE.MeshStandardMaterial({color, roughness});
function mesh(g, geo, m, p, s) {
  const x=new THREE.Mesh(geo,m); x.position.set(...p); if(s)x.scale.set(...s);
  x.receiveShadow=true; g.add(x); return x;
}
export function oceanSet(name, look, options={}) {
  const [bg,ground,near,far,sunI,shallow]=CONFIG[name];
  const G=new THREE.Group(), r=rng(Number(options.seed??741)>>>0), props={};
  const mode=options.waterFX??'basic';
  if(!['off','basic','full'].includes(mode))throw new Error('invalid waterFX');
  const movers=[], beams=[], drifting=[], optics=[];
  let surface=null,cinematicWreck=null;
  const cinema=name==='shipwreck_site'&&options.cinematicWreck===true;
  const reef=name==='reef_shallows'&&options.cinematicReef===true;
  const improved=options.oceanV2!==false;
  const rock=new THREE.IcosahedronGeometry(1,1);
  const floor=new THREE.PlaneGeometry(90,90,(cinema||reef)?90:24,(cinema||reef)?90:24);
  floor.rotateX(-Math.PI/2);
  const v=floor.attributes.position;
  for(let i=0;i<v.count;i++)v.setY(i,-.22+.19*Math.sin(v.getX(i)*.23)*Math.cos(v.getZ(i)*.29)+(cinema?.024*Math.sin(v.getX(i)*1.9+v.getZ(i)*2.3):0));
  floor.computeVertexNormals();
  const floorMat=(cinema||reef)?sedimentMaterial(options.seed??741):mat(ground);
  if(improved&&mode!=='off')optics.push(oceanMaterial(floorMat,{caustic:shallow?(mode==='full'?.55:.28):.02,absorption:shallow?.018:.045,waterColor:bg}));
  mesh(G,floor,floorMat,[0,-.4,0]);
  const stone=mat(name==='hydrothermal_vents'?'#41484b':'#46585e');
  if(name!=='open_ocean')for(let i=0;i<34;i++){
    const x=(r()-.5)*45,z=(r()-.5)*45;
    if(Math.hypot(x,z)<4)continue;
    const a=.3+r()*1.25;
    const o=mesh(G,rock,stone,[x,-.3,z],[a,a*(.35+r()*.6),a]);
    o.rotation.y=r()*6.28;
  }
  if(reef)buildDetailedReef(G,options.seed??741);
  else if(name==='reef_shallows'){
    const colors=['#d76e57','#c49353','#a86ca5','#d1b18d'].map(c=>mat(c));
    const twig=new THREE.CylinderGeometry(.06,.12,1,7);
    for(let i=0;i<18;i++){
      const x=(r()-.5)*28,z=(r()-.5)*26;
      if(Math.hypot(x,z)<3)continue;
      for(let j=0;j<4;j++){
        const o=mesh(G,twig,colors[i%4],[x+(j-1.5)*.24,.2+r()*.25,z],[1,.7+r()*.75,1]);
        o.rotation.z=(j-1.5)*.25;
      }
    }
  }
  if(name==='kelp_forest'){
    const leaf=mat('#577d43'), geo=new THREE.SphereGeometry(1,10,6);
    for(let i=0;i<20;i++){
      const x=(r()-.5)*32,z=(r()-.5)*32;
      if(Math.hypot(x,z)<3)continue;
      const k=new THREE.Group(); k.position.set(x,-.4,z); G.add(k);
      const height=2+r()*4;
      for(let j=0;j<5;j++){
        const o=mesh(k,geo,leaf,[(j%2?1:-1)*.24,height*(j+.5)/5,0],[.35,height*.16,.08]);
        o.rotation.z=(j%2?1:-1)*.4;
      }
      movers.push({o:k,phase:r()*6.28});
    }
  }
  if(cinema)cinematicWreck=buildCinematicWreck(G,options.seed??741);
  else if(name==='shipwreck_site'){
    const hull=new THREE.Group(); G.add(hull); hull.position.set(0,.4,-5); hull.rotation.z=.12;
    const rust=mat('#665747'), iron=mat('#394747');
    const bottom=mesh(hull,new THREE.CylinderGeometry(1.3,1.0,8,16,1,true,0,Math.PI),rust,[0,.1,0]);
    bottom.rotation.set(Math.PI/2,0,Math.PI);
    for(const x of [-1.25,1.25])mesh(hull,new THREE.BoxGeometry(.18,1.25,8),rust,[x,.65,0]);
    mesh(hull,new THREE.BoxGeometry(2.6,.14,8),iron,[0,.15,0]);
    mesh(hull,new THREE.BoxGeometry(2.1,1.35,2.6),rust,[0,1.15,-1.3]);
    for(let j=0;j<3;j++)mesh(hull,new THREE.BoxGeometry(.9,.35,.05),iron,[0,1.35,-2.64+j*.06]);
    for(const z of [-2.8,2.8])mesh(hull,new THREE.CylinderGeometry(.07,.12,3,8),iron,[0,1.85,z]);
    for(let i=0;i<12;i++)mesh(G,new THREE.BoxGeometry(.35+r(),.12,.25+r()),iron,[(r()-.5)*14,.05,-5+(r()-.5)*11]);
  }
  if(name==='hydrothermal_vents'){
    const mineral=mat('#494744');
    for(let i=0;i<5;i++){
      const x=(i-2)*1.45,z=-3+(r()-.5)*3,h=.8+r()*2.4;
      mesh(G,new THREE.CylinderGeometry(.22,.56,h,9),mineral,[x,h/2-.4,z]);
      const rim=mesh(G,new THREE.TorusGeometry(.2,.075,7,12),mineral,[x,h-.4,z]);rim.rotation.x=Math.PI/2;
      if(mode!=='off'){
        const plume=new THREE.Group();plume.position.set(x,h-.4,z);G.add(plume);
        const pm=new THREE.MeshBasicMaterial({color:'#759099',transparent:true,opacity:.12,depthWrite:false});
        for(let j=0;j<7;j++){
          const o=mesh(plume,rock,pm,[0,j*.36,0],[.2+j*.08,.35,.2+j*.08]);
          drifting.push({o,y:j*.36,phase:r()*6.28});
        }
      }
      for(let j=0;j<6;j++){
        const tube=mesh(G,new THREE.CylinderGeometry(.035,.05,.42,6),mat('#c9beb0'),[x+(r()-.5)*1.2,-.1,z+(r()-.5)*1.2]);
        mesh(tube,new THREE.SphereGeometry(.065,8,6),mat('#b64f37'),[0,.22,0]);
      }
    }
  }
  if(name==='ocean_trench'){
    for(const side of [-1,1])for(let i=0;i<12;i++){
      const z=-15+i*2.9,h=3+r()*5;
      mesh(G,rock,stone,[side*(6+r()*1.5),h*.4-1,z],[2.5,h,2.3+r()]);
    }
  }
  if(name==='sunken_city'){
    const masonry=mat('#777b70');
    for(let j=0;j<5;j++){
      const x=(j-2)*2.6;
      mesh(G,new THREE.CylinderGeometry(.28,.42,3.1,12),masonry,[x,1.12,-6]);
      mesh(G,new THREE.BoxGeometry(.9,.25,.9),masonry,[x,2.8,-6]);
      mesh(G,new THREE.BoxGeometry(2.6,.25,1.2),masonry,[x,.05,-6]);
    }
    mesh(G,new THREE.BoxGeometry(12,.48,1.25),masonry,[0,3.13,-6]);
    for(let j=0;j<8;j++){const b=mesh(G,new THREE.BoxGeometry(.7,.45,1.1),masonry,[(r()-.5)*14,.05,-3+r()*3]);b.rotation.y=r()*Math.PI;}
  }
  if(name==='surface_weather'||options.surface===true){
    surface=surfaceLayer(G,{seaState:options.seaState??'azure',seed:options.seed??741,waterFX:mode,surfaceY:options.surfaceY??7});
  }
  // Haze uses the engine's distance fog; low-cost rays and caustics are visual approximations, not fluid simulation.
  if(shallow && mode!=='off'){
    const rayMat=new THREE.MeshBasicMaterial({color:'#a5f5ef',transparent:true,opacity:.037,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending});
    const rayGeo=new THREE.ConeGeometry(1.4,14,12,1,true);
    for(let i=0;i<(mode==='full'?7:3);i++){
      const b=mesh(G,rayGeo,rayMat,[(i-3)*4,7,-8+r()*7],[1,1,1]);
      b.rotation.z=.22; beams.push({o:b,x:b.position.x,phase:r()*6.28});
    }
    const causticMat=new THREE.MeshBasicMaterial({color:'#9af5da',transparent:true,opacity:.11,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending});
    const ring=new THREE.RingGeometry(.85,1,16);
    for(let i=0;i<(mode==='full'?36:16);i++){
      const o=mesh(G,ring,causticMat,[(r()-.5)*25,-.39,(r()-.5)*25],[1.6,.7,1]);o.rotation.x=-Math.PI/2;
      movers.push({o,phase:r()*6.28,caustic:true});
    }
  }
  // Translate a seeded particle cloud (no frame-to-frame randomness, fingerprints see world transforms).
  let dust;
  if(mode!=='off'){
    const count=mode==='full'?520:180, p=new Float32Array(count*3);
    for(let i=0;i<count;i++){p[3*i]=(r()-.5)*48;p[3*i+1]=r()*15;p[3*i+2]=(r()-.5)*48;}
    const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.BufferAttribute(p,3));
    dust=new THREE.Points(geo,new THREE.PointsMaterial({color:'#9ac7cf',size:.045,transparent:true,opacity:.42,depthWrite:false}));
    G.add(dust);
  }
  const update=T=>{
    for(const fn of optics)fn(T);
    if(surface)surface.update(T);
    if(cinematicWreck)cinematicWreck.update(T);
    if(dust)dust.position.set(.55*Math.sin(T*.13),.25*Math.sin(T*.2),.45*Math.cos(T*.11));
    for(const {o,phase,caustic} of movers){
      if(caustic){o.scale.x=1.6+.18*Math.sin(T*.9+phase);o.scale.y=.7+.11*Math.cos(T*.7+phase);}
      else o.rotation.z=.10*Math.sin(T*.7+phase);
    }
    for(const {o,x,phase} of beams)o.position.x=x+.45*Math.sin(T*.25+phase);
    for(const {o,y,phase} of drifting){o.position.y=y+.15*Math.sin(T*.6+phase);o.position.x=.14*Math.sin(T*.8+phase);}
  };
  return {group:G,props,anchors:{},update,bg:surface?surface.sky:cinema?'#0d3345':bg,fog:cinema?{color:'#143f51',near:3,far:32}:{color:bg,near,far},light:cinema?{sky:'#7797b0',ground:'#273c42',fill:.42,sun:'#a2d5e9',sunI:1.9,sunDir:[-4,10,3],rim:'#87bed5',rimI:1.25,rimDir:[5,7,-8],shadowExtent:16}:{sky:'#a6dbe7',ground:'#344d5b',fill:.7,sun:'#b7edfa',sunI,sunDir:[5,9,8],rim:'#61bce1',rimI:.7,shadowExtent:15}};
}
export const OCEAN_SETS=Object.fromEntries(Object.keys(CONFIG).map(name=>[name,(look,o)=>oceanSet(name,look,o)]));
