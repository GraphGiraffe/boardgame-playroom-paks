/* Deterministic recall of cards that have already been revealed publicly. */
(function(root,factory){
 const api=factory();
 if(typeof module==='object'&&module.exports)module.exports=api;
 root.PlayroomCardMemory=api;
})(globalThis,function(){
 'use strict';
 function orderOf(seen,order){
  // Old saves retained the observations without their order.
  return order??Object.keys(seen).map(Number);
 }
 function remember(seen,order,index){
  return [...orderOf(seen,order).filter(slot=>slot!==index),index];
 }
 function recall(seen,order,capacity,unavailable=[]){
  const candidates=orderOf(seen,order).filter(index=>Object.hasOwn(seen,index)&&!unavailable.includes(index));
  return Object.fromEntries(candidates.slice(-capacity).map(index=>[index,seen[index]]));
 }
 function validOrder(seen,order){
  return order===undefined||Array.isArray(order)&&order.length===Object.keys(seen).length&&
   new Set(order).size===order.length&&order.every(index=>Number.isSafeInteger(index)&&Object.hasOwn(seen,index));
 }
 return Object.freeze({remember,recall,validOrder});
});
