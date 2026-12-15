// Ocean shot presets expand into Cine3D's existing camera language.
export const OCEAN_CAMERAS=Object.freeze({
  reveal_from_dark: {type:'move',from:[9,4,14],to:[6,3,7],aim:[0,2,0],fov:[42,36],shake:.025},
  slow_push_through_kelp: {type:'move',from:[-4,3,12],to:[-2,2.5,5],aim:[0,2,-4],fov:43,shake:.03},
  follow_predator: {type:'follow',off:[4,1.5,-5],aimOff:[0,0,.25],lag:.35,fov:50,shake:.025},
  wide_abyss_establish: {type:'orbit',center:[0,2,0],r:14,h:4,a0:-30,a1:20,fov:52,shake:.015},
  circling_monster: {type:'orbit',center:[0,2,0],r:9,h:1.5,a0:-65,a1:65,fov:48,shake:.015},
  diver_pov: {type:'move',from:[0,2,11],to:[0,2,5],aim:[0,2,-5],fov:56,shake:.045},
  surface_skimming: {type:'move',from:[-12,9,18],to:[-5,8.6,9],aim:[0,7,0],fov:52,shake:.045},
  trench_descent: {type:'move',from:[0,6,12],to:[0,2.5,5],aim:[0,1.8,-7],fov:48,shake:.025},
  wreck_discovery: {type:'move',from:[8,5,12],to:[5,3.7,3],aim:[0,1.5,-5],fov:[50,44],shake:.025},
});
export function expandOceanShot(shot){
  if(!shot.oceanCamera)return shot;
  const preset=OCEAN_CAMERAS[shot.oceanCamera];
  if(!preset)throw new Error('unknown ocean camera '+shot.oceanCamera);
  const s={...preset,...shot};
  if(s.type==='follow'&&!s.who)throw new Error('follow_predator needs who');
  return s;
}
