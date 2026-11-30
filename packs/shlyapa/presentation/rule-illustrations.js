// Fixed examples use the same word-card face and back as the table.
(function(root){
 'use strict';
 root.PlayroomPackRuleIllustrations={create(){
  const H=root.PlayroomShared,tr=root.PlayroomViews.helpers.translator();
  const label=id=>tr.format({key:'book.art.'+id});
  return id=>{
   const word=label('word'),topic=label('topic');
   if(H.wordCardExample){
    const example=side=>H.wordCardExample({word,topic,side});
    if(id==='table-overview'){
     const art=H.rulebookArt();
     return art.scene(`<div class="rule-art-table-stage">${art.row(art.button('00:24'))}
      <div class="rule-art-hat-stage">${H.wordCardExample({word:label('skip-word'),topic,side:'skip'})}
      ${example('face')}${H.wordCardExample({word:label('guess-word'),topic,side:'guess'})}</div></div>`);
    }
    return example(id);
   }
   return H.rulebookArt().button(id==='back'?'?':word);
  };
 }};
})(globalThis);
