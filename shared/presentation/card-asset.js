(function(root){
 'use strict';
 const Face=root.PlayroomCardFaceAsset||(typeof require==='function'?require('./card-face-asset.js'):null);

 class CardAsset extends Face {
  transfer(player,count,from,location={}){
   return {...location,player,count,from};
  }

  move(id,command,target){
   return this.moveBinding(id,command,target,'preference');
  }
 }
 if(typeof module==='object'&&module.exports)module.exports=CardAsset;
 root.PlayroomCardAsset=CardAsset;
})(globalThis);
