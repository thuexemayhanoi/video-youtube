// Original, low-cost reef colonies for the cinematic reef pilot. Instanced geometry.
import * as THREE from 'three';
import {rng} from './util.js';
export function buildDetailedReef(G,seed=741){
 const r=rng(seed+501),q=new THREE.Quaternion(),p=new THREE.Vector3(),s=new THREE.Vector3(),m=new THREE.Matrix4(),up=new THREE.Vector3(0,1,0);
 const colors=['#a95443','#b08b51','#915a75','#8c7960','#6d8780'];
 const branch=new THREE.CylinderGeometry(.046,.083,1,7);
 const tips=new THREE.IcosahedronGeometry(1,1);
 const rock=new THREE.IcosahedronGeometry(1,2);
 const groups=colors.map(c=>({m:new THREE.MeshStandardMaterial({color:c,roughness:.87}),b:[],t:[]}));
 function tube(g,a,b,w){
  const A=new THREE.Vector3(...a),B=new THREE.Vector3(...b),d=B.clone().sub(A);q.setFromUnitVectors(up,d.clone().normalize());p.copy(A.add(B).multiplyScalar(.5));s.set(w,d.length(),w);g.b.push(m.compose(p,q,s).clone());
 }
 function tip(g,pos,size){p.set(...pos);q.identity();s.set(size,size*.76,size);g.t.push(m.compose(p,q,s).clone());}
 const rocks=[];
 for(let i=0;i<30;i++){
  const x=(r()-.5)*17,z=-1.6-r()*9,h=.18+r()*.28,sz=.36+r()*.55; if(Math.abs(x)<1.4&&z> -3)continue;
  p.set(x,-.46+h*.3,z);q.setFromEuler(new THREE.Euler(r(),r()*6,r()));s.set(sz,h,sz*.8);rocks.push(m.compose(p,q,s).clone());
  const g=groups[i%groups.length],base=[x,-.36,z];
  for(let j=0;j<5;j++){
   const ang=j*2.4+r(),ht=.32+r()*.68,dx=Math.cos(ang)*.28,dz=Math.sin(ang)*.28;
   const a=[x+dx*.12,-.34,z+dz*.12],b=[x+dx,-.34+ht*.63,z+dz];
   tube(g,a,b,.74+r()*.42);
   for(const side of [-1,1]){
    const c=[b[0]+side*.13+dx*.45,b[1]+ht*.38,b[2]+dz*.5];tube(g,b,c,.53);tip(g,c,.045+r()*.018);
   }
  }
 }
 function add(geo,mat,arr){if(!arr.length)return;const o=new THREE.InstancedMesh(geo,mat,arr.length);arr.forEach((m,i)=>o.setMatrixAt(i,m));o.instanceMatrix.needsUpdate=true;o.computeBoundingSphere();o.receiveShadow=true;G.add(o);}
 add(rock,new THREE.MeshStandardMaterial({color:'#556761',roughness:.95}),rocks);
 for(const g of groups){add(branch,g.m,g.b);add(tips,g.m,g.t);}
}
