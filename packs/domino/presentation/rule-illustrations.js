// Public rulebook examples composed from gameplay renderers; no session or commands.
(function(root,factory){const api=factory(root);if(typeof module==='object'&&module.exports)module.exports=api;root.PlayroomPackRuleIllustrations=api;})(globalThis,function(root){
 'use strict';
 function create({card:renderCard,linksSVG}={}){
  const C=root.PlayroomShared,H=root.PlayroomViews.helpers,R=C.rulebookArt();
  const source=typeof require==='function'&&!root.PlayroomPack;
  const tr=H.translator(source?{ru:require('../lang/ru.json')}:root.PlayroomPackResources.locales);
  const t=key=>tr.format({key:'domino.book.art-label.'+key,params:{}});
  const card=value=>(renderCard||C.card)({...value,id:'rule-example'});
  const vector=root.PlayroomGameComponents.vector;
  function handDiagram(count){
    const cells=count===5?[[34,4],[62,4],[90,4],[48,44],[76,44]]:[[20,4],[48,4],[76,4],[104,4],[34,44],[62,44],[90,44]];
    const art=cells.map(([x,y],i)=>`<g data-domino-example="${i}" stroke="none">${vector.place(C.dominoFace(Math.floor(i/7),i%7),{x,y,width:20,height:35})}</g>`).join('');
    return vector.viewport({width:144,height:84,className:'domino-hand-diagram',attrs:`data-art-role="parameter-diagram" data-parameter-hand-count="${count}" fill="none" aria-hidden="true" focusable="false"`,content:art});
  }
  const examples={
   "table-overview":()=>vector.viewport({width:272,height:64,content:
    [[1,3,8],[3,6,64],[6,6,120],[6,2,152],[2,5,208]].map(([a,b,x],index)=>{
     const upright=index===2;
     return vector.place(C.dominoFace(a,b,upright?0:270),{
      x,y:upright?4:16,width:upright?32:56,height:upright?56:32
     });
    }).join('')
   }),
   "setting-hand-5":()=>handDiagram(5),
   "setting-hand-7":()=>handDiagram(7),
   "join":()=>vector.viewport({width:164,height:50,content:
    vector.place(C.dominoFace(3,6,270),{x:9,y:4,width:72,height:42})+
    vector.place(C.dominoFace(6,2,270),{x:83,y:4,width:72,height:42})
   }),
   "controls":()=>R.scene(R.row(R.button(t('draw')+' / '+t('pass'))))
  };
  return id=>examples[id]?.()||'';
 }
 return Object.freeze({create});
});
