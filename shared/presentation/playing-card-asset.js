(function(root){
 'use strict';
 const CardAsset=root.PlayroomCardAsset||(typeof require==='function'?require('./card-asset.js'):null);
 const ranks=Object.freeze({A:14,K:13,Q:12,J:11});

 class PlayingCardAsset extends CardAsset {
  constructor({suits,faceVariant}={}){
   super();
   this.suits=suits;
   this.faceVariant=faceVariant;
  }

  print(card){
   if(card.joker)return card;
   const value=card.rank??card.value,rank=ranks[value]??Number(value);
   const suit=card.suit??this.suits?.[card.color];
   if(!Number.isInteger(rank)||rank<2||rank>14||!['♥','♦','♣','♠'].includes(suit))throw Error('SDK_PLAYING_CARD_PRINT_INVALID');
   return {...card,rank,suit,...(this.faceVariant?{faceVariant:this.faceVariant}:{})};
  }
 }
 if(typeof module==='object'&&module.exports)module.exports=PlayingCardAsset;
 root.PlayroomPlayingCardAsset=PlayingCardAsset;
})(globalThis);
