(function(root){
 'use strict';
 const Asset=root.PlayroomAsset||(typeof require==='function'?require('./asset.js'):null);

 // Card appearance and public reveals are usable without a deck or a move port.
 class CardFaceAsset extends Asset.TwoSided {
  constructor(){super('card');}

  reveal(card,title,options){
   return this.revealFace(card,title,'SDK_CARD_REVEAL_HIDDEN',options);
  }
 }
 if(typeof module==='object'&&module.exports)module.exports=CardFaceAsset;
 root.PlayroomCardFaceAsset=CardFaceAsset;
})(globalThis);
