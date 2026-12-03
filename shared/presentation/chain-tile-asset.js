(function(root){
 'use strict';
 const TileAsset=root.PlayroomTileAsset||(typeof require==='function'?require('./tile-asset.js'):null);
 const connection=root.PlayroomPackDomain?.tileConnection||(typeof require==='function'?require('../domain/tile-connection.js'):null);

 // A public domino inherits the same identity, closed surface and slot behavior.
 class DominoAsset extends TileAsset {
  reveal(tile){return this.revealFace(tile,undefined,'SDK_TILE_REVEAL_HIDDEN');}

  move(id,command,target){return this.moveBinding(id,command,target,'select');}
 }

 // Endpoints are supplied by the pack's authorized chain.
 class ChainTileAsset extends DominoAsset {
  placement(tile,side,chain){
   const join=connection.endpoint(chain,side),{a,b}=connection.oriented(tile,side,join);
   return {a,b,join};
  }
 }
 Object.defineProperty(ChainTileAsset,'Domino',{value:DominoAsset});
 if(typeof module==='object'&&module.exports)module.exports=ChainTileAsset;
 root.PlayroomDominoAsset=DominoAsset;
 root.PlayroomChainTileAsset=ChainTileAsset;
})(globalThis);
