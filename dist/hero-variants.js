'use strict';

// The floor maps are measured in source-render pixels and ordered from 01 up.
const heroVariants = {
  canopy: {name:'Canopy Residences', width:1670, height:941, floors:16},
  aurora: {name:'Aurora Tower', width:1672, height:941, floors:20},
  serenity: {name:'Serenity', width:1672, height:941, floors:14}
};
const heroOrder=['canopy','aurora','serenity'];
const currentHero=()=>heroVariants[state.variant]||heroVariants.canopy;
const heroImage=(variant,light)=>'assets/heroes/'+variant+'-'+light+'.webp?v='+(variant==='canopy'?3:2);
function heroBand(floor){
  return window.YetbuiltResidentialFloors[state.variant][floor-1];
}
