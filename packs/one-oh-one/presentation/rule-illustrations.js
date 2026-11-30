// Rulebook demonstrations use the shared card renderer and never read hands.
(function(root){
 'use strict';
 root.PlayroomPackRuleIllustrations={create({card}){
  const R=root.PlayroomShared.rulebookArt();
  const suits={red:'♠',yellow:'♦',green:'♥',blue:'♣'};
  const ranks={J:11,Q:12,K:13,A:14};
  const effects={7:'+2',8:'∞',10:'⇄',Q:'suit-picker',K:'+4',A:'⊘'};
  const face=(value,color,effect,playing=false)=>playing?
   card({deck:'standard',rank:ranks[value]||Number(value),suit:suits[color],faceVariant:'mini-split-four-color'}):
   card({deck:'standard',assetSet:'elemental-deck',value,color,...(effect?{effect}:{})});
  const badge=(color,playing)=>card({deck:'standard',suitOnly:true,...(playing?
   {suit:suits[color],faceVariant:'mini-split-four-color'}:{assetSet:'elemental-deck',color})});
  const tr=root.PlayroomViews.helpers.translator();
  return id=>{
   const playing=id.endsWith('-playing')&&id!=='skin-playing';
   const figure=playing?id.slice(0,-8):id;
   if(figure.startsWith('card-')){
    const value=figure.slice(5);
    if(value==='K-penalty')return face('K','red','+5',playing);
    if(value==='Q')return '<span class="rule-art-card-with-suit">'+face('Q','yellow',effects.Q,playing)+badge('green',playing)+'</span>';
    return face(value,'blue',effects[value],playing);
   }
   return ({
    'six-normal':()=>face('6','blue'),
    'fire-king-normal':()=>face('K','red','+4'),
    'fire-king-special':()=>face('K','red','+5'),
    'six-penalty':()=>face('6','blue','+1'),
    'six-cover':()=>face('6','blue','↻'),
    'skin-elements':()=>face('9','blue'),
    'skin-playing':()=>face('9','blue',null,true),
    'table-overview':()=>R.scene(`<div class="rule-art-table-stage rule-art-card-table">
      <div class="rule-art-piles">${R.row(card({hidden:true,deck:'standard',assetSet:playing?'mini-split-deck':'elemental-deck'}),`<div class="rule-art-discard-stack">${face('9','blue',null,playing)}</div>`)}</div>
      <div class="rule-art-fan">${R.row(face('J','blue',null,playing),face('9','green',null,playing),face('3','red',null,playing),face('K','yellow','+4',playing))}</div>
     </div>`),
    matching:()=>R.scene(R.row(face('9','blue',null,playing),R.arrow(),face('J','blue',null,playing),face('9','green',null,playing))),
    declaration:()=>R.scene(R.row(face('9','yellow',null,playing),R.arrow(),R.button(tr.format({key:'mau.speech.mau'}))))
   })[figure]?.()||'';
  };
 }};
})(globalThis);
