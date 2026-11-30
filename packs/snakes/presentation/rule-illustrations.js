// Public rulebook examples composed from gameplay renderers; no session or commands.
(function(root,factory){const api=factory(root);if(typeof module==='object'&&module.exports)module.exports=api;root.PlayroomPackRuleIllustrations=api;})(globalThis,function(root){
 'use strict';
 function create({card:renderCard,linksSVG,effectTile}={}){
  const C=root.PlayroomShared,H=root.PlayroomViews.helpers,R=C.rulebookArt();
  const source=typeof require==='function'&&!root.PlayroomPack;
  const tr=H.translator(source?{ru:require('../lang/ru.json')}:root.PlayroomPackResources.locales);
  const t=key=>tr.format({key:'snakes.book.art-label.'+key,params:{}});
  const card=value=>(renderCard||C.card)({...value,id:'rule-example'});
  const boardDiagram=(side,pawns=[])=>linksSVG(side===8?[[3,15],[8,26],[22,7],[39,18]]:[[3,22],[28,55],[39,19],[87,64]],side,pawns);
  const tile=effect=>effectTile(effect,root.PlayroomPackPresentation.effectAppearance(effect).color);
  // Parameter cards contain one bounded, noninteractive SVG. Place the same
  // die artwork and special-cell symbols used by the live board inside it.
  const vector=root.PlayroomGameComponents.vector;
  function modeDiagram(plus){
    const values=plus?[2,5]:[3],size=40;
    let content=values.map((value,index)=>`<g data-parameter-die="${value}">${vector.place(C.dieArt(value,{frame:'raised'}),{x:plus?16+index*48:40,y:plus?3:25,width:size,height:size})}</g>`).join('');
    if(plus)content+=['adjust','skip','shield'].map((effect,index)=>{
      const svg=tile(effect).match(/<svg\b[\s\S]*<\/svg>/)?.[0];
      if(!svg)throw Error('SNAKES_EFFECT_ART_REQUIRED');
      const x=8+index*37;
      return `<g data-special="${effect}" data-effect="${effect}"><rect x="${x}" y="53" width="30" height="30" rx="3" fill="none" stroke="currentColor" stroke-width="1.2"/>${vector.place(svg,{x,y:53,width:30,height:30})}</g>`;
    }).join('');
    return vector.viewport({width:120,height:90,className:'snakes-parameter-mode',attrs:`data-art-role="parameter-diagram" data-snakes-mode="${plus?'plus':'classic'}" aria-hidden="true" focusable="false"`,content});
  }
  const examples={
   "table-overview":()=>R.scene(`<div class="rule-art-route-stage">${linksSVG(
    [[2,12],[5,17],[23,8],[24,15]],5,[4,10,16,21],
    [[7,'adjust'],[11,'shield'],[19,'skip'],[20,'second']].map(([cell,effect])=>
     [cell,root.PlayroomPackPresentation.effectAppearance(effect)])
   )}</div>`),
   "setting-board-64":()=>boardDiagram(8),
   "setting-board-100":()=>boardDiagram(10),
   "setting-mode-classic":()=>modeDiagram(false),
   "setting-mode-plus":()=>modeDiagram(true),
   ...Object.fromEntries(['adjust','less','skip','shield','second'].map(effect=>['tile-'+effect,()=>tile(effect)])),
   "dice":()=>R.scene(R.row(R.die(2),R.selected(R.die(5)),R.arrow(),R.pawn(1))),
   "links":()=>linksSVG([[2,14],[15,5]],4),
   "adjust":()=>R.scene(R.row(R.button('−1'),R.die(4),R.button('+1'))),
   "shield":()=>R.scene(R.row(`<span class="rule-art-symbol">${H.icon('shield')}</span>`,R.pawn(1)))
  };
  return id=>examples[id]?.()||'';
 }
 return Object.freeze({create});
});
