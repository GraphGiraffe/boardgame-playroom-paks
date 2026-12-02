(function(root){
 'use strict';
 const Asset=root.PlayroomAsset||(typeof require==='function'?require('./asset.js'):null);

 class TileAsset extends Asset.TwoSided {
  constructor(namespace='tile'){super(namespace);}

  onSlot(index,zone){return {...this.place(index,zone),cell:index};}
 }
 if(typeof module==='object'&&module.exports)module.exports=TileAsset;
 root.PlayroomTileAsset=TileAsset;
})(globalThis);
