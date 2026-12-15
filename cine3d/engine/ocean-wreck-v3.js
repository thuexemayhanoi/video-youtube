// Ocean V3 original procedural wreck: curved broken hull, rust and sediment,
// bounded geometry/texture budget for SwiftShader. No external assets.
import * as THREE from 'three';
import {rng} from './util.js';
const TAU=Math.PI*2;
function texture(seed,kind,n=128){
 const r=rng(seed),bytes=new Uint8Array(n*n*4),bump=new Uint8Array(n*n*4);
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
  const a=TAU*x/n,b=TAU*y/n;
  const grain=r(),w=.5+.22*Math.sin(a*3+Math.sin(b*2))+.19*Math.cos(b*5+a*2)+.09*Math.sin(a*11+b*13);
  const streak=.5+.5*Math.sin(a*13+.32*Math.sin(b*3)),p=(y*n+x)*4;
  let col;
  if(kind==='rust'){
   const ox=Math.max(0,Math.min(1,w*.95+.2*streak-.18)),base=[67,82,79],rust=[106,58,31];
   col=base.map((v,i)=>v*(1-ox)+rust[i]*ox+(grain-.5)*20);
  }else{
   const s=82+w*39+9*grain;col=[s*.91,s,s*.88];
  }
  for(let i=0;i<3;i++){bytes[p+i]=Math.max(0,Math.min(255,Math.round(col[i])));bump[p+i]=Math.max(0,Math.min(255,Math.round(255*(.58*w+.24*grain+.18*streak))));}
  bytes[p+3]=255;bump[p+3]=255;
 }
 const make=(data,color)=>{const t=new THREE.DataTexture(data,n,n,THREE.RGBAFormat);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.magFilter=THREE.LinearFilter;t.minFilter=THREE.LinearMipmapLinearFilter;t.generateMipmaps=true;t.colorSpace=color?THREE.SRGBColorSpace:THREE.NoColorSpace;t.needsUpdate=true;return t;};
 return {map:make(bytes,true),bumpMap:make(bump,false)};
}
export function sedimentMaterial(seed){
 const tex=texture(seed,'sand');tex.map.repeat.set(19,19);tex.bumpMap.repeat.set(19,19);
 return new THREE.MeshStandardMaterial({...tex,color:'#b2bdab',roughness:.97,bumpScale:.12});
}
function put(g,geo,mat,x=0,y=0,z=0){const o=new THREE.Mesh(geo,mat);o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;g.add(o);return o;}
function bar(g,mat,a,b,r=.035){
 const A=new THREE.Vector3(...a),B=new THREE.Vector3(...b),d=B.clone().sub(A);
 const o=put(g,new THREE.CylinderGeometry(r,r,d.length(),6),mat);o.position.copy(A.add(B).multiplyScalar(.5));o.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),d.normalize());return o;
}
export function buildCinematicWreck(G,seed=741){
 const r=rng(seed+30),hull=new THREE.Group();hull.position.set(0,.25,-5);hull.rotation.set(.015,.13,.17);G.add(hull);
 const tex=texture(seed,'rust');tex.map.repeat.set(3,5);tex.bumpMap.repeat.set(3,5);
 const rust=new THREE.MeshStandardMaterial({...tex,color:'#b4ad96',roughness:.89,metalness:.20,bumpScale:.105,side:THREE.DoubleSide});
 const iron=new THREE.MeshStandardMaterial({color:'#374643',roughness:.91,metalness:.21});
 const deck=new THREE.MeshStandardMaterial({...tex,color:'#8c9386',roughness:.95,bumpScale:.08,side:THREE.DoubleSide});
 const P=[],UV=[],I=[],N=26,M=16;
 function width(z){const u=(z+4.65)/9.3;return .14+1.48*Math.pow(Math.max(.01,Math.sin(Math.PI*u)),.46);}
 for(let i=0;i<=N;i++){
  const z=-4.65+9.3*i/N,w=width(z);
  for(let j=0;j<=M;j++){
   const a=-Math.PI/2+Math.PI*j/M;
   const dent=1+.025*Math.sin(i*1.8+j*.71),x=w*Math.sin(a)*dent,y=1.05-1.20*Math.cos(a)+.07*Math.sin(i*.61);
   P.push(x,y,z);UV.push(j/M,i/N);
   // Torn opening on starboard; leave actual missing plates, not a black painted rectangle.
   if(i<N&&j<M&&!(i>=9&&i<=14&&j>=13)){
    const k=i*(M+1)+j;I.push(k,k+M+1,k+1,k+1,k+M+1,k+M+2);
   }
  }
 }
 const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(P,3));geo.setAttribute('uv',new THREE.Float32BufferAttribute(UV,2));geo.setIndex(I);geo.computeVertexNormals();put(hull,geo,rust);
 // Longitudinal edges, visible ribs and surviving deck panels. Restrict open area for readability.
 for(let i=0;i<12;i++){
  const z=-4.3+i*.75,w=width(z)*.93;
  if(i<4||i>7)put(hull,new THREE.BoxGeometry(w*2,.065,.69),deck,0,1.02,z);
  const pts=[];
  for(let j=0;j<=8;j++){const a=-Math.PI/2+Math.PI*j/8;pts.push([w*Math.sin(a),1.04-1.09*Math.cos(a),z]);}
  for(let j=0;j<8;j++)bar(hull,iron,pts[j],pts[j+1],.025);
  if(i%2===0)for(const side of [-1,1]){
   const x=side*w;bar(hull,iron,[x,1.05,z],[x,1.38,z],.022);
   if(i<10)bar(hull,iron,[x,1.38,z],[side*width(z+1.5)*.93,1.38,z+1.5],.018);
  }
 }
 // Wheelhouse constructed from broken panels, open windows and roof ribs.
 for(const side of [-1,1]){
  const x=side*.84;put(hull,new THREE.BoxGeometry(.075,.44,1.8),rust,x,1.27,-1.9);
  for(let j=0;j<4;j++)put(hull,new THREE.BoxGeometry(.08,.65,.09),iron,x,1.82,-2.75+j*.55);
  bar(hull,iron,[x,2.15,-2.8],[x,2.15,-1],.045);
 }
 for(const z of [-2.8,-1]){
  put(hull,new THREE.BoxGeometry(1.72,.44,.08),rust,0,1.27,z);
  for(const x of [-.81,0,.81])bar(hull,iron,[x,1.48,z],[x,2.18,z],.036);
 }
 for(let j=0;j<4;j++)put(hull,new THREE.BoxGeometry(1.86,.07,.23),rust,0,2.22,-2.75+j*.43);
 bar(hull,rust,[0,1.07,2.7],[-.48,2.65,1.8],.075);
 bar(hull,iron,[-.48,2.65,1.8],[.55,2.22,1.8],.035);
 // Rusted anchor chain, scattered plates and silt-covered stones use batched meshes.
 const rock=new THREE.IcosahedronGeometry(1,1),stone=new THREE.MeshStandardMaterial({color:'#445653',roughness:.96});
 const inst=new THREE.InstancedMesh(rock,stone,75),matrix=new THREE.Matrix4(),q=new THREE.Quaternion(),p=new THREE.Vector3(),s=new THREE.Vector3();
 for(let i=0;i<75;i++){p.set((r()-.5)*23,-.55+r()*.09,(r()-.5)*22-3);q.setFromEuler(new THREE.Euler(r()*3,r()*6,r()*3));const a=.055+r()*.28;s.set(a,a*.42,a*.75);matrix.compose(p,q,s);inst.setMatrixAt(i,matrix);}
 inst.receiveShadow=true;G.add(inst);
 for(let i=0;i<18;i++){const z=-5+(r()-.5)*10,x=(r()>.5?1:-1)*(2+r()*2.5);const plate=put(G,new THREE.BoxGeometry(.22+r()*.8,.045,.32+r()*.9),rust,x,-.46,z);plate.rotation.set(r()*.12,r()*6,r()*.18);}
 const algae=new THREE.MeshStandardMaterial({color:'#465b42',roughness:.91,side:THREE.DoubleSide});
 const leaves=new THREE.Group();G.add(leaves);const leaf=new THREE.PlaneGeometry(.17,.74,1,4);
 for(let i=0;i<28;i++){const a=r()*TAU,x=(r()>.5?1:-1)*(2.3+r()*2.8),z=-5+(r()-.5)*11;
  const o=put(leaves,leaf,algae,x,-.17,z);o.rotation.set(.21*Math.sin(a),a,.24*Math.cos(a));o.scale.y=.45+r()*.65;
 }
 // Low-opacity, soft-edged underwater shafts. Visual approximation, not raymarched volume.
 const shaftMat=new THREE.ShaderMaterial({
  uniforms:{oceanTime:{value:0},strength:{value:.075}},
  vertexShader:'varying vec2 p; void main(){p=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:'varying vec2 p; uniform float oceanTime,strength; void main(){float edge=abs(p.x-.5)*2.;float fade=pow(max(0.,1.-edge),2.)*sin(p.y*3.14159265);float shimmer=.84+.16*sin(p.y*14.+p.x*8.+oceanTime*.6);gl_FragColor=vec4(.26,.63,.78,fade*strength*shimmer);}',
  transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending
 });
 for(let i=0;i<4;i++){
  const beam=new THREE.Mesh(new THREE.PlaneGeometry(1.4+i*.32,11),shaftMat);
  beam.position.set(-6+i*3,5.6,-4.6+i*.4);beam.rotation.set(.22,i*.69,-.29);G.add(beam);
 }
 return {update(T){shaftMat.uniforms.oceanTime.value=T;leaves.children.forEach((o,i)=>{o.rotation.z=.19*Math.sin(.8*T+i*.71);});}};
}
