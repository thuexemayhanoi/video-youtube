// Opt-in head/body auto framing. Deterministic, independent of previous frame.
import * as THREE from 'three';
export function fitCamera(c,boxes,aspect,options={}){
 if(!Array.isArray(boxes)||!boxes.length)return c;
 const padding=options.padding??.12,maxFov=options.maxFov??65,maxRetreat=options.maxRetreat??4;
 if(![padding,maxFov,maxRetreat,aspect,c.fov].every(Number.isFinite)||padding<.02||padding>.35||maxFov<20||maxFov>85||maxRetreat<0||maxRetreat>30||aspect<=0||c.fov<=0||c.fov>=90)throw Error('invalid autoFrame options');
 const box=new THREE.Box3();for(const b of boxes)if(!b.isEmpty())box.union(b);if(box.isEmpty())return c;
 const center=box.getCenter(new THREE.Vector3()),z=c.pos.clone().sub(c.aim),old=z.length();
 if(old<.05)throw Error('degenerate camera');
 z.normalize();const up=new THREE.Vector3(Math.sin(c.roll||0),Math.cos(c.roll||0),0),x=up.cross(z).normalize(),y=z.clone().cross(x).normalize();
 if(x.lengthSq()<.5)throw Error('vertical autoFrame axis unsupported');
 const corners=[];for(let i=0;i<8;i++){const v=new THREE.Vector3(i&1?box.max.x:box.min.x,i&2?box.max.y:box.min.y,i&4?box.max.z:box.min.z).sub(center);corners.push([v.dot(x),v.dot(y),v.dot(z)]);}
 const margin=1-2*padding,rad=Math.PI/180;
 function need(f){const t=Math.tan(f*rad/2)*margin;return Math.max(.15,...corners.map(([a,b,d])=>d+Math.max(.15,Math.abs(a)/(t*aspect),Math.abs(b)/t)));}
 let fov=c.fov,d=Math.max(old,need(fov)),limit=old+maxRetreat;
 if(d>limit){d=limit;let required=0;for(const [a,b,q] of corners){if(d-q<.12)throw Error('autoFrame distance budget insufficient');required=Math.max(required,2*Math.atan(Math.max(Math.abs(a)/aspect,Math.abs(b))/((d-q)*margin))/rad);}fov=Math.max(fov,required+.05);}
 if(fov>Math.max(c.fov,maxFov)||need(fov)>d+.001)throw Error('autoFrame cannot fit within lens/retreat limits');
 return {...c,pos:center.clone().addScaledVector(z,d),aim:center,fov,focusDist:d,autoFramed:true};
}
export function autoFrame(c,shot,chars,aspect){
 const o=shot.autoFrame;if(!o)return c;
 if(!Array.isArray(o.targets)||!o.targets.length||o.targets.length>8)throw Error('autoFrame targets required');
 const boxes=[];for(const id of o.targets){const ch=chars[id];if(!ch)throw Error('unknown autoFrame target '+id);if(!ch.visible)continue;ch.updateWorldMatrix(true,true);const node=o.region==='body'?ch:ch.userData.J?.head;if(!node)throw Error('missing autoFrame head '+id);boxes.push(new THREE.Box3().setFromObject(node));}
 return fitCamera(c,boxes,aspect,o);
}
