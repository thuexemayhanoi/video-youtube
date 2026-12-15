// Continuous procedural skin: smooth cross sections + per-vertex dorsal/ventral markings.
import * as THREE from 'three';
import {rng} from './util.js';
export function smoothMarineBody({length=1,radius=.35,kind='fish',color='#7299a6',pattern='plain',seed=1,shape=[1,1,1],squareHead=false}={}){
 const r=rng(seed>>>0),n=28,m=20,pos=[],colors=[],indices=[];
 const base=new THREE.Color(color),belly=new THREE.Color('#c5d7d2'),dark=new THREE.Color('#263c4a');
 const phase=r()*Math.PI*2;
 const L=length*shape[2],rx=radius*shape[0],ry=radius*shape[1];
 for(let i=0;i<=n;i++){
   const u=i/n,z=(-1.18+2.34*u)*L;
   let fullness=Math.pow(Math.max(.0001,Math.sin(Math.PI*u)),kind==='eel'?.22:kind==='shark'?.75:.55);
   fullness*=.55+.45*Math.sin(Math.PI*Math.min(1,u*1.25));
   if(squareHead)fullness=Math.max(fullness,u>.65&&u<.96?.72:0);
   if(i===0||i===n)fullness=.018;
   for(let j=0;j<=m;j++){
     const a=j/m*Math.PI*2,x=Math.cos(a),y=Math.sin(a);
     pos.push(x*rx*fullness,y*ry*fullness,z);
     const c=base.clone().lerp(y<0?belly:dark,y<0?Math.pow(-y,2)*.72:y*.28);
     const texture=.025*Math.sin(a*13+u*67+phase)*Math.cos(u*43-a*7);
     c.multiplyScalar(1+texture);
     if(pattern==='bars')c.multiplyScalar(.65+.35*Math.pow(Math.abs(Math.sin(u*30+a*.12)),.5));
     if(pattern==='spots'&&Math.sin(u*71+Math.sin(a*11))*Math.cos(a*13+u*19)>.76)c.lerp(belly,.65);
     if(pattern==='orca'&&u>.58&&u<.76&&Math.abs(y)<.36)c.lerp(belly,.92);
     colors.push(c.r,c.g,c.b);
     if(i<n&&j<m){const k=i*(m+1)+j;indices.push(k,k+1,k+m+1,k+1,k+m+2,k+m+1);}
   }
 }
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));g.setIndex(indices);g.computeVertexNormals();g.computeBoundingSphere();
 // Small bends at posterior trunk; tail articulation remains separate.
 const sin=[],cos=[];
 for(let i=0;i<pos.length;i+=3){const u=(pos[i+2]/L+1.18)/2.34,w=Math.pow(1-u,2)*rx*.46,q=u*4.8;
   const a=w*Math.sin(q),b=w*Math.cos(q);
   sin.push(kind==='whale'?0:a,kind==='whale'?a:0,0);
   cos.push(kind==='whale'?0:b,kind==='whale'?b:0,0);
 }
 g.morphAttributes.position=[new THREE.Float32BufferAttribute(sin,3),new THREE.Float32BufferAttribute(cos,3)];g.morphTargetsRelative=true;
 const mesh=new THREE.Mesh(g,new THREE.MeshStandardMaterial({vertexColors:true,roughness:.48,metalness:.04}));
 mesh.castShadow=true;mesh.receiveShadow=true;return mesh;
}
