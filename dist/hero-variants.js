'use strict';

// The floor maps are measured in source-render pixels and ordered from 01 up.
const heroVariants = {
  aurora: {name:'Aurora Tower', width:1672, height:941, floors:20},
  serenity: {name:'Serenity', width:1672, height:941, floors:14}
};
const heroOrder=['aurora','serenity'];
const currentHero=()=>heroVariants[state.variant]||heroVariants.aurora;
const heroImage=(variant,light)=>'assets/heroes/'+variant+'-'+light+'.webp?v=2';
function heroBand(floor){
  return window.YetbuiltResidentialFloors[state.variant][floor-1];
}
