// Public rulebook examples composed from gameplay renderers; no session or commands.
(function(root,factory){const api=factory(root);if(typeof module==='object'&&module.exports)module.exports=api;root.PlayroomPackRuleIllustrations=api;})(globalThis,function(root){
 'use strict';
 function create({card:renderCard,linksSVG}={}){
  const C=root.PlayroomShared,H=root.PlayroomViews.helpers,R=C.rulebookArt();
  const source=typeof require==='function'&&!root.PlayroomPack;
  const tr=H.translator(source?{ru:require('../lang/ru.json')}:root.PlayroomPackResources.locales);
  const t=key=>tr.format({key:'pexeso.book.art-label.'+key,params:{}});
  const card=value=>(renderCard||C.card)({...value,id:'rule-example'});
  // Settings are one noninteractive art plane, not nested gameplay buttons.
  // Extract only the SVG painted by the registered game card renderer.
  const vector=root.PlayroomGameComponents.vector;
  function deckDiagram(playing){
    const cards=playing?[{rank:9,suit:'♥'},{rank:9,suit:'♦'}]:Array.from({length:2},()=>({character:'star-yellow',shape:'star',color:'yellow'}));
    const content=cards.map((value,index)=>{
      const svg=card(value).match(/<svg\b[\s\S]*<\/svg>/)?.[0];
      if(!svg)throw Error('PEXESO_CARD_ART_REQUIRED');
      const attrs=playing?'style="color:var(--color-material-card-red,#b94f40)"':'';
      return vector.place(svg,{x:4+index*58,y:7.2,width:54,height:75.6,attrs});
    }).join('');
    return vector.viewport({width:120,height:90,className:'pexeso-parameter-deck',attrs:`data-art-role="parameter-diagram" data-pexeso-deck="${playing?'52':'cartoon'}" aria-hidden="true" focusable="false"`,content});
  }
  function flipDiagram(){
   const cards=[card({character:'star-yellow',shape:'star',color:'yellow'}),card({hidden:true}),card({hidden:true})];
   const content=cards.map((image,index)=>vector.place(image,{x:5+index*57,y:4,width:52,height:72.8})).join('');
   return vector.viewport({width:176,height:81,content:`${content}<rect x="61" y="3" width="54" height="75" rx="7" fill="none" stroke="var(--color-interaction-selected,#bd9434)" stroke-width="2"/>`});
  }
  const examples={
   "table-overview":()=>R.scene(`<div class="rule-art-memory">${Array.from({length:12},(_,index)=>{
    if([2,9].includes(index))return card({character:'star-yellow',shape:'star',color:'yellow'});
    if(index===3)return card({character:'circle-blue',shape:'circle',color:'blue'});
    if(index===7)return card({character:'square-red',shape:'square',color:'red'});
    return card({hidden:true});
   }).join('')}</div>`),
   "pair":()=>R.scene(R.row(card({character:'star-yellow',shape:'star',color:'yellow'}),card({character:'star-yellow',shape:'star',color:'yellow'}))),
   "setting-deck-cartoon":()=>deckDiagram(false),
   "setting-deck-playing":()=>deckDiagram(true),
   "flip":()=>flipDiagram()
  };
  return id=>examples[id]?.()||'';
 }
 return Object.freeze({create});
});
