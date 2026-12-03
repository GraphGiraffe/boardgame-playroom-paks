'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const Asset=require('../shared/presentation/asset.js');
const PlayingCardAsset=require('../shared/presentation/playing-card-asset.js');
const ElementalCardAsset=require('../shared/presentation/elemental-card-asset.js');
const TileAsset=require('../shared/presentation/tile-asset.js');
const ChainTileAsset=require('../shared/presentation/chain-tile-asset.js');
const TokenAsset=require('../shared/presentation/token-asset.js');

test('object construction preserves public indices and never reveals a closed card or tile',()=>{
 const cards=new PlayingCardAsset({suits:{red:'♥'},faceVariant:'mini-split-four-color'});
 const secret={hidden:true,id:'private',value:'A',color:'red'};
 const open={id:7,value:'Q',color:'red'};
 assert(cards instanceof Asset.Element);
 assert.deepEqual(cards.describe(secret),{hidden:true});
 assert.throws(()=>cards.reveal(secret),/SDK_CARD_REVEAL_HIDDEN/);
 assert.deepEqual(cards.placeVisible([secret,open],'hand'),[{ref:{namespace:'card',id:'7'},zone:'hand',index:1}]);
 const print={...open,rank:12,suit:'♥',faceVariant:'mini-split-four-color'};
 assert.deepEqual(cards.describe(open),print);
 assert.deepEqual(cards.reveal(open),{kind:'card',card:print,entity:{namespace:'card',id:'7'}});
 const tile=new TileAsset('slot');
 assert.deepEqual(tile.describe(secret),{hidden:true});
 assert.deepEqual(tile.onSlot(0,'field'),{ref:{namespace:'slot',id:'0'},zone:'field',cell:0});
});

test('elemental profiles share only public ink and produce the same face in a reveal',()=>{
 const elemental=new ElementalCardAsset();
 const card={id:'a',value:'7',color:'blue'};
 assert.deepEqual(elemental.reveal(card,undefined,{effect:'+2'}).card,elemental.describe(card,{effect:'+2'}));
 const mage=new ElementalCardAsset({graphics:element=>[['attack','card-'+element]]});
 assert.deepEqual(mage.describe({id:'private',hidden:true,element:'invalid'}),{hidden:true});
 const a=mage.describe({id:'a',element:'water'}),b=mage.describe({id:'b',element:'water'});
 assert.equal(a.artVariants,b.artVariants);
 assert.equal(a.art.id,'card-water');
 assert.notEqual(a.id,b.id);
 assert.throws(()=>mage.describe({id:'c',element:'invalid'}),/SDK_ELEMENTAL_CARD_ELEMENT_INVALID/);
});

test('card, token and domino bind one move record with profile-specific input policy',()=>{
 const cards=new PlayingCardAsset(),token=new TokenAsset(),domino=new ChainTileAsset();
 const command={type:'move'},target={zone:'field',index:1};
 assert.deepEqual(cards.move(7,command,target),{command,kind:'move',source:{entity:{namespace:'card',id:'7'}},activation:'preference',gestures:{drag:true,swipe:true},target});
 assert.deepEqual(token.move(7,command,target),{command,kind:'move',source:{entity:{namespace:'token',id:'7'}},target});
 assert.deepEqual(domino.move(7,command,target),{command,kind:'move',source:{entity:{namespace:'tile',id:'7'}},activation:'select',gestures:{drag:true,swipe:false},target});
 assert.throws(()=>domino.reveal({hidden:true,id:'private',a:1,b:2}),/SDK_TILE_REVEAL_HIDDEN/);
});
