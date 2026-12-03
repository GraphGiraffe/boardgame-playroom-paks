(function(root){
 'use strict';
 const CardAsset=root.PlayroomCardAsset||(typeof require==='function'?require('./card-asset.js'):null);
 const elements=new Set(['air','earth','fire','water','light','dark']);

 // A pack supplies the graphic IDs and the action whose print is primary.
 // The default profile uses the catalog's elemental card artwork.
 class ElementalCardAsset extends CardAsset {
  constructor({graphics,primary='attack'}={}){
   super();
   this.graphics=graphics;
   this.primary=primary;
   this.variants=new Map();
  }

  print(card,{effect}={}){
   if(!this.graphics)return {...card,assetSet:'elemental-deck',...(effect?{effect}:{})};
   const {element}=card;
   if(!elements.has(element))throw Error('SDK_ELEMENTAL_CARD_ELEMENT_INVALID');
   if(!this.variants.has(element)){
    const entries=this.graphics(element).map(([action,id])=>[action,Object.freeze({kind:'graphic',id})]);
    const variants=Object.freeze(Object.fromEntries(entries));
    if(!Object.hasOwn(variants,this.primary))throw Error('SDK_ELEMENTAL_CARD_PRINT_INVALID');
    this.variants.set(element,variants);
   }
   const artVariants=this.variants.get(element);
   return {...card,art:artVariants[this.primary],artVariants};
  }
 }
 if(typeof module==='object'&&module.exports)module.exports=ElementalCardAsset;
 root.PlayroomElementalCardAsset=ElementalCardAsset;
})(globalThis);
