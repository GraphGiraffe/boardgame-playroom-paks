// Public rulebook examples composed from gameplay renderers; no session or commands.
(function(root,factory){const api=factory(root);if(typeof module==='object'&&module.exports)module.exports=api;root.PlayroomPackRuleIllustrations=api;})(globalThis,function(root){
 'use strict';
 function create({card:renderCard,linksSVG}={}){
  const C=root.PlayroomShared,H=root.PlayroomViews.helpers,R=C.rulebookArt();
  const source=typeof require==='function'&&!root.PlayroomPack;
  const tr=H.translator(source?{ru:require('../lang/ru.json')}:root.PlayroomPackResources.locales);
  const t=key=>tr.format({key:'battleship.book.art-label.'+key,params:{}});
  // Fixed public examples are drawn by the host with native naval materials.
  const examples={
   "table-overview":()=>R.scene(C.navalExample({phase:'table',ownLabel:t('own'),enemyLabel:t('enemy')})),
   place:()=>R.scene(C.navalExample?.({phase:'setup',autoLabel:t('auto')})||R.grid(4,Array.from({length:8},(_,i)=>({html:'',tone:i>=1&&i<=3?'ship':''})))),
   shoot:()=>R.scene(C.navalExample?.({phase:'shots'})||R.grid(4,Array.from({length:12},(_,i)=>({html:i===2?'×':[5,6].includes(i)?'✹':''})))),
   fleets:()=>R.scene(C.navalExample?.({phase:'views',ownLabel:t('own'),enemyLabel:t('enemy'),followLabel:t('follow')})||R.iconButton('eye',t('follow')))
  };
  return id=>examples[id]?.()||'';
 }
 return Object.freeze({create});
});
