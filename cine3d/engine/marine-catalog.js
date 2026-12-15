// Original shape presets; these are illustrative proxies, not validated species models.
// All mesh sizes are relative to the rig scale. Specify scale separately in shot manifests.
export const MARINE_CATALOG=Object.freeze({
 silver_schoolfish:{kind:'fish',color:'#8eaeb6',shape:[1,.9,1]},
 sardine:{kind:'fish',color:'#9aafb8',shape:[.8,.78,1.16]},
 tuna:{kind:'fish',color:'#42657a',shape:[1.1,1.15,1.4]},
 reef_fish:{kind:'fish',color:'#dfb75e',shape:[.65,1.6,.85],pattern:'bars'},
 lionfish:{kind:'fish',color:'#ae6c43',shape:[1.1,1.2,.8],pattern:'bars',spines:true},
 anglerfish:{kind:'fish',color:'#454b53',shape:[1.6,1.5,.7],lure:true},
 lanternfish:{kind:'fish',color:'#53677a',shape:[.72,.75,1.16],lights:true},
 oarfish:{kind:'eel',color:'#97b9c2',shape:[.62,1.2,1.7]},
 moray:{kind:'eel',color:'#647442',pattern:'spots'},
 gulper_eel:{kind:'eel',color:'#283341',shape:[.7,1.15,1.25]},
 great_white:{kind:'shark',color:'#637b8a',shape:[1.18,1.1,1.08]},
 tiger_shark:{kind:'shark',color:'#748d84',shape:[1,1,1.13],pattern:'bars'},
 hammerhead:{kind:'shark',color:'#8a9291',hammer:true},
 whale_shark:{kind:'shark',color:'#52748b',shape:[1.48,1.22,1.26],pattern:'spots'},
 megalodon_proxy:{kind:'shark',color:'#455968',shape:[1.25,1.2,1.12],status:'extinct illustration'},
 blue_whale:{kind:'whale',color:'#54768b',shape:[1,1.1,1.28]},
 sperm_whale:{kind:'whale',color:'#626e78',shape:[1.12,1.15,1],squareHead:true},
 humpback:{kind:'whale',color:'#334b62',shape:[1.1,1,1.1],longFins:true},
 orca:{kind:'whale',color:'#26333e',shape:[.82,.9,.82],pattern:'orca'},
 dolphin:{kind:'whale',color:'#7193aa',shape:[.6,.62,.8],dolphin:true},
 moon_jelly:{kind:'jellyfish',color:'#abcadd',glowColor:'#c4d5ed'},
 lion_mane_jelly:{kind:'jellyfish',color:'#b07a51',glowColor:'#eac39c',shape:[1.3,.85,1.3]},
 crystal_jelly:{kind:'jellyfish',color:'#74c9da',glowColor:'#a2ebfc'},
 giant_squid:{kind:'squid',color:'#9e665d',shape:[1,1,1.4]},
 vampire_squid:{kind:'squid',color:'#6d4157',shape:[1.1,1.1,.75],glow:true},
 cuttlefish_proxy:{kind:'squid',color:'#ae9278',shape:[1.25,.72,.72],pattern:'bars'},
 reef_octopus:{kind:'octopus',color:'#a27060'},
 dumbo_octopus:{kind:'octopus',color:'#ad9bba',ears:true},
 manta_ray:{kind:'ray',color:'#364f65',shape:[1.25,1,1]},
 stingray:{kind:'ray',color:'#858274',pattern:'spots'},
 green_turtle:{kind:'turtle',color:'#617b61'},
 mosasaur_proxy:{kind:'mosasaur',color:'#5d7d77',status:'extinct illustration'}
});
export function resolveMarine(spec){
 const x=spec.species?MARINE_CATALOG[spec.species]:null;
 if(spec.species&&!x)throw Error('unknown marine species preset: '+spec.species);
 if(x&&spec.kind&&x.kind!==spec.kind)throw Error('marine species/rig mismatch');
 const s={...x,...spec};
 if(!Array.isArray(s.shape)||s.shape.length!==3)s.shape=[1,1,1];
 if(s.shape.some(n=>!Number.isFinite(n)||n<.35||n>2.5))throw Error('invalid marine shape');
 return s;
}
