// The game owns this serializable state. Apply the returned value once inside
// its authorized reducer. Only the stored offer can determine what changes hands.
(function(root,factory){
 const api=factory();
 if(typeof module==='object'&&module.exports)module.exports=api;
 root.PlayroomPackDomain||={};
 root.PlayroomPackDomain.itemExchange=api;
})(globalThis,function(){
 'use strict';
 function requireTrade(condition){if(!condition)throw Error('EXCHANGE_INVALID');}
 function ownedItems(hand,ids){
  requireTrade(Array.isArray(ids)&&ids.length<=hand.length&&new Set(ids).size===ids.length);
  for(const id of ids)requireTrade(typeof id==='string'&&id.length>0&&hand.includes(id));
 }
 function propose(state,actor,to,give,want){
  requireTrade(!state.offer&&Number.isInteger(actor)&&Number.isInteger(to)&&actor!==to&&
   Array.isArray(state.hands[actor])&&Array.isArray(state.hands[to]));
  ownedItems(state.hands[actor],give);
  ownedItems(state.hands[to],want);
  requireTrade(give.length+want.length>0);
  // A monotonically increasing offer ID prevents a delayed reply from
  // accepting a replacement proposal with different terms.
  const id=(state.serial??0)+1;
  requireTrade(Number.isSafeInteger(id)&&id>0);
  return {...state,serial:id,offer:{id,from:actor,to,give:[...give],want:[...want]}};
 }
 function answer(state,actor,id,decision){
  const offer=state.offer;
  requireTrade(offer&&offer.id===id);
  if(decision==='withdraw'||decision==='decline'){
   requireTrade(actor===(decision==='withdraw'?offer.from:offer.to));
   return {...state,offer:null};
  }
  requireTrade(decision==='accept'&&actor===offer.to);
  const {from,to,give,want}=offer;
  ownedItems(state.hands[from],give);
  ownedItems(state.hands[to],want);
  const hands=state.hands.slice();
  hands[from]=hands[from].filter(id=>!give.includes(id)).concat(want);
  hands[to]=hands[to].filter(id=>!want.includes(id)).concat(give);
  return {...state,hands,offer:null};
 }
 function offerFor(state,viewer){
  const offer=state.offer;
  return offer&&(viewer===offer.from||viewer===offer.to)?offer:null;
 }
 return Object.freeze({propose,answer,offerFor});
});
