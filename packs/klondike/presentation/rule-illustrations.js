// Public rulebook examples composed from gameplay renderers; no session or commands.
(function(root,factory){const api=factory(root);if(typeof module==='object'&&module.exports)module.exports=api;root.PlayroomPackRuleIllustrations=api;})(globalThis,function(root){
 'use strict';
 function create({card:renderCard,linksSVG}={}){
  const C=root.PlayroomShared,H=root.PlayroomViews.helpers,R=C.rulebookArt();
  const source=typeof require==='function'&&!root.PlayroomPack;
  const tr=H.translator(source?{ru:require('../lang/ru.json')}:root.PlayroomPackResources.locales);
  const t=key=>tr.format({key:'klondike.book.art-label.'+key,params:{}});
  const card=value=>(renderCard||C.card)({...value,id:'rule-example'});
  const column=suits=>{
   const V=root.PlayroomGameComponents.vector;
   const cards=suits.map((suit,i)=>V.place(card({rank:10-i,suit}),{x:12,y:2+i*19,width:56,height:78.4})).join('');
   return V.viewport({width:80,height:122,content:cards});
  };
  const tools=()=>C.solitaireTools?.({
   undo:tr.format({key:'klondike.actions.undo'}),
   hint:t('hint'),
   draw:tr.format({key:'klondike.actions.draw'}),
   stock:tr.format({key:'klondike.ui.stock'}),
   stockCount:24
  })||R.scene(R.row(R.iconButton('hint',t('hint'))));
  const examples={
   "column":()=>column(['♥','♠','♦']),
   "home":()=>R.scene(R.row(card({rank:14,suit:'♠'}),R.arrow(),card({rank:2,suit:'♠'}),R.arrow(),card({rank:3,suit:'♠'}))),
   "stock":()=>R.scene(R.row(card({hidden:true}),R.arrow(),card({rank:7,suit:'♣'}))),
   "tools":tools
  };
  return id=>examples[id]?.()||'';
 }
 return Object.freeze({create});
});
