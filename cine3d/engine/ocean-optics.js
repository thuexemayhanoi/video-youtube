// Original analytic water optics for three.js r170 / WebGL2. No extra screen render pass.
// Uniforms are also exposed on the material so Cine3D stateSig includes their values.
import * as THREE from 'three';
import {rng} from './util.js';
export function oceanMaterial(material,{caustic=.25,absorption=.045,waterColor='#246477'}={}){
  const u={oceanT:{value:0},oceanCaustic:{value:caustic},oceanAbsorb:{value:absorption},oceanTint:{value:new THREE.Color(waterColor)}};
  material.uniforms=u;
  material.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,u);
    shader.vertexShader='varying vec3 vOceanWorld;\n'+shader.vertexShader;
    shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvOceanWorld=(modelMatrix*vec4(transformed,1.0)).xyz;');
    shader.fragmentShader='varying vec3 vOceanWorld; uniform float oceanT,oceanCaustic,oceanAbsorb; uniform vec3 oceanTint;\n'+shader.fragmentShader;
    shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>',[
      '#include <color_fragment>',
      'vec2 op=vOceanWorld.xz*1.9;',
      'float a=sin(op.x*1.8+sin(op.y*1.3+oceanT*.72));',
      'float b=sin(op.y*2.2+sin(op.x*.9-oceanT*.58));',
      'float lines=pow(max(0.,1.-abs(a+b)),5.);',
      'float transmittance=exp(-oceanAbsorb*max(0.,length(vOceanWorld-cameraPosition)));',
      'diffuseColor.rgb=mix(oceanTint*.48,diffuseColor.rgb,transmittance);',
      'diffuseColor.rgb*=1.+oceanCaustic*lines;'
    ].join('\n'));
  };
  material.customProgramCacheKey=()=> 'cine3d-ocean-optics-v2';
  return t=>{u.oceanT.value=t;};
}
const SEA={
  calm:{amp:.065,speed:.7,foam:.04,sky:'#6598b6'},
  azure:{amp:.13,speed:1,foam:.09,sky:'#7db5ce'},
  golden:{amp:.15,speed:.8,foam:.08,sky:'#c7a07c'},
  rain:{amp:.24,speed:1.35,foam:.22,sky:'#586976'},
  storm:{amp:.48,speed:1.65,foam:.35,sky:'#384c62'},
  tempest:{amp:.72,speed:2,foam:.5,sky:'#283747'}
};
export const SEA_STATES=Object.freeze(Object.keys(SEA));
export function surfaceLayer(group,{seaState='azure',seed=741,waterFX='basic',surfaceY=7}={}){
  const cfg=SEA[seaState]; if(!cfg)throw Error('invalid seaState');
  const r=rng(seed>>>0),u={oceanT:{value:0},waveAmp:{value:cfg.amp},waveSpeed:{value:cfg.speed},foamGain:{value:cfg.foam}};
  const geo=new THREE.PlaneGeometry(90,90,waterFX==='full'?96:48,waterFX==='full'?96:48);geo.rotateX(-Math.PI/2);
  const mat=new THREE.MeshStandardMaterial({color:'#2b829c',roughness:.24,metalness:.12,side:THREE.DoubleSide,transparent:true,opacity:.88,depthWrite:true});
  mat.uniforms=u;
  mat.onBeforeCompile=s=>{
    Object.assign(s.uniforms,u);
    s.vertexShader='uniform float oceanT,waveAmp,waveSpeed; varying vec3 vSea;\n'+s.vertexShader;
    s.vertexShader=s.vertexShader.replace('#include <beginnormal_vertex>',[
      '#include <beginnormal_vertex>',
      'float wt=oceanT*waveSpeed;',
      'float q1=position.x*.64+position.z*.34+wt;',
      'float q2=position.x*.31-position.z*.81+wt*1.43;',
      'float q3=position.z*1.7-position.x*.81-wt*2.1;',
      'float wx=waveAmp*(.64*cos(q1)+.31*.43*cos(q2)-.81*.15*cos(q3));',
      'float wz=waveAmp*(.34*cos(q1)-.81*.43*cos(q2)+1.7*.15*cos(q3));',
      'objectNormal=normalize(vec3(-wx,1.,-wz));'
    ].join('\n'));
    s.vertexShader=s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ntransformed.y+=waveAmp*(sin(q1)+.43*sin(q2)+.15*sin(q3));vSea=transformed;');
    s.fragmentShader='varying vec3 vSea; uniform float foamGain;\n'+s.fragmentShader;
    s.fragmentShader=s.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\nfloat foam=smoothstep(.21,.65,vSea.y)*(.65+.35*sin(vSea.x*4.+vSea.z*3.));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.7,.84,.86),clamp(foam*foamGain,0.,1.));');
  };
  mat.customProgramCacheKey=()=> 'cine3d-ocean-surface-v2';
  const m=new THREE.Mesh(geo,mat);m.position.y=surfaceY;group.add(m);
  // A single small rain draw call; deterministic movement with no accumulation.
  let rain=null;
  if(['rain','storm','tempest'].includes(seaState)&&waterFX!=='off'){
    const a=new Float32Array(240*6);
    for(let i=0;i<240;i++){const x=(r()-.5)*34,y=surfaceY+1+r()*13,z=(r()-.5)*34; a.set([x,y,z,x-.06,y-.65,z+.045],i*6);}
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(a,3));
    rain=new THREE.LineSegments(g,new THREE.LineBasicMaterial({color:'#9eafbf',transparent:true,opacity:.28,depthWrite:false}));group.add(rain);
  }
  const flash=new THREE.DirectionalLight('#bbdbff',0);flash.position.set(-5,12,-3);group.add(flash);
  return {sky:cfg.sky,update(t){u.oceanT.value=t;if(rain)rain.position.y=-(t*5%2.2);flash.intensity=['storm','tempest'].includes(seaState)?1.25*Math.pow(Math.max(0,Math.cos(t*.49+seed)),100):0;}};
}
