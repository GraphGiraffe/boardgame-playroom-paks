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
  const tableau=()=>{
   const V=root.PlayroomGameComponents.vector;
   const stacks=[[[11,'♥'],[10,'♣'],[9,'♦']],[[13,'♠']],[[8,'♦'],[7,'♣']],[],[[12,'♠'],[11,'♦']]];
   const cardAt=(art,x,y)=>V.place(art,{x,y,width:50,height:70});
   const foundations=[C.cardSlot({kind:'foundation',suit:'♠'}),card({rank:4,suit:'♥'}),card({rank:2,suit:'♦'}),C.cardSlot({kind:'foundation',suit:'♣'})];
   const top=cardAt(card({hidden:true}),3,4)+cardAt(card({rank:8,suit:'♣'}),57,4)+
    foundations.map((art,i)=>cardAt(art,133+i*54,4)).join('');
   const lower=stacks.map((stack,index)=>{
    const x=3+index*73,y=88,covered=index%2===0;
    if(!stack.length)return cardAt(C.cardSlot({kind:'empty'}),x,y);
    return (covered?cardAt(card({hidden:true}),x,y):'')+
     stack.map(([rank,suit],i)=>cardAt(card({rank,suit}),x,y+(covered?13:0)+i*19)).join('');
   }).join('');
   return V.viewport({width:348,height:213,content:top+lower});
  };
  const examples={
   "table-overview":()=>R.scene(`<div class="rule-art-table-stage">${tableau()}</div>`),
   "column":()=>column(['♥','♠','♦']),
   "home":()=>R.scene(R.row(card({rank:14,suit:'♠'}),R.arrow(),card({rank:2,suit:'♠'}),R.arrow(),card({rank:3,suit:'♠'}))),
   "stock":()=>R.scene(R.row(card({hidden:true}),R.arrow(),card({rank:7,suit:'♣'}))),
   "tools":tools
  };
  return id=>examples[id]?.()||'';
 }
 return Object.freeze({create});
});
